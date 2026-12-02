export default function Input({ label, error, hint, icon: Icon, rightElement, id, className = "", ...props }) {
    const inputId = id || props.name;
    return (
        <div className="space-y-1.5">
            {label && (
                <label className="block text-sm font-medium text-slate-700" htmlFor={inputId}>
                    {label}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <Icon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                )}
                <input
                    id={inputId}
                    className={`w-full rounded-lg border bg-white py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${Icon ? "pl-10" : "pl-3.5"} ${rightElement ? "pr-10" : "pr-3.5"} ${error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100" : "border-slate-300 focus:border-indigo-500 focus:ring-indigo-100"} ${className}`}
                    aria-invalid={Boolean(error)}
                    {...props}
                />
                {rightElement && (
                    <div className="absolute top-1/2 right-2.5 -translate-y-1/2">
                        {rightElement}
                    </div>
                )}
            </div>
            {hint && !error && <p className="text-xs text-slate-500">{hint}</p>}
            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
        </div>
    );
}
