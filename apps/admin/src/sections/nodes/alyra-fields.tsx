"use client";

import { Spinner } from "@workspace/ui/components/spinner";
import { Combobox } from "@workspace/ui/composed/combobox";
import type { AlyraNodeOptions } from "@workspace/ui/services/admin/alyra";
import { useId } from "react";
import { useTranslation } from "react-i18next";
import AlyraCreateFields from "./alyra-create-fields";
import AlyraForwardHeader from "./alyra-forward-header";
import ForwardPicker from "./alyra-forward-picker";
import { useForwardOptions } from "./alyra-queries";

export default function AlyraFields({
  disabled,
  value,
  onChange,
  targetHost,
  targetPort,
}: {
  disabled?: boolean;
  value?: AlyraNodeOptions;
  onChange: (value?: AlyraNodeOptions) => void;
  targetHost: string;
  targetPort: number;
}) {
  const { t } = useTranslation("nodes");
  const id = useId();
  const mode = value?.create ? "create" : value ? "existing" : "none";
  const { config, state } = useForwardOptions(Boolean(value));
  const ready =
    config.data?.has_api_key &&
    ((state.data && !state.data.error) || state.isFetching);
  const newForward = (): AlyraNodeOptions => ({
    create: {
      chain_id: "",
      entry_group_id: "",
      protocol: "tcp_udp",
      target_host: targetHost,
      target_port: targetPort,
      requested_port: 0,
    },
  });
  const create = value?.create;
  const setCreate = (
    patch: Partial<NonNullable<AlyraNodeOptions["create"]>>
  ) => {
    if (create) onChange({ create: { ...create, ...patch } });
  };
  return (
    <div className="space-y-3">
      <AlyraForwardHeader
        checked={Boolean(value)}
        disabled={disabled}
        label={t(
          "alyra.createSwitch",
          "Sync forwarding when creating this node"
        )}
        labelID={id}
        onCheckedChange={(checked) =>
          onChange(checked ? newForward() : undefined)
        }
        onRefresh={config.data?.has_api_key ? state.refetch : undefined}
        refreshing={state.isFetching}
      />
      {value && (
        <Combobox
          onChange={(next) =>
            onChange(
              next === "existing"
                ? { forward_id: "", session_id: "" }
                : newForward()
            )
          }
          options={[
            {
              value: "create",
              label: t("alyra.createForward", "Create a new forward"),
            },
            {
              value: "existing",
              label: t("alyra.existing", "Use an existing forward"),
            },
          ]}
          placeholder={t("alyra.createMode", "Alyra forwarding")}
          value={mode}
        />
      )}
      {mode !== "none" && (
        <>
          <p className="text-muted text-sm">
            {t(
              "alyra.createHint",
              "The node will use the entry address and port from Alyra."
            )}
          </p>
          {!(config.isLoading || config.data?.has_api_key) && (
            <p className="text-sm text-warning">
              {t(
                "alyra.configureFirst",
                "Configure the Alyra connection at the top of Node Management first."
              )}
            </p>
          )}
          {(config.isError || state.isError || state.data?.error) && (
            <p className="text-danger text-sm" role="alert">
              {state.data?.error ||
                t("alyra.failed", "The operation failed. Please retry.")}
            </p>
          )}
          {config.isLoading && (
            <Spinner aria-label={t("alyra.loading", "Loading Alyra…")} />
          )}
        </>
      )}
      {mode === "existing" && ready && (
        <ForwardPicker
          disabled={disabled}
          loading={state.isFetching}
          onChange={onChange}
          protocolPort={targetPort}
          state={state.data}
          value={{
            ...value,
            forward_id: value?.forward_id || "",
            session_id: value?.session_id || "",
          }}
        />
      )}
      {create && ready && (
        <AlyraCreateFields
          disabled={disabled}
          loading={state.isFetching}
          onChange={setCreate}
          state={state.data}
          targetHost={targetHost}
          targetPort={targetPort}
          value={create}
        />
      )}
    </div>
  );
}
