"use client";

import {
  ColumnFilter,
  type IParams,
} from "@workspace/ui/composed/pro-table/column-filter";
import type { ColumnFiltersState, Table } from "@workspace/ui/lib/table";
import { cn } from "@workspace/ui/lib/utils";
import type { ReactNode } from "react";

interface ListToolbarProps<TData> {
  children?: ReactNode;
  columnFilters: ColumnFiltersState;
  header?: {
    className?: string;
    title?: ReactNode;
    toolbar?: ReactNode;
  };
  inert?: boolean;
  params?: IParams[];
  table: Table<TData>;
}

export function ListToolbar<TData>({
  children,
  columnFilters,
  header,
  inert,
  params,
  table,
}: ListToolbarProps<TData>) {
  return (
    <div
      className={cn(
        "@container/toolbar flex min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2",
        header?.className
      )}
      data-slot="list-toolbar"
    >
      {params?.length ? (
        <ColumnFilter
          filters={Object.fromEntries(
            columnFilters.map(({ id, value }) => [id, value])
          )}
          params={params}
          table={table}
        />
      ) : (
        header?.title && (
          <div className="wrap-anywhere min-w-0 max-w-full">{header.title}</div>
        )
      )}
      {(children || header?.toolbar) && (
        <div
          className="flex min-w-0 max-w-full flex-auto flex-wrap items-center justify-end gap-2 [&>*]:max-w-full"
          data-slot="list-actions"
          inert={inert}
        >
          {children && (
            <div className="flex flex-wrap items-center justify-end gap-2">
              {children}
            </div>
          )}
          {header?.toolbar}
        </div>
      )}
    </div>
  );
}
