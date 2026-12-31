"use client";

import {
  Description,
  Sheet,
  Button as SheetButton,
  toast,
} from "@heroui/react";
import { Button } from "@workspace/ui/components/button";
import { Label } from "@workspace/ui/components/label";
import { ScrollArea } from "@workspace/ui/components/scroll-area";
import { EnhancedInput } from "@workspace/ui/composed/enhanced-input";
import { Icon } from "@workspace/ui/composed/icon";
import { useQueryClient } from "@workspace/ui/hooks/query";
import { updateAlyraConfig } from "@workspace/ui/services/admin/alyra";
import { type FormEvent, useId, useState } from "react";
import { useTranslation } from "react-i18next";

import {
  alyraConfigKey,
  alyraStateKey,
  useForwardOptions,
} from "./alyra-queries";
import AlyraUnboundForwards from "./alyra-unbound-forwards";

export default function AlyraConnectionSheet() {
  const { t } = useTranslation("nodes");
  const [open, setOpen] = useState(false);
  const [urlDraft, setURLDraft] = useState<string>();
  const [apiKey, setAPIKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputID = useId();
  const queryClient = useQueryClient();
  const { config, state } = useForwardOptions(open);
  const apiURL = urlDraft ?? config.data?.api_url ?? "";
  const title = t("alyra.title", "Alyra connection");

  function close() {
    setOpen(false);
    setURLDraft(undefined);
    setAPIKey("");
    setError("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || config.isLoading || !apiURL.trim()) return;
    setBusy(true);
    setError("");
    try {
      await updateAlyraConfig({
        api_url: apiURL.trim(),
        ...(apiKey.trim() ? { api_key: apiKey.trim() } : {}),
      });
      close();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: alyraConfigKey }),
        queryClient.invalidateQueries({ queryKey: alyraStateKey }),
      ]);
      toast.success(t("alyra.connected", "Connected and saved"));
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : t("alyra.failed", "The operation failed. Please retry.")
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      isDismissable={!busy}
      isOpen={open}
      onOpenChange={(next) => {
        if (busy) return;
        if (next) setOpen(true);
        else close();
      }}
      placement="right"
    >
      <Sheet.Trigger>
        <SheetButton
          aria-describedby={`${inputID}-hint`}
          aria-labelledby={`${inputID}-title`}
          className="settings-option justify-between"
          variant="ghost"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50">
              <Icon
                className="h-5 w-5 text-primary-500"
                icon="mdi:resistor-nodes"
              />
            </span>
            <span className="flex-1">
              <span className="block font-medium" id={`${inputID}-title`}>
                {title}
              </span>
              <span className="block text-muted text-sm" id={`${inputID}-hint`}>
                {t(
                  "alyra.cardHint",
                  "Set the Alyra API address and API key for L4 forwarding."
                )}
              </span>
            </span>
          </span>
          <Icon className="size-6" icon="mdi:chevron-right" />
        </SheetButton>
      </Sheet.Trigger>
      <Sheet.Backdrop>
        <Sheet.Content>
          <Sheet.Dialog className="w-[600px] max-w-full md:max-w-3xl">
            <Sheet.Header>
              <Sheet.Heading>{title}</Sheet.Heading>
              <Description slot="description">
                {t(
                  "alyra.description",
                  "Configure the API connection here. Manage forwarding at the bottom of each node’s create or edit form."
                )}
              </Description>
            </Sheet.Header>
            <ScrollArea className="px-6">
              <form
                className="space-y-3 pt-4"
                id={`${inputID}-form`}
                onSubmit={save}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor={`${inputID}-url`}>
                      {t("alyra.apiURL", "API address")}
                    </Label>
                    <EnhancedInput
                      autoComplete="off"
                      disabled={busy || config.isLoading}
                      id={`${inputID}-url`}
                      onValueChange={(value) => setURLDraft(String(value))}
                      placeholder="https://alyra.example.com"
                      required
                      type="url"
                      value={apiURL}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor={`${inputID}-key`}>
                      {t("alyra.apiKey", "API key")}
                    </Label>
                    <EnhancedInput
                      autoComplete="new-password"
                      disabled={busy || config.isLoading}
                      id={`${inputID}-key`}
                      onValueChange={(value) => setAPIKey(String(value))}
                      placeholder={
                        config.data?.has_api_key
                          ? t(
                              "alyra.keySaved",
                              "Configured; leave empty to keep"
                            )
                          : t(
                              "alyra.keyFormat",
                              "Enter your API key, e.g. a1b2c3…"
                            )
                      }
                      type="password"
                      value={apiKey}
                    />
                  </div>
                </div>
                {(error ||
                  config.isError ||
                  state.isError ||
                  state.data?.error) && (
                  <p className="text-danger text-sm" role="alert">
                    {error ||
                      state.data?.error ||
                      t("alyra.failed", "The operation failed. Please retry.")}
                  </p>
                )}
                <AlyraUnboundForwards
                  loading={state.isFetching}
                  refresh={state.refetch}
                  state={state.data?.error ? undefined : state.data}
                />
              </form>
            </ScrollArea>
            <Sheet.Footer className="flex-row justify-end gap-2 pt-3">
              <Button
                disabled={busy}
                onClick={close}
                type="button"
                variant="outline"
              >
                {t("cancel", "Cancel")}
              </Button>
              <Button
                disabled={config.isLoading || !apiURL.trim()}
                form={`${inputID}-form`}
                loading={busy}
                type="submit"
              >
                {t("alyra.save", "Connect and save")}
              </Button>
            </Sheet.Footer>
            <Sheet.CloseTrigger
              aria-label={t("components:close", "Close")}
              isDisabled={busy}
            />
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  );
}
