"use client";

import { toast } from "@heroui/react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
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
import { TruncatedCell } from "@workspace/ui/composed/pro-table/truncated-cell";
import { useIsMobile } from "@workspace/ui/hooks/use-mobile";
import { Link } from "@workspace/ui/lib/router-compat";
import {
  createServer,
  deleteServer,
  filterServerList,
  resetSortWithServer,
  sortServerByName,
} from "@workspace/ui/services/admin/server";
import { ArrowDownAZ } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ListSummary } from "@/components/list-summary";
import { useNode } from "@/stores/node";
import { useServerStore } from "@/stores/server";
import BatchUpdate from "./batch-update";
import DynamicMultiplier from "./dynamic-multiplier";
import OnlineUsersCell from "./online-users-cell";
import { ServerActions, serverDetailPath } from "./server-actions";
import ServerConfig from "./server-config";
import ServerForm from "./server-form";
import { ServerLoad, ServerState, ServerUpdateState } from "./server-status";

function RegionIpCell({
  country,
  city,
  ip,
  notAvailableText,
}: {
  country?: string;
  city?: string;
  ip?: string;
  notAvailableText: string;
}) {
  const region =
    [country, city].filter(Boolean).join(" / ") || notAvailableText;
  return (
    <div className="flex max-w-60 flex-col items-start gap-1">
      <Badge className="max-w-full" variant="outline">
        <TruncatedCell maxWidth={240}>{region}</TruncatedCell>
      </Badge>
      <Badge className="max-w-full" variant="secondary">
        <TruncatedCell maxWidth={240}>{ip || notAvailableText}</TruncatedCell>
      </Badge>
    </div>
  );
}

function ProtocolFields({
  protocol,
  truncate = false,
}: {
  protocol: API.Protocol;
  truncate?: boolean;
}) {
  const { type, name, id, ratio, port } = protocol;
  const instance = `${name ?? ""}${id ? `#${id}` : ""}` || "—";
  return (
    <>
      <span className={truncate ? "max-w-28 truncate sm:max-w-48" : undefined}>
        {type}-{instance}
      </span>
      <Badge variant="secondary">{(Number(ratio) || 1).toFixed(2)}x</Badge>
      <Badge variant="secondary">{port}</Badge>
    </>
  );
}

function ProtocolCell({
  server,
  compact,
}: {
  server: API.Server;
  compact: boolean;
}) {
  const { t } = useTranslation("servers");
  const protocols = (server.protocols ?? []).filter((p) => p.enable);
  const [first] = protocols;
  if (!first) return "—";

  const preview = (
    <span className="inline-flex w-max items-center gap-2 font-medium text-foreground text-xs">
      <ProtocolFields protocol={first} truncate={protocols.length > 1} />
    </span>
  );
  if (protocols.length === 1) return preview;

  return (
    <ListSummary
      compact={compact}
      label={t(
        "enabledProtocolsForServer",
        "Enabled protocols for {{server}} ({{total}})",
        {
          server: server.name,
          total: protocols.length,
        }
      )}
      listClassName="grid grid-cols-[minmax(0,1fr)_auto_auto] list-none gap-x-2 ps-0 font-medium"
      preview={preview}
    >
      {protocols.map((protocol) => (
        <li
          className="col-span-full grid grid-cols-subgrid items-center"
          key={`${protocol.type}:${protocol.id || protocol.port}`}
        >
          <ProtocolFields protocol={protocol} />
        </li>
      ))}
    </ListSummary>
  );
}

