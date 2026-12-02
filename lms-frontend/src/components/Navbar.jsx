import { useEffect, useRef, useState } from "react";
import {
    Bell,
    BookOpen,
    ChevronDown,
    LogOut,
    Menu,
    Search,
    UserCheck,
    UserCircle,
    Users
} from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { searchCampus } from "../api/dashboardApi";
import { useAuth } from "../context/authContext";
import Badge from "./Badge";

const routeTitles = [
    { prefix: "/admin/dashboard", section: "Administration", title: "Dashboard" },
    { prefix: "/admin/students", section: "Administration", title: "Students" },
    { prefix: "/admin/faculty", section: "Administration", title: "Faculty" },
    { prefix: "/admin/courses", section: "Administration", title: "Courses" },
    { prefix: "/admin/assignments", section: "Administration", title: "Assignments" },
    { prefix: "/faculty/dashboard", section: "Faculty", title: "Dashboard" },
    { prefix: "/faculty/students", section: "Faculty", title: "Students" },
    { prefix: "/faculty/courses/", section: "Faculty", title: "Course Details" },
    { prefix: "/faculty/courses", section: "Faculty", title: "My Courses" },
    { prefix: "/student/dashboard", section: "Student", title: "Dashboard" },
    { prefix: "/student/courses/", section: "Student", title: "Course Details" },
    { prefix: "/student/courses", section: "Student", title: "My Courses" },
    { prefix: "/courses", section: "Student", title: "Course Catalog" },
    { prefix: "/profile", section: "Account", title: "My Profile" }
];

