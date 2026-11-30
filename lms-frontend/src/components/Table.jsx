export default function Table({ columns, rows, rowKey = "_id", emptyMessage = "No records found." }) {
    if (!rows.length) {
        return <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">{emptyMessage}</div>;
    }

    return (
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>{columns.map((column) => <th key={column.key} className="whitespace-nowrap px-5 py-3.5 font-semibold">{column.label}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {rows.map((row) => (
                        <tr key={row[rowKey]} className="hover:bg-slate-50/70">
                            {columns.map((column) => (
                                <td key={column.key} className="whitespace-nowrap px-5 py-4 text-slate-700">
                                    {column.render ? column.render(row) : (row[column.key] ?? "—")}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}