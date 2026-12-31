import { Label } from "@workspace/ui/components/label";
import { Combobox } from "@workspace/ui/composed/combobox";
import type {
  AlyraBinding,
  AlyraForwardChanges,
  AlyraState,
} from "@workspace/ui/services/admin/alyra";
import { useTranslation } from "react-i18next";
import AlyraForwardFields from "./alyra-forward-fields";
import { activeSessions } from "./alyra-queries";

export type EntryChoice = AlyraForwardChanges & {
  forward_id: string;
  session_id: string;
};

export default function ForwardPicker({
  state,
  value,
  onChange,
  nodeID,
  binding,
  disabled,
  loading = false,
  protocolPort,
}: {
  binding?: AlyraBinding;
  disabled?: boolean;
  loading?: boolean;
  protocolPort: number;
  state?: AlyraState;
  value: EntryChoice;
  onChange: (value: EntryChoice) => void;
  nodeID?: string;
}) {
  const { t } = useTranslation("nodes");
  const available =
    state?.forwards.filter(
      (forward) =>
        activeSessions(forward).length &&
        !state.bindings.some(
          (b) =>
            b.api_url === state.api_url &&
            b.forward_id === forward.id &&
            b.node_id !== nodeID
        )
    ) ?? [];
  const selected = available.find((f) => f.id === value.forward_id);
  const sessions = selected
    ? activeSessions(selected).filter(
        (session) =>
          !selected.entry_group_id ||
          session.group_id === selected.entry_group_id
      )
    : [];
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="space-y-1">
        <Label>{t("alyra.forward", "L4 forward")}</Label>
        <Combobox
          loading={loading}
          loadingText={t("alyra.loadingForwards", "Loading L4 forwards…")}
          onChange={(id) => {
            const f = available.find((item) => item.id === id);
            onChange({
              forward_id: id,
              session_id: f ? activeSessions(f)[0]?.id || "" : "",
              ...(binding?.verify_svc_id &&
                id !== binding.forward_id && { verify_svc_id: true }),
            });
          }}
          options={available.map((f) => ({
            value: f.id,
            label: `${f.name || f.id} · ${f.target_host}:${f.target_port}`,
          }))}
          placeholder={t("alyra.chooseForward", "Choose an available forward")}
          value={value.forward_id}
        />
      </div>
      <div className="space-y-1">
        <Label>{t("alyra.entry", "Forward entry")}</Label>
        <Combobox
          loading={loading}
          loadingText={t("alyra.loadingEntries", "Loading forwarding entries…")}
          onChange={(id) => onChange({ ...value, session_id: id })}
          options={sessions.map((s) => ({
            value: s.id,
            label: `${s.address}:${s.port} (${s.id})`,
          }))}
          placeholder={t("alyra.chooseEntry", "Choose an active entry")}
          value={value.session_id}
        />
      </div>
      {state && selected && (
        <AlyraForwardFields
          disabled={disabled}
          forwards={state?.forwards ?? []}
          key={selected.id}
          loading={loading}
          manualDefault={
            binding?.forward_id === selected.id && binding.target_port_manual
          }
          onChange={(changes) => onChange({ ...value, ...changes })}
          pending={
            binding?.forward_id === selected.id && binding.svc_id_pending
          }
          protocolPort={protocolPort}
          selected={selected}
          value={value}
          verifyDefault={binding?.verify_svc_id}
        />
      )}
      {!loading && state && !state.error && !available.length && (
        <p className="text-muted text-sm sm:col-span-2">
          {t(
            "alyra.noActiveEntry",
            "No available active entry. Issue a session in Alyra first."
          )}
        </p>
      )}
    </div>
  );
}
