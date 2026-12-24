// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Bootstrap } from "../../app/bootstrap";

const mocks = vi.hoisted(() => ({
  config: vi.fn(),
  cookie: vi.fn(),
  logout: vi.fn(),
  store: {
    common: { site: { site_logo: "" } },
    getUserInfo: vi.fn(),
    setCommon: vi.fn(),
  },
}));

vi.mock("@workspace/ui/lib/cookies", () => ({ getCookie: mocks.cookie }));
vi.mock("@/utils/bootstrap", () => ({ fetchInitialConfig: mocks.config }));
vi.mock("@/utils/common", () => ({ Logout: mocks.logout }));
vi.mock("@/stores/global", () => ({
  useGlobalStore: (selector: (state: typeof mocks.store) => unknown) =>
    selector(mocks.store),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.cookie.mockReturnValue("session");
  mocks.store.getUserInfo.mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("admin startup", () => {
  it("restores the session while config is pending without duplicate StrictMode requests", async () => {
    let resolveConfig!: (response: object) => void;
    mocks.config.mockReturnValue(
      new Promise((resolve) => {
        resolveConfig = resolve;
      })
    );
    mocks.store.getUserInfo.mockImplementation(async () => {
      expect(window.logout).toBe(mocks.logout);
    });

    render(
      <StrictMode>
        <Bootstrap />
      </StrictMode>
    );
    expect(mocks.store.getUserInfo).toHaveBeenCalledTimes(1);
    expect(mocks.store.setCommon).not.toHaveBeenCalled();

    const config = { site: { site_name: "Example" } };
    await act(async () => resolveConfig({ data: { data: config } }));
    expect(mocks.store.setCommon).toHaveBeenCalledExactlyOnceWith(config);
  });

  it("shows the config error inside the overlay even if the session is pending", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.config.mockRejectedValue(new Error("Config unavailable"));
    mocks.store.getUserInfo.mockReturnValue(new Promise(() => {}));
    await act(async () => render(<Bootstrap />));
    expect(mocks.store.getUserInfo).toHaveBeenCalledTimes(1);
    expect(mocks.store.setCommon).not.toHaveBeenCalled();
    expect(screen.getByTestId("initial-loading-overlay").textContent).toContain(
      "Failed to load site configuration"
    );
  });

  it("unblocks admin sign-in when only the session request fails", async () => {
    mocks.config.mockResolvedValue({ data: { data: { site: {} } } });
    mocks.store.getUserInfo.mockRejectedValue(new Error("Session unavailable"));
    await act(async () => render(<Bootstrap />));
    expect(screen.queryByTestId("initial-loading-overlay")).toBeNull();
  });

  it("does not refresh guests or apply config after unmount", async () => {
    mocks.cookie.mockReturnValue(undefined);
    let resolveConfig!: (response: object) => void;
    mocks.config.mockReturnValue(
      new Promise((resolve) => {
        resolveConfig = resolve;
      })
    );
    const { unmount } = render(<Bootstrap />);
    unmount();
    await act(async () => resolveConfig({ data: { data: {} } }));
    expect(mocks.store.getUserInfo).not.toHaveBeenCalled();
    expect(mocks.store.setCommon).not.toHaveBeenCalled();
  });
});
