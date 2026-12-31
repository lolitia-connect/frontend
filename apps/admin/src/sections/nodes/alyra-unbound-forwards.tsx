import { toast } from "@heroui/react";
import { Button } from "@workspace/ui/components/button";
import { Spinner } from "@workspace/ui/components/spinner";
import { Combobox } from "@workspace/ui/composed/combobox";
import { ConfirmButton } from "@workspace/ui/composed/confirm-button";
import { useQueryClient } from "@workspace/ui/hooks/query";
import {
  type AlyraForward,
  type AlyraState,
  bindAlyra,
  deleteAlyraForward,
} from "@workspace/ui/services/admin/alyra";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNodeStore } from "@/stores/node";
import { activeSessions, alyraStateKey, bindingKey } from "./alyra-queries";
import AlyraVerification from "./alyra-verification";

type Draft = { nodeID: string; sessionID: string; verify_svc_id?: boolean };

function sessionsFor(forward: AlyraForward) {
  return activeSessions(forward).filter(
    (session) =>
      !forward.entry_group_id || session.group_id === forward.entry_group_id
  );
}

export default function AlyraUnboundForwards({
  loading,
  state,
  refresh,
}: {
  loading: boolean;
  state?: AlyraState;
  refresh: () => Promise<unknown>;
}) {
  const { t } = useTranslation("nodes");
  const queryClient = useQueryClient();
  const nodes = useNodeStore((store) => store.nodes);
  const fetchNodes = useNodeStore((store) => store.fetchNodes);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [busy, setBusy] = useState<string>();

  if (!state && loading) {
    return (
      <div
        className="flex items-center gap-2 py-3 text-muted text-sm"
        role="status"
      >
        <Spinner aria-hidden="true" />
        {t("alyra.loadingForwards", "Loading L4 forwards…")}
      </div>
    );
  }
  if (!state) return null;

  const boundNodeIDs = new Set(
    state.bindings.map((binding) => binding.node_id)
  );
  const availableNodes = nodes.filter(
    (node) => !boundNodeIDs.has(String(node.id))
  );
  const forwards = state.forwards.filter(
    (forward) =>
      !state.bindings.some(
        (binding) =>
          binding.api_url === state.api_url && binding.forward_id === forward.id
      )
  );

  async function refreshAfterChange() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: alyraStateKey }),
      refresh(),
      fetchNodes(),
    ]);
  }

  async function handleBind(forward: AlyraForward, draft: Draft) {
    if (!(draft.nodeID && draft.sessionID)) return;
    const key = `bind:${forward.id}`;
    setBusy(key);
    try {
      await bindAlyra({
        forward_id: forward.id,
        node_id: draft.nodeID,
        session_id: draft.sessionID,
        ...(draft.verify_svc_id !== undefined && {
          verify_svc_id: draft.verify_svc_id,
        }),
      });
      await queryClient.invalidateQueries({
        queryKey: bindingKey(draft.nodeID),
      });
      toast.success(
        t("alyra.bindForwardSuccess", "Alyra forward bound to node")
      );
      await refreshAfterChange();
    } catch (failure) {
      toast.danger(
        failure instanceof Error
          ? failure.message
          : t(
              "alyra.bindForwardFailed",
              "The forward could not be updated. Please retry."
            )
      );
    } finally {
      setBusy(undefined);
    }
  }

  async function handleDelete(forward: AlyraForward) {
    const key = `delete:${forward.id}`;
    setBusy(key);
    try {
      await deleteAlyraForward({ forward_id: forward.id });
      toast.success(t("alyra.deleteForwardSuccess", "Alyra forward deleted"));
      await refreshAfterChange();
    } finally {
      setBusy(undefined);
    }
  }

  return (
    <section
      aria-labelledby="alyra-unbound-forwards-title"
      className="space-y-2 border-border border-t pt-4"
    >
      <h3 className="font-medium" id="alyra-unbound-forwards-title">
        {t("alyra.unboundForwards", "Unbound Alyra forwards")}
      </h3>
      {loading && (
        <div
          className="flex items-center gap-2 text-muted text-sm"
          role="status"
        >
          <Spinner aria-hidden="true" />
          {t("alyra.loadingForwards", "Loading L4 forwards…")}
        </div>
      )}
      {!(loading || forwards.length) && (
        <p className="text-muted text-sm">
          {t("alyra.unboundForwardsEmpty", "No unbound Alyra forwards found.")}
        </p>
      )}
      {forwards.length > 0 && (
        <ul className="divide-y rounded-md border">
          {forwards.map((forward) => {
            const sessions = sessionsFor(forward);
            const draft = drafts[forward.id] ?? {
              nodeID: String(availableNodes[0]?.id ?? ""),
              sessionID: sessions[0]?.id ?? "",
            };
            const node = availableNodes.find(
              (item) => String(item.id) === draft.nodeID
            );
            const hasListener = Boolean(
              node &&
                node.node_type !== "front" &&
                node.server_id &&
                node.protocol &&
                node.protocol_id
            );
            const bindBusy = busy === `bind:${forward.id}`;
            const deleteBusy = busy === `delete:${forward.id}`;
            return (
              <li className="space-y-3 p-3" key={forward.id}>
                <div className="min-w-0 text-sm">
                  <p className="truncate font-medium">
                    {forward.name || forward.id}
                  </p>
                  <p className="break-all text-muted text-xs">
                    {forward.target_host}:{forward.target_port} ·{" "}
                    {forward.protocol?.toUpperCase() || "L4"}
                    {forward.group_name ? ` · ${forward.group_name}` : ""}
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] sm:items-end">
                  <Combobox
                    aria-label={t(
                      "alyra.bindNodeSelect",
                      "Choose a node to bind"
                    )}
                    onChange={(nodeID) =>
                      setDrafts((current) => ({
                        ...current,
                        [forward.id]: { sessionID: draft.sessionID, nodeID },
                      }))
                    }
                    options={availableNodes.map((node) => ({
                      value: String(node.id),
                      label: node.name || String(node.id),
                    }))}
                    placeholder={t(
                      "alyra.bindNodeSelect",
                      "Choose a node to bind"
                    )}
                    value={draft.nodeID}
                  />
                  <Combobox
                    aria-label={t(
                      "alyra.chooseEntry",
                      "Choose an active entry"
                    )}
                    onChange={(sessionID) =>
                      setDrafts((current) => ({
                        ...current,
                        [forward.id]: { ...draft, sessionID },
                      }))
                    }
                    options={sessions.map((session) => ({
                      value: session.id,
                      label: `${session.address}:${session.port}`,
                    }))}
                    placeholder={t(
                      "alyra.chooseEntry",
                      "Choose an active entry"
                    )}
                    value={draft.sessionID}
                  />
                  <Button
                    disabled={
                      bindBusy ||
                      deleteBusy ||
                      !node ||
                      !sessions.some(
                        (session) => session.id === draft.sessionID
                      ) ||
                      (draft.verify_svc_id &&
                        !(hasListener && forward.proxy_protocol_supported))
                    }
                    loading={bindBusy}
                    onClick={() => handleBind(forward, draft)}
                    type="button"
                  >
                    {t("alyra.bindNode", "Bind node")}
                  </Button>
                  <ConfirmButton
                    cancelText={t("cancel", "Cancel")}
                    confirmText={t("confirm", "Confirm")}
                    description={t(
                      "alyra.deleteForwardDescription",
                      "This permanently deletes the remote forward and cannot be undone."
                    )}
                    onConfirm={() => handleDelete(forward)}
                    title={t(
                      "alyra.deleteForwardTitle",
                      "Delete this Alyra forward?"
                    )}
                    trigger={
                      <Button
                        disabled={bindBusy || deleteBusy}
                        type="button"
                        variant="destructive"
                      >
                        {t("alyra.deleteForward", "Delete forward")}
                      </Button>
                    }
                  />
                </div>
                {node && sessions.length > 0 && (
                  <AlyraVerification
                    changed={draft.verify_svc_id !== undefined}
                    checked={draft.verify_svc_id ?? false}
                    disabled={loading || bindBusy || deleteBusy}
                    forward={forward}
                    hasListener={hasListener}
                    onChange={(verify_svc_id) =>
                      setDrafts((current) => ({
                        ...current,
                        [forward.id]: { ...draft, verify_svc_id },
                      }))
                    }
                  />
                )}
                {!sessions.length && (
                  <p className="text-muted text-xs">
                    {t(
                      "alyra.bindForwardUnavailable",
                      "No active entry is available for this forward."
                    )}
                  </p>
                )}
                {!availableNodes.length && (
                  <p className="text-muted text-xs">
                    {t(
                      "alyra.bindForwardNoNodes",
                      "No unbound nodes are available."
                    )}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
