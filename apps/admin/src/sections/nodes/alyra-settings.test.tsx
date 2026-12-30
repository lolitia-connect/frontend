// @vitest-environment jsdom

import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import type {
  AlyraNodeOptions,
  AlyraState,
} from "@workspace/ui/services/admin/alyra";
import { type ReactNode, useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AlyraConnectionSheet from "./alyra-connection-sheet";
import AlyraFields from "./alyra-fields";
import AlyraNodeSettings from "./alyra-node-settings";
import AlyraUnboundForwards from "./alyra-unbound-forwards";
import type { NodeFormValues } from "./node-form";

const mocks = vi.hoisted(() => ({
  useQuery: vi.fn(),
  invalidate: vi.fn(),
  save: vi.fn(),
  bind: vi.fn(),
  unbind: vi.fn(),
  sync: vi.fn(),
  deleteForward: vi.fn(),
  fetchNodes: vi.fn(),
  nodeStore: { nodes: [] as API.Node[], fetchNodes: vi.fn() },
}));
vi.mock("@workspace/ui/hooks/query", () => ({
  useQuery: mocks.useQuery,
  useQueryClient: () => ({ invalidateQueries: mocks.invalidate }),
}));
vi.mock("@workspace/ui/services/admin/alyra", () => ({
  getAlyraConfig: vi.fn(),
  getAlyraState: vi.fn(),
  updateAlyraConfig: mocks.save,
  bindAlyra: mocks.bind,
  unbindAlyra: mocks.unbind,
  deleteAlyraForward: mocks.deleteForward,
  syncAlyra: mocks.sync,
}));
vi.mock("@/stores/node", () => ({
  useNodeStore: (selector: (store: typeof mocks.nodeStore) => unknown) =>
    selector(mocks.nodeStore),
}));
vi.mock("@workspace/ui/composed/confirm-button", () => ({
  ConfirmButton: ({
    onConfirm,
    trigger,
  }: {
    onConfirm: () => Promise<void>;
    trigger: ReactNode;
  }) => (
    <div>
      {trigger}
      <button onClick={() => onConfirm()} type="button">
        Confirm forward deletion
      </button>
    </div>
  ),
}));
vi.mock("@workspace/ui/composed/combobox", () => ({
  Combobox: ({
    placeholder,
    options,
    value,
    onChange,
    loading,
    loadingText,
  }: {
    placeholder: string;
    options: { value: string; label: string }[];
    value: string;
    onChange: (value: string) => void;
    loading?: boolean;
    loadingText?: string;
  }) => (
    <>
      <select
        aria-busy={loading}
        aria-label={placeholder}
        onChange={(event) => onChange(event.target.value)}
        value={value}
      >
        <option value="" />
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {loading && <p role="status">{loadingText}</p>}
    </>
  ),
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

let state: AlyraState;
beforeEach(() => {
  state = {
    api_url: "https://alyra.example.com",
    bindings: [],
    chains: [],
    groups: [],
    forwards: [
      {
        id: "l4s-1",
        name: "Forward one",
        chain_id: "chain-1",
        chain_name: "Chain",
        protocol: "tcp",
        target_host: "target.example.com",
        target_port: 443,
        enabled: true,
        paused: false,
        sessions: [
          {
            id: "session-1",
            address: "entry.example.com",
            port: 2345,
            status: "active",
            group_id: "group-1",
          },
        ],
      },
    ],
  };
  mocks.useQuery.mockImplementation(({ queryKey }) => ({
    data:
      queryKey[1] === "config"
        ? { api_url: state.api_url, has_api_key: true }
        : state,
    refetch: vi.fn(),
  }));
  mocks.save.mockResolvedValue({ data: {} });
  mocks.bind.mockResolvedValue({ data: {} });
  mocks.unbind.mockResolvedValue({ data: {} });
  mocks.deleteForward.mockResolvedValue({ data: {} });
  mocks.fetchNodes.mockResolvedValue(undefined);
  mocks.nodeStore.nodes = [
    {
      id: "node-1",
      name: "Unbound node",
    } as API.Node,
  ];
  mocks.nodeStore.fetchNodes = mocks.fetchNodes;
  mocks.invalidate.mockResolvedValue(undefined);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
  );
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

function openConnection() {
  fireEvent.click(screen.getByRole("button", { name: "Alyra connection" }));
}

describe("Alyra connection sheet", () => {
  it("prompts for an API key when no key is configured", () => {
    mocks.useQuery.mockImplementation(({ queryKey }) => ({
      data:
        queryKey[1] === "config" ? { api_url: "", has_api_key: false } : state,
      isError: false,
      isLoading: false,
      refetch: vi.fn(),
    }));
    render(<AlyraConnectionSheet />);
    openConnection();
    expect(
      (screen.getByLabelText("API key") as HTMLInputElement).placeholder
    ).toBe("Enter your API key, e.g. a1b2c3…");
  });

  it("preserves the stored API key on a blank save and never reopens with a submitted key", async () => {
    const apiKey = "a".repeat(48);
    render(<AlyraConnectionSheet />);
    openConnection();
    const apiKeyInput = () =>
      screen.getByLabelText("API key") as HTMLInputElement;
    expect(apiKeyInput().type).toBe("password");
    expect(apiKeyInput().placeholder).toBe("Configured; leave empty to keep");
    fireEvent.click(screen.getByRole("button", { name: "Connect and save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mocks.save).toHaveBeenCalledWith({ api_url: state.api_url });
    openConnection();
    fireEvent.change(apiKeyInput(), { target: { value: apiKey } });
    fireEvent.click(screen.getByRole("button", { name: "Connect and save" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(mocks.save).toHaveBeenLastCalledWith({
      api_url: state.api_url,
      api_key: apiKey,
    });
    openConnection();
    expect(apiKeyInput().value).toBe("");
  });

  it("keeps a failed connection open for correction and discards the draft on cancel", async () => {
    mocks.save.mockRejectedValueOnce(new Error("Connection refused"));
    render(<AlyraConnectionSheet />);
    openConnection();
    fireEvent.change(screen.getByLabelText("API address"), {
      target: { value: "https://other.example.test" },
    });
    fireEvent.change(screen.getByLabelText("API key"), {
      target: { value: "b".repeat(48) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Connect and save" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Connection refused"
    );
    expect(
      (screen.getByLabelText("API address") as HTMLInputElement).value
    ).toBe("https://other.example.test");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    openConnection();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      (screen.getByLabelText("API address") as HTMLInputElement).value
    ).toBe(state.api_url);
    expect((screen.getByLabelText("API key") as HTMLInputElement).value).toBe(
      ""
    );
    expect(mocks.save).toHaveBeenCalledTimes(1);
  });
});

describe("unbound Alyra forwards", () => {
  it("binds a forward to the selected node and active entry", async () => {
    render(
      <AlyraUnboundForwards
        loading={false}
        refresh={vi.fn().mockResolvedValue(undefined)}
        state={state}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Bind node" }));
    await waitFor(() =>
      expect(mocks.bind).toHaveBeenCalledWith({
        forward_id: "l4s-1",
        node_id: "node-1",
        session_id: "session-1",
      })
    );
  });

  it("deletes unbound forwards and hides services already bound to a node", async () => {
    const refresh = vi.fn().mockResolvedValue(undefined);
    render(
      <AlyraUnboundForwards loading={false} refresh={refresh} state={state} />
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm forward deletion" })
    );
    await waitFor(() =>
      expect(mocks.deleteForward).toHaveBeenCalledWith({
        forward_id: "l4s-1",
      })
    );
    expect(refresh).toHaveBeenCalled();

    state.bindings = [
      {
        api_url: state.api_url,
        forward_id: "l4s-1",
        node_id: "node-1",
        session_id: "session-1",
        target_port_manual: false,
      },
    ];
    cleanup();
    render(
      <AlyraUnboundForwards loading={false} refresh={vi.fn()} state={state} />
    );
    expect(screen.queryByRole("button", { name: "Bind node" })).toBeNull();
    expect(screen.getByText("No unbound Alyra forwards found.")).toBeTruthy();
  });
});

function CreateForward({ port }: { port: number }) {
  const [value, setValue] = useState<AlyraNodeOptions>();
  return (
    <AlyraFields
      onChange={setValue}
      targetHost="target.example.test"
      targetPort={port}
      value={value}
    />
  );
}

it("suggests existing team groups when creating a forward with a team API key", async () => {
  const forward = { ...state.forwards[0]!, team_id: "team-1" };
  state.forwards = [
    forward,
    { ...forward, id: "l4s-2", group_name: " 上海电信 " },
    { ...forward, id: "l4s-3", group_name: "上海电信" },
  ];
  render(<CreateForward port={443} />);
  fireEvent.click(screen.getByRole("switch"));
  const group = screen.getByRole<HTMLInputElement>("combobox", {
    name: "Forward group",
  });
  fireEvent.change(group, { target: { value: "上海" } });
  fireEvent.keyDown(group, { key: "ArrowDown" });
  await screen.findByRole("option", { name: "上海电信" });
  fireEvent.keyDown(group, { key: "Enter" });
  expect(group.value).toBe("上海电信");
});

it("tracks protocol ports until a manual override, and resets the override for a new forward", () => {
  const { rerender } = render(<CreateForward port={443} />);
  const toggle = screen.getByRole("switch");
  fireEvent.click(toggle);
  const target = screen.getByLabelText("Target port") as HTMLInputElement;
  rerender(<CreateForward port={8443} />);
  expect(target.value).toBe("8443");
  expect(target.disabled).toBe(true);
  fireEvent.click(
    screen.getByRole("switch", { name: "Set target port manually" })
  );
  expect(target.disabled).toBe(false);
  fireEvent.change(target, { target: { value: "9443" } });
  rerender(<CreateForward port={9443} />);
  rerender(<CreateForward port={443} />);
  expect(target.value).toBe("9443");
  fireEvent.click(toggle);
  fireEvent.click(toggle);
  expect((screen.getByLabelText("Target port") as HTMLInputElement).value).toBe(
    "443"
  );
});

const binding = {
  node_id: "2",
  api_url: "https://alyra.example.com",
  forward_id: "l4s-1",
  session_id: "session-1",
  target_port_manual: true,
};
function Settings({ bound }: { bound: boolean }) {
  const [value, setValue] = useState<NodeFormValues["alyra_binding"]>();
  return (
    <AlyraNodeSettings
      disabled={false}
      entry={{
        address: "old.example.com",
        port: 443,
        binding: bound ? binding : undefined,
      }}
      invalid={false}
      isError={false}
      nodeID="2"
      onChange={setValue}
      protocolPort={8443}
      value={value}
    />
  );
}

function forwardingSwitch() {
  return screen.getByRole<HTMLInputElement>("switch", {
    name: "Enable Alyra L4 forwarding",
  });
}

describe("per-node forwarding settings", () => {
  it("hides the Alyra section until the connection is configured", () => {
    mocks.useQuery.mockImplementation(({ queryKey }) => ({
      data:
        queryKey[1] === "config" ? { api_url: "", has_api_key: false } : state,
      isError: false,
      isLoading: false,
      refetch: vi.fn(),
    }));
    render(<Settings bound={false} />);
    expect(screen.queryByRole("region")).toBeNull();
    expect(screen.queryByRole("switch")).toBeNull();
  });

  it("discards unbound forwarding drafts when switched off and starts fresh on re-enable", () => {
    render(<Settings bound={false} />);
    const toggle = forwardingSwitch();
    expect(toggle.checked).toBe(false);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Refresh forwards" })
    ).toBeNull();

    fireEvent.click(toggle);
    const picker = () =>
      screen.getByRole<HTMLSelectElement>("combobox", {
        name: "Choose an available forward",
      });
    fireEvent.change(picker(), { target: { value: "l4s-1" } });
    expect(screen.getByLabelText("Target port")).toBeTruthy();
    fireEvent.click(toggle);
    expect(screen.queryByRole("status")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Refresh forwards" })
    ).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByLabelText("Target port")).toBeNull();

    fireEvent.click(toggle);
    expect(picker().value).toBe("");
    fireEvent.change(
      screen.getByRole("combobox", { name: "Alyra forwarding" }),
      { target: { value: "create" } }
    );
    expect(screen.getByLabelText("Target address")).toBeTruthy();
    fireEvent.click(toggle);
    expect(screen.queryByLabelText("Target address")).toBeNull();
    fireEvent.click(toggle);
    expect(picker().value).toBe("");
  });

  it("restores the saved binding if forwarding is switched back on before saving", () => {
    state.forwards[0]!.group_name = "Games";
    render(<Settings bound />);
    expect(forwardingSwitch().checked).toBe(true);
    const group = screen.getByRole("combobox", {
      name: "Forward group",
    }) as HTMLInputElement;
    const target = screen.getByLabelText("Target port") as HTMLInputElement;
    expect(group.value).toBe("Games");
    expect(target.value).toBe("443");
    expect(
      screen.getByRole("button", { name: "Refresh forwards" })
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Unbind" })).toBeNull();
    expect(screen.queryByRole("button", { name: /undo/i })).toBeNull();
    expect(screen.getByText("entry.example.com:2345")).toBeTruthy();
    fireEvent.change(group, { target: { value: "Custom" } });
    fireEvent.click(
      screen.getByRole("switch", { name: "Set target port manually" })
    );
    expect(target.value).toBe("8443");
    expect(group.value).toBe("Custom");
    expect(screen.queryByRole("button", { name: /undo/i })).toBeNull();
    fireEvent.click(forwardingSwitch());
    expect(forwardingSwitch().checked).toBe(false);
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Refresh forwards" })
    ).toBeNull();
    expect(screen.getByRole("status").textContent).toContain(
      "without deleting the forward"
    );
    fireEvent.click(forwardingSwitch());
    expect(screen.queryByRole("status")).toBeNull();
    expect(
      screen.getByRole<HTMLInputElement>("combobox", { name: "Forward group" })
        .value
    ).toBe("Games");
    expect(screen.getByLabelText<HTMLInputElement>("Target port").value).toBe(
      "443"
    );
    expect(mocks.unbind).not.toHaveBeenCalled();
  });

  it("shows Alyra loading inside the forward select instead of leaving it empty", () => {
    mocks.useQuery.mockImplementation(({ queryKey }) => ({
      data:
        queryKey[1] === "config"
          ? { api_url: state.api_url, has_api_key: true }
          : undefined,
      isError: false,
      isFetching: queryKey[1] === "state",
      isLoading: queryKey[1] === "state",
      refetch: vi.fn(),
    }));
    render(<Settings bound={false} />);
    fireEvent.click(forwardingSwitch());
    const forwards = screen.getByRole("combobox", {
      name: "Choose an available forward",
    });
    expect(forwards.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(forwards);
    expect(screen.getByText("Loading L4 forwards…")).toBeTruthy();
  });

  it("shows Alyra loading inside chain and entry group selects", () => {
    mocks.useQuery.mockImplementation(({ queryKey }) => ({
      data:
        queryKey[1] === "config"
          ? { api_url: state.api_url, has_api_key: true }
          : undefined,
      isError: false,
      isFetching: queryKey[1] === "state",
      isLoading: queryKey[1] === "state",
      refetch: vi.fn(),
    }));
    render(<CreateForward port={8443} />);
    fireEvent.click(screen.getByRole("switch"));
    const chain = screen.getByRole("combobox", {
      name: "Choose an L4 chain",
    });
    expect(chain.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(chain);
    expect(screen.getByText("Loading L4 chains…")).toBeTruthy();
    expect(
      screen
        .getByRole("combobox", { name: "Choose an entry group" })
        .getAttribute("aria-busy")
    ).toBe("true");
  });

  it("lets an existing unbound node create a forward or return to the existing picker", () => {
    render(<Settings bound={false} />);
    fireEvent.click(forwardingSwitch());
    fireEvent.change(
      screen.getByRole("combobox", { name: "Alyra forwarding" }),
      {
        target: { value: "create" },
      }
    );
    expect(screen.getByLabelText("Target address")).toBeTruthy();
    expect(
      (screen.getByLabelText("Target port") as HTMLInputElement).value
    ).toBe("8443");
    expect(
      screen.queryByRole("combobox", { name: "Choose an available forward" })
    ).toBeNull();
    expect(mocks.bind).not.toHaveBeenCalled();
    fireEvent.change(
      screen.getByRole("combobox", { name: "Alyra forwarding" }),
      {
        target: { value: "existing" },
      }
    );
    expect(
      screen.getByRole("combobox", { name: "Choose an available forward" })
    ).toBeTruthy();
    expect(screen.queryByLabelText("Target address")).toBeNull();
  });

  it("discards a staged selection with the switch, without a separate undo action", () => {
    render(<Settings bound={false} />);
    fireEvent.click(forwardingSwitch());
    const picker = screen.getByRole("combobox", {
      name: "Choose an available forward",
    });
    fireEvent.change(picker, { target: { value: "l4s-1" } });
    expect(
      screen.getByText(
        "The selected forwarding entry will be used when you save."
      )
    ).toBeTruthy();
    expect(mocks.bind).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: /undo/i })).toBeNull();
    fireEvent.click(forwardingSwitch());
    expect(forwardingSwitch().checked).toBe(false);
    expect(screen.queryByRole("combobox")).toBeNull();
  });

  it("retains local binding details and stages an unbind when the remote is unavailable", () => {
    state.error = "Remote unavailable";
    state.forwards = [];
    render(<Settings bound />);
    expect(screen.getByRole("alert").textContent).toBe("Remote unavailable");
    expect(screen.getByText("session-1")).toBeTruthy();
    fireEvent.click(forwardingSwitch());
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("status").textContent).toContain(
      "without deleting the forward"
    );
    expect(mocks.unbind).not.toHaveBeenCalled();
  });
});
