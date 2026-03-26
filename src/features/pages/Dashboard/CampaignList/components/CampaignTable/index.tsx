import React from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
  getFilteredRowModel,
  RowSelectionState,
} from "@tanstack/react-table";
import Styles from "./index.module.scss";

export interface CampaignTableProps<T> {
  data: T[];
  columns: ColumnDef<T, any>[];
  handleRowClick?: (row: T, rowIndex: number) => void;
  hasMore?: boolean;
  loadMoreRef?: (node?: Element | null) => void;
  rowSelection?: RowSelectionState;
  setRowSelection?: (selection: RowSelectionState | ((prev: RowSelectionState) => RowSelectionState)) => void;
  onRowSelectionChange?: (selection: RowSelectionState | ((prev: RowSelectionState) => RowSelectionState)) => void;
  isCrmCampaign?: boolean;
  className?: string;
  wrapperClassName?: string;
}

function CampaignTable<T extends { id?: string | number; lead_id?: string | number }>({
  data,
  columns,
  handleRowClick,
  hasMore = false,
  loadMoreRef,
  rowSelection = {},
  setRowSelection,
  onRowSelectionChange,
  isCrmCampaign = false,
  className,
  wrapperClassName,
}: CampaignTableProps<T>) {
  const tableColumns = React.useMemo(() => {
    return columns.map((column) => {
      return column;
    });
  }, [columns]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    onRowSelectionChange: onRowSelectionChange || setRowSelection,
    enableRowSelection: !!setRowSelection || !!onRowSelectionChange,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      rowSelection,
    },
    initialState: {
      pagination: {
        pageSize: data.length,
        pageIndex: 0,
      },
    },
    manualPagination: true,
  });

  const rootClassName = [Styles.campaignTable, className].filter(Boolean).join(" ");
  const wrapperClassNames = [Styles.campaignTableWrapper, wrapperClassName].filter(Boolean).join(" ");

  return (
    <div className={rootClassName}>
      <div className={wrapperClassNames}>
        <table className={Styles.campaignTableTable}>
          <thead className={Styles.campaignTableHeader}>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className={Styles.campaignTableHeaderRow}>
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className={[
                      Styles.campaignTableHeaderCell,
                      isCrmCampaign ? Styles.crmCampaignTableHeaderCell : "",
                      header.column.columnDef.meta?.align === "center" ? Styles.campaignTableHeaderCellCenter : "",
                    ].join(" ")}
                    style={
                      header.column.columnDef.meta?.maxWidth
                        ? { maxWidth: header.column.columnDef.meta.maxWidth }
                        : undefined
                    }
                  >
                    {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody className={Styles.campaignTableBody}>
            {table.getRowModel().rows.map((row, rowIndex) => {
              const shouldAddTrigger = hasMore && rowIndex === Math.max(0, data.length - 5);

              return (
                <tr
                  key={row.id}
                  className={Styles.campaignTableBodyRow}
                  ref={shouldAddTrigger ? loadMoreRef : undefined}
                  onClick={() => {
                    handleRowClick?.(row.original, rowIndex);
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={[
                        Styles.campaignTableBodyCell,
                        cell.column.columnDef.meta?.align === "center" ? Styles.campaignTableBodyCellCenter : "",
                      ].join(" ")}
                      style={
                        cell.column.columnDef.meta?.maxWidth
                          ? { maxWidth: cell.column.columnDef.meta.maxWidth }
                          : undefined
                      }
                      onClick={(e) => {
                        if (cell.column.id === "select-col" || cell.column.id === "phone") {
                          e.stopPropagation();
                        }
                      }}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              );
            })}

            {hasMore && (
              <>
                {Array.from({ length: 3 }).map((_, index) => (
                  <tr key={`loading-${index}`} className={Styles.campaignTableLoadingRow}>
                    {columns.map((_, colIndex) => (
                      <td key={`loading-cell-${index}-${colIndex}`} className={Styles.campaignTableLoadingCell}>
                        <div className={Styles.shimmerWrapper}>
                          <div className={Styles.shimmerContent}></div>
                        </div>
                      </td>
                    ))}
                  </tr>
                ))}
              </>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default CampaignTable;
