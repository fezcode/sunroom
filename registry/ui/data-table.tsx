import * as React from 'react';
import {
  FlexRender,
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_datetime,
  sortFn_text,
  tableFeatures,
  useTable,
  type Column,
  type ColumnDef,
  type RowData,
  type RowSelectionState,
} from '@tanstack/react-table';
import {
  CaretDownIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CaretUpDownIcon,
  CaretUpIcon,
  MagnifyingGlassIcon,
  SlidersHorizontalIcon,
} from '@phosphor-icons/react';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

/*
 * A full data table on TanStack Table v9 and the Sunroom table: one search
 * field across every text and number column, sortable headers, row selection
 * with checkboxes, a column menu and quiet pagination underneath.
 *
 * Columns are TanStack column definitions for `DataTableFeatures`; make them
 * with `createDataTableColumnHelper<Row>()`. A plain string header on a
 * sortable column becomes a sort button on its own; use DataTableColumnHeader
 * when the header is a function. Set `enableSorting: false` or
 * `enableHiding: false` on a column to opt it out. `meta.className` styles a
 * column's header and cells (e.g. text-right), and `meta.label` names it in
 * the column menu when its header is not plain text.
 *
 * Selection can be controlled with `rowSelection` and `onRowSelectionChange`
 * (a map of row id to true). `onRowClick` makes rows open something; clicks on
 * buttons, links and fields inside a row are left alone. `rowProps` adds
 * attributes to each row.
 */

type DataTableColumnMeta = {
  /** The column's name in the column menu, when the header is not a plain string. */
  label?: string;
  /** Classes for the column's header and cells, e.g. `text-right`. */
  className?: string;
};

const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowSortingFeature,
  rowSelectionFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  filteredRowModel: createFilteredRowModel(),
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  filterFns: { includesString: filterFn_includesString },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    datetime: sortFn_datetime,
    text: sortFn_text,
  },
  columnMeta: {} as DataTableColumnMeta,
});

type DataTableFeatures = typeof dataTableFeatures;

type DataTableColumnDef<TData extends RowData, TValue = unknown> = ColumnDef<DataTableFeatures, TData, TValue>;

/** A TanStack column helper bound to the data table's features. */
function createDataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<DataTableFeatures, TData>();
}

const SELECT_COLUMN_ID = '__select';

function ariaSort(sorted: false | 'asc' | 'desc'): 'ascending' | 'descending' | 'none' {
  return sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none';
}

/** A header that sorts its column: click to cycle ascending, descending and off. */
function DataTableColumnHeader<TData extends RowData, TValue>({
  column,
  title,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Button>, 'children' | 'title'> & {
  column: Column<DataTableFeatures, TData, TValue>;
  /** The visible column name; also the button's accessible name. */
  title: string;
}) {
  if (!column.getCanSort()) {
    return (
      <span data-slot="data-table-column-header" className={className}>
        {title}
      </span>
    );
  }
  const sorted = column.getIsSorted();
  const SortIcon = sorted === 'asc' ? CaretUpIcon : sorted === 'desc' ? CaretDownIcon : CaretUpDownIcon;
  return (
    <Button
      data-slot="data-table-column-header"
      data-sorted={sorted || undefined}
      variant="quiet"
      size="sm"
      className={cn(
        '-mx-3 bg-transparent px-3 font-medium text-soft hover:translate-y-0 hover:bg-wash hover:text-ink',
        'data-[sorted]:text-ink',
        className,
      )}
      onClick={column.getToggleSortingHandler()}
      {...props}
    >
      {title}
      <SortIcon aria-hidden weight="bold" className={cn('size-3.5', !sorted && 'opacity-60')} />
    </Button>
  );
}

function DataTableRow({
  selected,
  rowProps,
  onRowClick,
  children,
}: {
  selected: boolean;
  rowProps?: DataTableRowProps;
  onRowClick?: (event: React.MouseEvent<HTMLTableRowElement>) => void;
  children: React.ReactNode;
}) {
  const { className, onClick, ...rest } = rowProps ?? {};
  return (
    <TableRow
      {...rest}
      data-state={selected ? 'selected' : undefined}
      className={cn(onRowClick && 'cursor-pointer', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!onRowClick || event.defaultPrevented) return;
        // Controls inside the row keep their own clicks.
        const target = event.target as Element;
        if (target.closest('button, a, input, select, textarea, label, [role=checkbox], [role=button]')) return;
        onRowClick(event);
      }}
    >
      {children}
    </TableRow>
  );
}

