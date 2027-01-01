// @ts-nocheck
"use client";

import { Sheet, Button as SheetButton } from "@heroui/react";
import { Badge } from "@workspace/ui/components/badge";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { DEFAULT_NETWORK_ADDRESS_MAX_WIDTH } from "@workspace/ui/composed/pro-table/column-meta";
import { ProTable } from "@workspace/ui/composed/pro-table/pro-table";
import { TruncatedCell } from "@workspace/ui/composed/pro-table/truncated-cell";
import { useQuery } from "@workspace/ui/hooks/query";
import { getUserSubscribeDetail as getUserSubscribeById } from "@workspace/ui/services/admin/admin";
import { formatBytes } from "@workspace/ui/utils/formatting";
import { Users } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { IpLink } from "@/components/ip-link";
import { UserDetail } from "@/sections/user/user-detail";
import { formatDate } from "@/utils/common";

function UserSubscribeInfo({
  subscribeId,
  open,
  type,
  expiredText,
  unlimitedText,
}: {
  subscribeId: string;
  open: boolean;
  type:
    | "account"
    | "subscribeName"
    | "subscribeId"
    | "trafficUsage"
    | "expireTime";
  expiredText: string;
  unlimitedText: string;
}) {
  const { data, isLoading } = useQuery({
    enabled: Boolean(subscribeId) && open,
    queryKey: ["getUserSubscribeById", subscribeId],
    queryFn: async () => {
      const { data } = await getUserSubscribeById({ id: subscribeId });
      return data.data;
    },
  });

  if (isLoading) return <Skeleton className="h-4 w-16" />;
  if (!data) return <span className="text-muted">--</span>;

  switch (type) {
    case "account":
      if (!data.user_id) return <span className="text-muted">--</span>;
      return <UserDetail className="whitespace-nowrap" id={data.user_id} />;

    case "subscribeName":
      if (!data.subscribe?.name) return <span className="text-muted">--</span>;
      return <span className="text-sm">{data.subscribe.name}</span>;

    case "subscribeId":
      if (!data.id) return <span className="text-muted">--</span>;
      return <span className="font-mono text-sm">{data.id}</span>;

    case "trafficUsage": {
      const usedTraffic = data.upload + data.download;
      const isUnlimited = data.traffic_unlimited;
      return (
        <div className="min-w-0 text-sm">
          <div className="wrap-break-word">
            {isUnlimited
              ? `${formatBytes(usedTraffic)} / ${unlimitedText}`
              : `${formatBytes(usedTraffic)} / ${formatBytes(data.traffic || 0)}`}
          </div>
        </div>
      );
    }

    case "expireTime": {
      if (!data.expire_time) return <span className="text-muted">--</span>;
      const isExpired = data.expire_time < Date.now() / 1000;
      return (
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
          <span className="text-sm">{formatDate(data.expire_time)}</span>
          {isExpired && (
            <Badge className="w-fit px-1 py-0 text-xs" variant="destructive">
              {expiredText}
            </Badge>
          )}
        </div>
      );
    }

    default:
      return <span className="text-muted">--</span>;
  }
}