export default function Navbar({ onMenuClick }) {
    const { user, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const [query, setQuery] = useState("");
    const [results, setResults] = useState(null);
    const [searching, setSearching] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [profileOpen, setProfileOpen] = useState(false);
    const [notificationsOpen, setNotificationsOpen] = useState(false);

    const searchRef = useRef(null);
    const profileRef = useRef(null);
    const notificationsRef = useRef(null);

    const currentRoute = routeTitles.find((item) => location.pathname.startsWith(item.prefix)) || {
        section: "CampusHub",
        title: "Workspace"
    };

    useEffect(() => {
        const handleOutsideClick = (event) => {
            if (searchRef.current && !searchRef.current.contains(event.target)) setSearchOpen(false);
            if (profileRef.current && !profileRef.current.contains(event.target)) setProfileOpen(false);
            if (notificationsRef.current && !notificationsRef.current.contains(event.target)) setNotificationsOpen(false);
        };
        document.addEventListener("mousedown", handleOutsideClick);
        return () => document.removeEventListener("mousedown", handleOutsideClick);
    }, []);

    useEffect(() => {
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            return undefined;
        }
        const timer = window.setTimeout(() => {
            setSearching(true);
            searchCampus(trimmed, user?.role)
                .then((res) => setResults(res.data))
                .catch(() => setResults({ students: [], faculty: [], courses: [] }))
                .finally(() => setSearching(false));
        }, 250);
        return () => window.clearTimeout(timer);
    }, [query, user?.role]);

    const goToResult = (path) => {
        setSearchOpen(false);
        setQuery("");
        navigate(path);
    };

    const hasResults = Boolean(
        results && (results.students?.length || results.faculty?.length || results.courses?.length)
    );

    const initials = (user?.name || "U")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");

    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
                <button
                    type="button"
                    onClick={onMenuClick}
                    aria-label="Open navigation"
                    className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 lg:hidden"
                >
                    <Menu className="h-5 w-5" />
                </button>
                <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                        <span className="hidden sm:inline">{currentRoute.section}</span>
                        <span className="hidden sm:inline">/</span>
                        <span className="truncate font-medium text-indigo-600">{currentRoute.title}</span>
                    </div>
                    <p className="truncate text-sm font-semibold text-slate-900 sm:hidden">CampusHub</p>
                </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
                <div ref={searchRef} className="relative hidden md:block md:w-64 lg:w-80">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={query}
                        onFocus={() => setSearchOpen(true)}
                        onChange={(event) => {
                            const nextVal = event.target.value;
                            setQuery(nextVal);
                            if (nextVal.trim().length < 2) {
                                setResults(null);
                                setSearching(false);
                            }
                            setSearchOpen(true);
                        }}
                        placeholder="Search courses, people…"
                        aria-label="Global campus search"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100"
                    />
                    {searchOpen && query.trim().length >= 2 && (
                        <div className="absolute right-0 left-0 mt-2 max-h-80 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                            {searching ? (
                                <p className="px-3 py-4 text-center text-xs text-slate-500">Searching…</p>
                            ) : !hasResults ? (
                                <p className="px-3 py-4 text-center text-xs text-slate-500">No matching records found.</p>
                            ) : (
                                <div className="space-y-2">
                                    {results.students?.length > 0 && (
                                        <div>
                                            <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Students</p>
                                            {results.students.map((item) => (
                                                <button
                                                    key={item._id}
                                                    type="button"
                                                    onClick={() => goToResult(user?.role === "admin" ? `/admin/students/${item._id}/edit` : "/faculty/students")}
                                                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-slate-50"
                                                >
                                                    <Users className="h-4 w-4 shrink-0 text-indigo-500" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate font-medium text-slate-800">{item.name}</p>
                                                        <p className="truncate text-xs text-slate-500">{item.enrollmentNumber} · {item.department}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {results.faculty?.length > 0 && (
                                        <div>
                                            <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Faculty</p>
                                            {results.faculty.map((item) => (
                                                <button
                                                    key={item._id}
                                                    type="button"
                                                    onClick={() => goToResult(`/admin/faculty/${item._id}/edit`)}
                                                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-slate-50"
                                                >
                                                    <UserCheck className="h-4 w-4 shrink-0 text-violet-500" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate font-medium text-slate-800">{item.name}</p>
                                                        <p className="truncate text-xs text-slate-500">{item.employeeId} · {item.department}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                    {results.courses?.length > 0 && (
                                        <div>
                                            <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Courses</p>
                                            {results.courses.map((item) => (
                                                <button
                                                    key={item._id}
                                                    type="button"
                                                    onClick={() => goToResult(
                                                        user?.role === "admin"
                                                            ? `/admin/courses/${item._id}/edit`
                                                            : user?.role === "faculty"
                                                                ? `/faculty/courses/${item._id}`
                                                                : `/student/courses/${item._id}`
                                                    )}
                                                    className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition hover:bg-slate-50"
                                                >
                                                    <BookOpen className="h-4 w-4 shrink-0 text-emerald-600" />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate font-medium text-slate-800">{item.courseName}</p>
                                                        <p className="truncate text-xs text-slate-500">{item.courseCode} · {item.department}</p>
                                                    </div>
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                <div ref={notificationsRef} className="relative">
                    <button
                        type="button"
                        aria-label="Notifications"
                        onClick={() => setNotificationsOpen((prev) => !prev)}
                        className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                    >
                        <Bell className="h-4 w-4" />
                    </button>
                    {notificationsOpen && (
                        <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl">
                            <div className="flex items-center justify-between">
                                <p className="text-sm font-semibold text-slate-900">Notifications</p>
                                <Badge tone="indigo">{user?.role}</Badge>
                            </div>
                            <p className="mt-3 text-xs leading-5 text-slate-500">
                                You are signed in as <span className="font-medium text-slate-700">{user?.email}</span>. Live activity updates appear on your workspace dashboard.
                            </p>
                        </div>
                    )}
                </div>

                <div ref={profileRef} className="relative">
                    <button
                        type="button"
                        onClick={() => setProfileOpen((prev) => !prev)}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pr-2.5 pl-1.5 transition hover:bg-slate-50"
                    >
                        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                            {initials}
                        </div>
                        <div className="hidden text-left sm:block">
                            <p className="max-w-[120px] truncate text-xs font-semibold text-slate-800">{user?.name}</p>
                            <p className="text-[11px] capitalize text-slate-500">{user?.role}</p>
                        </div>
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                    </button>
                    {profileOpen && (
                        <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                            <div className="border-b border-slate-100 px-3 py-2">
                                <p className="truncate text-sm font-semibold text-slate-900">{user?.name}</p>
                                <p className="truncate text-xs text-slate-500">{user?.email}</p>
                            </div>
                            <div className="mt-1 space-y-1">
                                <Link
                                    to="/profile"
                                    onClick={() => setProfileOpen(false)}
                                    className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                                >
                                    <UserCircle className="h-4 w-4 text-slate-400" />
                                    My Profile
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setProfileOpen(false);
                                        logout();
                                    }}
                                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
                                >
                                    <LogOut className="h-4 w-4" />
                                    Sign out
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </header>
    );
}
