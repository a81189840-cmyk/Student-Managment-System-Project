const tones = {
    indigo: "bg-indigo-50 text-indigo-700 ring-indigo-200/70",
    slate: "bg-slate-100 text-slate-700 ring-slate-200/80",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
    amber: "bg-amber-50 text-amber-800 ring-amber-200/70",
    rose: "bg-rose-50 text-rose-700 ring-rose-200/70",
    violet: "bg-violet-50 text-violet-700 ring-violet-200/70"
};

export default function Badge({ children, tone = "slate", className = "" }) {
    return (
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${tones[tone] || tones.slate} ${className}`}>
            {children}
        </span>
    );
}
