"use client";

import { Autocomplete, ListBox, SearchField } from "@heroui/react";
import { Spinner } from "@workspace/ui/components/spinner";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

export type Option<T = string> = {
  value: T;
  label: string;
  children?: ReactNode;
};

type SelectionValue<T, M extends boolean> = M extends true ? T[] : T;

type ComboboxProps<T = string, M extends boolean = false> = {
  multiple?: M;
  options?: Option<T>[];
  placeholder?: string;
  value?: SelectionValue<T, M>;
  onChange: (value: SelectionValue<T, M>) => void;
  className?: string;
  loading?: boolean;
  loadingText?: string;
};

export function Combobox<T, M extends boolean = false>({
  multiple,
  options = [],
  placeholder = "Select...",
  value,
  onChange,
  className,
  loading = false,
  loadingText = "Loading…",
}: ComboboxProps<T, M>) {
  const { t } = useTranslation("components");
  const selected = options.flatMap((option, index) =>
    (
      multiple && Array.isArray(value)
        ? value.includes(option.value)
        : value === option.value
    )
      ? [String(index)]
      : []
  );

  return (
    <Autocomplete
      aria-busy={loading}
      aria-label={placeholder}
      className={className}
      fullWidth
      onChange={(keys) => {
        const values = (
          Array.isArray(keys) ? keys : keys == null ? [] : [keys]
        ).flatMap((key) => {
          const option = options[Number(key)];
          return option ? [option.value] : [];
        });
        onChange(
          (multiple ? values : (values[0] ?? "")) as SelectionValue<T, M>
        );
      }}
      placeholder={placeholder}
      selectionMode={multiple ? "multiple" : "single"}
      value={multiple ? selected : (selected[0] ?? null)}
    >
      <Autocomplete.Trigger aria-busy={loading} aria-label={placeholder}>
        <Autocomplete.Value className="min-w-0 truncate whitespace-nowrap" />
        {loading && <Spinner aria-hidden="true" className="shrink-0" />}
        <Autocomplete.Indicator />
      </Autocomplete.Trigger>
      <Autocomplete.Popover>
        <Autocomplete.Filter
          filter={(text, search) =>
            text.toLocaleLowerCase().includes(search.toLocaleLowerCase())
          }
        >
          {loading && (
            <div
              aria-live="polite"
              className="flex items-center gap-2 px-2 py-2 text-muted text-sm"
              role="status"
            >
              <Spinner aria-hidden="true" />
              <span>{loadingText}</span>
            </div>
          )}
          <SearchField aria-label={t("search", "Search")}>
            <SearchField.Group>
              <SearchField.SearchIcon />
              <SearchField.Input placeholder={t("search", "Search")} />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
          <ListBox
            renderEmptyState={() =>
              loading ? null : t("noResults", "No results found")
            }
          >
            {options.map((option, index) => (
              <ListBox.Item
                id={String(index)}
                key={index}
                textValue={option.label}
              >
                {option.children ?? option.label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Autocomplete.Filter>
      </Autocomplete.Popover>
    </Autocomplete>
  );
}
