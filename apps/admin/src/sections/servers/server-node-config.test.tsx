// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ServerConfig from "./server-config";
import ServerNodeConfig from "./server-node-config";

const mocks = vi.hoisted(() => ({
  refetch: vi.fn(),
  updateConfig: vi.fn(),
  updateGlobalConfig: vi.fn(),
  useQuery: vi.fn(),
}));

const config: API.GetServerNodeConfigResponse = {
  effective: {
    block: ["ads.example.com"],
    dns: [],
    ip_strategy: "prefer_ipv6",
    outbound: [],
  },
  global: {
    block: ["ads.example.com"],
    dns: [],
    ip_strategy: "prefer_ipv6",
    outbound: [],
  },
  override: {
    block: [],
    dns: [],
    inherit_block: true,
    inherit_dns: true,
    inherit_ip_strategy: true,
    inherit_outbound: true,
    ip_strategy: "prefer_ipv4",
    outbound: [],
  },
};

vi.mock("@workspace/ui/hooks/query", () => ({
  useQuery: mocks.useQuery,
}));

vi.mock("@workspace/ui/services/admin/admin", () => ({
  getServerNodeConfig: vi.fn(),
  getSystemNodeConfig: vi.fn(),
  postServerNodeConfigUpdate: mocks.updateConfig,
  putSystemNodeConfig: mocks.updateGlobalConfig,
}));

vi.mock("@workspace/ui/components/scroll-area", () => ({
  ScrollArea: ({ children }: { children: React.ReactNode }) => (
    <div>{children}</div>
  ),
}));

vi.mock("@workspace/ui/composed/dynamic-inputs", () => ({
  ArrayInput: () => <div>DNS editor</div>,
}));

vi.mock("@workspace/ui/composed/icon", () => ({ Icon: () => null }));

vi.mock("./outbound-config-input", () => ({
  OutboundConfigInput: () => <div>Outbound editor</div>,
}));

vi.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (
      _key: string,
      fallback: string,
      values?: Record<string, string | number>
    ) =>
      Object.entries(values || {}).reduce(
        (text, [key, value]) => text.replaceAll(`{{${key}}}`, String(value)),
        fallback
      ),
  }),
}));

const server = {
  address: "203.0.113.10",
  id: 7,
  name: "Singapore 01",
  protocols: [],
} as unknown as API.Server;

const inheritHeartbeatLabel = "Use global SSE heartbeat interval";
const heartbeatInputLabel = "SSE heartbeat interval (seconds)";
const heartbeatIntervalError = "Enter a whole number from 1 to 30 seconds.";

function getHeartbeatInput() {
  return screen.getByRole("spinbutton", {
    name: heartbeatInputLabel,
  }) as HTMLInputElement;
}

