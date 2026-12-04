import { Badge } from "@workspace/ui/components/badge";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";

export function RemovableTag({
  name,
  onRemove,
}: {
  name: string;
  onRemove: () => void;
}) {
  const { t } = useTranslation("components");
  return (
    <Badge
      className="flex h-auto max-w-full items-center gap-1 whitespace-normal border-accent bg-accent/10 px-1"
      onClick={(event) => event.stopPropagation()}
      variant="outline"
    >
      <span className="wrap-anywhere min-w-0">{name}</span>
      <button
        aria-label={t("tag.remove", "Remove {{name}}", { name })}
        className="pointer-events-auto ml-1 inline-flex shrink-0 items-center justify-center rounded-sm focus-visible:outline-accent"
        onClick={onRemove}
        onMouseDown={(event) => event.preventDefault()}
        type="button"
      >
        <X
          aria-hidden="true"
          className="size-4 cursor-pointer rounded-sm hover:text-danger"
        />
      </button>
    </Badge>
  );
}
