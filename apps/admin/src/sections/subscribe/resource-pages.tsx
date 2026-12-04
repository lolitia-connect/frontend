// @ts-nocheck
"use client";

import { toast } from "@heroui/react";
import { Badge } from "@workspace/ui/components/badge";
import { Button } from "@workspace/ui/components/button";
import { Switch } from "@workspace/ui/components/switch";
import { ConfirmButton } from "@workspace/ui/composed/confirm-button";
import { Icon } from "@workspace/ui/composed/icon";
import {
  ProTable,
  type ProTableActions,
} from "@workspace/ui/composed/pro-table/pro-table";
import { SortableList } from "@workspace/ui/composed/sortable-list";
import { useIsMobile } from "@workspace/ui/hooks/use-mobile";
import {
  createSubscribeProxyGroup,
  createSubscribeRuleSet,
  deleteSubscribeProxyGroup,
  deleteSubscribeRuleSet,
  getSubscribeProxyGroupList,
  getSubscribeRuleSetList,
  sortSubscribeProxyGroups,
  updateSubscribeProxyGroup,
  updateSubscribeRuleSet,
} from "@workspace/ui/services/admin/subscription-resources";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { BoundRuleSetSummary } from "./bound-rule-set-summary";
import { ProxyGroupForm, RuleSetForm } from "./resource-forms";

function RuleSetDeleteTrigger({ groupNames, groupsLoaded }: any) {
  const { t } = useTranslation("subscribe");
  const isDisabled = !groupsLoaded || groupNames.length > 0;
  const reason = groupsLoaded
    ? t(
        "resources.referencedRuleSet",
        "This rule set is used by these groups and cannot be deleted: {{groups}}",
        { groups: groupNames.join(", ") }
      )
    : t(
        "resources.checkingRuleSetReferences",
        "Checking rule set references..."
      );
  return (
    <Button
      aria-label={isDisabled ? reason : t("actions.delete", "Delete")}
      disabled={isDisabled}
      variant="destructive"
    >
      {t("actions.delete", "Delete")}
    </Button>
  );
}

