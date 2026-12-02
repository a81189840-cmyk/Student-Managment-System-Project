import {
    BookMarked,
    BookOpen,
    ClipboardList,
    GraduationCap,
    LayoutDashboard,
    PanelLeftClose,
    PanelLeftOpen,
    UserCircle,
    Users,
    UserCheck,
    X
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/authContext";

const linksByRole = {
    admin: [
        { label: "Dashboard", to: "/admin/dashboard", Icon: LayoutDashboard },
        { label: "Students", to: "/admin/students", Icon: Users },
        { label: "Faculty", to: "/admin/faculty", Icon: UserCheck },
        { label: "Courses", to: "/admin/courses", Icon: BookOpen },
        { label: "Assignments", to: "/admin/assignments", Icon: ClipboardList },
        { label: "Profile", to: "/profile", Icon: UserCircle }
    ],
    faculty: [
        { label: "Dashboard", to: "/faculty/dashboard", Icon: LayoutDashboard },
        { label: "Students", to: "/faculty/students", Icon: Users },
        { label: "My Courses", to: "/faculty/courses", Icon: BookMarked },
        { label: "Profile", to: "/profile", Icon: UserCircle }
    ],
    student: [
        { label: "Dashboard", to: "/student/dashboard", Icon: LayoutDashboard },
        { label: "My Courses", to: "/student/courses", Icon: BookMarked },
        { label: "Course Catalog", to: "/courses", Icon: BookOpen },
        { label: "Profile", to: "/profile", Icon: UserCircle }
    ]
};

export default function Sidebar({ open, collapsed, onToggleCollapse, onNavigate }) {
    const { user } = useAuth();
    const links = linksByRole[user?.role] || [];

    return (
        <>
            {open && (
                <button
                    type="button"
                    className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[1px] lg:hidden"
                    aria-label="Close navigation"
                    onClick={onNavigate}
                />
            )}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-slate-200 bg-white transition-all duration-200 lg:static lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"} ${collapsed ? "lg:w-20" : "w-64"}`}
            >
                <div className={`flex h-16 items-center border-b border-slate-100 px-4 ${collapsed ? "lg:justify-center" : "justify-between"}`}>
                    <div className="flex items-center gap-2.5 overflow-hidden">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
                            <GraduationCap className="h-5 w-5" />
                        </div>
                        {!collapsed && (
                            <div className="min-w-0">
                                <span className="block truncate text-base font-bold tracking-tight text-slate-900">
                                    Campus<span className="text-indigo-600">Hub</span>
                                </span>
                                <span className="block truncate text-[11px] font-medium capitalize text-slate-400">
                                    {user?.role} Portal
                                </span>
                            </div>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={onNavigate}
                        aria-label="Close navigation"
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 lg:hidden"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto px-3 py-4">
                    {!collapsed && (
                        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            Navigation
                        </p>
                    )}
                    <nav className="space-y-1">
                        {links.map(({ label, to, Icon }) => (
                            <NavLink
                                key={to}
                                to={to}
                                title={collapsed ? label : undefined}
                                onClick={onNavigate}
                                className={({ isActive }) =>
                                    `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${collapsed ? "lg:justify-center lg:px-2" : ""} ${isActive ? "bg-indigo-50 text-indigo-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`
                                }
                            >
                                {({ isActive }) => (
                                    <>
                                        <Icon className={`h-5 w-5 shrink-0 ${isActive ? "text-indigo-600" : "text-slate-400 group-hover:text-slate-600"}`} />
                                        {!collapsed && <span className="truncate">{label}</span>}
                                    </>
                                )}
                            </NavLink>
                        ))}
                    </nav>
                </div>

                <div className="hidden border-t border-slate-100 p-3 lg:block">
                    <button
                        type="button"
                        onClick={onToggleCollapse}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 ${collapsed ? "justify-center" : ""}`}
                        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                    >
                        {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : (
                            <>
                                <PanelLeftClose className="h-4 w-4" />
                                <span>Collapse sidebar</span>
                            </>
                        )}
                    </button>
                </div>
            </aside>
        </>
    );
}
