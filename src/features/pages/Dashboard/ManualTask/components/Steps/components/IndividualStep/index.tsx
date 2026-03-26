import { ColumnDef, getCoreRowModel, getFilteredRowModel, useReactTable, flexRender } from "@tanstack/react-table";
import { useMemo } from "react";
import Styles from "./index.module.scss";

interface IndividualStepProps<TData, TValue> {
  data: TData[];
  columns: ColumnDef<TData, TValue>[];
  onRowClick?: (row: TData) => void;
  selectedRowIndex?: number;
}

const IndividualStep = <TData extends { id: string }, TValue>({
  data,
  columns,
  onRowClick,
  selectedRowIndex,
}: IndividualStepProps<TData, TValue>) => {
  const tableColumns = useMemo(() => {
    return columns;
  }, [columns]);

  const table = useReactTable({
    data,
    columns: tableColumns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    manualPagination: true,
    initialState: {
      pagination: {
        pageSize: data.length,
        pageIndex: 0,
      },
    },
  });

  return (
    <div className={Styles.individualStep}>
      <table className={Styles.individualStepTable}>
        <thead className={Styles.individualStepHeader}>
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th key={header.id} className={Styles.individualStepHeaderCell}>
                  {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody className={Styles.individualStepBody}>
          {table.getRowModel().rows.map((row, index) => (
            <tr
              key={row.id}
              className={[
                Styles.individualStepBodyRow,
                selectedRowIndex === index ? Styles.individualStepBodyRowSelected : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => onRowClick?.(row.original)}
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className={Styles.individualStepBodyCell}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default IndividualStep;