function mockNodeConfig(
  data: API.GetServerNodeConfigResponse | API.NodeConfig
) {
  mocks.useQuery.mockReturnValue({
    data,
    isError: false,
    isLoading: false,
    refetch: mocks.refetch,
  });
}

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      disconnect = vi.fn();
      observe = vi.fn();
      unobserve = vi.fn();
    }
  );
  mocks.refetch.mockResolvedValue({ data: config });
  mocks.updateConfig.mockResolvedValue({ data: { data: true } });
  mocks.updateGlobalConfig.mockResolvedValue({ data: { data: true } });
  mockNodeConfig(config);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("server node configuration", () => {
  it("shows inherited values and only enables save after an override changes", async () => {
    render(<ServerNodeConfig server={server} />);

    fireEvent.click(screen.getByRole("button", { name: "Node Config" }));

    expect(
      screen.getByRole("heading", { name: "Node configuration overrides" })
    ).toBeTruthy();
    expect(screen.getAllByText("Using global configuration").length).toBe(2);
    expect(screen.getByText("Current global value: Prefer IPv6")).toBeTruthy();
    expect(
      screen.getByRole("switch", {
        checked: true,
        name: inheritHeartbeatLabel,
      })
    ).toBeTruthy();
    expect(
      screen.getByText("Global interval: 10 s. Currently effective: 10 s.")
    ).toBeTruthy();

    const save = screen.getByRole("button", { name: "Save" });
    expect((save as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(
      screen.getByRole("switch", { name: "Use global IP strategy" })
    );
    expect((save as HTMLButtonElement).disabled).toBe(false);

    fireEvent.click(save);

    await waitFor(() => {
      expect(mocks.updateConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          inherit_ip_strategy: false,
          ip_strategy: "prefer_ipv6",
          server_id: 7,
          sse_heartbeat_interval: null,
        })
      );
    });
  });

  it("validates a custom heartbeat before saving it in seconds", async () => {
    mockNodeConfig({
      ...config,
      effective: { ...config.effective, sse_heartbeat_interval: 18 },
      global: { ...config.global, sse_heartbeat_interval: 18 },
      override: { ...config.override, sse_heartbeat_interval: null },
    });
    render(<ServerNodeConfig server={server} />);
    fireEvent.click(screen.getByRole("button", { name: "Node Config" }));
    fireEvent.click(
      screen.getByRole("switch", { name: inheritHeartbeatLabel })
    );

    const interval = getHeartbeatInput();
    expect(interval.valueAsNumber).toBe(18);
    fireEvent.change(interval, { target: { value: "1.5" } });
    const save = screen.getByRole("button", { name: "Save" });
    fireEvent.click(save);

    expect(await screen.findByText(heartbeatIntervalError)).toBeTruthy();
    expect(mocks.updateConfig).not.toHaveBeenCalled();

    fireEvent.change(interval, { target: { value: "30" } });
    fireEvent.click(save);
    await waitFor(() => {
      expect(mocks.updateConfig).toHaveBeenCalledWith(
        expect.objectContaining({ server_id: 7, sse_heartbeat_interval: 30 })
      );
    });
  });

  it("clears a saved heartbeat override when switching to inheritance", async () => {
    mockNodeConfig({
      ...config,
      effective: { ...config.effective, sse_heartbeat_interval: 24 },
      global: { ...config.global, sse_heartbeat_interval: 12 },
      override: { ...config.override, sse_heartbeat_interval: 24 },
    });
    render(<ServerNodeConfig server={server} />);
    fireEvent.click(screen.getByRole("button", { name: "Node Config" }));

    const interval = getHeartbeatInput();
    expect(interval.valueAsNumber).toBe(24);
    expect(
      screen.getByText("Global interval: 12 s. Currently effective: 24 s.")
    ).toBeTruthy();
    fireEvent.change(interval, { target: { value: "" } });
    fireEvent.click(
      screen.getByRole("switch", { name: inheritHeartbeatLabel })
    );
    expect(
      screen.queryByRole("spinbutton", { name: heartbeatInputLabel })
    ).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(mocks.updateConfig).toHaveBeenCalledWith(
        expect.objectContaining({ server_id: 7, sse_heartbeat_interval: null })
      );
    });
  });

  it("blocks editing and offers a retry when loading fails", () => {
    mocks.useQuery.mockReturnValue({
      data: undefined,
      isError: true,
      isLoading: false,
      refetch: mocks.refetch,
    });

    render(<ServerNodeConfig server={server} />);
    fireEvent.click(screen.getByRole("button", { name: "Node Config" }));

    expect(screen.getByText("Unable to load configuration")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Retry" })).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Save" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });
});

describe("global node configuration", () => {
  const globalConfig: API.NodeConfig = {
    ...config.global,
    node_pull_interval: 60,
    node_push_interval: 30,
    node_secret: "test-node-secret",
    traffic_report_threshold: 0,
  };

  it("defaults to 10 seconds and stops an out-of-range save from another tab", async () => {
    mockNodeConfig(globalConfig);
    render(<ServerConfig />);
    fireEvent.click(screen.getByRole("button", { name: /Node configuration/ }));

    const interval = getHeartbeatInput();
    expect(interval.valueAsNumber).toBe(10);
    fireEvent.change(interval, { target: { value: "31" } });
    fireEvent.click(screen.getByRole("tab", { name: "DNS Configuration" }));
    expect(
      screen.queryByRole("spinbutton", { name: heartbeatInputLabel })
    ).toBeNull();
    const save = screen.getByRole("button", { name: "Save" });
    fireEvent.click(save);

    expect(await screen.findByText(heartbeatIntervalError)).toBeTruthy();
    expect(mocks.updateGlobalConfig).not.toHaveBeenCalled();

    fireEvent.change(getHeartbeatInput(), { target: { value: "1" } });
    fireEvent.click(save);
    await waitFor(() => {
      expect(mocks.updateGlobalConfig).toHaveBeenCalledWith(
        expect.objectContaining({ sse_heartbeat_interval: 1 })
      );
    });
  });

  it("preserves a configured heartbeat when saving another global setting", async () => {
    mockNodeConfig({ ...globalConfig, sse_heartbeat_interval: 23 });
    render(<ServerConfig />);
    fireEvent.click(screen.getByRole("button", { name: /Node configuration/ }));

    expect(getHeartbeatInput().valueAsNumber).toBe(23);
    fireEvent.change(
      screen.getByRole("textbox", { name: "Communication key" }),
      {
        target: { value: "updated-node-secret" },
      }
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(mocks.updateGlobalConfig).toHaveBeenCalledWith(
        expect.objectContaining({
          node_secret: "updated-node-secret",
          sse_heartbeat_interval: 23,
        })
      );
    });
  });
});
