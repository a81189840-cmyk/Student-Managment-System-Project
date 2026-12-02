import { AlertTriangle, RotateCcw } from "lucide-react";
import Button from "./Button";

export default function AlertBanner({ message, tone = "error", onRetry }) {
    if (!message) return null;
    const styles = tone === "warning"
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : tone === "success"
            ? "border-emerald-200 bg-emerald-50 text-emerald-900"
            : "border-rose-200 bg-rose-50 text-rose-800";

    return (
        <div role={tone === "error" ? "alert" : "status"} className={`flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 text-sm sm:flex-row sm:items-center ${styles}`}>
            <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{message}</span>
            </div>
            {onRetry && (
                <Button variant="secondary" size="sm" icon={RotateCcw} onClick={onRetry}>
                    Try again
                </Button>
            )}
        </div>
    );
}
