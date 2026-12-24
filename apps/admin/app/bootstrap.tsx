"use client";

import { InitialLoadingOverlay } from "@workspace/ui/composed/initial-loading-overlay";
import { getCookie } from "@workspace/ui/lib/cookies";
import { useEffect, useRef, useState } from "react";
import { useGlobalStore } from "@/stores/global";
import { fetchInitialConfig } from "@/utils/bootstrap";
import { Logout } from "@/utils/common";

/**
 * Application bootstrap, migrated from the former root route (`routes/__root.tsx`).
 *
 * Loads the global site config into the store and, when an Authorization cookie
 * is present, refreshes the current admin user. It runs in an effect so
 * `next build` never issues a backend request while prerendering, and it is
 * guarded with a ref so React StrictMode does not refresh the user twice.
 * The config helper shares its in-flight request between effect invocations.
 */
export function Bootstrap() {
  const common = useGlobalStore((state) => state.common);
  const setCommon = useGlobalStore((state) => state.setCommon);
  const getUserInfo = useGlobalStore((state) => state.getUserInfo);
  const [configStatus, setConfigStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [isLoadingInitialSession, setIsLoadingInitialSession] = useState(true);
  const userStarted = useRef(false);

  /**
   * The former entry (`main.tsx`) installed the session-expiry handler with
   * `window.logout = Logout`, which `packages/ui/src/lib/request.ts` calls when
   * the backend answers 40002–40005 (token expired/revoked). Without this the
   * global response interceptor throws `TypeError: window.logout is not a
   * function` instead of clearing the Authorization cookie and redirecting to
   * the login page, so an expired session left every admin request failing.
   *
   * Assigned in an effect (not at module scope) so it never runs while
   * prerendering. Kept in its own effect, like `apps/user/app/app-initializer.tsx`,
   * so it does not re-fire if the bootstrap effect's layout changes.
   */
  useEffect(() => {
    window.logout = Logout;
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchInitialConfig()
      .then((response) => {
        if (cancelled) return;
        if (!response.data?.data) {
          throw new Error("Configuration response is empty");
        }
        setCommon(response.data.data);
        setConfigStatus("ready");
      })
      .catch((error) => {
        if (cancelled) return;
        console.error("Failed to initialize app:", error);
        setConfigStatus("error");
      });

    return () => {
      cancelled = true;
    };
  }, [setCommon]);

  useEffect(() => {
    if (userStarted.current) return;
    userStarted.current = true;

    // Restore the session independently, even if public config is slow or fails.
    if (!getCookie("Authorization")) {
      setIsLoadingInitialSession(false);
      return;
    }

    getUserInfo({ skipErrorHandler: true })
      .catch(() => undefined)
      .finally(() => setIsLoadingInitialSession(false));
  }, [getUserInfo]);

  return (
    <InitialLoadingOverlay
      configFailed={configStatus === "error"}
      isLoading={configStatus === "loading" || isLoadingInitialSession}
      logo={common?.site.site_logo}
    />
  );
}
