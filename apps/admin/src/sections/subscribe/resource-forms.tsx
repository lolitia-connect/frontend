// @ts-nocheck
/* biome-ignore-all lint/a11y/noLabelWithoutControl: Compound controls are wrapped for layout. */
"use client";

import {
  Description,
  Label,
  ListBox,
  Select,
  SelectPopover,
  SelectTrigger,
  SelectValue,
  Sheet,
  Tabs,
} from "@heroui/react";
import { Button } from "@workspace/ui/components/button";
import { Input } from "@workspace/ui/components/input";
import { Textarea } from "@workspace/ui/components/textarea";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { GroupOptions, optionsForType } from "./group-options";
import { RuleSetSelect } from "./rule-set-select";

type RuleSource = "remote" | "local";
const defaultRuleBehaviors = { remote: "classical", local: "classical" };

const empty = (kind: string) =>
  kind === "rule-set"
    ? {
        name: "",
        description: "",
        url: "",
        rules: [],
        config: {},
        behavior: "classical",
        format: "text",
        interval: 86_400,
        enabled: true,
      }
    : {
        name: "",
        description: "",
        type: "select",
        config: {},
        rule_set_ids: [],
        parent_id: undefined,
        preference: "proxy-first",
        builtin_key: "",
        enabled: true,
      };

