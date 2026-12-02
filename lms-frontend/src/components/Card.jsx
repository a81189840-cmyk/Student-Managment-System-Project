export default function Card({ children, className = "", padding = "p-5 sm:p-6" }) {
    return (
        <div className={`rounded-2xl border border-slate-200/90 bg-white shadow-sm ${padding} ${className}`}>
            {children}
        </div>
    );
}
