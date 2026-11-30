import { useEffect } from "react";
import Button from "./Button";

export default function Modal({ title, children, onClose, size = "max-w-lg" }) {
    useEffect(() => {
        const closeOnEscape = (event) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", closeOnEscape);
        return () => window.removeEventListener("keydown", closeOnEscape);
    }, [onClose]);

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <section className={`max-h-[90vh] w-full ${size} overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl`}>
                <header className="mb-5 flex items-center justify-between gap-4">
                    <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
                    <Button variant="secondary" className="px-3 py-1.5" aria-label="Close dialog" onClick={onClose}>Close</Button>
                </header>
                {children}
            </section>
        </div>
    );
}