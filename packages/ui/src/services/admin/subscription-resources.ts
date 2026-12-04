import request from "@workspace/ui/lib/request";

export type SubscribeRuleSet = {
  id: string;
  name: string;
  description?: string;
  type: string;
  url: string;
  rules?: string[];
  config?: Record<string, unknown>;
  behavior?: string;
  format?: string;
  interval: number;
  enabled: boolean;
  created_at: number;
  updated_at: number;
};

export type SubscribeProxyGroup = {
  id: string;
  name: string;
  description?: string;
  type: string;
  config: Record<string, unknown>;
  rule_set_ids?: number[];
  parent_id?: string;
  sort: number;
  preference: string;
  builtin_key?: string;
  enabled: boolean;
  created_at: number;
  updated_at: number;
};

export type SubscribeRoute = {
  id: string;
  name: string;
  description?: string;
  type: string;
  config: Record<string, unknown>;
  enabled: boolean;
  created_at: number;
  updated_at: number;
};

type ListResponse<T> = { data?: { total?: number; list?: T[] } };
const prefix = () => process.env.NEXT_PUBLIC_API_PREFIX || "";

export async function getSubscribeRuleSetList(params: {
  page: number;
  size: number;
}): Promise<ListResponse<SubscribeRuleSet>> {
  return request(`${prefix()}/v1/admin/subscribe/rule-set/list`, {
    method: "GET",
    params,
  });
}
export async function createSubscribeRuleSet(
  body: Omit<SubscribeRuleSet, "id" | "type" | "created_at" | "updated_at"> & {
    type?: string;
  }
) {
  return request(`${prefix()}/v1/admin/subscribe/rule-set`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}
export async function updateSubscribeRuleSet(
  body: Omit<SubscribeRuleSet, "created_at" | "updated_at">
) {
  return request(`${prefix()}/v1/admin/subscribe/rule-set`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}
export async function deleteSubscribeRuleSet(id: string) {
  return request(`${prefix()}/v1/admin/subscribe/rule-set`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    data: { id },
  });
}

export async function getSubscribeProxyGroupList(params: {
  page: number;
  size: number;
}): Promise<ListResponse<SubscribeProxyGroup>> {
  return request(`${prefix()}/v1/admin/subscribe/proxy-group/list`, {
    method: "GET",
    params,
  });
}
export async function sortSubscribeProxyGroups(
  ids: string[],
  parent_id?: string
) {
  return request(`${prefix()}/v1/admin/subscribe/proxy-group/sort`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    data: { ids, parent_id },
  });
}

export async function createSubscribeProxyGroup(
  body: Omit<SubscribeProxyGroup, "id" | "sort" | "created_at" | "updated_at">
) {
  return request(`${prefix()}/v1/admin/subscribe/proxy-group`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}
export async function updateSubscribeProxyGroup(
  body: Omit<SubscribeProxyGroup, "created_at" | "updated_at">
) {
  return request(`${prefix()}/v1/admin/subscribe/proxy-group`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}
export async function deleteSubscribeProxyGroup(id: string) {
  return request(`${prefix()}/v1/admin/subscribe/proxy-group`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    data: { id },
  });
}

export async function getSubscribeRouteList(params: {
  page: number;
  size: number;
}): Promise<ListResponse<SubscribeRoute>> {
  return request(`${prefix()}/v1/admin/subscribe/route/list`, {
    method: "GET",
    params,
  });
}
export async function createSubscribeRoute(
  body: Omit<SubscribeRoute, "id" | "created_at" | "updated_at">
) {
  return request(`${prefix()}/v1/admin/subscribe/route`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}
export async function updateSubscribeRoute(
  body: Omit<SubscribeRoute, "created_at" | "updated_at">
) {
  return request(`${prefix()}/v1/admin/subscribe/route`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    data: body,
  });
}
export async function deleteSubscribeRoute(id: string) {
  return request(`${prefix()}/v1/admin/subscribe/route`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    data: { id },
  });
}
