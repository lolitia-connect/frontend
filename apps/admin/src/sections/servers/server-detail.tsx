"use client";

import { Table } from "@heroui/react";
import { Badge } from "@workspace/ui/components/badge";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card";
import { BlockLoading } from "@workspace/ui/composed/block-loading";
import { RefreshButton } from "@workspace/ui/composed/refresh-button";
import { useQuery } from "@workspace/ui/hooks/query";
import { Link, useNavigate } from "@workspace/ui/lib/router-compat";
import { getServerDetail } from "@workspace/ui/services/admin/server";
import {
  Activity,
  ArrowLeft,
  ArrowUpCircle,
  Cable,
  Info,
  Network,
  Server,
} from "lucide-react";
import type { ReactElement, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNode } from "@/stores/node";
import { formatDate } from "@/utils/common";
import OnlineUsersCell from "./online-users-cell";
import { ServerActions } from "./server-actions";
import { ServerLoad, ServerState, ServerUpdateState } from "./server-status";

const listPath = "/dashboard/servers";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1">
      <dt className="text-muted text-xs">{label}</dt>
      <dd className="wrap-anywhere font-medium text-sm tabular-nums">
        {children || "—"}
      </dd>
    </div>
  );
}

function timestamp(value?: number) {
  return value && value > 0 ? formatDate(value) : "—";
}

