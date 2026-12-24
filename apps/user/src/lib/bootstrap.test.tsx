// @vitest-environment jsdom

import { act, cleanup, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useGlobalStore } from "@/stores/global";
import { AppInitializer } from "../../app/app-initializer";

const mocks = vi.hoisted(() => ({
  config: vi.fn(),
  cookie: vi.fn(),
  logout: vi.fn(),
  userInfo: vi.fn(),
}));

vi.mock("@workspace/ui/lib/cookies", () => ({ getCookie: mocks.cookie }));
vi.mock("@/utils/bootstrap", () => ({ fetchInitialConfig: mocks.config }));
vi.mock("@/utils/common", () => ({ Logout: mocks.logout }));
vi.mock("@workspace/ui/services/user/user", () => ({
  queryUserInfo: mocks.userInfo,
}));

beforeEach(() => {
  vi.clearAllMocks();
  useGlobalStore.setState(useGlobalStore.getInitialState(), true);
  mocks.cookie.mockReturnValue("session");
  mocks.userInfo.mockResolvedValue({ data: { data: { id: "user" } } });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("application startup", () => {
  it("restores the session before config completes and only once in StrictMode", async () => {
    let resolveConfig!: (config: object) => void;
    mocks.config.mockReturnValue(
      new Promise((resolve) => {
        resolveConfig = resolve;
      })
    );
    await act(async () =>
      render(
        <StrictMode>
          <AppInitializer />
        </StrictMode>
      )
    );
    expect(window.logout).toBe(mocks.logout);
    expect(mocks.userInfo).toHaveBeenCalledTimes(1);
    expect(useGlobalStore.getState().user?.id).toBe("user");
    expect(screen.getByTestId("initial-loading-overlay")).toBeTruthy();

    const config = { site: { site_name: "Example" } };
    await act(async () => resolveConfig(config));
    expect(useGlobalStore.getState().common.site.site_name).toBe("Example");
    expect(screen.queryByTestId("initial-loading-overlay")).toBeNull();
  });

  it("finishes guest detection immediately but keeps the overlay until config loads", async () => {
    mocks.cookie.mockReturnValue(undefined);
    let finishConfig!: (config: object) => void;
    mocks.config.mockReturnValue(
      new Promise((resolve) => {
        finishConfig = resolve;
      })
    );
    render(
      <StrictMode>
        <AppInitializer />
      </StrictMode>
    );
    expect(useGlobalStore.getState().isLoadingUserInfo).toBe(false);
    expect(mocks.userInfo).not.toHaveBeenCalled();
    expect(screen.getByTestId("initial-loading-overlay")).toBeTruthy();
    await act(async () => finishConfig({ site: {} }));
    expect(screen.queryByTestId("initial-loading-overlay")).toBeNull();
  });

  it("waits for the session but closes the overlay silently if it fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    let failSession!: (error: Error) => void;
    mocks.userInfo.mockReturnValue(
      new Promise((_, reject) => {
        failSession = reject;
      })
    );
    mocks.config.mockResolvedValue({ site: {} });
    await act(async () => render(<AppInitializer />));
    expect(screen.getByTestId("initial-loading-overlay")).toBeTruthy();
    await act(async () => failSession(new Error("Session unavailable")));
    expect(useGlobalStore.getState().isLoadingUserInfo).toBe(false);
    expect(screen.queryByTestId("initial-loading-overlay")).toBeNull();
  });

  it("shows a config error inside the overlay without waiting for the session", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.config.mockRejectedValue(new Error("Config unavailable"));
    mocks.userInfo.mockReturnValue(new Promise(() => {}));
    await act(async () => render(<AppInitializer />));
    expect(mocks.userInfo).toHaveBeenCalledTimes(1);
    expect(useGlobalStore.getState().commonError).toBe("Config unavailable");
    expect(screen.getByTestId("initial-loading-overlay").textContent).toContain(
      "Failed to load site configuration"
    );
  });
});
