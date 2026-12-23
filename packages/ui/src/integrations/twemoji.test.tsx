/** @vitest-environment jsdom */

import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, test } from "vitest";
import { TwemojiProvider } from "./twemoji";

afterEach(() => cleanup());

describe("TwemojiProvider", () => {
  test("parses initial and dynamically inserted emoji", async () => {
    const { container } = render(
      <TwemojiProvider>
        <div data-testid="content">Welcome 😀</div>
      </TwemojiProvider>
    );

    await waitFor(() =>
      expect(container.querySelector("img.emoji")).not.toBeNull()
    );
    expect(container.querySelector("img.emoji")?.getAttribute("alt")).toBe(
      "😀"
    );

    const content = container.querySelector<HTMLElement>(
      '[data-testid="content"]'
    );
    const dynamic = document.createElement("p");
    dynamic.textContent = "🎉";
    content?.append(dynamic);

    await waitFor(() =>
      expect(dynamic.querySelector("img.emoji")).not.toBeNull()
    );
  });
});
