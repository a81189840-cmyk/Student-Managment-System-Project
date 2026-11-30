import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCourses } from "../api/courseApi";
import { getMyAssignments, getMyEnrollments } from "../api/courseApi";
import { getFaculty } from "../api/facultyApi";
import { getStudents } from "../api/studentApi";
import Button from "../components/Button";
import { useAuth } from "../context/authContext";

async function fetchDashboardData(role) {
    if (role === "admin") {
        const [students, faculty, courses] = await Promise.all([getStudents(), getFaculty(), getCourses()]);
        return {
            stats: [
                { label: "Students", value: students.count ?? students.data?.length ?? 0 },
                { label: "Faculty", value: faculty.count ?? faculty.data?.length ?? 0 },
                { label: "Courses in catalog", value: courses.count ?? courses.data?.length ?? 0 }
            ],
            relatedCourses: []
        };
    }
    if (role === "faculty") {
        const [students, assignments] = await Promise.all([getStudents(), getMyAssignments()]);
        return {
            stats: [
                { label: "Students", value: students.count ?? students.data?.length ?? 0 },
                { label: "Assigned courses", value: assignments.count ?? assignments.data?.length ?? 0 }
            ],
            relatedCourses: (assignments.data || []).map((assignment) => assignment.course).filter(Boolean)
        };
    }
    if (role === "student") {
        const [courses, enrollments] = await Promise.all([getCourses(), getMyEnrollments()]);
        return {
            stats: [
                { label: "Courses available", value: courses.count ?? courses.data?.length ?? 0 },
                { label: "My enrolled courses", value: enrollments.count ?? enrollments.data?.length ?? 0 }
            ],
            relatedCourses: (enrollments.data || []).map((enrollment) => enrollment.course).filter(Boolean)
        };
    }
    return { stats: [], relatedCourses: [] };
}

export default function Dashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState([]);
    const [relatedCourses, setRelatedCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadStats = useCallback(async () => {
        try {
            const data = await fetchDashboardData(user.role);
            setStats(data.stats);
            setRelatedCourses(data.relatedCourses);
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not load dashboard statistics.");
        } finally {
            setLoading(false);
        }
    }, [user.role]);

    useEffect(() => {
        let active = true;
        fetchDashboardData(user.role)
            .then((data) => {
                if (active) {
                    setStats(data.stats);
                    setRelatedCourses(data.relatedCourses);
                }
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || requestError.message || "Could not load dashboard statistics.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [user.role]);
    const retryLoad = async () => {
        setLoading(true);
        setError("");
        await loadStats();
    };

    const links = {
        admin: [{ label: "Manage students", to: "/admin/students" }, { label: "Manage faculty", to: "/admin/faculty" }, { label: "Manage courses", to: "/admin/courses" }, { label: "Assign courses", to: "/admin/assignments" }],
        faculty: [{ label: "View students", to: "/faculty/students" }, { label: "My assigned courses", to: "/faculty/courses" }, { label: "Update my profile", to: "/profile" }],
        student: [{ label: "Browse course catalog", to: "/student/courses" }, { label: "Update my profile", to: "/profile" }]
    }[user.role] || [];

    return (
        <section className="space-y-8">
            <header>
                <p className="text-sm font-semibold capitalize text-indigo-600">{user.role} workspace</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Good to see you, {user.name}</h1>
                <p className="mt-2 text-slate-500">Here’s a snapshot of your Student Management System.</p>
            </header>

            {error && <div role="alert" className="flex flex-col justify-between gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center"><span>{error}</span><Button variant="secondary" onClick={retryLoad}>Try again</Button></div>}

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {loading ? <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-sm text-slate-500">Loading dashboard…</div>
                    : stats.map((item) => (
                        <article key={item.label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                            <p className="text-sm font-medium text-slate-500">{item.label}</p>
                            <p className="mt-3 text-4xl font-bold tracking-tight text-slate-900">{item.value}</p>
                            <p className="mt-2 text-xs text-slate-400">Current records in the system</p>
                        </article>
                    ))}
            </div>

            <div>
                <h2 className="text-lg font-semibold text-slate-900">Quick access</h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    {links.map((link) => (
                        <Link key={link.to} to={link.to} className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-200 hover:shadow-md">
                            <span className="font-semibold text-slate-800 group-hover:text-indigo-700">{link.label}</span>
                            <span className="mt-2 block text-sm text-slate-500">Open workspace <span aria-hidden="true">→</span></span>
                        </Link>
                    ))}
                </div>
            </div>
            {user.role !== "admin" && <section>
                <h2 className="text-lg font-semibold text-slate-900">{user.role === "student" ? "My enrolled courses" : "My assigned courses"}</h2>
                {relatedCourses.length
                    ? <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {relatedCourses.map((course) => <li key={course._id} className="rounded-xl border border-slate-200 bg-white p-5">
                            <p className="font-semibold text-slate-900">{course.courseName}</p>
                            <p className="mt-1 text-sm text-slate-500">{course.courseCode} · {course.department}</p>
                        </li>)}
                    </ul>
                    : <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-500">{user.role === "student" ? "You are not enrolled in any courses yet." : "No courses have been assigned to you yet."}</p>}
            </section>}
        </section>
    );
}
