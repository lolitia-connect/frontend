"use client";

import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertTitle,
  Spinner,
} from "@heroui/react";
import { cn } from "../lib/utils";

interface InitialLoadingOverlayProps {
  className?: string;
  configFailed?: boolean;
  isLoading: boolean;
  label?: string;
  logo?: string;
}

/** Covers the whole viewport while startup configuration and auth are loading. */
export function InitialLoadingOverlay({
  isLoading,
  logo,
  label = "Loading",
  configFailed = false,
  className,
}: InitialLoadingOverlayProps) {
  if (!(isLoading || configFailed)) return null;

  return (
    <div
      aria-busy={!configFailed}
      aria-label={configFailed ? undefined : label}
      aria-live="polite"
      className={cn(
        "fixed inset-0 z-[100] flex min-h-svh items-center justify-center bg-background",
        className
      )}
      data-testid="initial-loading-overlay"
      role="status"
    >
      {configFailed ? (
        <Alert className="max-w-md" status="danger">
          <AlertContent>
            <AlertTitle>Failed to load site configuration</AlertTitle>
            <AlertDescription>Please refresh and try again.</AlertDescription>
          </AlertContent>
        </Alert>
      ) : (
        <>
          {logo ? (
            <img
              alt="Site logo"
              className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-16 object-contain"
              src={logo}
            />
          ) : null}
          <Spinner aria-label={label} size="md" />
        </>
      )}
    </div>
  );
}
