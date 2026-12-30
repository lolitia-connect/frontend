"use client";

import {
  Description,
  ListBox,
  Select,
  SelectPopover as SelectContent,
  SelectIndicator,
  ListBoxItem as SelectItem,
  SelectTrigger,
  SelectValue,
  Sheet,
  TabIndicator,
  Tabs,
  TabPanel as TabsContent,
  TabList as TabsList,
  TabListContainer as TabsListContainer,
  Tab as TabsTrigger,
  toast,
} from "@heroui/react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@workspace/ui/components/form";
import { Input } from "@workspace/ui/components/input";
import { ScrollArea } from "@workspace/ui/components/scroll-area";
import { Skeleton } from "@workspace/ui/components/skeleton";
import { Switch } from "@workspace/ui/components/switch";
import { Textarea } from "@workspace/ui/components/textarea";
import { ArrayInput } from "@workspace/ui/composed/dynamic-inputs";
import { Icon } from "@workspace/ui/composed/icon";
import { useQuery } from "@workspace/ui/hooks/query";
import { cn } from "@workspace/ui/lib/utils";
import {
  getServerNodeConfig,
  postServerNodeConfigUpdate as updateServerNodeConfig,
} from "@workspace/ui/services/admin/admin";
import { useEffect, useState } from "react";
import { type Control, useForm } from "react-hook-form";
import { useTranslation } from "react-i18next";
import { z } from "zod";
import {
  normalizeOutboundConfig,
  outboundConfigSchema,
} from "./outbound-config";
import { OutboundConfigInput } from "./outbound-config-input";

const dnsConfigSchema = z.object({
  proto: z.string(),
  address: z.string(),
  server_name: z.string().optional(),
  domains: z.array(z.string()),
});

const DEFAULT_SSE_HEARTBEAT_INTERVAL = 10;
const sseHeartbeatIntervalSchema = z.number().int().min(1).max(30);

const serverNodeConfigSchema = z
  .object({
    inherit_sse_heartbeat_interval: z.boolean(),
    sse_heartbeat_interval: z.number().nullable(),
    inherit_ip_strategy: z.boolean(),
    ip_strategy: z.enum(["prefer_ipv4", "prefer_ipv6"]),
    inherit_dns: z.boolean(),
    dns: z.array(dnsConfigSchema),
    inherit_block: z.boolean(),
    block: z.array(z.string()),
    inherit_outbound: z.boolean(),
    outbound: z.array(outboundConfigSchema),
  })
  .refine(
    (values) =>
      values.inherit_sse_heartbeat_interval ||
      sseHeartbeatIntervalSchema.safeParse(values.sse_heartbeat_interval)
        .success,
    { path: ["sse_heartbeat_interval"] }
  );

type ServerNodeConfigFormData = z.infer<typeof serverNodeConfigSchema>;
type IPStrategy = ServerNodeConfigFormData["ip_strategy"];

function normalizeIPStrategy(value?: string): IPStrategy {
  return value === "prefer_ipv6" ? "prefer_ipv6" : "prefer_ipv4";
}

function splitLines(value: string) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function ToggleField({
  control,
  name,
  label,
  description,
  inheritedText,
  customText,
}: {
  control: Control<ServerNodeConfigFormData>;
  name:
    | "inherit_sse_heartbeat_interval"
    | "inherit_ip_strategy"
    | "inherit_dns"
    | "inherit_block"
    | "inherit_outbound";
  label: string;
  description: string;
  inheritedText: string;
  customText: string;
}) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <div
          className={cn(
            "flex items-center justify-between gap-4 rounded-lg border p-4 transition-colors",
            field.value ? "bg-default/30" : "border-accent/30 bg-accent/5"
          )}
        >
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-sm">{label}</span>
              <Badge variant={field.value ? "secondary" : "outline"}>
                {field.value ? inheritedText : customText}
              </Badge>
            </div>
            <p className="text-muted text-xs">{description}</p>
          </div>
          <Switch
            aria-label={label}
            checked={field.value}
            onCheckedChange={field.onChange}
          />
        </div>
      )}
    />
  );
}