export default function Servers() {
  const { t } = useTranslation("servers");
  const isMobile = useIsMobile();
  const {
    isServerReferencedByNodes,
    loaded,
    loadFailed,
    loading: loadingNodes,
  } = useNode();
  const fetchServers = useServerStore((state) => state.fetchServers);
  const canDelete = (server: API.Server) =>
    loaded &&
    !loadFailed &&
    !loadingNodes &&
    !server.update_pending &&
    !isServerReferencedByNodes(server.id);
  const [loading, setLoading] = useState(false);
  const [pending, setPending] = useState(false);
  const ref = useRef<ProTableActions>(null);
  const refresh = () => ref.current?.refresh();

  useEffect(() => {
    if (!pending) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) ref.current?.refresh();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [pending]);

  return (
    <div className="space-y-4 [&_td]:px-2 [&_th]:px-2">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <DynamicMultiplier />
        <ServerConfig />
      </div>
      <ProTable<API.Server, { search: string }>
        action={ref}
        actions={{
          render: (row) => [
            <ServerActions
              canDelete={canDelete(row)}
              compact
              key={row.id}
              refresh={refresh}
              server={row}
            />,
          ],
          batchRender(rows) {
            return [
              <BatchUpdate key="update" refresh={refresh} rows={rows} />,
              <ConfirmButton
                cancelText={t("cancel", "Cancel")}
                confirmText={t("confirm", "Confirm")}
                description={t(
                  "confirmDeleteDesc",
                  "This action cannot be undone."
                )}
                key="delete"
                onConfirm={async () => {
                  await Promise.all(
                    rows.map((r) => deleteServer({ id: r.id }))
                  );
                  toast.success(t("deleted", "Deleted"));
                  ref.current?.refresh();
                  fetchServers();
                }}
                title={t("confirmDeleteTitle", "Delete this server?")}
                trigger={
                  <Button
                    disabled={!rows.every(canDelete)}
                    size="sm"
                    variant="destructive"
                  >
                    {t("delete", "Delete")}
                  </Button>
                }
              />,
            ];
          },
        }}
        columns={[
          {
            id: "sort",
            accessorKey: "sort",
            header: t("sort", "Sort ID"),
            cell: ({ row }) => (
              <SortIdCell
                ariaLabel={t("sort", "Sort ID")}
                onSave={async (sort) => {
                  await resetSortWithServer({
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
            accessorKey: "id",
            header: t("id", "ID"),
            cell: ({ row }) => <Badge>{row.getValue("id")}</Badge>,
          },
          {
            accessorKey: "name",
            header: t("name", "Name"),
            cell: ({ row }) => (
              <div className="flex max-w-48 flex-col gap-1">
                <Link
                  className="truncate font-semibold text-foreground underline-offset-4 hover:underline"
                  title={row.original.name}
                  to={serverDetailPath(row.original.id)}
                >
                  {row.original.name}
                </Link>
                {row.original.status?.version && (
                  <span className="truncate font-mono text-muted text-xs">
                    {row.original.status.version}
                  </span>
                )}
              </div>
            ),
          },
          {
            id: "region_ip",
            header: t("address", "Address"),
            meta: { proTable: { truncate: false } },
            cell: ({ row }) => (
              <RegionIpCell
                city={row.original.city}
                country={row.original.country}
                ip={row.original.address}
                notAvailableText={t("notAvailable", "Not Available")}
              />
            ),
          },
          {
            accessorKey: "protocols",
            header: t("protocols", "Protocols"),
            cell: ({ row }) => (
              <ProtocolCell compact={isMobile} server={row.original} />
            ),
          },
          {
            id: "status",
            header: t("status", "Status"),
            cell: ({ row }) => (
              <ServerState status={row.original.status?.status} />
            ),
          },
          {
            id: "online_users",
            header: t("onlineUsers", "Online Users"),
            cell: ({ row }) => <OnlineUsersCell status={row.original.status} />,
          },
          {
            id: "server_update",
            header: t("serverUpdate", "Server update"),
            cell: ({ row }) => <ServerUpdateState server={row.original} />,
          },
          {
            id: "load",
            header: t("load", "System load"),
            cell: ({ row }) => (
              <ServerLoad compact status={row.original.status} />
            ),
          },
        ]}
        header={{
          title: t("pageTitle", "Servers"),
          toolbar: (
            <div className="flex min-w-0 max-w-full flex-wrap justify-end gap-2 [&>*]:shrink-0">
              <AsyncButton
                icon={<ArrowDownAZ className="h-4 w-4" />}
                onAction={async () => {
                  await sortServerByName();
                  toast.success(t("sorted_success", "Sorted successfully"));
                  ref.current?.refresh();
                }}
                variant="outline"
              >
                {t("sortByName", "Sort by Name")}
              </AsyncButton>
              <ServerForm
                loading={loading}
                onSubmit={async (values) => {
                  setLoading(true);
                  try {
                    await createServer(
                      values as unknown as API.CreateServerRequest
                    );
                    toast.success(t("created", "Created"));
                    ref.current?.refresh();
                    fetchServers();
                    setLoading(false);
                    return true;
                  } catch {
                    setLoading(false);
                    return false;
                  }
                }}
                title={t("drawerCreateTitle", "Create Server")}
                trigger={t("create", "Create")}
              />
            </div>
          ),
        }}
        initialColumnVisibility={{ sort: false }}
        onSort={async (source, target, items) => {
          if (target == null) return null;
          const updatedItems = reorderSortableItems(items, source, target);
          await resetSortWithServer({
            sort: updatedItems.map((item) => ({
              id: item.id,
              sort: item.sort,
            })) as API.SortItem[],
          });
          toast.success(t("sorted_success", "Sorted successfully"));
          return updatedItems;
        }}
        params={[{ key: "search" }]}
        request={async (pagination, filter) => {
          const { data } = await filterServerList({
            page: pagination.page,
            size: pagination.size,
            search: filter?.search || undefined,
          });
          const list = sortSortableItems(
            (data?.data?.list || []) as API.Server[]
          );

          setPending(list.some((server) => server.update_pending));
          return { list, total: data?.data?.total ?? list.length };
        }}
        texts={{
          selectedRowsText: (count) =>
            t("selectedServers", "{{count}} selected", { count }),
        }}
      />
    </div>
  );
}