function OnlineIpList({
  addresses,
  withLinks = false,
}: {
  addresses: API.ServerOnlineIP[];
  withLinks?: boolean;
}) {
  return (
    <ul className="flex min-w-0 flex-col gap-1">
      {addresses.map(({ ip, protocol }) => (
        <li className="flex items-center gap-1" key={`${protocol}-${ip}`}>
          <Badge className="shrink-0">{protocol}</Badge>
          {withLinks ? (
            <IpLink
              className="shrink-0 whitespace-nowrap font-medium"
              ip={ip}
            />
          ) : (
            <span className="wrap-anywhere font-mono">{ip}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export default function OnlineUsersCell({
  status,
}: {
  status?: API.ServerStatus;
}) {
  const { t } = useTranslation("servers");
  const [open, setOpen] = useState(false);
  const count = status?.online?.length ?? 0;

  return (
    <Sheet isOpen={open} onOpenChange={setOpen} placement="right">
      <Sheet.Trigger>
        <SheetButton
          aria-label={`${t("onlineUsers", "Online Users")} (${count})`}
          className="inline-flex h-auto w-fit min-w-0 items-center gap-2 whitespace-nowrap bg-transparent p-0 text-muted text-sm tabular-nums hover:text-foreground"
          type="button"
          variant="ghost"
        >
          <Users aria-hidden="true" className="size-4 shrink-0" />
          <span>{count}</span>
        </SheetButton>
      </Sheet.Trigger>
      <Sheet.Backdrop>
        <Sheet.Content>
          <Sheet.Dialog className="h-screen w-screen max-w-none sm:h-auto sm:w-[900px] sm:max-w-[90vw]">
            <Sheet.Header>
              <Sheet.Heading>{t("onlineUsers", "Online Users")}</Sheet.Heading>
            </Sheet.Header>
            <div className="admin-drawer-body px-6 py-4">
              <ProTable<API.ServerOnlineUser, Record<string, unknown>>
                columns={[
                  {
                    accessorKey: "ip",
                    header: t("ipAddresses", "IP Addresses"),
                    meta: { proTable: { truncate: false } },
                    cell: ({ row }) => (
                      <TruncatedCell
                        maxWidth={DEFAULT_NETWORK_ADDRESS_MAX_WIDTH}
                        tooltipClassName="w-max max-w-[min(24rem,calc(100vw-2rem))] break-normal"
                        tooltipContent={
                          <OnlineIpList addresses={row.original.ip} />
                        }
                      >
                        <OnlineIpList addresses={row.original.ip} withLinks />
                      </TruncatedCell>
                    ),
                  },
                  {
                    accessorKey: "user",
                    header: t("user", "User"),
                    cell: ({ row }) => (
                      <UserSubscribeInfo
                        expiredText={t("expired", "Expired")}
                        open={open}
                        subscribeId={String(row.original.subscribe_id)}
                        type="account"
                        unlimitedText={t("unlimited", "Unlimited")}
                      />
                    ),
                  },
                  {
                    accessorKey: "subscription",
                    header: t("subscription", "Subscription"),
                    cell: ({ row }) => (
                      <UserSubscribeInfo
                        expiredText={t("expired", "Expired")}
                        open={open}
                        subscribeId={String(row.original.subscribe_id)}
                        type="subscribeName"
                        unlimitedText={t("unlimited", "Unlimited")}
                      />
                    ),
                  },
                  {
                    accessorKey: "subscribeId",
                    header: t("subscribeId", "Subscribe ID"),
                    cell: ({ row }) => (
                      <UserSubscribeInfo
                        expiredText={t("expired", "Expired")}
                        open={open}
                        subscribeId={String(row.original.subscribe_id)}
                        type="subscribeId"
                        unlimitedText={t("unlimited", "Unlimited")}
                      />
                    ),
                  },
                  {
                    accessorKey: "traffic",
                    header: t("traffic", "Traffic"),
                    cell: ({ row }) => (
                      <UserSubscribeInfo
                        expiredText={t("expired", "Expired")}
                        open={open}
                        subscribeId={String(row.original.subscribe_id)}
                        type="trafficUsage"
                        unlimitedText={t("unlimited", "Unlimited")}
                      />
                    ),
                  },
                  {
                    accessorKey: "expireTime",
                    header: t("expireTime", "Expire Time"),
                    cell: ({ row }) => (
                      <UserSubscribeInfo
                        expiredText={t("expired", "Expired")}
                        open={open}
                        subscribeId={String(row.original.subscribe_id)}
                        type="expireTime"
                        unlimitedText={t("unlimited", "Unlimited")}
                      />
                    ),
                  },
                ]}
                header={{ hidden: true }}
                request={async ({ page, size }) => ({
                  list:
                    status?.online?.slice((page - 1) * size, page * size) ?? [],
                  total: count,
                })}
              />
            </div>
            <Sheet.CloseTrigger aria-label="Close" />
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  );
}