function InheritedPreview({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-dashed bg-default/20 p-4">
      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-accent-soft">
        <Icon className="size-4 text-muted" icon="mdi:source-branch-sync" />
      </div>
      <div className="space-y-1">
        <p className="font-medium text-sm">{title}</p>
        <p className="text-muted text-xs">{description}</p>
      </div>
    </div>
  );
}

function getFormValues(
  config: API.GetServerNodeConfigResponse
): ServerNodeConfigFormData {
  const { effective, global, override } = config;
  return {
    inherit_sse_heartbeat_interval: override.sse_heartbeat_interval == null,
    sse_heartbeat_interval:
      override.sse_heartbeat_interval ??
      effective.sse_heartbeat_interval ??
      global.sse_heartbeat_interval ??
      DEFAULT_SSE_HEARTBEAT_INTERVAL,
    inherit_ip_strategy: override.inherit_ip_strategy,
    ip_strategy: normalizeIPStrategy(
      override.inherit_ip_strategy
        ? effective.ip_strategy
        : override.ip_strategy
    ),
    inherit_dns: override.inherit_dns,
    dns: override.inherit_dns ? effective.dns || [] : override.dns || [],
    inherit_block: override.inherit_block,
    block: override.inherit_block
      ? effective.block || []
      : override.block || [],
    inherit_outbound: override.inherit_outbound,
    outbound: override.inherit_outbound
      ? effective.outbound || []
      : override.outbound || [],
  };
}

