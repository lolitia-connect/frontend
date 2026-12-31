import { Label } from "@workspace/ui/components/label";
import { Combobox } from "@workspace/ui/composed/combobox";
import { EnhancedInput } from "@workspace/ui/composed/enhanced-input";
import type {
  AlyraState,
  CreateAlyraForward,
} from "@workspace/ui/services/admin/alyra";
import { useEffect, useId } from "react";
import { useTranslation } from "react-i18next";
import AlyraForwardFields from "./alyra-forward-fields";

export default function AlyraCreateFields({
  disabled,
  value,
  state,
  loading = false,
  targetHost,
  targetPort,
  onChange,
}: {
  disabled?: boolean;
  value: CreateAlyraForward;
  state?: AlyraState;
  loading?: boolean;
  targetHost: string;
  targetPort: number;
  onChange: (value: Partial<CreateAlyraForward>) => void;
}) {
  const { t } = useTranslation("nodes");
  const id = useId();

  useEffect(() => {
    const host = value.target_host || targetHost;
    const port =
      value.target_port_manual || !targetPort ? value.target_port : targetPort;
    if (host !== value.target_host || port !== value.target_port) {
      onChange({ target_host: host, target_port: port });
    }
  }, [onChange, targetHost, targetPort, value]);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label>{t("alyra.chain", "Forwarding chain")}</Label>
        <Combobox
          loading={loading}
          loadingText={t("alyra.loadingChains", "Loading L4 chains…")}
          onChange={(chain_id) => onChange({ chain_id })}
          options={(state?.chains ?? []).map((chain) => ({
            value: chain.id,
            label: chain.name,
          }))}
          placeholder={t("alyra.chooseChain", "Choose an L4 chain")}
          value={value.chain_id}
        />
      </div>
      <div className="space-y-1">
        <Label>{t("alyra.group", "Entry group")}</Label>
        <Combobox
          loading={loading}
          loadingText={t("alyra.loadingGroups", "Loading entry groups…")}
          onChange={(entry_group_id) => onChange({ entry_group_id })}
          options={(state?.groups ?? []).map((group) => ({
            value: group.id,
            label: `${group.name} (${group.port_start}–${group.port_end})`,
          }))}
          placeholder={t("alyra.chooseGroup", "Choose an entry group")}
          value={value.entry_group_id}
        />
      </div>
      <div className="space-y-1">
        <Label>{t("alyra.transport", "Transport protocol")}</Label>
        <Combobox
          onChange={(protocol) =>
            onChange({ protocol: protocol as CreateAlyraForward["protocol"] })
          }
          options={[
            { value: "tcp", label: "TCP" },
            { value: "udp", label: "UDP" },
            { value: "tcp_udp", label: "TCP + UDP" },
          ]}
          placeholder={t("alyra.transport", "Transport protocol")}
          value={value.protocol}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`${id}-requested-port`}>
          {t("alyra.requestedPort", "Entry port (0 = automatic)")}
        </Label>
        <EnhancedInput
          id={`${id}-requested-port`}
          max={65_535}
          min={0}
          onValueChange={(port) => onChange({ requested_port: Number(port) })}
          type="number"
          value={value.requested_port}
        />
      </div>
      <div className="space-y-1 sm:col-span-2">
        <Label htmlFor={`${id}-target-host`}>
          {t("alyra.targetHost", "Target address")}
        </Label>
        <EnhancedInput
          id={`${id}-target-host`}
          onValueChange={(host) => onChange({ target_host: String(host) })}
          value={value.target_host}
        />
      </div>
      <AlyraForwardFields
        disabled={disabled}
        forwards={state?.forwards ?? []}
        loading={loading}
        onChange={onChange}
        protocolPort={targetPort}
        value={value}
      />
    </div>
  );
}
