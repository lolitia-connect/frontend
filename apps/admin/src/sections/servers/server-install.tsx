"use client";

import { Modal, toast } from "@heroui/react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Label } from "@workspace/ui/components/label";
import { BlockLoading } from "@workspace/ui/composed/block-loading";
import { useQuery } from "@workspace/ui/hooks/query";
import { getSystemNodeConfig as getNodeConfig } from "@workspace/ui/services/admin/admin";
import {
  type ChangeEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useTranslation } from "react-i18next";

type Props = {
  server: API.Server;
  onClose: () => void;
};

export default function ServerInstall({ server, onClose }: Props) {
  const { t } = useTranslation("servers");
  const [domain, setDomain] = useState("");

  const { data: cfgResp, isLoading } = useQuery({
    queryKey: ["getNodeConfig"],
    queryFn: async () => {
      const { data } = await getNodeConfig();
      return data.data as API.NodeConfig | undefined;
    },
  });

  useEffect(() => {
    setDomain(
      localStorage.getItem("API_HOST") ||
        process.env.NEXT_PUBLIC_API_BASE_URL ||
        window.location.origin
    );
  }, []);

  const installCommand = useMemo(() => {
    const secret = cfgResp?.node_secret ?? "";
    return `wget -N https://raw.githubusercontent.com/lolitia-connect/node-backend/master/scripts/install.sh && bash install.sh --api-host ${domain} --server-id ${server.id} --secret-key ${secret}`;
  }, [domain, server.id, cfgResp?.node_secret]);

  async function handleCopy() {
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(installCommand);
      } else {
        // fallback for environments without clipboard API
        const el = document.createElement("textarea");
        el.value = installCommand;
        document.body.appendChild(el);
        el.select();
        document.execCommand("copy");
        document.body.removeChild(el);
      }
      toast.success(t("copied", "Copied"));
      onClose();
    } catch {
      toast.danger(t("copyFailed", "Copy failed"));
    }
  }

  const onDomainChange = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    setDomain(e.target.value);
    localStorage.setItem("API_HOST", e.target.value);
  }, []);
  return (
    <Modal.Backdrop isOpen onOpenChange={(open) => !open && onClose()}>
      <Modal.Container>
        <Modal.Dialog className="w-[720px] max-w-full md:max-w-3xl">
          <Modal.Header>
            <Modal.Heading>
              {t("oneClickInstall", "One-click Install")}
            </Modal.Heading>
          </Modal.Header>

          <div className="space-y-4">
            <div>
              <Label>{t("apiHost", "API Host")}</Label>
              <div className="flex items-center gap-2">
                <Input
                  onChange={onDomainChange}
                  placeholder={t("apiHostPlaceholder", "http(s)://example.com")}
                  value={domain}
                />
              </div>
            </div>

            <div>
              <Label>{t("installCommand", "Install command")}</Label>
              {isLoading ? (
                <BlockLoading minHeight="5.5rem" surface={false} />
              ) : (
                <textarea
                  aria-label={t("installCommand", "Install command")}
                  className="min-h-[88px] w-full rounded border p-2 font-mono text-sm"
                  readOnly
                  value={installCommand}
                />
              )}
            </div>
          </div>

          <Modal.Footer className="flex-row justify-end gap-2 pt-3">
            <Button onClick={onClose} variant="outline">
              {t("close", "Close")}
            </Button>
            <Button disabled={isLoading || !cfgResp} onClick={handleCopy}>
              {t("copyAndClose", "Copy and Close")}
            </Button>
          </Modal.Footer>
          <Modal.CloseTrigger aria-label="Close" />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
