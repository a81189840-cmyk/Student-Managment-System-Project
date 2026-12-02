import { Loader2 } from "lucide-react";

export default function LoadingState({ message = "Loading…", rows = 0 }) {
    if (rows > 0) {
        return (
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-busy="true">
                {Array.from({ length: rows }).map((_, index) => (
                    <div key={index} className="h-10 animate-pulse rounded-lg bg-slate-100" />
                ))}
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-10 text-sm font-medium text-slate-500 shadow-sm" aria-busy="true">
            <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
            <span>{message}</span>
        </div>
    );
}
