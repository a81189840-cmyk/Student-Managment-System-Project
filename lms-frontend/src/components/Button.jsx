export default function Button({
    children,
    variant = "primary",
    className = "",
    type = "button",
    ...props
}) {
    const variants = {
        primary: "bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-300",
        secondary: "bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 focus:ring-slate-200",
        danger: "bg-rose-600 text-white hover:bg-rose-700 focus:ring-rose-300"
    };

    return (
        <button
            type={type}
            className={`inline-flex items-center justify-center rounded-lg px-4 py-2.5 text-sm font-semibold shadow-sm transition focus:outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${className}`}
            {...props}
        >
            {children}
        </button>
    );
}