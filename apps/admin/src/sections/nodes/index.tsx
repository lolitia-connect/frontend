"use client";

import { toast } from "@heroui/react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Switch } from "@workspace/ui/components/switch";
import { AsyncButton } from "@workspace/ui/composed/async-button";
import { ConfirmButton } from "@workspace/ui/composed/confirm-button";
import {
  ProTable,
  type ProTableActions,
} from "@workspace/ui/composed/pro-table/pro-table";
import { SortIdCell } from "@workspace/ui/composed/pro-table/sort-id-cell";
import {
  reorderSortableItems,
  sortSortableItems,
} from "@workspace/ui/composed/pro-table/sort-utils";
import { useQuery } from "@workspace/ui/hooks/query";
import { useIsMobile } from "@workspace/ui/hooks/use-mobile";
import {
  getGroupConfig,
  getNodeGroupList,
} from "@workspace/ui/services/admin/group";
import {
  createNode,
  deleteNode,
  filterNodeList,
  resetSortWithNode,
  sortNodeByName,
  toggleNodeStatus,
  updateNode,
} from "@workspace/ui/services/admin/server";
import { ArrowDownAZ } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ListSummary } from "@/components/list-summary";
import { useNode } from "@/stores/node";
import { useServer } from "@/stores/server";
import AlyraConnectionSheet from "./alyra-connection-sheet";
import NodeForm, { type NodeFormValues } from "./node-form";

