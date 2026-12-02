import { useCallback, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";
import { ToastContext } from "./toastContext";

const toneStyles = {
    success: {
        box: "border-emerald-200 bg-emerald-50 text-emerald-900",
        icon: "text-emerald-600",
        Icon: CheckCircle2
    },
    error: {
        box: "border-rose-200 bg-rose-50 text-rose-900",
        icon: "text-rose-600",
        Icon: AlertCircle
    },
    info: {
        box: "border-indigo-200 bg-indigo-50 text-indigo-900",
        icon: "text-indigo-600",
        Icon: Info
    }
};

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const dismiss = useCallback((id) => {
        setToasts((current) => current.filter((item) => item.id !== id));
    }, []);

    const pushToast = useCallback((type, message, title = "") => {
        if (!message) return;
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        setToasts((current) => [...current.slice(-3), { id, type, message, title }]);
        window.setTimeout(() => {
            setToasts((current) => current.filter((item) => item.id !== id));
        }, 4200);
    }, []);

    const toast = useMemo(() => ({
        success: (message, title) => pushToast("success", message, title),
        error: (message, title) => pushToast("error", message, title),
        info: (message, title) => pushToast("info", message, title)
    }), [pushToast]);

    return (
        <ToastContext.Provider value={toast}>
            {children}
            <div className="pointer-events-none fixed right-4 bottom-4 z-[70] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0" aria-live="polite">
                {toasts.map((item) => {
                    const style = toneStyles[item.type] || toneStyles.info;
                    const IconComponent = style.Icon;
                    return (
                        <div
                            key={item.id}
                            role="status"
                            className={`pointer-events-auto flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${style.box}`}
                        >
                            <IconComponent className={`mt-0.5 h-5 w-5 shrink-0 ${style.icon}`} />
                            <div className="min-w-0 flex-1 text-sm">
                                {item.title && <p className="font-semibold">{item.title}</p>}
                                <p className="leading-5">{item.message}</p>
                            </div>
                            <button
                                type="button"
                                aria-label="Dismiss notification"
                                onClick={() => dismiss(item.id)}
                                className="rounded-md p-1 opacity-70 transition hover:bg-black/5 hover:opacity-100"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}