type DataTableRowProps = React.ComponentProps<'tr'> & { [key: `data-${string}`]: string | undefined };

type DataTableProps<TData extends RowData> = Omit<React.ComponentProps<'div'>, 'children'> & {
  /** Column definitions; keep them stable (module scope or useMemo). */
  columns: ReadonlyArray<DataTableColumnDef<TData, any>>;
  /** The rows; keep the array stable between renders. */
  data: ReadonlyArray<TData>;
  /** The table's accessible name, e.g. "Tasks". */
  label?: string;
  /** Extra controls placed in the toolbar between the search field and the column menu. */
  toolbar?: React.ReactNode;
  /** Accessible name of the search field. */
  filterLabel?: string;
  filterPlaceholder?: string;
  /** Show a checkbox column for selecting rows. */
  enableRowSelection?: boolean;
  /** Accessible name of a row's checkbox. Defaults to "Select row N". */
  rowLabel?: (row: TData) => string;
  /** A stable id per row; defaults to the row index. */
  getRowId?: (row: TData, index: number) => string;
  /** Rows per page at first. */
  pageSize?: number;
  /** Choices in the rows per page menu. */
  pageSizeOptions?: ReadonlyArray<number>;
  /** Shown in place of rows when nothing matches. */
  emptyMessage?: React.ReactNode;
  /** The selected rows as a map of row id to true, when you hold the selection yourself. */
  rowSelection?: RowSelectionState;
  onRowSelectionChange?: (selection: RowSelectionState) => void;
  /** Called when a row is clicked anywhere but on a control inside it. */
  onRowClick?: (row: TData, event: React.MouseEvent<HTMLTableRowElement>) => void;
  /** Extra attributes for each row, e.g. data attributes or a class. */
  rowProps?: (row: TData) => DataTableRowProps;
};