export default function Nodes() {
  const { t } = useTranslation("nodes");
  const isMobile = useIsMobile();
  const ref = useRef<ProTableActions>(null);
  const [loading, setLoading] = useState(false);
  const [editing, setEditing] = useState<API.Node | null>(null);

  // Use our zustand store for server data
  const { getServerName, getServerAddress, getProtocolPort, fetchServers } =
    useServer();
  const { fetchNodes, fetchTags } = useNode();

  // Fetch node groups for display
  const { data: nodeGroupsData } = useQuery({
    queryKey: ["nodeGroups"],
    queryFn: async () => {
      const { data } = await getNodeGroupList({ page: 1, size: 1000 });
      return data.data?.list || [];
    },
  });

  // Fetch group config to check if group feature is enabled
  const { data: groupConfigData } = useQuery({
    queryKey: ["groupConfig"],
    queryFn: async () => {
      const { data } = await getGroupConfig();
      return data.data;
    },
  });

  const isGroupEnabled = groupConfigData?.enabled;

  const buildNodePayload = (values: NodeFormValues, row?: API.Node) => {
    const isFrontNode = values.node_type === "front";
    const payload: Record<string, any> = {
      ...(row || {}),
      name: values.name,
      sort: values.sort,
      address: values.address,
      port: Number(values.port),
      tags: values.tags || [],
      node_type: values.node_type,
      is_hidden: values.is_hidden ?? false,
      node_group_ids: values.node_group_ids || [],
      ...(row && values.alyra_binding
        ? { alyra_binding: values.alyra_binding }
        : {}),
      ...(!row && values.alyra ? { alyra: values.alyra } : {}),
    };

    if (isFrontNode) {
      payload.server_id = undefined;
      payload.protocol = undefined;
      payload.protocol_id = undefined;
      return payload;
    }

    payload.server_id = values.server_id;
    payload.protocol = values.protocol;
    payload.protocol_id = values.protocol_id;
    return payload;
  };

  // Dynamic columns based on group feature status
  const columns = useMemo(() => {
    const baseColumns = [
      {
        id: "enabled",
        header: t("enabled", "Enabled"),
        cell: ({ row }: { row: any }) => (
          <Switch
            checked={row.original.enabled}
            onCheckedChange={async (v) => {
              await toggleNodeStatus({ id: row.original.id, enable: v });
              toast.success(
                v ? t("enabled_on", "Enabled") : t("enabled_off", "Disabled")
              );
              ref.current?.refresh();
              fetchNodes();
              fetchTags();
              fetchServers();
            }}
          />
        ),
      },
      {
        id: "sort",
        accessorKey: "sort",
        header: t("sort", "Sort ID"),
        cell: ({ row }: { row: any }) => (
          <SortIdCell
            ariaLabel={t("sort", "Sort ID")}
            onSave={async (sort) => {
              await resetSortWithNode({
                sort: [{ id: row.original.id, sort }],
              });
              toast.success(t("sorted_success", "Sorted successfully"));
              await ref.current?.refresh();
            }}
            value={row.original.sort}
          />
        ),
      },
      {
        id: "name",
        accessorKey: "name",
        header: t("name", "Name"),
      },
      {
        id: "node_type",
        header: t("node_type", "Node Type"),
        cell: ({ row }: { row: any }) => {
          const nodeType = row.original.node_type || "landing";
          return (
            <Badge variant={nodeType === "front" ? "secondary" : "outline"}>
              {nodeType === "front"
                ? t("node_type_front", "Frontend Node")
                : t("node_type_landing", "Landing Node")}
            </Badge>
          );
        },
      },
      {
        id: "address_port",
        header: `${t("address", "Address")}:${t("port", "Port")}`,
        cell: ({ row }: { row: any }) =>
          `${row.original.address || "—"}:${row.original.port || "—"}`,
      },
      {
        id: "server_id",
        header: t("server", "Server"),
        // Renders "name:address", so it is capped like the other address
        // columns. Auto-detection skips it on purpose (the id ends in `id`,
        // which elsewhere means a plain numeric foreign key), hence the
        // explicit per-column cap.
        meta: { proTable: { maxWidth: 240 } },
        cell: ({ row }: { row: any }) =>
          `${getServerName(row.original.server_id)}:${getServerAddress(row.original.server_id)}`,
      },
      {
        id: "protocol",
        header: ` ${t("protocol", "Protocol")}:${t("port", "Port")}`,
        cell: ({ row }: { row: any }) => {
          const protocol = row.original.protocol;
          if (!protocol) return "—";
          const instance = row.original.protocol_id || "—";
          return (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {`${protocol}#${instance}`}:
                {getProtocolPort(
                  row.original.server_id,
                  row.original.protocol,
                  row.original.protocol_id
                )}
              </Badge>
            </div>
          );
        },
      },
      {
        id: "tags",
        header: t("tags", "Tags"),
        cell: ({ row }: { row: any }) => (
          <div className="flex flex-nowrap gap-1">
            {(row.original.tags || []).length === 0
              ? "—"
              : row.original.tags.map((tg: string) => (
                  <Badge key={tg} variant="secondary">
                    {tg}
                  </Badge>
                ))}
          </div>
        ),
      },
    ];

    // Add Node Groups column when group feature is enabled
    if (isGroupEnabled) {
      baseColumns.push({
        id: "node_group_ids",
        header: t("nodeGroups", "Node Groups"),
        cell: ({ row }: { row: { original: API.Node } }) => {
          const groups = (row.original.node_group_ids ?? []).map((id) => ({
            id,
            name:
              nodeGroupsData?.find((group) => String(group.id) === String(id))
                ?.name || String(id),
          }));
          const [first] = groups;
          if (!first) {
            return (
              <div className="flex items-center gap-2">
                <Badge className="text-xs" variant="secondary">
                  {t("public", "Public")}
                </Badge>
              </div>
            );
          }
          if (groups.length === 1) {
            return <Badge variant="secondary">{first.name}</Badge>;
          }

          return (
            <ListSummary
              compact={isMobile}
              label={t(
                "nodeGroupsForNode",
                "Node groups for {{node}} ({{total}})",
                {
                  node: row.original.name,
                  total: groups.length,
                }
              )}
              preview={
                <Badge variant="secondary">
                  <span className="max-w-28 truncate sm:max-w-48">
                    {first.name}
                  </span>
                </Badge>
              }
            >
              {groups.map(({ id, name }) => (
                <li key={id}>{name}</li>
              ))}
            </ListSummary>
          );
        },
      });
    }

    return baseColumns;
  }, [
    isGroupEnabled,
    isMobile,
    nodeGroupsData,
    t,
    getServerName,
    getServerAddress,
    getProtocolPort,
  ]);

  function refreshNodes() {
    ref.current?.refresh();
    fetchNodes();
    fetchTags();
    fetchServers();
  }
  return (
    <div className="space-y-4">
      <AlyraConnectionSheet />
      {editing && (
        <NodeForm
          initialValues={editing as Partial<NodeFormValues>}
          key={editing.id}
          loading={loading}
          nodeID={String(editing.id)}
          onClose={() => setEditing(null)}
          onSubmit={async (values) => {
            setLoading(true);
            try {
              const body = buildNodePayload(
                values,
                editing
              ) as API.UpdateNodeRequest;
              await updateNode(body);
              toast.success(t("updated", "Updated"));
              refreshNodes();
              setLoading(false);
              return true;
            } catch {
              setLoading(false);
              return false;
            }
          }}
          title={t("drawerEditTitle", "Edit Node")}
        />
      )}
      <ProTable<API.Node, { search: string; node_group_id?: string }>
        action={ref}
        actions={{
          render: (row) => [
            <Button key="edit" onClick={() => setEditing(row)}>
              {t("edit", "Edit")}
            </Button>,
            <ConfirmButton
              cancelText={t("cancel", "Cancel")}
              confirmText={t("confirm", "Confirm")}
              description={t(
                "confirmDeleteDesc",
                "This action cannot be undone."
              )}
              key="delete"
              onConfirm={async () => {
                await deleteNode({ id: row.id } as any);
                toast.success(t("deleted", "Deleted"));
                ref.current?.refresh();
                fetchNodes();
                fetchTags();
                fetchServers();
              }}
              title={t("confirmDeleteTitle", "Delete this node?")}
              trigger={
                <Button variant="destructive">{t("delete", "Delete")}</Button>
              }
            />,
            <AsyncButton
              key="copy"
              onAction={async () => {
                const {
                  id: _id,
                  sort: _sort,
                  enabled: _enabled,
                  updated_at: _updated_at,
                  created_at: _created_at,
                  ...rest
                } = row as any;
                await createNode({
                  ...rest,
                  enabled: false,
                });
                toast.success(t("copied", "Copied"));
                ref.current?.refresh();
                fetchNodes();
                fetchServers();
                fetchTags();
              }}
              variant="outline"
            >
              {t("copy", "Copy")}
            </AsyncButton>,
          ],
          batchRender(rows) {
            return [
              <ConfirmButton
                cancelText={t("cancel", "Cancel")}
                confirmText={t("confirm", "Confirm")}
                description={t(
                  "confirmDeleteDesc",
                  "This action cannot be undone."
                )}
                key="delete"
                onConfirm={async () => {
                  const results = await Promise.allSettled(
                    rows.map((row) => deleteNode({ id: row.id } as any))
                  );
                  const failedNodes = results.flatMap((result, index) =>
                    result.status === "rejected"
                      ? [rows[index]?.name || String(rows[index]?.id)]
                      : []
                  );
                  const successCount = rows.length - failedNodes.length;
                  if (failedNodes.length) {
                    toast.danger(
                      `${t("batchDeletePartial", "Deleted {{success}} node(s); {{failed}} failed.", { success: successCount, failed: failedNodes.length })} ${t("batchDeleteFailedNodes", "Failed nodes: {{nodes}}", { nodes: failedNodes.join(", ") })}`
                    );
                  } else {
                    toast.success(
                      t("batchDeleteSuccess", "Deleted {{success}} node(s).", {
                        success: successCount,
                      })
                    );
                  }
                  ref.current?.refresh();
                  fetchNodes();
                  fetchServers();
                  fetchTags();
                }}
                title={t("confirmDeleteTitle", "Delete this node?")}
                trigger={
                  <Button variant="destructive">{t("delete", "Delete")}</Button>
                }
              />,
            ];
          },
        }}
        columns={columns}
        header={{
          title: t("pageTitle", "Nodes"),
          toolbar: (
            <div className="flex flex-wrap gap-2">
              <AsyncButton
                icon={<ArrowDownAZ className="h-4 w-4" />}
                onAction={async () => {
                  await sortNodeByName();
                  toast.success(t("sorted_success", "Sorted successfully"));
                  ref.current?.refresh();
                }}
                variant="outline"
              >
                {t("sortByName", "Sort by Name")}
              </AsyncButton>
              <NodeForm
                loading={loading}
                onSubmit={async (values) => {
                  setLoading(true);
                  try {
                    const body = buildNodePayload(
                      values
                    ) as API.CreateNodeRequest;
                    await createNode(body);
                    toast.success(t("created", "Created"));
                    ref.current?.refresh();
                    fetchNodes();
                    fetchServers();
                    fetchTags();
                    setLoading(false);
                    return true;
                  } catch {
                    setLoading(false);
                    return false;
                  }
                }}
                title={t("drawerCreateTitle", "Create Landing Node")}
                trigger={t("create", "Create Landing Node")}
              />
            </div>
          ),
        }}
        initialColumnVisibility={{ sort: false }}
        onSort={async (source, target, items) => {
          if (target == null) return null;
          const updatedItems = reorderSortableItems(items, source, target);
          await resetSortWithNode({
            sort: updatedItems.map((item) => ({
              id: item.id,
              sort: item.sort,
            })) as API.SortItem[],
          });
          toast.success(t("sorted_success", "Sorted successfully"));
          await ref.current?.refresh();
          return null;
        }}
        params={[
          {
            key: "search",
          },
          ...(isGroupEnabled
            ? [
                {
                  key: "node_group_id",
                  placeholder: t("nodeGroups", "Node Groups"),
                  options: [
                    { label: t("all", "All"), value: "" },
                    ...(nodeGroupsData?.map((item) => ({
                      label: item.name,
                      value: String(item.id),
                    })) || []),
                  ],
                },
              ]
            : []),
        ]}
        request={async (pagination, filter) => {
          const filters = {
            page: pagination.page,
            size: pagination.size,
            search: filter?.search || undefined,
            node_group_id: filter?.node_group_id || undefined,
          };

          const { data } = await filterNodeList(filters);
          const rawList = (data?.data?.list || []) as API.Node[];
          const list = sortSortableItems(rawList);
          const total = Number(data?.data?.total || list.length);
          return { list, total };
        }}
      />
    </div>
  );
}
