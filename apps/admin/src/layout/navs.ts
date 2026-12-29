"use client";

import { useMemo } from "react";
import { useTranslation } from "react-i18next";

export interface NavItem {
  activeUrls?: string[];
  defaultOpen?: boolean;
  detailTitle?: string;
  exact?: boolean;
  icon?: string;
  items?: NavItem[];
  title: string;
  url?: string;
}

/**
 * Every entry uses a single-tone `uil` line icon. The sidebar styles the icon
 * itself (neutral gray, rose when its row is hovered or active), so any
 * multicolour icon set would be immune to that styling and break the uniform
 * look — which is exactly what the previous `flat-color-icons` set did.
 */

export function useNavs() {
  const { t } = useTranslation("menu");

  const navs: NavItem[] = useMemo(
    () => [
      {
        title: t("Dashboard", "Dashboard"),
        url: "/dashboard",
        icon: "uil:dashboard",
      },

      {
        title: t("Maintenance", "Maintenance"),
        icon: "uil:server",
        items: [
          {
            title: t("Server Management", "Server Management"),
            detailTitle: t("Server Details", "Server Details"),
            url: "/dashboard/servers",
            icon: "uil:server",
          },
          {
            title: t("Node Management", "Node Management"),
            url: "/dashboard/nodes",
            icon: "uil:server-network",
          },
          {
            title: t("Group Management", "Group Management"),
            url: "/dashboard/group",
            icon: "uil:object-group",
          },
          {
            title: t("Subscription Management", "Subscription Management"),
            icon: "uil:clipboard-notes",
            items: [
              {
                title: t("Client Settings", "Client Settings"),
                exact: true,
                url: "/dashboard/subscribe",
                icon: "uil:setting",
              },
              {
                title: t("Rule Set Settings", "Rule Set Settings"),
                url: "/dashboard/subscribe/rule-sets",
                icon: "uil:list-ul",
              },
              {
                title: t("Group Settings", "Group Settings"),
                url: "/dashboard/subscribe/proxy-groups",
                icon: "uil:object-group",
              },
            ],
          },
          {
            title: t("Product Management", "Product Management"),
            url: "/dashboard/product",
            icon: "uil:shop",
          },
        ],
      },

      {
        title: t("Commerce", "Commerce"),
        icon: "uil:wallet",
        items: [
          {
            title: t("Order Management", "Order Management"),
            url: "/dashboard/order",
            icon: "uil:notes",
          },
          {
            title: t("Coupon Management", "Coupon Management"),
            url: "/dashboard/coupon",
            icon: "uil:tag-alt",
          },
          {
            title: t("Commission Management", "Commission Management"),
            url: "/dashboard/withdrawal",
            icon: "uil:money-bill",
          },
          {
            title: t("Redemption Management", "Redemption Management"),
            url: "/dashboard/redemption",
            icon: "uil:key-skeleton",
          },
          {
            title: t("Marketing Management", "Marketing Management"),
            url: "/dashboard/marketing",
            icon: "uil:chart-growth",
          },
          {
            title: t("Announcement Management", "Announcement Management"),
            url: "/dashboard/announcement",
            icon: "uil:megaphone",
          },
        ],
      },

      {
        title: t("Users & Support", "Users & Support"),
        icon: "uil:comment-alt-notes",
        items: [
          {
            title: t("User Management", "User Management"),
            url: "/dashboard/user",
            icon: "uil:users-alt",
          },
          {
            title: t("Ticket Management", "Ticket Management"),
            url: "/dashboard/ticket",
            icon: "uil:comment-alt-notes",
          },
          {
            title: t("Document Management", "Document Management"),
            url: "/dashboard/document",
            icon: "uil:document",
          },
        ],
      },

      {
        defaultOpen: false,
        title: t("System", "System"),
        icon: "uil:cog",
        items: [
          {
            title: t("System Config", "System Config"),
            url: "/dashboard/system",
            icon: "uil:cog",
          },
          {
            title: t("Auth Control", "Auth Control"),
            url: "/dashboard/auth-control",
            icon: "uil:lock",
          },
          {
            title: t("Payment Config", "Payment Config"),
            url: "/dashboard/payment",
            icon: "uil:credit-card",
          },
          {
            title: t("Plugin Management", "Plugin Management"),
            url: "/dashboard/plugin",
            icon: "uil:cog",
          },
          {
            title: t("ADS Config", "ADS Config"),
            url: "/dashboard/ads",
            icon: "uil:image",
          },
        ],
      },

      {
        defaultOpen: false,
        title: t("Logs & Analytics", "Logs & Analytics"),
        icon: "uil:chart-bar",
        items: [
          {
            title: t("Login", "Login"),
            url: "/dashboard/log/login",
            icon: "uil:sign-in-alt",
          },
          {
            title: t("Order Creation", "Order Creation"),
            url: "/dashboard/log/order",
            icon: "uil:notes",
          },
          {
            title: t("Unmatched Payments", "Unmatched Payments"),
            url: "/dashboard/log/payment-unmatched",
            icon: "uil:credit-card",
          },
          {
            title: t("Register", "Register"),
            url: "/dashboard/log/register",
            icon: "uil:user-plus",
          },
          {
            title: t("Email", "Email"),
            url: "/dashboard/log/email",
            icon: "uil:envelope",
          },
          {
            title: t("Mobile", "Mobile"),
            url: "/dashboard/log/mobile",
            icon: "uil:mobile-android",
          },
          {
            title: t("Subscribe", "Subscribe"),
            url: "/dashboard/log/subscribe",
            icon: "uil:sync",
          },
          {
            title: t("Reset Subscribe", "Reset Subscribe"),
            url: "/dashboard/log/reset-subscribe",
            icon: "uil:refresh",
          },
          {
            title: t("Subscribe Traffic", "Subscribe Traffic"),
            url: "/dashboard/log/subscribe-traffic",
            icon: "uil:chart-bar",
          },
          {
            title: t("Server Traffic", "Server Traffic"),
            url: "/dashboard/log/server-traffic",
            icon: "uil:chart-bar",
          },
          {
            title: t("Traffic Details", "Traffic Details"),
            url: "/dashboard/log/traffic-details",
            icon: "uil:chart-line",
          },
          {
            title: t("Balance", "Balance"),
            url: "/dashboard/log/balance",
            icon: "uil:wallet",
          },
          {
            title: t("Commission", "Commission"),
            url: "/dashboard/log/commission",
            icon: "uil:money-bill",
          },
          {
            title: t("Gift", "Gift"),
            url: "/dashboard/log/gift",
            icon: "uil:gift",
          },
        ],
      },
    ],
    [t]
  );

  return navs;
}

export function findNavByUrl(navs: NavItem[], url: string) {
  function matchDynamicRoute(pattern: string, path: string): boolean {
    const regexPattern = pattern
      .replace(/:[^/]+/g, "[^/]+")
      .replace(/\//g, "\\/");
    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(path);
  }
  function findNav(
    items: NavItem[],
    url: string,
    path: NavItem[] = []
  ): NavItem[] {
    for (const item of items) {
      if (item.url === url || (item.url && matchDynamicRoute(item.url, url))) {
        return [...path, item];
      }
      if (
        item.detailTitle &&
        item.url &&
        matchDynamicRoute(`${item.url}/:id`, url)
      ) {
        return [...path, item, { title: item.detailTitle, url }];
      }
      if (item.items) {
        const result = findNav(item.items, url, [...path, item]);
        if (result.length) return result;
      }
    }
    return [];
  }
  return findNav(navs, url);
}