function DataTable<TData extends RowData>({
  columns,
  data,
  label,
  toolbar,
  filterLabel = 'Search',
  filterPlaceholder = 'Search',
  enableRowSelection = true,
  rowLabel,
  getRowId,
  pageSize = 10,
  pageSizeOptions = [10, 20, 50],
  emptyMessage = 'No results.',
  rowSelection,
  onRowSelectionChange,
  onRowClick,
  rowProps,
  className,
  ...props
}: DataTableProps<TData>) {
  const pageSizeId = React.useId();

  const tableColumns = React.useMemo<ReadonlyArray<DataTableColumnDef<TData, any>>>(
    () =>
      enableRowSelection
        ? [{ id: SELECT_COLUMN_ID, enableSorting: false, enableHiding: false }, ...columns]
        : columns,
    [columns, enableRowSelection],
  );

  const table = useTable<DataTableFeatures, TData>({
    features: dataTableFeatures,
    columns: tableColumns,
    data,
    getRowId,
    initialState: { pagination: { pageIndex: 0, pageSize } },
    ...(rowSelection !== undefined && {
      state: { rowSelection },
      onRowSelectionChange: (updater: RowSelectionState | ((old: RowSelectionState) => RowSelectionState)) =>
        onRowSelectionChange?.(typeof updater === 'function' ? updater(rowSelection) : updater),
    }),
  });

  const { pagination } = table.state;
  const globalFilter = String(table.state.globalFilter ?? '');
  const rows = table.getRowModel().rows;
  const filteredCount = table.getFilteredRowModel().rows.length;
  const selectedCount = table.getFilteredSelectedRowModel().rows.length;
  const pageCount = Math.max(table.getPageCount(), 1);
  const visibleColumnCount = table.getVisibleLeafColumns().length;
  const hideableColumns = table
    .getAllLeafColumns()
    .filter((column) => column.accessorFn !== undefined && column.getCanHide());
  const sizes = pageSizeOptions.includes(pagination.pageSize)
    ? pageSizeOptions
    : [...pageSizeOptions, pagination.pageSize].sort((a, b) => a - b);

  const allPageRowsSelected = table.getIsAllPageRowsSelected();
  const somePageRowsSelected = table.getIsSomePageRowsSelected();

  return (
    <div data-slot="data-table" className={cn('flex min-w-0 max-w-full flex-col gap-4', className)} {...props}>
      <div data-slot="data-table-toolbar" className="flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <MagnifyingGlassIcon
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-soft"
          />
          <Input
            type="search"
            aria-label={filterLabel}
            placeholder={filterPlaceholder}
            value={globalFilter}
            onChange={(event) => table.setGlobalFilter(event.target.value)}
            className="pl-11"
          />
        </div>
        {toolbar}
        {hideableColumns.length > 0 ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="ml-auto">
                <SlidersHorizontalIcon aria-hidden />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Show columns</DropdownMenuLabel>
              {hideableColumns.map((column) => {
                const headerDef = column.columnDef.header;
                const name =
                  column.columnDef.meta?.label ?? (typeof headerDef === 'string' ? headerDef : column.id);
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) => column.toggleVisibility(value === true)}
                    // Keep the menu open so several columns can be toggled in a row.
                    onSelect={(event) => event.preventDefault()}
                  >
                    {name}
                  </DropdownMenuCheckboxItem>
                );
              })}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : null}
      </div>

      <Table aria-label={label}>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const column = header.column;
                const isSelect = column.id === SELECT_COLUMN_ID;
                const headerDef = column.columnDef.header;
                let content: React.ReactNode = null;
                if (!header.isPlaceholder) {
                  if (isSelect)
                    content = (
                      <Checkbox
                        aria-label="Select all rows"
                        checked={allPageRowsSelected ? true : somePageRowsSelected ? 'indeterminate' : false}
                        onCheckedChange={(value) => table.toggleAllPageRowsSelected(value === true)}
                      />
                    );
                  else if (typeof headerDef === 'string' && column.getCanSort())
                    content = <DataTableColumnHeader column={column} title={headerDef} />;
                  else content = <FlexRender header={header} />;
                }
                return (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    aria-sort={!header.isPlaceholder && column.getCanSort() ? ariaSort(column.getIsSorted()) : undefined}
                    className={cn(isSelect && 'w-12 pr-0', column.columnDef.meta?.className)}
                  >
                    {content}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {rows.length ? (
            rows.map((row) => (
              <DataTableRow
                key={row.id}
                selected={row.getIsSelected()}
                rowProps={rowProps?.(row.original)}
                onRowClick={onRowClick ? (event) => onRowClick(row.original, event) : undefined}
              >
                {row.getVisibleCells().map((cell) => {
                  const isSelect = cell.column.id === SELECT_COLUMN_ID;
                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(isSelect && 'w-12 pr-0', cell.column.columnDef.meta?.className)}
                    >
                      {isSelect ? (
                        <Checkbox
                          aria-label={rowLabel ? rowLabel(row.original) : `Select row ${row.index + 1}`}
                          checked={row.getIsSelected()}
                          onCheckedChange={(value) => row.toggleSelected(value === true)}
                        />
                      ) : (
                        <FlexRender cell={cell} />
                      )}
                    </TableCell>
                  );
                })}
              </DataTableRow>
            ))
          ) : (
            <TableRow className="hover:bg-transparent">
              <TableCell data-slot="data-table-empty" colSpan={visibleColumnCount} className="h-28 text-center text-soft">
                {emptyMessage}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      <div
        data-slot="data-table-footer"
        className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-1 text-sm text-soft"
      >
        <p aria-live="polite">
          {enableRowSelection
            ? `${selectedCount} of ${filteredCount} selected`
            : `${filteredCount} ${filteredCount === 1 ? 'row' : 'rows'}`}
        </p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div className="flex items-center gap-2.5">
            <label htmlFor={pageSizeId}>Rows per page</label>
            <select
              id={pageSizeId}
              value={pagination.pageSize}
              onChange={(event) => table.setPageSize(Number(event.target.value))}
              className={cn(
                'h-9 cursor-pointer rounded-small bg-panel pr-2 pl-3 text-sm text-ink',
                'shadow-[inset_0_0_0_1.5px_var(--line)] transition-colors duration-200 ease-day hover:bg-sunken',
              )}
            >
              {sizes.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </div>
          <p className="font-medium text-ink tabular-nums">{`Page ${pagination.pageIndex + 1} of ${pageCount}`}</p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              <CaretLeftIcon aria-hidden weight="bold" />
              Previous
            </Button>
            <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
              Next
              <CaretRightIcon aria-hidden weight="bold" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
  dataTableFeatures,
  type DataTableColumnDef,
  type DataTableColumnMeta,
  type DataTableFeatures,
  type DataTableProps,
  type DataTableRowProps,
};
