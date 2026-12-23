"use client";

import { useEffect } from "react";
import twemoji from "twemoji";

type TwemojiProviderProps = {
  children: React.ReactNode;
};

function parseEmojiTarget(target: Node): void {
  const element = target instanceof HTMLElement ? target : target.parentElement;
  if (element) twemoji.parse(element);
}

export function TwemojiProvider({ children }: TwemojiProviderProps) {
  useEffect(() => {
    const root = document.body;
    twemoji.parse(root);

    const observer = new MutationObserver((mutations) => {
      const targets = new Set<Node>();

      for (const mutation of mutations) {
        if (mutation.type === "characterData") {
          targets.add(mutation.target);
        }

        for (const node of mutation.addedNodes) {
          targets.add(node);
        }
      }

      for (const target of targets) parseEmojiTarget(target);
    });

    observer.observe(root, {
      characterData: true,
      childList: true,
      subtree: true,
    });

    return () => observer.disconnect();
  }, []);

  return children;
}