export function RuleSets() {
  const { t } = useTranslation("subscribe");
  const ref = useRef<ProTableActions>(null);
  const [loading, setLoading] = useState(false);
  const [groups, setGroups] = useState<any[]>([]);
  const [groupsLoaded, setGroupsLoaded] = useState(false);

  useEffect(() => {
    allResources(getSubscribeProxyGroupList)
      .then((items) => {
        setGroups(items);
        setGroupsLoaded(true);
      })
      .catch((error) => {
        console.error("Failed to load proxy group references:", error);
        toast.danger(t("resources.loadFailed", "Failed to load resources"));
      });
  }, [t]);

  const referencesByRuleSet = useMemo(() => {
    const references = new Map<string, string[]>();
    for (const group of groups) {
      for (const id of group.rule_set_ids || []) {
        const key = String(id);
        const names = references.get(key) || [];
        names.push(group.name);
        references.set(key, names);
      }
    }
    return references;
  }, [groups]);

  const save = async (values: any, row?: any) => {
    setLoading(true);
    try {
      if (row) await updateSubscribeRuleSet({ ...values, id: row.id });
      else await createSubscribeRuleSet(values);
      toast.success(
        t(
          row ? "actions.updateSuccess" : "actions.createSuccess",
          row ? "Updated successfully" : "Created successfully"
        )
      );
      ref.current?.refresh();
    } finally {
      setLoading(false);
    }
  };

  const toggleEnabled = async (row: any, enabled: boolean) => {
    setLoading(true);
    try {
      await updateSubscribeRuleSet({ ...row, enabled });
      ref.current?.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProTable
      action={ref}
      actions={{
        render: (row) => [
          <RuleSetForm
            initialValues={row}
            key="edit"
            onSubmit={(values: any) => save(values, row)}
            title={t("resources.editRuleSet", "Edit rule set")}
            trigger={
              <Button variant="outline">{t("actions.edit", "Edit")}</Button>
            }
          />,
          <ConfirmButton
            cancelText={t("actions.cancel", "Cancel")}
            confirmText={t("actions.confirm", "Confirm")}
            description={t(
              "resources.deleteWarning",
              "This action cannot be undone."
            )}
            key="delete"
            onConfirm={async () => {
              await deleteSubscribeRuleSet(row.id);
              ref.current?.refresh();
            }}
            title={t("actions.confirmDelete", "Confirm Delete")}
            trigger={
              <RuleSetDeleteTrigger
                groupNames={referencesByRuleSet.get(String(row.id)) || []}
                groupsLoaded={groupsLoaded}
              />
            }
          />,
        ],
      }}
      aria-label={t("resources.ruleSetsTitle", "Rule sets")}
      columns={[
        { accessorKey: "name", header: t("resources.columns.name", "Name") },
        {
          id: "source",
          header: t("resources.columns.source", "Source"),
          cell: ({ row }: any) => (
            <Badge variant="secondary">
              {row.original.url
                ? t("resources.remoteSource", "Remote source (http)")
                : t("resources.localSource", "Local rules (inline)")}
            </Badge>
          ),
        },
        {
          accessorKey: "url",
          header: t("resources.columns.contents", "URL / rule count"),
          cell: ({ row }: any) =>
            row.original.url ||
            t("resources.localRuleCount", "{{count}} rules", {
              count: row.original.rules?.length || 0,
            }),
        },
        {
          accessorKey: "behavior",
          header: t("resources.fields.behavior", "Behavior"),
          cell: ({ row }: any) => row.original.behavior || "classical",
        },
        {
          id: "references",
          header: t("resources.referenceGroups", "Bound groups"),
          cell: ({ row }: any) =>
            referencesByRuleSet.get(String(row.original.id))?.join(", ") ||
            t("resources.noGroupReferences", "No groups"),
        },
        {
          accessorKey: "enabled",
          header: t("resources.columns.enabled", "Enabled"),
          cell: ({ row }: any) => (
            <Switch
              aria-label={t("resources.fields.enabled", "Enabled")}
              checked={row.original.enabled !== false}
              disabled={loading}
              onCheckedChange={(enabled) =>
                toggleEnabled(row.original, enabled)
              }
            />
          ),
        },
      ]}
      header={{
        title: (
          <h2 className="font-semibold text-lg">
            {t("resources.ruleSetsTitle", "Rule sets")}
          </h2>
        ),
        toolbar: (
          <RuleSetForm
            loading={loading}
            onSubmit={(values: any) => save(values)}
            title={t("resources.addRuleSet", "Add rule set")}
          />
        ),
      }}
      request={async (pagination: any) => {
        const { data } = await getSubscribeRuleSetList(pagination);
        return { list: data?.data?.list || [], total: data?.data?.total || 0 };
      }}
    />
  );
}

function GroupSiblings({ items, parentId, onReorder, ...props }: any) {
  const { t } = useTranslation("subscribe");
  const auto = items.find((g) => g.builtin_key === "auto");
  const direct = items.find((g) => g.builtin_key === "direct");
  const proxy = items.find((g) => g.builtin_key === "proxy");
  const final = items.find((g) => g.builtin_key === "final");
  const fixed = new Set([auto, direct, proxy, final].filter(Boolean));
  const movable = items.filter((g) => !fixed.has(g));
  const row = (group, handle = <span className="size-8 shrink-0" />) => (
    <GroupRow
      {...props}
      dragHandle={handle}
      group={group}
      key={group.id}
      onReorder={onReorder}
    />
  );
  return (
    <div className="w-max min-w-full">
      {auto && row(auto)}
      {direct && row(direct)}
      {proxy && row(proxy)}
      <SortableList
        disabled={props.loading}
        items={movable}
        label={(group) =>
          t("resources.reorderGroup", "Reorder {{name}}", {
            name: group.name,
          })
        }
        onReorder={(ids) =>
          onReorder(
            [
              ...(auto ? [String(auto.id)] : []),
              ...(direct ? [String(direct.id)] : []),
              ...(proxy ? [String(proxy.id)] : []),
              ...ids,
              ...(final ? [String(final.id)] : []),
            ],
            parentId
          )
        }
      >
        {row}
      </SortableList>
      {final && row(final)}
    </div>
  );
}

function GroupRow({
  group,
  dragHandle,
  onReorder,
  childrenByParent,
  depth,
  expandedIds,
  isMobile,
  ruleSets,
  loading,
  onToggle,
  onSave,
  onDelete,
  onToggleEnabled,
}: any) {
  const { t } = useTranslation("subscribe");
  const children = childrenByParent.get(String(group.id)) || [];
  const isExpanded = expandedIds.has(String(group.id));
  const boundRuleSets = (group.rule_set_ids || [])
    .map((id: number | string) =>
      ruleSets.find((rule: any) => String(rule.id) === String(id))
    )
    .filter(Boolean);
  const bindingSummary =
    group.builtin_key === "final" ? (
      <span className="text-muted text-xs">MATCH</span>
    ) : (
      <BoundRuleSetSummary
        compact={isMobile}
        groupName={group.name}
        ruleSets={boundRuleSets}
      />
    );

  return (
    <div
      className={
        depth === 0 ? "border-default-200 border-b" : "bg-default-50/40"
      }
      key={group.id}
    >
      <div
        className="flex min-w-[940px] items-center gap-3 px-3 py-2.5 transition-colors hover:bg-default-100"
        style={{ paddingLeft: `${12 + depth * 28}px` }}
      >
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {dragHandle}
          {children.length > 0 ? (
            <Button
              aria-label={
                isExpanded
                  ? t("resources.collapseGroup", "Collapse group")
                  : t("resources.expandGroup", "Expand group")
              }
              className="shrink-0"
              onClick={() => onToggle(group.id)}
              size="icon"
              variant="ghost"
            >
              <Icon
                className={`size-4 transition-transform ${isExpanded ? "" : "-rotate-90"}`}
                icon="mdi:chevron-down"
              />
            </Button>
          ) : (
            <span className="flex size-8 shrink-0 items-center justify-center">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full bg-default-400"
                data-slot="group-leaf-indicator"
              />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {isMobile && bindingSummary}
              <span className="truncate font-medium">{group.name}</span>
              {group.builtin_key && (
                <Badge variant="secondary">
                  {t("resources.builtin", "Built-in")}
                </Badge>
              )}
              {group.config?.hidden && (
                <Badge variant="secondary">
                  {t("resources.groupOptions.hiddenBadge", "Hidden")}
                </Badge>
              )}
              {!group.enabled && (
                <Badge variant="secondary">
                  {t("resources.disabled", "Disabled")}
                </Badge>
              )}
            </div>
            {group.description && (
              <p className="mt-0.5 truncate text-muted text-xs">
                {group.description}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-xs">
          <span className="text-muted">
            {t("resources.columns.preference", "Preference")}:
          </span>
          <Badge>
            {group.builtin_key
              ? t("resources.notApplicable", "None")
              : group.preference === "direct-first"
                ? t("resources.directFirst", "Direct first")
                : t("resources.proxyFirst", "Proxy first")}
          </Badge>
          {!isMobile && bindingSummary}
        </div>

        <div
          aria-label={group.name}
          className="flex shrink-0 items-center gap-1"
          role="group"
        >
          {!group.builtin_key && (
            <>
              <Switch
                aria-label={`${t("resources.fields.enabled", "Enabled")}: ${group.name}`}
                checked={group.enabled !== false}
                disabled={loading}
                onCheckedChange={(enabled) => onToggleEnabled(group, enabled)}
              />
              <ProxyGroupForm
                fixedParentId={group.id}
                loading={loading}
                onSubmit={(values: any) => onSave(values)}
                ruleSets={ruleSets}
                title={t("resources.addChildGroup", "Add child group")}
                trigger={
                  <Button variant="ghost">
                    {t("resources.addChildGroup", "Add child group")}
                  </Button>
                }
              />
            </>
          )}
          <ProxyGroupForm
            initialValues={group}
            loading={loading}
            onSubmit={(values: any) => onSave(values, group)}
            ruleSets={ruleSets}
            title={t("resources.editGroup", "Edit group")}
            trigger={
              <Button variant="outline">{t("actions.edit", "Edit")}</Button>
            }
          />
          {!group.builtin_key && (
            <ConfirmButton
              cancelText={t("actions.cancel", "Cancel")}
              confirmText={t("actions.confirm", "Confirm")}
              description={t(
                "resources.deleteGroupWarning",
                "Delete this group? Move or delete its child groups first."
              )}
              onConfirm={() => onDelete(group)}
              title={t("actions.confirmDelete", "Confirm Delete")}
              trigger={
                <Button variant="destructive">
                  {t("actions.delete", "Delete")}
                </Button>
              }
            />
          )}
        </div>
      </div>

      {isExpanded && children.length > 0 && (
        <GroupSiblings
          childrenByParent={childrenByParent}
          depth={depth + 1}
          expandedIds={expandedIds}
          isMobile={isMobile}
          items={children}
          loading={loading}
          onDelete={onDelete}
          onReorder={onReorder}
          onSave={onSave}
          onToggle={onToggle}
          onToggleEnabled={onToggleEnabled}
          parentId={String(group.id)}
          ruleSets={ruleSets}
        />
      )}
    </div>
  );
}

async function allResources<T>(
  loadPage: (params: {
    page: number;
    size: number;
  }) => Promise<{ data?: { data?: { list?: T[]; total?: number } } }>
) {
  const items: T[] = [];
  const size = 1000;
  for (let page = 1; ; page++) {
    const { data } = await loadPage({ page, size });
    const batch = data?.data?.list || [];
    items.push(...batch);
    if (items.length >= (data?.data?.total ?? items.length)) return items;
    if (!batch.length) throw new Error("Resource list changed while paging");
  }
}

export function ProxyGroups() {
  const { t } = useTranslation("subscribe");
  const isMobile = useIsMobile();
  const [ruleSets, setRuleSets] = useState<any[]>([]);
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const loadResources = useCallback(async () => {
    setLoading(true);
    try {
      const [rules, groupData] = await Promise.all([
        allResources(getSubscribeRuleSetList),
        allResources(getSubscribeProxyGroupList),
      ]);
      setRuleSets(rules);
      setGroups(groupData);
    } catch (error) {
      console.error("Failed to load subscription resources:", error);
      toast.danger(t("resources.loadFailed", "Failed to load resources"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  const save = async (values: any, row?: any) => {
    setLoading(true);
    try {
      if (row) await updateSubscribeProxyGroup({ ...values, id: row.id });
      else await createSubscribeProxyGroup(values);
      toast.success(
        t(
          row ? "actions.updateSuccess" : "actions.createSuccess",
          row ? "Updated successfully" : "Created successfully"
        )
      );
      await loadResources();
      if (!row && values.parent_id !== undefined) {
        setExpanded((current) => {
          const next = new Set(current);
          next.add(String(values.parent_id));
          return next;
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleEnabled = async (group: any, enabled: boolean) => {
    setLoading(true);
    try {
      await updateSubscribeProxyGroup({ ...group, enabled });
      await loadResources();
    } finally {
      setLoading(false);
    }
  };

  const remove = async (group: any) => {
    await deleteSubscribeProxyGroup(group.id);
    await loadResources();
  };

  const reorder = async (ids: string[], parentId?: string) => {
    if (loading) return;
    setLoading(true);
    try {
      await sortSubscribeProxyGroups(ids, parentId);
    } catch {
      toast.danger(t("resources.reorderFailed", "Could not save group order"));
    } finally {
      await loadResources();
    }
  };

  const { roots, childrenByParent } = useMemo(() => {
    const byID = new Set(groups.map((group) => String(group.id)));
    const children = new Map<string, any[]>();
    const top: any[] = [];
    for (const group of groups) {
      const parent = group.parent_id ? String(group.parent_id) : "";
      if (!(parent && byID.has(parent))) {
        top.push(group);
        continue;
      }
      const siblings = children.get(parent) || [];
      siblings.push(group);
      children.set(parent, siblings);
    }
    return { roots: top, childrenByParent: children };
  }, [groups]);

  const allExpandableIds = useMemo(
    () =>
      groups
        .filter(
          (group) => (childrenByParent.get(String(group.id)) || []).length
        )
        .map((group) => String(group.id)),
    [childrenByParent, groups]
  );

  const toggle = (id: string | number) => {
    setExpanded((current) => {
      const next = new Set(current);
      const key = String(id);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-semibold text-lg">
            {t("resources.groupsTitle", "Proxy groups")}
          </h2>
          <p className="mt-1 text-muted text-sm">
            {t(
              "resources.groupTreeDescription",
              "Child groups match before their parents; groups without a parent are listed independently."
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            onClick={() => setExpanded(new Set(allExpandableIds))}
            variant="outline"
          >
            {t("resources.expandAll", "Expand all")}
          </Button>
          <Button onClick={() => setExpanded(new Set())} variant="outline">
            {t("resources.collapseAll", "Collapse all")}
          </Button>
          <ProxyGroupForm
            loading={loading}
            onSubmit={save}
            ruleSets={ruleSets}
            title={t("resources.addGroup", "Add root group")}
          />
        </div>
      </div>

      {loading && groups.length === 0 ? (
        <div className="rounded-lg border p-6 text-muted text-sm">
          {t("resources.loading", "Loading resources...")}
        </div>
      ) : roots.length === 0 ? (
        <div className="rounded-lg border p-6 text-muted text-sm">
          {t("resources.noGroups", "No proxy groups available")}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-content1">
          <GroupSiblings
            childrenByParent={childrenByParent}
            depth={0}
            expandedIds={expanded}
            isMobile={isMobile}
            items={roots}
            loading={loading}
            onDelete={remove}
            onReorder={reorder}
            onSave={save}
            onToggle={toggle}
            onToggleEnabled={toggleEnabled}
            ruleSets={ruleSets}
          />
        </div>
      )}
    </div>
  );
}
