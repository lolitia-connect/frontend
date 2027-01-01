"use client";

import { Tooltip } from "@heroui/react";
import { type ReactNode, useState } from "react";

/** Reveal clipped content on pointer hover or keyboard focus. */
export function TruncatedCell({
  children,
  maxWidth,
  tooltipClassName,
  tooltipContent,
}: {
  children: ReactNode;
  maxWidth: number;
  tooltipClassName?: string;
  tooltipContent?: ReactNode;
}) {
  const [tooltipText, setTooltipText] = useState<string | null>(null);

  const reveal = (element: HTMLElement) => {
    const text = element.textContent ?? "";
    setTooltipText(
      element.scrollWidth > element.clientWidth && text.length > 0 ? text : null
    );
  };

  const hide = () => setTooltipText(null);

  return (
    <Tooltip isOpen={tooltipText !== null}>
      <Tooltip.Trigger
        className="block w-full truncate"
        onBlur={hide}
        onFocus={(event) => reveal(event.currentTarget)}
        onPointerEnter={(event) => reveal(event.currentTarget)}
        onPointerLeave={hide}
        role="group"
        style={{ maxWidth }}
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Content className={tooltipClassName}>
        {tooltipContent ?? tooltipText}
      </Tooltip.Content>
    </Tooltip>
  );
}
