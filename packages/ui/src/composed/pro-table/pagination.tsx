// @ts-nocheck
import {
  ListBox,
  Select,
  SelectPopover as SelectContent,
  SelectIndicator,
  ListBoxItem as SelectItem,
  SelectTrigger,
  SelectValue,
} from "@heroui/react";
import { Button } from "@workspace/ui/components/button";
import type { Table } from "@workspace/ui/lib/table";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react";
import { useTranslation } from "react-i18next";

interface PaginationProps<TData> {
  table: Table<TData>;
}

export function Pagination<TData>({ table }: PaginationProps<TData>) {
  const { t } = useTranslation("components");

  return (
    <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 sm:justify-between">
      <div className="shrink-0 whitespace-nowrap text-muted">
        {t("pagination.pageInfo", "Page {{page}} of {{total}}", {
          page: table.getState().pagination.pageIndex + 1,
          total: table.getPageCount(),
        })}
      </div>
      <div className="flex min-w-0 flex-wrap items-center justify-center gap-2 sm:ml-auto sm:justify-end">
        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
          <p className="font-medium">
            {t("pagination.rowsPerPage", "Rows per page")}
          </p>
          <div className="w-[70px] shrink-0">
            <Select
              aria-label={t("pagination.rowsPerPage", "Rows per page")}
              onSelectionChange={(key) => {
                if (key != null) table.setPageSize(Number(key));
              }}
              selectedKey={String(table.getState().pagination.pageSize)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
                <SelectIndicator />
              </SelectTrigger>
              <SelectContent>
                <ListBox>
                  {[10, 20, 50, 100].map((pageSize) => (
                    <SelectItem id={`${pageSize}`} key={pageSize}>
                      {pageSize}
                    </SelectItem>
                  ))}
                </ListBox>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            className="hidden lg:flex"
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.setPageIndex(0)}
            size="icon"
            variant="outline"
          >
            <span className="sr-only">
              {t("pagination.first", "Go to first page")}
            </span>
            <ChevronsLeftIcon className="h-4 w-4" />
          </Button>
          <Button
            disabled={!table.getCanPreviousPage()}
            onClick={() => table.previousPage()}
            size="icon"
            variant="outline"
          >
            <span className="sr-only">
              {t("pagination.previous", "Go to previous page")}
            </span>
            <ChevronLeftIcon className="h-4 w-4" />
          </Button>
          <div className="w-[70px] shrink-0">
            <Select
              aria-label={t("pagination.selectPage", "Select page number")}
              onSelectionChange={(key) => {
                if (key != null) table.setPageIndex(Number(key) - 1);
              }}
              placeholder={t("pagination.selectPage", "Select page number")}
              selectedKey={String(table.getState().pagination.pageIndex + 1)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
                <SelectIndicator />
              </SelectTrigger>
              <SelectContent className="w-12">
                <ListBox>
                  {Array.from({ length: table.getPageCount() }, (_, i) => (
                    <SelectItem id={`${i + 1}`} key={i}>
                      {i + 1}
                    </SelectItem>
                  ))}
                </ListBox>
              </SelectContent>
            </Select>
          </div>
          <Button
            disabled={!table.getCanNextPage()}
            onClick={() => table.nextPage()}
            size="icon"
            variant="outline"
          >
            <span className="sr-only">
              {t("pagination.next", "Go to next page")}
            </span>
            <ChevronRightIcon className="h-4 w-4" />
          </Button>
          <Button
            className="hidden lg:flex"
            disabled={!table.getCanNextPage()}
            onClick={() => table.setPageIndex(table.getPageCount() - 1)}
            size="icon"
            variant="outline"
          >
            <span className="sr-only">
              {t("pagination.last", "Go to last page")}
            </span>
            <ChevronsRightIcon className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