function EndpointTable({
  label,
  columns,
  empty,
  children,
}: {
  label: string;
  columns: Record<string, string>;
  empty: string;
  children: ReactElement[];
}) {
  return (
    <Table variant="secondary">
      <Table.ScrollContainer>
        <Table.Content
          aria-label={label}
          className="whitespace-nowrap tabular-nums [&_td:last-child]:text-center [&_td]:p-2 [&_th:last-child]:text-center [&_th]:px-2"
        >
          <Table.Header>
            {Object.entries(columns).map(([id, title], index) => (
              <Table.Column id={id} isRowHeader={index === 0} key={id}>
                {title}
              </Table.Column>
            ))}
          </Table.Header>
          <Table.Body
            renderEmptyState={() => (
              <p className="whitespace-normal py-4 text-center text-muted text-sm">
                {empty}
              </p>
            )}
          >
            {children}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

function ServerEndpoints({
  server,
  nodes,
}: {
  server: API.Server;
  nodes: API.Node[] | null | undefined;
}) {
  const { t } = useTranslation("servers");
  const protocols = server.protocols ?? [];
  const protocolsLabel = t("protocols", "Protocols");
  const nodesLabel = t("linkedNodes", "Linked nodes");
  const statusBadge = (enabled: boolean) => (
    <Badge variant={enabled ? "outline" : "secondary"}>
      {enabled ? t("enabled", "Enabled") : t("disabled", "Disabled")}
    </Badge>
  );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 xl:grid-cols-2">
      <Card className="min-w-0 gap-3">
        <CardHeader className="flex-row items-center gap-2">
          <Cable className="size-4 text-muted" />
          <CardTitle>{protocolsLabel}</CardTitle>
          <Badge variant="secondary">{protocols.length}</Badge>
        </CardHeader>
        <CardContent className="min-w-0">
          <EndpointTable
            columns={{
              protocol: t("protocol", "Protocol"),
              port: t("port", "Port"),
              transport: t("transport", "Transport"),
              security: t("security", "Security"),
              ratio: t("traffic_ratio", "Multiplier"),
              status: t("status", "Status"),
            }}
            empty={t("noProtocols", "No protocols configured")}
            label={protocolsLabel}
          >
            {protocols.map((protocol) => {
              const id = `${protocol.type}:${protocol.id || protocol.port}`;
              return (
                <Table.Row id={id} key={id}>
                  <Table.Cell>
                    <div className="font-medium">
                      {protocol.type.toUpperCase()}
                    </div>
                    <div className="wrap-anywhere max-w-44 whitespace-normal text-muted text-xs">
                      {protocol.name} {protocol.id && `#${protocol.id}`}
                    </div>
                  </Table.Cell>
                  <Table.Cell>{protocol.port}</Table.Cell>
                  <Table.Cell>
                    {protocol.transport?.toUpperCase() || "—"}
                  </Table.Cell>
                  <Table.Cell>
                    {protocol.security?.toUpperCase() || "—"}
                  </Table.Cell>
                  <Table.Cell>
                    {(Number(protocol.ratio) || 1).toFixed(2)}×
                  </Table.Cell>
                  <Table.Cell>{statusBadge(protocol.enable)}</Table.Cell>
                </Table.Row>
              );
            })}
          </EndpointTable>
        </CardContent>
      </Card>
      <Card className="min-w-0 gap-3">
        <CardHeader className="flex-row flex-wrap items-center gap-2">
          <Network className="size-4 text-muted" />
          <CardTitle>{nodesLabel}</CardTitle>
          {nodes && <Badge variant="secondary">{nodes.length}</Badge>}
          <Link
            className="ml-auto font-medium text-foreground text-sm underline underline-offset-4"
            to="/dashboard/nodes"
          >
            {t("manageNodes", "Manage nodes")}
          </Link>
        </CardHeader>
        <CardContent className="min-w-0">
          {nodes === undefined ? (
            <BlockLoading minHeight="4rem" surface={false} />
          ) : nodes === null ? (
            <p className="text-muted text-sm" role="alert">
              {t(
                "nodesUnavailable",
                "Could not verify linked nodes. Refresh to retry."
              )}
            </p>
          ) : (
            <EndpointTable
              columns={{
                name: t("name", "Name"),
                protocol: t("protocol", "Protocol"),
                address: t("address", "Address"),
                port: t("port", "Port"),
                status: t("status", "Status"),
              }}
              empty={t("noNodes", "No linked nodes")}
              label={nodesLabel}
            >
              {nodes.map((node) => (
                <Table.Row id={node.id} key={node.id}>
                  <Table.Cell>
                    <div className="wrap-anywhere min-w-24 max-w-44 whitespace-normal font-medium">
                      {node.name}
                    </div>
                    <div className="text-muted text-xs">#{node.id}</div>
                  </Table.Cell>
                  <Table.Cell>
                    {node.protocol?.toUpperCase() || "—"}
                    {node.protocol_id && (
                      <div className="wrap-anywhere max-w-32 whitespace-normal text-muted text-xs">
                        #{node.protocol_id}
                      </div>
                    )}
                  </Table.Cell>
                  <Table.Cell>
                    <div className="wrap-anywhere min-w-24 max-w-48 whitespace-normal">
                      {node.address || "—"}
                    </div>
                  </Table.Cell>
                  <Table.Cell>{node.port}</Table.Cell>
                  <Table.Cell>{statusBadge(node.enabled)}</Table.Cell>
                </Table.Row>
              ))}
            </EndpointTable>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ServerDetail({ id }: { id: string }) {
  const { t } = useTranslation("servers");
  const navigate = useNavigate();
  const { nodes, loaded, loadFailed, loading, fetchNodes } = useNode();
  const {
    data: server,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["serverDetail", id],
    queryFn: async () => {
      const { data } = await getServerDetail(id);
      return data.data;
    },
    dedupingInterval: 1000,
    refetchInterval: ({ state }) =>
      state.data?.update_pending ? 3000 : 15_000,
    retry: false,
  });
  const refresh = () => refetch();
  const back = (
    <Link className={buttonVariants({ variant: "ghost" })} to={listPath}>
      <ArrowLeft aria-hidden="true" className="size-4" />
      {t("backToServers", "Back to servers")}
    </Link>
  );
  if (!server) {
    return (
      <div className="space-y-4">
        {back}
        {isLoading ? (
          <BlockLoading />
        ) : (
          <div
            className="flex flex-col items-center gap-4 py-12 text-sm"
            role="alert"
          >
            {t(
              "detailUnavailable",
              "Server unavailable. It may have been deleted or the request failed."
            )}
            <Button onClick={refresh} variant="outline">
              {t("server_node_config.retry", "Retry")}
            </Button>
          </div>
        )}
      </div>
    );
  }
  const linked = loaded
    ? loadFailed
      ? null
      : nodes.filter((node) => String(node.server_id) === String(server.id))
    : undefined;
  const { status } = server;
  const uptime = status?.uptime ?? 0;
  return (
    <div className="@container/overview min-w-0 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {back}
        <RefreshButton
          onClick={() => Promise.all([refresh(), fetchNodes()])}
          size="icon"
          variant="outline"
        />
      </div>
      {isError && (
        <p className="text-sm text-warning" role="alert">
          {t(
            "refreshFailed",
            "Refresh failed. Showing the last available data."
          )}
        </p>
      )}
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent-soft-foreground">
            <Server aria-hidden="true" className="size-6" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h2 className="wrap-anywhere min-w-0 font-semibold text-xl tracking-tight">
                {server.name}
              </h2>
              <ServerState status={status?.status} />
            </div>
            <p className="wrap-anywhere font-mono text-muted text-sm">
              #{server.id} · {server.address}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <ServerActions
            canDelete={!(loading || isError) && linked?.length === 0}
            onDeleted={() => navigate({ to: listPath, replace: true })}
            refresh={refresh}
            server={server}
          />
        </div>
      </div>
      <div className="grid min-w-0 @4xl/overview:grid-cols-[minmax(0,5fr)_minmax(0,3fr)] grid-cols-1 gap-4">
        <Card className="min-w-0">
          <CardContent className="grid @xl/overview:grid-cols-3 grid-cols-1 gap-4">
            <section className="@xl/overview:col-span-2 min-w-0 space-y-3">
              <CardHeader className="flex-row items-center gap-2">
                <Info className="size-4 text-muted" />
                <CardTitle>{t("serverInfo", "Server information")}</CardTitle>
              </CardHeader>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Field label={t("runningVersion", "Running version")}>
                  {status?.version}
                </Field>
                <Field label={t("region", "Region")}>
                  {[server.country, server.city].filter(Boolean).join(" / ")}
                </Field>
                <Field label={t("uptime", "System uptime")}>
                  {uptime > 0
                    ? t("uptimeValue", "{{days}}d {{hours}}h {{minutes}}m", {
                        days: Math.floor(uptime / 86_400),
                        hours: Math.floor(uptime / 3600) % 24,
                        minutes: Math.floor(uptime / 60) % 60,
                      })
                    : "—"}
                </Field>
                <Field label={t("onlineUsers", "Online Users")}>
                  <span className="flex w-fit">
                    <OnlineUsersCell status={status} />
                  </span>
                </Field>
                <Field label={t("lastReported", "Last heartbeat")}>
                  {timestamp(server.last_reported_at)}
                </Field>
                <Field label={t("createdAt", "Created")}>
                  {timestamp(server.created_at)}
                </Field>
              </dl>
            </section>
            <section className="min-w-0 space-y-3 border-separator @xl/overview:border-s border-t @xl/overview:border-t-0 @xl/overview:ps-4 @xl/overview:pt-0 pt-4">
              <CardHeader className="flex-row items-center gap-2">
                <ArrowUpCircle className="size-4 text-muted" />
                <CardTitle>{t("serverUpdate", "Server update")}</CardTitle>
              </CardHeader>
              <dl className="grid @xl/overview:grid-cols-1 grid-cols-2 gap-x-4 gap-y-3 [&>div:last-child]:col-span-full">
                <Field label={t("status", "Status")}>
                  <ServerUpdateState server={server} />
                </Field>
                <Field label={t("reportedVersion", "Version in last result")}>
                  {server.last_update_version}
                </Field>
                <Field label={t("lastUpdateAt", "Last update activity")}>
                  {timestamp(server.last_update_at)}
                </Field>
              </dl>
            </section>
          </CardContent>
          {server.last_update_error && (
            <p className="wrap-anywhere whitespace-pre-wrap text-danger text-sm">
              {server.last_update_error}
            </p>
          )}
        </Card>
        <Card aria-busy={isFetching} className="min-w-0">
          <CardHeader className="flex-row flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <CardTitle className="flex items-center gap-2">
              <Activity className="size-4 text-muted" />
              {t("load", "System load")}
            </CardTitle>
            <span className="text-muted text-xs">
              {t("sampleTime", "Sampled")} · {timestamp(status?.updated_at)}
            </span>
          </CardHeader>
          <CardContent>
            <ServerLoad status={status} />
          </CardContent>
        </Card>
      </div>
      <ServerEndpoints nodes={linked} server={server} />
    </div>
  );
}
