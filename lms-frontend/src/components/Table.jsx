import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import AlertBanner from "./AlertBanner";
import Button from "./Button";
import EmptyState from "./EmptyState";
import LoadingState from "./LoadingState";

export default function Table({
    columns,
    rows,
    rowKey = "_id",
    loading = false,
    error = "",
    onRetry,
    emptyTitle = "No records found",
    emptyMessage = "Try adjusting your search or filter criteria.",
    sortBy,
    sortOrder = "asc",
    onSort,
    pagination,
    onPageChange
}) {
    if (loading) {
        return <LoadingState rows={5} />;
    }

    if (error && !rows.length) {
        return <AlertBanner message={error} onRetry={onRetry} />;
    }

    if (!rows.length) {
        return <EmptyState title={emptyTitle} description={emptyMessage} />;
    }

    const renderSortIcon = (key) => {
        if (sortBy !== key) return <ArrowUpDown className="h-3.5 w-3.5 text-slate-400" />;
        return sortOrder === "asc"
            ? <ArrowUp className="h-3.5 w-3.5 text-indigo-600" />
            : <ArrowDown className="h-3.5 w-3.5 text-indigo-600" />;
    };

    return (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50/90 text-xs uppercase tracking-wider text-slate-500">
                        <tr>
                            {columns.map((column) => {
                                const sortable = Boolean(onSort && column.sortKey);
                                return (
                                    <th key={column.key} className="whitespace-nowrap px-5 py-3.5 font-semibold">
                                        {sortable ? (
                                            <button
                                                type="button"
                                                onClick={() => onSort(column.sortKey)}
                                                className="inline-flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-600 transition hover:text-indigo-600"
                                            >
                                                <span>{column.label}</span>
                                                {renderSortIcon(column.sortKey)}
                                            </button>
                                        ) : column.label}
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                        {rows.map((row) => (
                            <tr key={row[rowKey]} className="transition-colors hover:bg-slate-50/80">
                                {columns.map((column) => (
                                    <td key={column.key} className={`px-5 py-3.5 text-slate-700 ${column.wrap ? "min-w-[14rem]" : "whitespace-nowrap"}`}>
                                        {column.render ? column.render(row) : (row[column.key] ?? "—")}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {pagination && pagination.total > 0 && (
                <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-3 text-xs text-slate-600 sm:flex-row">
                    <p>
                        Showing <span className="font-semibold text-slate-800">{(pagination.page - 1) * pagination.limit + 1}</span>
                        {"–"}
                        <span className="font-semibold text-slate-800">{Math.min(pagination.page * pagination.limit, pagination.total)}</span>
                        {" "}of <span className="font-semibold text-slate-800">{pagination.total}</span> results
                    </p>
                    {pagination.totalPages > 1 && onPageChange && (
                        <div className="flex items-center gap-2">
                            <Button
                                variant="secondary"
                                size="sm"
                                icon={ChevronLeft}
                                disabled={pagination.page <= 1}
                                onClick={() => onPageChange(pagination.page - 1)}
                            >
                                Previous
                            </Button>
                            <span className="px-1 font-medium text-slate-700">
                                Page {pagination.page} of {pagination.totalPages}
                            </span>
                            <Button
                                variant="secondary"
                                size="sm"
                                disabled={pagination.page >= pagination.totalPages}
                                onClick={() => onPageChange(pagination.page + 1)}
                            >
                                Next
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
