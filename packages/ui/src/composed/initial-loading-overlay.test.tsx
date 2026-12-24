/** @vitest-environment jsdom */

import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { InitialLoadingOverlay } from "./initial-loading-overlay";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("InitialLoadingOverlay", () => {
  it("renders API branding while the initial request is pending", () => {
    render(
      <InitialLoadingOverlay
        isLoading
        label="Loading site"
        logo="https://example.com/logo.svg"
      />
    );

    const overlay = screen.getByTestId("initial-loading-overlay");
    expect(overlay).toBeTruthy();
    expect(overlay.className).toContain("fixed");
    expect(overlay.className).toContain("inset-0");
    expect(overlay.className).toContain("bg-background");
    expect(overlay.className).not.toContain("transition");
    expect(overlay.className).not.toContain("opacity");
    expect(screen.getByRole("img").getAttribute("src")).toBe(
      "https://example.com/logo.svg"
    );
    expect(screen.queryByText("Portal")).toBeNull();
    expect(screen.queryByText("Loading site")).toBeNull();
  });

  it("keeps the config error visible when the session finishes", () => {
    const view = render(<InitialLoadingOverlay configFailed isLoading />);
    expect(screen.queryByLabelText("Loading")).toBeNull();
    expect(screen.getByText("Failed to load site configuration")).toBeTruthy();

    view.rerender(<InitialLoadingOverlay configFailed isLoading={false} />);
    expect(screen.getByText("Please refresh and try again.")).toBeTruthy();
  });

  it("removes the full-screen overlay after the initial request completes", () => {
    const view = render(<InitialLoadingOverlay isLoading />);

    view.rerender(<InitialLoadingOverlay isLoading={false} />);
    expect(screen.queryByTestId("initial-loading-overlay")).toBeNull();
  });
});