export default function ServerNodeConfig({
  server,
  onClose,
}: {
  server: API.Server;
  onClose?: () => void;
}) {
  const { t } = useTranslation("servers");
  const [open, setOpen] = useState(Boolean(onClose));
  const [saving, setSaving] = useState(false);

  const {
    data: cfgResp,
    refetch,
    isError,
    isLoading,
  } = useQuery({
    queryKey: ["getServerNodeConfig", server.id],
    queryFn: async () => {
      const { data } = await getServerNodeConfig({
        server_id: Number(server.id),
      });
      return data.data;
    },
    enabled: open,
    retry: false,
  });

  const heartbeatIntervalError = t(
    "server_config.fields.sse_heartbeat_interval_error",
    "Enter a whole number from 1 to 30 seconds."
  );
  const form = useForm<ServerNodeConfigFormData>({
    resolver: zodResolver(serverNodeConfigSchema, {
      error: (issue) =>
        issue.path?.[0] === "sse_heartbeat_interval"
          ? heartbeatIntervalError
          : undefined,
    }),
    defaultValues: {
      inherit_sse_heartbeat_interval: true,
      sse_heartbeat_interval: DEFAULT_SSE_HEARTBEAT_INTERVAL,
      inherit_ip_strategy: true,
      ip_strategy: "prefer_ipv4",
      inherit_dns: true,
      dns: [],
      inherit_block: true,
      block: [],
      inherit_outbound: true,
      outbound: [],
    },
  });

  useEffect(() => {
    if (!cfgResp) return;
    form.reset(getFormValues(cfgResp));
  }, [cfgResp, form]);

  const inheritSSEHeartbeatInterval = form.watch(
    "inherit_sse_heartbeat_interval"
  );
  const inheritIPStrategy = form.watch("inherit_ip_strategy");
  const inheritDNS = form.watch("inherit_dns");
  const inheritOutbound = form.watch("inherit_outbound");
  const inheritBlock = form.watch("inherit_block");
  const { isDirty } = form.formState;
  const globalSSEHeartbeatInterval =
    cfgResp?.global.sse_heartbeat_interval ?? DEFAULT_SSE_HEARTBEAT_INTERVAL;
  const effectiveSSEHeartbeatInterval =
    cfgResp?.effective.sse_heartbeat_interval ??
    cfgResp?.override.sse_heartbeat_interval ??
    globalSSEHeartbeatInterval;

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen && cfgResp) {
      form.reset(getFormValues(cfgResp));
    }
    setOpen(nextOpen);
    if (!nextOpen) onClose?.();
  }

  function getIPStrategyLabel(value?: string) {
    return value === "prefer_ipv6"
      ? t("server_config.fields.ip_strategy_ipv6", "Prefer IPv6")
      : t("server_config.fields.ip_strategy_ipv4", "Prefer IPv4");
  }

  async function onSubmit(values: ServerNodeConfigFormData) {
    setSaving(true);
    try {
      await updateServerNodeConfig({
        server_id: Number(server.id),
        sse_heartbeat_interval: values.inherit_sse_heartbeat_interval
          ? null
          : values.sse_heartbeat_interval,
        inherit_ip_strategy: values.inherit_ip_strategy,
        ip_strategy: values.ip_strategy,
        inherit_dns: values.inherit_dns,
        dns: values.dns,
        inherit_block: values.inherit_block,
        block: values.block,
        inherit_outbound: values.inherit_outbound,
        outbound: values.outbound.map((item) => normalizeOutboundConfig(item)),
      });
      toast.success(t("server_node_config.saveSuccess", "Saved successfully"));
      await refetch();
      handleOpenChange(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Sheet isOpen={open} onOpenChange={handleOpenChange} placement="right">
      {!onClose && (
        <Sheet.Trigger>
          <Button variant="outline">
            <Icon className="mr-2 h-4 w-4" icon="mdi:tune-variant" />
            {t("server_node_config.trigger", "Node Config")}
          </Button>
        </Sheet.Trigger>
      )}
      <Sheet.Backdrop>
        <Sheet.Content>
          <Sheet.Dialog className="w-full max-w-full gap-0 sm:max-w-4xl">
            <Sheet.Header className="border-b pr-12">
              <Sheet.Heading>
                {t("server_node_config.title", "Node configuration overrides")}
              </Sheet.Heading>
              <Description slot="description">
                {t(
                  "server_node_config.description",
                  "Choose which global settings this server inherits and which ones it overrides."
                )}
              </Description>
              <div className="flex flex-wrap gap-2 pt-2">
                <Badge>{server.name}</Badge>
                <Badge variant="outline">#{server.id}</Badge>
                {server.address ? (
                  <Badge variant="secondary">{server.address}</Badge>
                ) : null}
              </div>
            </Sheet.Header>

            <ScrollArea className="min-h-0 flex-1">
              <div className="px-4 pb-4">
                {isLoading && !cfgResp ? (
                  <div className="space-y-4 pt-4" role="status">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-28 w-full" />
                    <Skeleton className="h-40 w-full" />
                    <span className="sr-only">
                      {t("server_node_config.loading", "Loading configuration")}
                    </span>
                  </div>
                ) : null}
                {isError || !(isLoading || cfgResp) ? (
                  <Alert className="mt-4" variant="destructive">
                    <Icon icon="mdi:alert-circle-outline" />
                    <AlertTitle>
                      {t(
                        "server_node_config.loadErrorTitle",
                        "Unable to load configuration"
                      )}
                    </AlertTitle>
                    <AlertDescription>
                      <p>
                        {t(
                          "server_node_config.loadError",
                          "Nothing can be changed until the current server configuration is loaded."
                        )}
                      </p>
                      <Button
                        onClick={() => refetch()}
                        size="sm"
                        variant="outline"
                      >
                        <Icon icon="mdi:refresh" />
                        {t("server_node_config.retry", "Retry")}
                      </Button>
                    </AlertDescription>
                  </Alert>
                ) : null}
                {cfgResp ? (
                  <Form {...form}>
                    <form
                      className="pt-4"
                      id="server-node-config-form"
                      onSubmit={form.handleSubmit(onSubmit)}
                    >
                      <section className="space-y-3">
                        <ToggleField
                          control={form.control}
                          customText={t(
                            "server_node_config.modeCustom",
                            "Custom"
                          )}
                          description={t(
                            "server_node_config.sse_heartbeat_interval_summary",
                            "Global interval: {{global}} s. Currently effective: {{effective}} s.",
                            {
                              global: globalSSEHeartbeatInterval,
                              effective: effectiveSSEHeartbeatInterval,
                            }
                          )}
                          inheritedText={t(
                            "server_node_config.modeInherited",
                            "Inherited"
                          )}
                          label={t(
                            "server_node_config.inherit_sse_heartbeat_interval",
                            "Use global SSE heartbeat interval"
                          )}
                          name="inherit_sse_heartbeat_interval"
                        />
                        {!inheritSSEHeartbeatInterval && (
                          <FormField
                            control={form.control}
                            name="sse_heartbeat_interval"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>
                                  {t(
                                    "server_config.fields.sse_heartbeat_interval",
                                    "SSE heartbeat interval (seconds)"
                                  )}
                                </FormLabel>
                                <FormControl>
                                  <Input
                                    {...field}
                                    onChange={(event) => {
                                      field.onChange(
                                        event.target.value === ""
                                          ? null
                                          : event.target.valueAsNumber
                                      );
                                    }}
                                    step="any"
                                    type="number"
                                    value={field.value ?? ""}
                                  />
                                </FormControl>
                                <FormDescription>
                                  {t(
                                    "server_config.fields.sse_heartbeat_interval_desc",
                                    "Time between SSE heartbeats (1–30 seconds). A long interval may cause a CDN or proxy to close the connection."
                                  )}
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        )}
                      </section>

                      <Tabs
                        className="mt-4 min-w-0 max-w-full"
                        defaultSelectedKey="dns"
                      >
                        <TabsListContainer className="min-w-0 max-w-full">
                          <TabsList aria-label={t("sections", "Sections")}>
                            <TabsTrigger
                              className="w-auto flex-1 gap-2 whitespace-nowrap"
                              id="dns"
                            >
                              <span>
                                {t(
                                  "server_config.tabs.dns",
                                  "DNS Configuration"
                                )}
                              </span>
                              <Badge
                                className="px-1.5 py-0"
                                variant={
                                  inheritIPStrategy && inheritDNS
                                    ? "secondary"
                                    : "outline"
                                }
                              >
                                {inheritIPStrategy && inheritDNS
                                  ? t(
                                      "server_node_config.modeInherited",
                                      "Inherited"
                                    )
                                  : t(
                                      "server_node_config.modeCustom",
                                      "Custom"
                                    )}
                              </Badge>
                              <TabIndicator />
                            </TabsTrigger>
                            <TabsTrigger
                              className="w-auto flex-1 gap-2 whitespace-nowrap"
                              id="outbound"
                            >
                              <span>
                                {t(
                                  "server_config.tabs.outbound",
                                  "Outbound Rules"
                                )}
                              </span>
                              <Badge
                                className="px-1.5 py-0"
                                variant={
                                  inheritOutbound ? "secondary" : "outline"
                                }
                              >
                                {inheritOutbound
                                  ? t(
                                      "server_node_config.modeInherited",
                                      "Inherited"
                                    )
                                  : t(
                                      "server_node_config.modeCustom",
                                      "Custom"
                                    )}
                              </Badge>
                              <TabIndicator />
                            </TabsTrigger>
                            <TabsTrigger
                              className="w-auto flex-1 gap-2 whitespace-nowrap"
                              id="block"
                            >
                              <span>
                                {t("server_config.tabs.block", "Block Rules")}
                              </span>
                              <Badge
                                className="px-1.5 py-0"
                                variant={inheritBlock ? "secondary" : "outline"}
                              >
                                {inheritBlock
                                  ? t(
                                      "server_node_config.modeInherited",
                                      "Inherited"
                                    )
                                  : t(
                                      "server_node_config.modeCustom",
                                      "Custom"
                                    )}
                              </Badge>
                              <TabIndicator />
                            </TabsTrigger>
                          </TabsList>
                        </TabsListContainer>

                        <TabsContent className="space-y-4 pt-4" id="dns">
                          <section className="space-y-3">
                            <ToggleField
                              control={form.control}
                              customText={t(
                                "server_node_config.modeCustom",
                                "Custom"
                              )}
                              description={t(
                                "server_node_config.inherit_ip_strategy_desc",
                                "Turn this off to choose a different IP preference for this server."
                              )}
                              inheritedText={t(
                                "server_node_config.modeInherited",
                                "Inherited"
                              )}
                              label={t(
                                "server_node_config.inherit_ip_strategy",
                                "Use global IP strategy"
                              )}
                              name="inherit_ip_strategy"
                            />
                            {inheritIPStrategy ? (
                              <InheritedPreview
                                description={t(
                                  "server_node_config.global_ip_strategy_summary",
                                  "Current global value: {{value}}",
                                  {
                                    value: getIPStrategyLabel(
                                      cfgResp.global.ip_strategy
                                    ),
                                  }
                                )}
                                title={t(
                                  "server_node_config.globalPreview",
                                  "Using global configuration"
                                )}
                              />
                            ) : (
                              <FormField
                                control={form.control}
                                name="ip_strategy"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>
                                      {t(
                                        "server_config.fields.ip_strategy",
                                        "IP Strategy"
                                      )}
                                    </FormLabel>
                                    <Select
                                      aria-label={t(
                                        "server_config.fields.ip_strategy_placeholder",
                                        "Select IP strategy"
                                      )}
                                      onSelectionChange={(key) => {
                                        if (key != null)
                                          field.onChange(String(key));
                                      }}
                                      placeholder={t(
                                        "server_config.fields.ip_strategy_placeholder",
                                        "Select IP strategy"
                                      )}
                                      selectedKey={
                                        field.value == null
                                          ? undefined
                                          : String(field.value)
                                      }
                                    >
                                      <FormControl>
                                        <SelectTrigger>
                                          <SelectValue />
                                          <SelectIndicator />
                                        </SelectTrigger>
                                      </FormControl>
                                      <SelectContent>
                                        <ListBox>
                                          <SelectItem id="prefer_ipv4">
                                            {t(
                                              "server_config.fields.ip_strategy_ipv4",
                                              "Prefer IPv4"
                                            )}
                                          </SelectItem>
                                          <SelectItem id="prefer_ipv6">
                                            {t(
                                              "server_config.fields.ip_strategy_ipv6",
                                              "Prefer IPv6"
                                            )}
                                          </SelectItem>
                                        </ListBox>
                                      </SelectContent>
                                    </Select>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            )}
                          </section>

                          <section className="space-y-3 border-t pt-4">
                            <ToggleField
                              control={form.control}
                              customText={t(
                                "server_node_config.modeCustom",
                                "Custom"
                              )}
                              description={t(
                                "server_node_config.inherit_dns_desc",
                                "Turn this off to maintain a DNS list only for this server."
                              )}
                              inheritedText={t(
                                "server_node_config.modeInherited",
                                "Inherited"
                              )}
                              label={t(
                                "server_node_config.inherit_dns",
                                "Use global DNS configuration"
                              )}
                              name="inherit_dns"
                            />
                            {inheritDNS ? (
                              <InheritedPreview
                                description={t(
                                  "server_node_config.global_dns_summary",
                                  "{{count}} DNS entries are provided by the global configuration.",
                                  { count: cfgResp.global.dns?.length || 0 }
                                )}
                                title={t(
                                  "server_node_config.globalPreview",
                                  "Using global configuration"
                                )}
                              />
                            ) : (
                              <FormField
                                control={form.control}
                                name="dns"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel>
                                      {t(
                                        "server_config.fields.dns_config",
                                        "DNS Configuration"
                                      )}
                                    </FormLabel>
                                    <FormControl>
                                      <ArrayInput
                                        className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                                        fields={[
                                          {
                                            name: "proto",
                                            type: "select",
                                            placeholder: t(
                                              "server_config.fields.dns_proto_placeholder",
                                              "Select type"
                                            ),
                                            options: [
                                              { label: "TCP", value: "tcp" },
                                              { label: "UDP", value: "udp" },
                                              { label: "TLS", value: "tls" },
                                              {
                                                label: "HTTPS",
                                                value: "https",
                                              },
                                              { label: "QUIC", value: "quic" },
                                            ],
                                          },
                                          {
                                            name: "address",
                                            type: "text",
                                            placeholder: "8.8.8.8:53",
                                          },
                                          {
                                            name: "server_name",
                                            type: "text",
                                            placeholder: t(
                                              "server_config.fields.dns_server_name_placeholder",
                                              "TLS server name (optional)"
                                            ),
                                          },
                                          {
                                            name: "domains",
                                            type: "textarea",
                                            className: "sm:col-span-2",
                                            placeholder: t(
                                              "server_config.fields.dns_domains_placeholder",
                                              "One domain rule per line"
                                            ),
                                          },
                                        ]}
                                        onChange={(values) => {
                                          const converted = values.map(
                                            (item: any) => ({
                                              proto: item.proto,
                                              address: item.address,
                                              server_name:
                                                item.server_name || "",
                                              domains:
                                                typeof item.domains === "string"
                                                  ? splitLines(item.domains)
                                                  : item.domains || [],
                                            })
                                          );
                                          field.onChange(converted);
                                        }}
                                        value={(field.value || []).map(
                                          (item) => ({
                                            ...item,
                                            domains: Array.isArray(item.domains)
                                              ? item.domains.join("\n")
                                              : "",
                                          })
                                        )}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            )}
                          </section>
                        </TabsContent>

                        <TabsContent className="space-y-4 pt-4" id="outbound">
                          <section className="space-y-3">
                            <ToggleField
                              control={form.control}
                              customText={t(
                                "server_node_config.modeCustom",
                                "Custom"
                              )}
                              description={t(
                                "server_node_config.inherit_outbound_desc",
                                "Turn this off to define outbound routing only for this server."
                              )}
                              inheritedText={t(
                                "server_node_config.modeInherited",
                                "Inherited"
                              )}
                              label={t(
                                "server_node_config.inherit_outbound",
                                "Use global outbound rules"
                              )}
                              name="inherit_outbound"
                            />
                            {inheritOutbound ? (
                              <InheritedPreview
                                description={t(
                                  "server_node_config.global_outbound_summary",
                                  "{{count}} outbound rules are provided by the global configuration.",
                                  {
                                    count: cfgResp.global.outbound?.length || 0,
                                  }
                                )}
                                title={t(
                                  "server_node_config.globalPreview",
                                  "Using global configuration"
                                )}
                              />
                            ) : (
                              <FormField
                                control={form.control}
                                name="outbound"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormControl>
                                      <OutboundConfigInput
                                        onChange={(values) => {
                                          field.onChange(
                                            values.map((item) =>
                                              normalizeOutboundConfig(item)
                                            )
                                          );
                                        }}
                                        value={field.value || []}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            )}
                          </section>
                        </TabsContent>

                        <TabsContent className="space-y-4 pt-4" id="block">
                          <section className="space-y-3">
                            <ToggleField
                              control={form.control}
                              customText={t(
                                "server_node_config.modeCustom",
                                "Custom"
                              )}
                              description={t(
                                "server_node_config.inherit_block_desc",
                                "Turn this off to define a block list only for this server."
                              )}
                              inheritedText={t(
                                "server_node_config.modeInherited",
                                "Inherited"
                              )}
                              label={t(
                                "server_node_config.inherit_block",
                                "Use global block rules"
                              )}
                              name="inherit_block"
                            />
                            {inheritBlock ? (
                              <InheritedPreview
                                description={t(
                                  "server_node_config.global_block_summary",
                                  "{{count}} block rules are provided by the global configuration.",
                                  { count: cfgResp.global.block?.length || 0 }
                                )}
                                title={t(
                                  "server_node_config.globalPreview",
                                  "Using global configuration"
                                )}
                              />
                            ) : (
                              <FormField
                                control={form.control}
                                name="block"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormControl>
                                      <Textarea
                                        onChange={(e) => {
                                          field.onChange(
                                            splitLines(e.target.value)
                                          );
                                        }}
                                        placeholder={t(
                                          "server_config.fields.block_rules_placeholder",
                                          "One domain rule per line"
                                        )}
                                        rows={12}
                                        value={(field.value || []).join("\n")}
                                      />
                                    </FormControl>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            )}
                          </section>
                        </TabsContent>
                      </Tabs>
                    </form>
                  </Form>
                ) : null}
              </div>
            </ScrollArea>

            <Sheet.Footer className="flex-row items-center justify-between gap-3 border-t">
              <p className="text-muted text-xs">
                {isDirty
                  ? t("server_node_config.unsavedChanges", "Unsaved changes")
                  : t("server_node_config.noChanges", "No unsaved changes")}
              </p>
              <div className="flex gap-2">
                <Button
                  disabled={saving}
                  onClick={() => handleOpenChange(false)}
                  variant="outline"
                >
                  {t("actions.cancel", "Cancel")}
                </Button>
                <Button
                  disabled={isLoading || isError || !cfgResp || !isDirty}
                  form="server-node-config-form"
                  loading={saving}
                  type="submit"
                >
                  {t("actions.save", "Save")}
                </Button>
              </div>
            </Sheet.Footer>
            <Sheet.CloseTrigger aria-label="Close" />
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  );
}
