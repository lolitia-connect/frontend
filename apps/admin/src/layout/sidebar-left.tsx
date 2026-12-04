"use client";

import { Popover } from "@heroui/react";

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@workspace/ui/components/sidebar";
import { Icon } from "@workspace/ui/composed/icon";
import { Link } from "@workspace/ui/lib/router-compat";
import { cn } from "@workspace/ui/lib/utils";
import { usePathname } from "next/navigation";
import React, { useState } from "react";
import { useGlobalStore } from "@/stores/global";
import { type NavItem, useNavs } from "./navs";

function hasChildren(obj: any): obj is { items: any[] } {
  return (
    obj && Array.isArray((obj as any).items) && (obj as any).items.length > 0
  );
}

export function SidebarLeft({
  ...props
}: React.ComponentProps<typeof Sidebar>) {
  const { common } = useGlobalStore();
  const { site } = common;
  const navs = useNavs();
  const pathname = usePathname();
  const { state, isMobile } = useSidebar();

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [openFlyout, setOpenFlyout] = useState<string | null>(null);

  const groupKey = (item: NavItem, parentKey = "") =>
    parentKey ? `${parentKey}/${item.title}` : item.title;

  const collectGroupDefaults = (
    items: NavItem[],
    result: Record<string, boolean>,
    parentKey = ""
  ) => {
    for (const item of items) {
      if (!hasChildren(item)) continue;
      const key = groupKey(item, parentKey);
      if (result[key] === undefined) result[key] = item.defaultOpen ?? true;
      collectGroupDefaults(item.items, result, key);
    }
  };

  React.useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      collectGroupDefaults(navs, next);
      return next;
    });
  }, [navs]);

  const handleToggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const normalize = (p: string) =>
    p.endsWith("/") && p !== "/" ? p.replace(/\/+$/, "") : p;
  const isActiveUrl = (url: string, exact = false) => {
    const path = normalize(pathname);
    const target = normalize(url);
    if (target === "/dashboard" || exact) return path === target;
    if (path === target) return true;
    return path.startsWith(`${target}/`);
  };

  const isNavActive = (nav: NavItem): boolean =>
    (nav.url ? isActiveUrl(nav.url, nav.exact) : false) ||
    (nav.activeUrls?.some((url) => isActiveUrl(url)) ?? false) ||
    (nav.items?.some(isNavActive) ?? false);

  const isGroupActive = (nav: NavItem) => isNavActive(nav);

  React.useEffect(() => {
    setOpenGroups((prev) => {
      const next = { ...prev };
      const expandActiveGroups = (items: NavItem[], parentKey = "") => {
        for (const item of items) {
          if (!hasChildren(item)) continue;
          const key = groupKey(item, parentKey);
          if (isGroupActive(item)) next[key] = true;
          expandActiveGroups(item.items, key);
        }
      };
      expandActiveGroups(navs);
      return next;
    });
  }, [pathname, navs]);

  const renderCollapsedFlyout = (nav: NavItem) => {
    if (!hasChildren(nav)) {
      return (
        <SidebarMenuButton
          aria-label={nav.title}
          asChild
          isActive={isNavActive(nav)}
          size="sm"
        >
          <Link to={nav.url || "/dashboard"}>
            {nav.icon && <Icon className="size-4" icon={nav.icon} />}
          </Link>
        </SidebarMenuButton>
      );
    }

    const renderFlyoutItems = (items: NavItem[], parentKey = "") =>
      items.map((item) => {
        const key = groupKey(item, parentKey);
        if (hasChildren(item)) {
          return (
            <li className="space-y-1" key={key}>
              <div className="px-2 py-1 font-medium text-muted text-xs">
                {item.title}
              </div>
              <ul className="pl-2">{renderFlyoutItems(item.items, key)}</ul>
            </li>
          );
        }
        return (
          <li key={key}>
            <Link
              aria-current={isNavActive(item) ? "page" : undefined}
              className={cn(
                "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-focus",
                isNavActive(item)
                  ? "bg-primary-50 font-medium text-primary-500 dark:bg-default dark:text-foreground"
                  : "text-default-600 hover:bg-primary-50 hover:text-primary-500 dark:hover:bg-default dark:hover:text-foreground"
              )}
              onClick={() => setOpenFlyout(null)}
              to={item.url || "/dashboard"}
            >
              {item.icon && <Icon className="size-4" icon={item.icon} />}
              <span className="truncate">{item.title}</span>
            </Link>
          </li>
        );
      });

    return (
      <Popover
        isOpen={openFlyout === nav.title}
        onOpenChange={(open) => setOpenFlyout(open ? nav.title : null)}
      >
        <Popover.Trigger
          aria-label={nav.title}
          className="flex size-8 items-center justify-center rounded-md text-default-600 hover:bg-default focus-visible:outline-2 focus-visible:outline-focus"
        >
          {nav.icon && <Icon className="size-4" icon={nav.icon} />}
        </Popover.Trigger>
        <Popover.Content
          className="z-[9999] w-64 p-0"
          offset={10}
          placement="right"
        >
          <Popover.Dialog aria-label={nav.title}>
            <Popover.Heading className="border-b px-3 py-2 font-medium text-muted text-xs">
              {nav.title}
            </Popover.Heading>
            <ul className="space-y-1 p-1">{renderFlyoutItems(nav.items)}</ul>
          </Popover.Dialog>
        </Popover.Content>
      </Popover>
    );
  };

  const renderExpandedItems = (
    items: NavItem[],
    parentKey = "",
    depth = 0
  ): React.ReactNode =>
    items.map((item) => {
      const key = groupKey(item, parentKey);
      if (hasChildren(item)) {
        const isOpen = openGroups[key] ?? false;
        return (
          <SidebarMenuItem
            className={cn("py-1", depth > 1 && "ml-2")}
            key={key}
          >
            <SidebarMenuButton
              aria-expanded={isOpen}
              className="group/nav-label flex h-8 w-full items-center justify-between text-default-600 hover:bg-primary-50 hover:text-primary-500 dark:hover:bg-default dark:hover:text-foreground"
              isActive={false}
              onClick={() => handleToggleGroup(key)}
              size="sm"
              style={{ fontWeight: 500 }}
              tabIndex={0}
            >
              <span className="flex min-w-0 items-center gap-2">
                {item.icon && (
                  <Icon className="size-4 shrink-0" icon={item.icon} />
                )}
                <span className="truncate text-sm">{item.title}</span>
              </span>
              <Icon
                className={`ml-2 size-4 transition-transform ${isOpen ? "" : "-rotate-90"}`}
                icon="mdi:chevron-down"
              />
            </SidebarMenuButton>
            {isOpen && (
              <SidebarMenu className="mt-1 pl-3">
                {renderExpandedItems(item.items, key, depth + 1)}
              </SidebarMenu>
            )}
          </SidebarMenuItem>
        );
      }

      return (
        <SidebarMenuItem key={key}>
          <SidebarMenuButton
            asChild
            className="h-8"
            isActive={isNavActive(item)}
            size="sm"
            tooltip={item.title}
          >
            <Link to={item.url || "/dashboard"}>
              {item.icon && <Icon className="size-4" icon={item.icon} />}
              <span className="text-sm">{item.title}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      );
    });

  return (
    <Sidebar className="border-r-0" collapsible="icon" {...props}>
      <SidebarHeader className="p-2">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild className="h-10" size="sm">
              <Link to="/">
                {/* In collapsed (icon-rail) mode this row is clamped to a 32px
                    square by the button variants, so the text block has to be
                    hidden explicitly. Without this the two label spans stayed in
                    the flex row and, because the button only clips overflow, they
                    painted over/next to the logo instead of disappearing — the
                    misaligned element at the sidebar's top-left. */}
                <div className="flex aspect-square size-6 shrink-0 items-center justify-center rounded-lg">
                  {/* biome-ignore lint/performance/noImgElement: dynamic admin-configured logo URL; next/image needs statically configured remote patterns */}
                  <img
                    alt="logo"
                    className="size-full"
                    height={24}
                    src={site.site_logo || "/favicon.svg"}
                    width={24}
                  />
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                  <span className="truncate font-semibold text-xs">
                    {site.site_name}
                  </span>
                  <span className="truncate text-muted text-xs">
                    {site.site_desc}
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent className="py-2">
        {!isMobile && state === "collapsed" ? (
          <div className="flex w-full flex-col gap-1">
            {navs.map((nav) => (
              <div className="mx-auto" key={nav.title}>
                {renderCollapsedFlyout(nav)}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex w-full flex-col gap-1">
            {navs.map((nav) => {
              const key = groupKey(nav);
              if (hasChildren(nav)) {
                const isOpen = openGroups[key] ?? false;
                return (
                  <div className="py-1" key={key}>
                    <SidebarMenuButton
                      aria-expanded={isOpen}
                      className="group/nav-label flex h-8 w-full items-center justify-between text-default-600 hover:bg-primary-50 hover:text-primary-500 dark:hover:bg-default dark:hover:text-foreground"
                      isActive={false}
                      onClick={() => handleToggleGroup(key)}
                      size="sm"
                      style={{ fontWeight: 500 }}
                      tabIndex={0}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {nav.icon && (
                          <Icon className="size-4 shrink-0" icon={nav.icon} />
                        )}
                        <span className="truncate text-sm">{nav.title}</span>
                      </span>
                      <Icon
                        className={`ml-2 size-4 transition-transform ${isOpen ? "" : "-rotate-90"}`}
                        icon="mdi:chevron-down"
                      />
                    </SidebarMenuButton>
                    {isOpen && (
                      <SidebarMenu className="mt-1 px-4">
                        {renderExpandedItems(nav.items, key, 1)}
                      </SidebarMenu>
                    )}
                  </div>
                );
              }

              return (
                <SidebarMenu key={key}>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      asChild
                      className="h-8"
                      isActive={isNavActive(nav)}
                      size="sm"
                      tooltip={nav.title}
                    >
                      <Link to={nav.url || "/dashboard"}>
                        {nav.icon && (
                          <Icon className="size-4" icon={nav.icon} />
                        )}
                        <span className="text-sm">{nav.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              );
            })}
          </div>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
