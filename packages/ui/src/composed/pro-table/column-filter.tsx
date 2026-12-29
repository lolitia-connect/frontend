"use client";

import { Input } from "@workspace/ui/components/input";
import { Combobox } from "@workspace/ui/composed/combobox";
import type { ColumnFiltersState, Table } from "@workspace/ui/lib/table";
import { cn } from "@workspace/ui/lib/utils";

const fieldClass =
  "w-48 min-w-0 max-w-full flex-auto text-ellipsis @max-xl/toolbar:w-40";

export interface IParams {
  key: string;
  label?: string;
  options?: { label: string; value: string }[];
  placeholder?: string;
  type?: "text" | "select" | "date";
}
interface ColumnFilterProps<TData> {
  className?: string;
  filters?: Record<string, unknown>;
  params: IParams[];
  table: Table<TData>;
}

export function ColumnFilter<TData>({
  className,
  table,
  params,
  filters = {},
}: ColumnFilterProps<TData>) {
  const updateFilter = (key: string, value: string) => {
    table.setColumnFilters((prev: ColumnFiltersState) => {
      const newFilters = prev.filter((filter) => filter.id !== key);
      if (value) {
        newFilters.push({ id: key, value });
      }
      return newFilters;
    });
  };

  const toDateInput = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    const yyyy = d.getFullYear();
    const MM = pad(d.getMonth() + 1);
    const dd = pad(d.getDate());
    return `${yyyy}-${MM}-${dd}`;
  };

  return (
    <div
      className={cn(
        "flex @max-xl/toolbar:w-full min-w-0 max-w-full flex-wrap items-center gap-2",
        className
      )}
      data-slot="list-filters"
    >
      {params.map((param) => {
        const raw = filters[param.key];
        const value = String(raw ?? "");
        if (param.options || param.type === "select") {
          return (
            <Combobox
              className={fieldClass}
              key={param.key}
              onChange={(next) => updateFilter(param.key, next)}
              options={param.options}
              placeholder={param.placeholder || param.label || "Choose..."}
              value={value}
            />
          );
        }
        const date = param.type === "date";
        return (
          <Input
            aria-label={param.label || param.placeholder || param.key}
            className={fieldClass}
            key={param.key}
            onChange={(event) => updateFilter(param.key, event.target.value)}
            placeholder={
              date ? param.placeholder : param.placeholder || "Search..."
            }
            type={date ? "date" : "text"}
            value={
              date && typeof raw === "number"
                ? toDateInput(new Date(raw))
                : value
            }
          />
        );
      })}
    </div>
  );
}
