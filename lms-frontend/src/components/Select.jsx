export default function Select({ label, error, options = [], placeholder, id, className = "", children, ...props }) {
    const selectId = id || props.name;
    return (
        <div className="space-y-1.5">
            {label && (
                <label className="block text-sm font-medium text-slate-700" htmlFor={selectId}>
                    {label}
                </label>
            )}
            <select
                id={selectId}
                className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-100 ${error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100" : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"} ${className}`}
                aria-invalid={Boolean(error)}
                {...props}
            >
                {placeholder && <option value="">{placeholder}</option>}
                {children || options.map((opt) => {
                    const value = typeof opt === "object" ? opt.value : opt;
                    const text = typeof opt === "object" ? opt.label : opt;
                    return <option key={value} value={value}>{text}</option>;
                })}
            </select>
            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        </div>
    );
}
