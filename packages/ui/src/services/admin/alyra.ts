import request from "@workspace/ui/lib/request";

export interface AlyraConfig {
  api_url: string;
  has_api_key: boolean;
}
export interface AlyraSession {
  address: string;
  group_id: string;
  id: string;
  port: number;
  status: string;
}
export interface AlyraForward {
  chain_id: string;
  chain_name: string;
  enabled: boolean;
  entry_group_id?: string;
  group_name?: string;
  id: string;
  name: string;
  paused: boolean;
  protocol: string;
  sessions: AlyraSession[];
  target_host: string;
  target_port: number;
  target_type?: string;
  team_id?: string;
}
export interface AlyraBinding {
  api_url: string;
  forward_id: string;
  node_id: string;
  session_id: string;
  target_port_manual: boolean;
}
export interface AlyraNodeEntry {
  address: string;
  binding?: AlyraBinding;
  port: number;
}
export interface AlyraState {
  api_url: string;
  bindings: AlyraBinding[];
  chains: { id: string; name: string }[];
  error?: string;
  forwards: AlyraForward[];
  groups: {
    id: string;
    name: string;
    listen_host: string;
    port_start: number;
    port_end: number;
  }[];
}
export interface CreateAlyraForward {
  chain_id: string;
  entry_group_id: string;
  group_name?: string;
  protocol: "tcp" | "udp" | "tcp_udp";
  requested_port: number;
  target_host: string;
  target_port: number;
  target_port_manual?: boolean;
}
export interface AlyraForwardChanges {
  group_name?: string;
  target_port?: number;
  target_port_manual?: boolean;
}
export interface AlyraNodeOptions extends AlyraForwardChanges {
  create?: CreateAlyraForward;
  forward_id?: string;
  session_id?: string;
}
export interface AlyraSyncResponse {
  errors: { node_id: string; message: string }[];
  updated: number;
}

export function getAlyraConfig() {
  return request<API.Response & { data?: AlyraConfig }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/alyra/config`,
    { method: "GET" }
  );
}
export function updateAlyraConfig(data: { api_url: string; api_key?: string }) {
  return request<API.Response>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/alyra/config`,
    { method: "PUT", data }
  );
}
export function getAlyraState() {
  return request<API.Response & { data?: AlyraState }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/alyra/state`,
    { method: "GET" }
  );
}
export function getAlyraBinding(nodeID: string) {
  return request<API.Response & { data: AlyraNodeEntry }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/alyra/binding`,
    { method: "GET", params: { node_id: nodeID } }
  );
}
export function bindAlyra(data: {
  node_id: string;
  forward_id: string;
  session_id: string;
}) {
  return request<API.Response>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/alyra/binding`,
    { method: "PUT", data }
  );
}
export function unbindAlyra(data: { node_id: string }) {
  return request<API.Response>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/alyra/binding`,
    { method: "DELETE", data }
  );
}
export function deleteAlyraForward(data: { forward_id: string }) {
  return request<API.Response>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/alyra/forward`,
    { method: "DELETE", data }
  );
}
export function syncAlyra(data: { node_id?: string } = {}) {
  return request<API.Response & { data?: AlyraSyncResponse }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/alyra/sync`,
    { method: "POST", data }
  );
}