function ResourceSheet({
  kind,
  title,
  trigger,
  initialValues,
  fixedParentId,
  ruleSets = [],
  onSubmit,
}: any) {
  const { t } = useTranslation("subscribe");
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState<any>(empty(kind));
  const [rulesText, setRulesText] = useState("");
  const [ruleSource, setRuleSource] = useState<RuleSource>("remote");
  const [behaviors, setBehaviors] = useState(defaultRuleBehaviors);
  const [loading, setLoading] = useState(false);
  const initialSource: RuleSource =
    initialValues && !initialValues.url?.trim() ? "local" : "remote";

  useEffect(() => {
    if (!open) return;
    const next = {
      ...empty(kind),
      ...(initialValues || {}),
      ...(fixedParentId === undefined ? {} : { parent_id: fixedParentId }),
    };
    if (kind === "rule-set") {
      setRuleSource(initialSource);
      setBehaviors({
        ...defaultRuleBehaviors,
        [initialSource]: next.behavior || "classical",
      });
      if (initialSource === "local") {
        next.format = "text";
        next.interval = 86_400;
      }
      setRulesText(
        initialSource === "local" ? (next.rules || []).join("\n") : ""
      );
    } else if (next.type === "urltest") {
      next.type = "url-test";
    } else if (next.type === "selector") {
      next.type = "select";
    }
    setValues(next);
  }, [open, initialValues, initialSource, fixedParentId, kind]);

  const set = (key: string, value: unknown) =>
    setValues((current: any) => ({ ...current, [key]: value }));

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const payload = { ...values };
    if (kind === "rule-set") {
      payload.behavior = behaviors[ruleSource];
      if (ruleSource === "remote") {
        payload.url = values.url.trim();
        payload.rules = [];
      } else {
        payload.url = "";
        payload.format = "";
        payload.interval = 0;
        payload.rules = rulesText
          .split(/\r?\n/)
          .map((rule) => rule.trim())
          .filter(Boolean);
      }
    }
    if (kind === "proxy-group") {
      payload.config = optionsForType(values.type, values.config || {});
    }
    if (values.builtin_key) {
      payload.enabled = true;
      payload.parent_id = undefined;
      payload.preference = "";
    }
    setLoading(true);
    try {
      await onSubmit(payload);
      setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Sheet isOpen={open} onOpenChange={setOpen} placement="right">
      <Sheet.Trigger>{trigger}</Sheet.Trigger>
      <Sheet.Backdrop>
        <Sheet.Content>
          <Sheet.Dialog className="w-[620px] max-w-full md:max-w-2xl">
            <Sheet.Header>
              <Sheet.Heading>{title}</Sheet.Heading>
            </Sheet.Header>
            <form
              className="flex h-[calc(100dvh-96px)] flex-col"
              onSubmit={submit}
            >
              <div className="flex-1 space-y-4 overflow-y-auto px-6 py-4">
                <label className="block space-y-1">
                  <span className="font-medium text-sm">
                    {t("resources.fields.name", "Name")}
                  </span>
                  <Input
                    onChange={(e) => set("name", e.target.value)}
                    required
                    value={values.name}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-medium text-sm">
                    {t("resources.fields.description", "Description")}
                  </span>
                  <Textarea
                    onChange={(e) => set("description", e.target.value)}
                    value={values.description || ""}
                  />
                </label>
                {kind === "proxy-group" && (
                  <GroupOptions
                    builtin={values.builtin_key}
                    kind={values.type || "select"}
                    onChange={(options) => set("config", options)}
                    onTypeChange={(kind) => set("type", kind)}
                    options={values.config || {}}
                  />
                )}
                {kind === "rule-set" && (
                  <>
                    <Select
                      className="w-full"
                      onChange={(value) =>
                        setBehaviors((current) => ({
                          ...current,
                          [ruleSource]: String(value),
                        }))
                      }
                      value={behaviors[ruleSource]}
                    >
                      <Label>
                        {t("resources.fields.behavior", "Behavior")}
                      </Label>
                      <SelectTrigger>
                        <SelectValue />
                        <Select.Indicator />
                      </SelectTrigger>
                      <SelectPopover>
                        <ListBox>
                          {Array.from(
                            new Set([
                              "classical",
                              "domain",
                              "ipcidr",
                              behaviors[ruleSource],
                            ])
                          ).map((behavior) => (
                            <ListBox.Item
                              id={behavior}
                              key={behavior}
                              textValue={behavior}
                            >
                              {behavior}
                            </ListBox.Item>
                          ))}
                        </ListBox>
                      </SelectPopover>
                      <Description>
                        {t(
                          "resources.fields.behaviorHint",
                          "Use classical for typed rules, domain for a domain list, or ipcidr for a CIDR list."
                        )}
                      </Description>
                    </Select>
                    <Tabs
                      onSelectionChange={(key) =>
                        setRuleSource(key as RuleSource)
                      }
                      selectedKey={ruleSource}
                    >
                      <Tabs.ListContainer>
                        <Tabs.List
                          aria-label={t("resources.columns.source", "Source")}
                        >
                          <Tabs.Tab id="remote">
                            {t(
                              "resources.remoteSource",
                              "Remote source (http)"
                            )}
                            <Tabs.Indicator />
                          </Tabs.Tab>
                          <Tabs.Tab id="local">
                            {t("resources.localSource", "Local rules (inline)")}
                            <Tabs.Indicator />
                          </Tabs.Tab>
                        </Tabs.List>
                      </Tabs.ListContainer>
                      <Tabs.Panel className="space-y-3" id="remote">
                        <label className="block space-y-1">
                          <span className="font-medium text-sm">
                            {t("resources.fields.url", "Remote URL")}
                          </span>
                          <Input
                            onChange={(e) => set("url", e.target.value)}
                            pattern={".*\\S.*"}
                            placeholder="https://example.com/rules.list"
                            required
                            value={values.url || ""}
                          />
                        </label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <label className="space-y-1">
                            <span className="font-medium text-sm">
                              {t("resources.fields.format", "File format")}
                            </span>
                            <Input
                              onChange={(e) => set("format", e.target.value)}
                              value={values.format || ""}
                            />
                          </label>
                          <label className="space-y-1">
                            <span className="font-medium text-sm">
                              {t(
                                "resources.fields.interval",
                                "Update interval (seconds)"
                              )}
                            </span>
                            <Input
                              min={0}
                              onChange={(e) =>
                                set("interval", Number(e.target.value))
                              }
                              type="number"
                              value={values.interval ?? 86_400}
                            />
                          </label>
                        </div>
                      </Tabs.Panel>
                      <Tabs.Panel id="local">
                        <label className="block space-y-1">
                          <span className="font-medium text-sm">
                            {t("resources.fields.rules", "Rule entries")}
                          </span>
                          <Textarea
                            className="min-h-48 font-mono text-xs"
                            onChange={(e) => setRulesText(e.target.value)}
                            placeholder={
                              "DOMAIN-SUFFIX,example.com\nIP-CIDR,10.0.0.0/8"
                            }
                            value={rulesText}
                          />
                          <span className="text-muted text-xs">
                            {t(
                              "resources.fields.rulesHint",
                              "Enter one rule per line for the inline provider payload."
                            )}
                          </span>
                        </label>
                      </Tabs.Panel>
                    </Tabs>
                    {initialValues && ruleSource !== initialSource && (
                      <p className="text-muted text-sm">
                        {t(
                          "resources.sourceChangeHint",
                          "Saving replaces the previous source with the selected one."
                        )}
                      </p>
                    )}
                  </>
                )}

                {kind === "proxy-group" && (
                  <>
                    {fixedParentId !== undefined && (
                      <div className="rounded-md border bg-default-50 px-3 py-2 text-sm">
                        {t(
                          "resources.childGroupHint",
                          "This group will be created under the selected parent."
                        )}
                      </div>
                    )}
                    {!values.builtin_key && (
                      <label className="block space-y-1">
                        <span className="font-medium text-sm">
                          {t("resources.fields.preference", "Match preference")}
                        </span>
                        <Select
                          aria-label={t(
                            "resources.fields.preference",
                            "Match preference"
                          )}
                          onChange={(value) => set("preference", String(value))}
                          value={values.preference || "proxy-first"}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectPopover>
                            <ListBox>
                              <ListBox.Item id="proxy-first">
                                {t("resources.proxyFirst", "Proxy first")}
                              </ListBox.Item>
                              <ListBox.Item id="direct-first">
                                {t("resources.directFirst", "Direct first")}
                              </ListBox.Item>
                            </ListBox>
                          </SelectPopover>
                        </Select>
                      </label>
                    )}
                    {values.builtin_key && (
                      <div className="rounded-md border bg-default-50 px-3 py-2 text-sm">
                        <span className="text-muted">
                          {t("resources.fields.preference", "Match preference")}
                          {": "}
                        </span>
                        {t("resources.notApplicable", "None")}
                      </div>
                    )}
                    {values.builtin_key === "final" ? (
                      <p className="text-muted text-sm">
                        {t(
                          "resources.finalMatch",
                          "The last MATCH rule sends unmatched traffic to this group."
                        )}
                      </p>
                    ) : (
                      <RuleSetSelect
                        onChange={(ids) => set("rule_set_ids", ids)}
                        ruleSets={ruleSets}
                        value={values.rule_set_ids || []}
                      />
                    )}
                  </>
                )}

                {!values.builtin_key && (
                  <p className="text-muted text-xs">
                    {t(
                      "resources.fields.enabledHint",
                      "Enable or disable this resource directly from the list."
                    )}
                  </p>
                )}
              </div>
              <Sheet.Footer className="flex-row justify-end gap-2 border-t pt-3">
                <Button
                  onClick={() => setOpen(false)}
                  type="button"
                  variant="outline"
                >
                  {t("actions.cancel", "Cancel")}
                </Button>
                <Button loading={loading} type="submit">
                  {t("actions.save", "Save")}
                </Button>
              </Sheet.Footer>
            </form>
            <Sheet.CloseTrigger aria-label="Close" />
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  );
}

export function RuleSetForm(props: any) {
  const { t } = useTranslation("subscribe");
  return (
    <ResourceSheet
      {...props}
      kind="rule-set"
      title={props.title}
      trigger={props.trigger || <Button>{t("actions.add", "Add")}</Button>}
    />
  );
}

export function ProxyGroupForm(props: any) {
  const { t } = useTranslation("subscribe");
  return (
    <ResourceSheet
      {...props}
      kind="proxy-group"
      title={props.title}
      trigger={props.trigger || <Button>{t("actions.add", "Add")}</Button>}
    />
  );
}
