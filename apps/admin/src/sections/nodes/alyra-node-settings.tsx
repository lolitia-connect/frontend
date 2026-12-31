import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { Spinner } from "@workspace/ui/components/spinner";
import { Combobox } from "@workspace/ui/composed/combobox";
import { useQueryClient } from "@workspace/ui/hooks/query";
import {
  type AlyraNodeEntry,
  type CreateAlyraForward,
  syncAlyra,
} from "@workspace/ui/services/admin/alyra";
import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import AlyraCreateFields from "./alyra-create-fields";
import AlyraForwardHeader from "./alyra-forward-header";
import ForwardPicker from "./alyra-forward-picker";
import { activeSessions, bindingKey, useForwardOptions } from "./alyra-queries";
import type { NodeFormValues } from "./node-form";

type BindingDraft = NodeFormValues["alyra_binding"];
const emptyChoice = { forward_id: "", session_id: "" };
const emptyBinding = { action: "bind", ...emptyChoice } as const;

export default function AlyraNodeSettings({
  nodeID,
  entry,
  isError,
  disabled,
  invalid,
  targetHost,
  protocolPort,
  onChange,
  value,
}: {
  nodeID: string;
  entry?: AlyraNodeEntry;
  isError: boolean;
  disabled: boolean;
  invalid: boolean;
  targetHost?: string;
  protocolPort: number;
  onChange: (value: BindingDraft) => void;
  value: BindingDraft;
}) {
  const { t } = useTranslation("nodes");
  const id = useId();
  const client = useQueryClient();
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const binding = entry?.binding;
  const enabled = Boolean(binding || value) && value?.action !== "unbind";
  const { config, state } = useForwardOptions(
    Boolean(entry) && !isError,
    enabled
  );
  const sameAPI = binding?.api_url === state.data?.api_url;
  const forward = sameAPI
    ? state.data?.forwards.find((f) => f.id === binding?.forward_id)
    : undefined;
  const session =
    forward &&
    activeSessions(forward).find((s) => s.id === binding?.session_id);
  const unavailable = binding && state.data && !session;
  const verify = binding?.verify_svc_id ?? false;
  const drift =
    forward &&
    ((forward.proxy_protocol_v2 !== undefined &&
      forward.proxy_protocol_v2 !== verify) ||
      (forward.include_svc_id !== undefined &&
        forward.include_svc_id !== verify));
  if (!(binding || config.isError || config.data?.has_api_key)) {
    return null;
  }

  async function refresh() {
    await Promise.allSettled([
      client.invalidateQueries({ queryKey: bindingKey(nodeID) }),
      state.refetch(),
    ]);
  }

  const canSync = Boolean(
    sameAPI &&
      !disabled &&
      !syncing &&
      !state.isFetching &&
      !state.data?.error &&
      (binding?.svc_id_pending ||
        (!value &&
          (!verify || (protocolPort && forward?.proxy_protocol_supported))))
  );

  async function syncVerification() {
    if (!(binding && canSync)) return;
    setSyncError("");
    setSyncing(true);
    try {
      const { data } = await syncAlyra({
        node_id: nodeID,
        ...(binding.svc_id_pending ? {} : { verify_svc_id: verify }),
      });
      const error = data.data?.errors?.[0]?.message;
      if (error || !data.data?.updated) {
        setSyncError(
          error || t("alyra.failed", "The operation failed. Please retry.")
        );
      }
    } catch (failure) {
      setSyncError(
        failure instanceof Error
          ? failure.message
          : t("alyra.failed", "The operation failed. Please retry.")
      );
    } finally {
      await refresh();
      setSyncing(false);
    }
  }

  const choice =
    value && (value.action === "bind" || value.action === "sync")
      ? value
      : binding && session && !value
        ? { forward_id: binding.forward_id, session_id: binding.session_id }
        : emptyChoice;
  const create = value?.action === "create" ? value.create : undefined;
  const newForward = (): CreateAlyraForward => ({
    chain_id: "",
    entry_group_id: "",
    protocol: "tcp_udp",
    target_host: targetHost || entry?.address || "",
    target_port: protocolPort || entry?.port || 0,
    requested_port: 0,
  });

  const setCreate = (patch: Partial<CreateAlyraForward>) =>
    onChange({
      action: "create",
      create: { ...(create ?? newForward()), ...patch },
    });

  return (
    <section
      aria-labelledby={`${id}-title`}
      className="admin-drawer-wide min-w-0 space-y-3 rounded-lg border p-4"
    >
      {entry && !isError && (binding || config.data?.has_api_key) ? (
        <AlyraForwardHeader
          checked={enabled}
          disabled={disabled || syncing}
          label={t("alyra.enableForwarding", "Enable Alyra L4 forwarding")}
          labelID={`${id}-title`}
          onCheckedChange={(checked) => {
            if (binding) {
              onChange(checked ? undefined : { action: "unbind" });
            } else {
              onChange(checked ? emptyBinding : undefined);
            }
          }}
          onRefresh={
            config.data?.has_api_key
              ? () => {
                  setSyncError("");
                  return refresh();
                }
              : undefined
          }
          refreshing={state.isFetching}
        />
      ) : (
        <h3 className="font-medium" id={`${id}-title`}>
          {t("alyra.editTitle", "Alyra L4 forwarding")}
        </h3>
      )}
      {isError ? (
        <p role="alert">
          {t("alyra.failed", "The operation failed. Please retry.")}
        </p>
      ) : entry ? (
        value?.action === "unbind" ? (
          <p className="text-sm text-warning" role="status">
            {t(
              "alyra.pendingUnbind",
              "Saving will unlink this node without deleting the forward in Alyra."
            )}
          </p>
        ) : binding ? (
          <dl className="grid min-w-0 grid-cols-[auto_1fr] gap-x-3 gap-y-1 break-all text-sm">
            <dt>{t("alyra.forward", "L4 forward")}</dt>
            <dd>
              {forward?.name ? `${forward.name} · ` : ""}
              {binding.forward_id}
            </dd>
            <dt>{t("alyra.session", "Session ID")}</dt>
            <dd>{binding.session_id}</dd>
            <dt>{t("alyra.verification", "Service ID verification")}</dt>
            <dd>
              {verify
                ? t("enabled_on", "Enabled")
                : t("enabled_off", "Disabled")}
            </dd>
            {session && (
              <>
                <dt>{t("alyra.entry", "Forward entry")}</dt>
                <dd>
                  {session.address}:{session.port}
                </dd>
              </>
            )}
            {forward && (
              <>
                <dt>{t("alyra.target", "Forward target")}</dt>
                <dd>
                  {forward.target_host}:{forward.target_port} ·{" "}
                  {forward.protocol.toUpperCase()}
                </dd>
              </>
            )}
          </dl>
        ) : null
      ) : (
        <Spinner aria-label={t("alyra.loading", "Loading Alyra…")} />
      )}
      {entry && !isError && enabled && (
        <>
          {binding && (binding.svc_id_pending || drift) && (
            <div className="space-y-2 rounded-md border border-warning p-3">
              <p className="text-sm text-warning" role="status">
                {binding.svc_id_pending
                  ? t(
                      "alyra.verificationPending",
                      "Verification change pending. Once ppnode and Alyra confirm the configuration, retry sync for this node."
                    )
                  : t(
                      "alyra.verificationDrift",
                      "Alyra’s sender settings differ from this node. Sync to set both PROXY v2 and service ID sending to the saved verification setting."
                    )}
              </p>
              <Button
                disabled={!canSync}
                loading={syncing}
                onClick={syncVerification}
                size="sm"
                type="button"
                variant="outline"
              >
                {t("alyra.syncVerification", "Sync this node")}
              </Button>
            </div>
          )}
          {syncError && (
            <p className="text-danger text-sm" role="alert">
              {syncError}
            </p>
          )}
          {!binding && (
            <div className="space-y-1">
              <Label>{t("alyra.createMode", "Alyra forwarding")}</Label>
              <Combobox
                onChange={(next) => {
                  if (disabled) return;
                  onChange(
                    next === "create"
                      ? { action: "create", create: newForward() }
                      : emptyBinding
                  );
                }}
                options={[
                  {
                    value: "existing",
                    label: t("alyra.existing", "Use an existing forward"),
                  },
                  {
                    value: "create",
                    label: t("alyra.createForward", "Create a new forward"),
                  },
                ]}
                placeholder={t("alyra.createMode", "Alyra forwarding")}
                value={create ? "create" : "existing"}
              />
            </div>
          )}
          {!binding && create && !state.isError && !state.data?.error && (
            <AlyraCreateFields
              disabled={disabled}
              loading={state.isFetching}
              onChange={setCreate}
              state={state.data}
              targetHost={targetHost || entry.address}
              targetPort={protocolPort}
              value={create}
            />
          )}
          {(binding || !create) &&
            config.data?.has_api_key &&
            (state.data || state.isFetching) &&
            !state.isError &&
            !state.data?.error && (
              <ForwardPicker
                binding={sameAPI ? binding : undefined}
                disabled={disabled || syncing}
                loading={state.isFetching}
                nodeID={nodeID}
                onChange={(next) => {
                  if (disabled || syncing) return;
                  if (!next.forward_id) {
                    onChange(binding ? undefined : emptyBinding);
                    return;
                  }
                  const isSaved =
                    sameAPI &&
                    next.forward_id === binding?.forward_id &&
                    next.session_id === binding?.session_id;
                  const edited =
                    next.verify_svc_id !== undefined ||
                    next.group_name !== undefined ||
                    next.target_port_manual !== undefined ||
                    next.target_port !== undefined;
                  onChange(
                    isSaved && !edited
                      ? undefined
                      : { ...next, action: isSaved ? "sync" : "bind" }
                  );
                }}
                protocolPort={protocolPort}
                state={state.data}
                value={choice}
              />
            )}
          {value && (value.action !== "bind" || value.forward_id) && (
            <p className="text-muted text-xs" role="status">
              {value.action === "create"
                ? t(
                    "alyra.pendingCreate",
                    "A new Alyra forward will be created and bound when you save."
                  )
                : value.action === "sync"
                  ? t(
                      "alyra.pendingSync",
                      "Changes to this forward will be sent to Alyra when you save."
                    )
                  : t(
                      "alyra.pendingBind",
                      "The selected forwarding entry will be used when you save."
                    )}
            </p>
          )}
          {invalid && (
            <p className="text-danger text-sm" role="alert">
              {t("alyra.required", "Complete the forwarding settings")}
            </p>
          )}
        </>
      )}
      {(config.isError ||
        (enabled && (state.isError || state.data?.error || unavailable))) && (
        <p className="text-danger text-sm" role="alert">
          {state.data?.error ||
            t(
              "alyra.unavailable",
              "This forward is unavailable on the connected service."
            )}
        </p>
      )}
    </section>
  );
}
