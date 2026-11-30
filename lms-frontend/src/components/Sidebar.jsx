import { NavLink } from "react-router-dom";
import { useAuth } from "../context/authContext";

const linksByRole = {
    admin: [
        ["Overview", "/admin/dashboard"],
        ["Students", "/admin/students"],
        ["Faculty", "/admin/faculty"],
        ["Courses", "/admin/courses"],
        ["Assignments", "/admin/assignments"],
        ["My profile", "/profile"]
    ],
    faculty: [
        ["Overview", "/faculty/dashboard"],
        ["Students", "/faculty/students"],
        ["Course catalog", "/faculty/courses"],
        ["My profile", "/profile"]
    ],
    student: [
        ["Overview", "/student/dashboard"],
        ["My courses", "/student/courses"],
        ["Course catalog", "/courses"],
        ["My profile", "/profile"]
    ]
};

export default function Sidebar({ open, onNavigate }) {
    const { user } = useAuth();
    return (
        <>
            {open && <button className="fixed inset-0 z-30 bg-slate-950/40 lg:hidden" aria-label="Close navigation" onClick={onNavigate} />}
            <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-slate-200 bg-white px-4 py-5 transition-transform lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
                <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Workspace</p>
                <nav className="space-y-1">
                    {(linksByRole[user?.role] || []).map(([label, to]) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={to === "/"}
                            onClick={onNavigate}
                            className={({ isActive }) => `block rounded-lg px-3 py-2.5 text-sm font-medium ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
                        >
                            {label}
                        </NavLink>
                    ))}
                </nav>
                <div className="absolute inset-x-4 bottom-5 rounded-xl bg-slate-50 p-4">
                    <p className="text-sm font-semibold text-slate-800">Student Management</p>
                    <p className="mt-1 text-xs leading-5 text-slate-500">A clear view of your academic workspace.</p>
                </div>
            </aside>
        </>
    );
}