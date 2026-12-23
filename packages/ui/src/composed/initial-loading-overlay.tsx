"use client";

import { Spinner } from "@heroui/react";

interface InitialLoadingOverlayProps {
  className?: string;
  isLoading: boolean;
  label?: string;
  logo?: string;
}

/** Covers the whole viewport with a solid surface while the site config loads. */
export function InitialLoadingOverlay({
  isLoading,
  logo,
  label = "Loading",
  className,
}: InitialLoadingOverlayProps) {
  if (!isLoading) return null;

  return (
    <div
      aria-busy="true"
      aria-label={label}
      aria-live="polite"
      className={`fixed inset-0 z-[100] flex min-h-svh items-center justify-center bg-background ${className ?? ""}`}
      data-testid="initial-loading-overlay"
      role="status"
    >
      {logo ? (
        <img
          alt="Site logo"
          className="absolute top-1/2 left-1/2 size-10 -translate-x-1/2 -translate-y-16 object-contain"
          src={logo}
        />
      ) : null}
      <Spinner aria-label={label} size="md" />
    </div>
  );
}
