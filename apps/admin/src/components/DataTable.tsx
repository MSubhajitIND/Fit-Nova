import type { ReactNode } from "react";

type DataTableProps = {
  columns: string[];
  emptyMessage?: string;
  rows: ReactNode[][];
};

export const DataTable = ({ columns, emptyMessage = "No records found.", rows }: DataTableProps) => (
  <div className="table-shell">
    <table>
      <thead>
        <tr>
          {columns.map((column) => (
            <th key={column}>{column}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.length ? (
          rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              {row.map((cell, cellIndex) => (
                <td key={`${rowIndex}-${cellIndex}`}>{cell}</td>
              ))}
            </tr>
          ))
        ) : (
          <tr>
            <td className="table-empty" colSpan={columns.length}>
              {emptyMessage}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
);
