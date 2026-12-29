"use client";

import { Dropdown, toast } from "@heroui/react";
import { Button, buttonVariants } from "@workspace/ui/components/button";
import { ConfirmButton } from "@workspace/ui/composed/confirm-button";
import { Link } from "@workspace/ui/lib/router-compat";
import {
  createServer,
  deleteServer,
  getServerProtocols,
  requestServerUpdate,
  updateServer,
} from "@workspace/ui/services/admin/server";
import {
  ArrowUpCircle,
  Copy,
  Ellipsis,
  SlidersHorizontal,
  Terminal,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useServerStore } from "@/stores/server";
import ServerForm from "./server-form";
import ServerInstall from "./server-install";
import ServerNodeConfig from "./server-node-config";

export function serverDetailPath(id: string) {
  return `/dashboard/servers/${encodeURIComponent(id)}`;
}

type ServerAction = "install" | "configure" | "update" | "delete";

export function ServerActions({
  server,
  canDelete,
  refresh,
  onDeleted,
  compact = false,
}: {
  server: API.Server;
  canDelete: boolean;
  refresh: () => void;
  onDeleted?: () => void;
  compact?: boolean;
}) {
  const { t } = useTranslation("servers");
  const [action, setAction] = useState<ServerAction | null>(null);
  const [saving, setSaving] = useState(false);
  const [preparing, setPreparing] = useState<"copy" | "edit">();
  const [editor, setEditor] = useState<API.Server>();
  const fetchServers = useServerStore((state) => state.fetchServers);
  const close = () => setAction(null);
  const deletionBlocked = !canDelete || server.update_pending;

  async function prepare(mode: "copy" | "edit") {
    if (preparing) return;
    setPreparing(mode);
    try {
      // The detail endpoint omits sensitive protocol settings. Never write its redacted values back.
      const protocols =
        compact || !server.protocols?.length
          ? (server.protocols ?? [])
          : (await getServerProtocols({ id: server.id })).data.data?.protocols;
      if (!Array.isArray(protocols)) {
        toast.danger(
          t("protocolLoadFailed", "Could not load protocol settings")
        );
        return;
      }
      if (mode === "edit") {
        setEditor({ ...server, protocols });
        return;
      }
      const { name, country, city, address } = server;
      await createServer({ name, country, city, address, protocols });
      toast.success(t("copied", "Copied"));
      refresh();
      fetchServers();
    } catch {
      // The request interceptor displays the API error.
    } finally {
      setPreparing(undefined);
    }
  }

  const actions = [
    {
      id: "install",
      label: t("install", "Install"),
      icon: Terminal,
      run: () => setAction("install"),
    },
    {
      id: "configure",
      label: t("server_node_config.trigger", "Node Config"),
      icon: SlidersHorizontal,
      run: () => setAction("configure"),
    },
    {
      id: "update",
      label: t("updateServer", "Update server"),
      icon: ArrowUpCircle,
      run: () => setAction("update"),
      disabled: server.update_pending,
    },
    ...(compact
      ? [
          {
            id: "copy",
            label: t("copy", "Copy"),
            icon: Copy,
            run: () => prepare("copy"),
            disabled: Boolean(preparing),
          },
        ]
      : []),
    {
      id: "delete",
      label: t("delete", "Delete"),
      icon: Trash2,
      run: () => setAction("delete"),
      disabled: deletionBlocked,
    },
  ];
  const more = t("moreActions", "More actions");

  return (
    <>
      {compact && (
        <Link
          className={buttonVariants({ variant: "secondary" })}
          to={serverDetailPath(server.id)}
        >
          {t("details", "Details")}
        </Link>
      )}
      <Button
        disabled={Boolean(preparing)}
        loading={preparing === "edit"}
        onClick={() => prepare("edit")}
        variant="outline"
      >
        {t("edit", "Edit")}
      </Button>
      {editor && (
        <ServerForm
          initialValues={editor}
          loading={saving}
          onClose={() => setEditor(undefined)}
          onSubmit={async (values) => {
            setSaving(true);
            try {
              await updateServer({
                ...values,
                id: server.id,
              } as API.UpdateServerRequest);
              toast.success(t("updated", "Updated"));
              refresh();
              fetchServers();
              return true;
            } catch {
              return false;
            } finally {
              setSaving(false);
            }
          }}
          title={t("drawerEditTitle", "Edit Server")}
        />
      )}
      {compact ? (
        <Dropdown>
          <Button aria-label={more} size="icon" title={more} variant="outline">
            <Ellipsis aria-hidden="true" className="size-4" />
          </Button>
          <Dropdown.Popover placement="bottom end">
            <Dropdown.Menu aria-label={more}>
              {actions.map(({ id, label, icon: Icon, disabled, run }) => (
                <Dropdown.Item
                  className={
                    id === "delete"
                      ? "mt-1 border-separator border-t text-danger"
                      : undefined
                  }
                  id={id}
                  isDisabled={disabled}
                  key={id}
                  onAction={run}
                  textValue={label}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      ) : (
        actions.map(({ id, label, icon: Icon, disabled, run }) => (
          <Button
            className={id === "delete" ? "text-danger" : undefined}
            disabled={disabled}
            key={id}
            onClick={run}
            variant={id === "update" ? "default" : "outline"}
          >
            <Icon aria-hidden="true" className="size-4" />
            {label}
          </Button>
        ))
      )}
      {action === "install" && (
        <ServerInstall onClose={close} server={server} />
      )}
      {action === "configure" && (
        <ServerNodeConfig onClose={close} server={server} />
      )}
      {action === "update" && !server.update_pending && (
        <ConfirmButton
          cancelText={t("cancel", "Cancel")}
          confirmText={t("confirm", "Confirm")}
          description={`${server.name} · #${server.id} — ${t("updateConfirmDesc", "The server will download and install the latest release; the current version is retained if installation fails.")}`}
          isOpen
          onConfirm={async () => {
            await requestServerUpdate({ id: server.id });
            toast.success(t("updateQueued", "Update command dispatched"));
            refresh();
          }}
          onOpenChange={close}
          title={t("updateConfirmTitle", "Dispatch server update?")}
          trigger={null}
        />
      )}
      {action === "delete" && !deletionBlocked && (
        <ConfirmButton
          cancelText={t("cancel", "Cancel")}
          confirmText={t("confirm", "Confirm")}
          description={`${server.name} · #${server.id} — ${t("confirmDeleteDesc", "This action cannot be undone.")}`}
          isOpen
          onConfirm={async () => {
            await deleteServer({ id: server.id });
            toast.success(t("deleted", "Deleted"));
            (onDeleted ?? refresh)();
            fetchServers();
          }}
          onOpenChange={close}
          title={t("confirmDeleteTitle", "Delete this server?")}
          trigger={null}
        />
      )}
    </>
  );
}
