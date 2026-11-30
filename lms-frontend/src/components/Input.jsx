export default function Input({ label, error, id, className = "", ...props }) {
    const inputId = id || props.name;
    return (
        <div className="space-y-1.5">
            {label && <label className="block text-sm font-medium text-slate-700" htmlFor={inputId}>{label}</label>}
            <input
                id={inputId}
                className={`w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-100 ${className}`}
                aria-invalid={Boolean(error)}
                {...props}
            />
            {error && <p className="text-sm text-rose-600">{error}</p>}
        </div>
    );
}