// @ts-nocheck
/* eslint-disable */
import request from "@workspace/ui/lib/request";

/** Create Server POST /v1/admin/server/create */
export async function createServer(
  body: API.CreateServerRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/create`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Delete Server POST /v1/admin/server/delete */
export async function deleteServer(
  body: API.DeleteServerRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/delete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Filter Server List GET /v1/admin/server/list */
export async function filterServerList(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.FilterServerListParams,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: API.FilterServerListResponse }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/list`,
    {
      method: "GET",
      params: {
        ...params,
      },
      ...(options || {}),
    }
  );
}

/** Get server details GET /v1/admin/server/detail */
export async function getServerDetail(id: string) {
  return request<API.ResponseSuccessBean & { data: API.Server }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/detail`,
    { method: "GET", params: { id }, skipErrorHandler: true }
  );
}

/** Create Node POST /v1/admin/server/node/create */
export async function createNode(
  body: API.CreateNodeRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/node/create`,
    {
      method: "POST",
      showValidationMessage: Boolean(body.alyra),
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Delete Node POST /v1/admin/server/node/delete */
export async function deleteNode(
  body: API.DeleteNodeRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/node/delete`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Filter Node List GET /v1/admin/server/node/list */
export async function filterNodeList(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.FilterNodeListParams,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: API.FilterNodeListResponse }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/node/list`,
    {
      method: "GET",
      params: {
        ...params,
      },
      ...(options || {}),
    }
  );
}

/** Reset node sort POST /v1/admin/server/node/sort */
export async function resetSortWithNode(
  body: API.ResetSortRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/node/sort`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Sort nodes by name POST /v1/admin/server/node/sort-by-name */
export async function sortNodeByName(options?: { [key: string]: any }) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/node/sort-by-name`,
    {
      method: "POST",
      ...(options || {}),
    }
  );
}

/** Toggle Node Status POST /v1/admin/server/node/status/toggle */
export async function toggleNodeStatus(
  body: API.ToggleNodeStatusRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${
      process.env.NEXT_PUBLIC_API_PREFIX || ""
    }/v1/admin/server/node/status/toggle`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Query all node tags GET /v1/admin/server/node/tags */
export async function queryNodeTag(options?: { [key: string]: any }) {
  return request<API.Response & { data?: API.QueryNodeTagResponse }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/node/tags`,
    {
      method: "GET",
      ...(options || {}),
    }
  );
}

/** Update Node POST /v1/admin/server/node/update */
export async function updateNode(
  body: API.UpdateNodeRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/node/update`,
    {
      method: "POST",
      showValidationMessage: Boolean(body.alyra_binding),
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Get Server Protocols GET /v1/admin/server/protocols */
export async function getServerProtocols(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.GetServerProtocolsParams,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: API.GetServerProtocolsResponse }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/protocols`,
    {
      method: "GET",
      params: {
        ...params,
      },
      ...(options || {}),
    }
  );
}

/** Get Server Node Config GET /v1/admin/server/node_config */
export async function getServerNodeConfig(
  // 叠加生成的Param类型 (非body参数swagger默认没有生成对象)
  params: API.GetServerNodeConfigParams,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: API.GetServerNodeConfigResponse }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/node_config`,
    {
      method: "GET",
      params: {
        ...params,
      },
      ...(options || {}),
    }
  );
}

/** Update Server Node Config POST /v1/admin/server/node_config/update */
export async function updateServerNodeConfig(
  body: API.UpdateServerNodeConfigRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${
      process.env.NEXT_PUBLIC_API_PREFIX || ""
    }/v1/admin/server/node_config/update`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Reset server sort POST /v1/admin/server/server/sort */
export async function resetSortWithServer(
  body: API.ResetSortRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/server/sort`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Sort servers by name POST /v1/admin/server/server/sort-by-name */
export async function sortServerByName(options?: { [key: string]: any }) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/server/sort-by-name`,
    {
      method: "POST",
      ...(options || {}),
    }
  );
}

/** Request a node binary update POST /v1/admin/server/upgrade */
export async function requestServerUpdate(
  body: API.RequestServerUpdateRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/upgrade`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}

/** Update Server POST /v1/admin/server/update */
export async function updateServer(
  body: API.UpdateServerRequest,
  options?: { [key: string]: any }
) {
  return request<API.Response & { data?: any }>(
    `${process.env.NEXT_PUBLIC_API_PREFIX || ""}/v1/admin/server/update`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      data: body,
      ...(options || {}),
    }
  );
}
