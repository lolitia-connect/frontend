import { useQuery } from "@workspace/ui/hooks/query";
import {
  type AlyraForward,
  getAlyraConfig,
  getAlyraState,
} from "@workspace/ui/services/admin/alyra";

export const alyraConfigKey = ["alyra", "config"];
export const alyraStateKey = ["alyra", "state"];
export const bindingKey = (nodeID: string) => ["alyra", "binding", nodeID];

export function useAlyraConfig(enabled: boolean) {
  return useQuery({
    queryKey: alyraConfigKey,
    dedupingInterval: 0,
    enabled,
    queryFn: async () => (await getAlyraConfig()).data.data,
  });
}

export function useForwardOptions(enabled: boolean, loadForwards = true) {
  const config = useAlyraConfig(enabled);
  const fetchState =
    enabled && loadForwards && Boolean(config.data?.has_api_key);
  const state = useQuery({
    queryKey: alyraStateKey,
    // Opening another drawer must bypass the admin app's 30-second dedupe window.
    dedupingInterval: 0,
    enabled: fetchState,
    queryFn: async () => (await getAlyraState()).data.data,
    retry: false,
  });
  const data =
    fetchState &&
    !config.isError &&
    !state.isError &&
    state.data?.api_url === config.data?.api_url
      ? state.data
      : undefined;
  return { config, state: { ...state, data } };
}

export function activeSessions(forward: AlyraForward) {
  if (!forward.enabled || forward.paused) return [];
  return forward.sessions.filter(
    (session) =>
      session.status === "active" && session.address && session.port > 0
  );
}
