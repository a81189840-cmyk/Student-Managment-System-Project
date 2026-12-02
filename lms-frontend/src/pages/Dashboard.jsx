import { useCallback, useEffect, useState } from "react";
import {
    Activity,
    ArrowRight,
    Award,
    BookMarked,
    BookOpen,
    ClipboardList,
    GraduationCap,
    Plus,
    UserCheck,
    UserPlus,
    Users
} from "lucide-react";
import { Link } from "react-router-dom";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";
import { getDashboardSummary } from "../api/dashboardApi";
import AlertBanner from "../components/AlertBanner";
import Badge from "../components/Badge";
import { statusBadgeTone } from "../utils/badgeUtils";
import Button from "../components/Button";
import Card from "../components/Card";
import EmptyState from "../components/EmptyState";
import LoadingState from "../components/LoadingState";
import PageHeader from "../components/PageHeader";
import { useAuth } from "../context/authContext";

function StatCard({ label, value, subtitle, Icon, tone = "indigo" }) {
    const iconTones = {
        indigo: "bg-indigo-50 text-indigo-600",
        violet: "bg-violet-50 text-violet-600",
        emerald: "bg-emerald-50 text-emerald-600",
        amber: "bg-amber-50 text-amber-600"
    };
    return (
        <Card className="transition-shadow hover:shadow-md">
            <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-500">{label}</p>
                    <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value}</p>
                    {subtitle && <p className="mt-1.5 text-xs text-slate-500">{subtitle}</p>}
                </div>
                <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconTones[tone] || iconTones.indigo}`}>
                    <Icon className="h-5 w-5" />
                </div>
            </div>
        </Card>
    );
}

const formatDate = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
};

function AdminDashboardView({ user, data }) {
    const {
        stats,
        departmentDistribution = [],
        enrollmentTrends = [],
        courseEnrollmentStats = [],
        studentStatusBreakdown = [],
        recentStudents = [],
        recentCourses = [],
        recentEnrollments = [],
        recentActivities = []
    } = data;

    const totalForStatus = Math.max(1, stats.totalStudents || 0);

    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Administration"
                title={`Welcome back, ${user.name}`}
                description="Real-time overview of students, faculty, courses, and enrollments across CampusHub."
                actions={(
                    <>
                        <Link to="/admin/students/new"><Button icon={UserPlus} size="sm">Add Student</Button></Link>
                        <Link to="/admin/faculty/new"><Button variant="secondary" icon={Plus} size="sm">Add Faculty</Button></Link>
                        <Link to="/admin/courses/new"><Button variant="secondary" icon={BookOpen} size="sm">Add Course</Button></Link>
                        <Link to="/admin/assignments"><Button variant="secondary" icon={ClipboardList} size="sm">Assign Course</Button></Link>
                    </>
                )}
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Total Students" value={stats.totalStudents} subtitle="Registered student accounts" Icon={Users} tone="indigo" />
                <StatCard label="Total Faculty" value={stats.totalFaculty} subtitle="Active teaching staff" Icon={UserCheck} tone="violet" />
                <StatCard label="Total Courses" value={stats.totalCourses} subtitle={`${stats.activeCourses} active in catalog`} Icon={BookOpen} tone="emerald" />
                <StatCard label="Total Enrollments" value={stats.totalEnrollments} subtitle={`${stats.totalAssignments} faculty assignments`} Icon={GraduationCap} tone="amber" />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">Department Distribution</h2>
                            <p className="text-xs text-slate-500">Students and courses grouped by department</p>
                        </div>
                    </div>
                    {departmentDistribution.length ? (
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={departmentDistribution} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="department" tick={{ fontSize: 12, fill: "#64748b" }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                                    <Tooltip />
                                    <Bar dataKey="students" name="Students" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                                    <Bar dataKey="courses" name="Courses" fill="#8b5cf6" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : <EmptyState title="No department data yet" description="Add students or courses to see department distribution." />}
                </Card>

                <Card>
                    <div className="mb-4 flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-slate-900">Course Enrollment Statistics</h2>
                            <p className="text-xs text-slate-500">Enrolled student count per course</p>
                        </div>
                    </div>
                    {courseEnrollmentStats.length ? (
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={courseEnrollmentStats} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="courseCode" tick={{ fontSize: 12, fill: "#64748b" }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                                    <Tooltip />
                                    <Bar dataKey="enrollments" name="Enrollments" fill="#10b981" radius={[6, 6, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    ) : <EmptyState title="No course data yet" description="Create courses to track enrollment statistics." />}
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <div className="mb-4">
                        <h2 className="text-base font-semibold text-slate-900">Student Enrollment Trends</h2>
                        <p className="text-xs text-slate-500">Monthly course enrollments recorded in the system</p>
                    </div>
                    {enrollmentTrends.length ? (
                        <div className="h-60 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={enrollmentTrends} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="period" tick={{ fontSize: 12, fill: "#64748b" }} />
                                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                                    <Tooltip />
                                    <Area type="monotone" dataKey="enrollments" name="Enrollments" stroke="#4f46e5" fill="#e0e7ff" strokeWidth={2} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ) : <EmptyState title="No enrollment trend data yet" description="Trend lines appear once students enroll in courses." />}
                </Card>

                <Card>
                    <h2 className="text-base font-semibold text-slate-900">Student Status</h2>
                    <p className="text-xs text-slate-500">Current distribution across statuses</p>
                    <div className="mt-5 space-y-4">
                        {studentStatusBreakdown.map((item) => {
                            const percent = stats.totalStudents ? Math.round((item.count / totalForStatus) * 100) : 0;
                            const barColor = item.status === "Active" ? "bg-emerald-500" : item.status === "Graduated" ? "bg-indigo-500" : "bg-amber-500";
                            return (
                                <div key={item.status} className="space-y-1.5">
                                    <div className="flex items-center justify-between text-sm">
                                        <Badge tone={statusBadgeTone(item.status)}>{item.status}</Badge>
                                        <span className="font-semibold text-slate-700">{item.count} ({percent}%)</span>
                                    </div>
                                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${percent}%` }} />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-900">Recently Registered Students</h2>
                        <Link to="/admin/students" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                            View all <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    {recentStudents.length ? (
                        <ul className="divide-y divide-slate-100">
                            {recentStudents.map((student) => (
                                <li key={student._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-800">{student.name}</p>
                                        <p className="truncate text-xs text-slate-500">{student.enrollmentNumber} · {student.department} · Sem {student.semester}</p>
                                    </div>
                                    <Badge tone={statusBadgeTone(student.status)}>{student.status}</Badge>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-sm text-slate-500">No students registered yet.</p>}
                </Card>

                <Card>
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-900">Recently Added Courses</h2>
                        <Link to="/admin/courses" className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                            View all <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                    </div>
                    {recentCourses.length ? (
                        <ul className="divide-y divide-slate-100">
                            {recentCourses.map((course) => (
                                <li key={course._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-800">{course.courseCode} · {course.courseName}</p>
                                        <p className="truncate text-xs text-slate-500">{course.department} · Sem {course.semester} · {course.credits} credits</p>
                                    </div>
                                    <Badge tone={statusBadgeTone(course.status || "Active")}>{course.status || "Active"}</Badge>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-sm text-slate-500">No courses added yet.</p>}
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <h2 className="mb-4 text-base font-semibold text-slate-900">Recent Enrollments</h2>
                    {recentEnrollments.length ? (
                        <ul className="divide-y divide-slate-100">
                            {recentEnrollments.map((entry) => (
                                <li key={entry._id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-semibold text-slate-800">{entry.student?.name}</p>
                                        <p className="truncate text-xs text-slate-500">{entry.course?.courseCode} · {entry.course?.courseName}</p>
                                    </div>
                                    <span className="shrink-0 text-xs text-slate-400">{formatDate(entry.createdAt)}</span>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-sm text-slate-500">No enrollments recorded yet.</p>}
                </Card>

                <Card>
                    <div className="mb-4 flex items-center gap-2">
                        <Activity className="h-4 w-4 text-indigo-600" />
                        <h2 className="text-base font-semibold text-slate-900">Recent Activity</h2>
                    </div>
                    {recentActivities.length ? (
                        <ul className="space-y-3">
                            {recentActivities.map((item) => (
                                <li key={item.id} className="flex items-start justify-between gap-3 text-sm">
                                    <div className="min-w-0">
                                        <p className="truncate font-medium text-slate-800">{item.title}</p>
                                        <p className="truncate text-xs text-slate-500">{item.detail}</p>
                                    </div>
                                    <span className="shrink-0 text-xs text-slate-400">{formatDate(item.createdAt)}</span>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-sm text-slate-500">No recent activity yet.</p>}
                </Card>
            </div>
        </div>
    );
}

function FacultyDashboardView({ user, data }) {
    const { stats, assignedCourses = [], recentEnrollments = [] } = data;
    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Faculty Workspace"
                title={`Good to see you, ${user.name}`}
                description="Review your assigned courses, enrolled students, and recent course activity."
                actions={(
                    <>
                        <Link to="/faculty/courses"><Button icon={BookMarked} size="sm">My Courses</Button></Link>
                        <Link to="/faculty/students"><Button variant="secondary" icon={Users} size="sm">Student Directory</Button></Link>
                    </>
                )}
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Assigned Courses" value={stats.assignedCoursesCount} subtitle={`${stats.activeAssignedCourses} active`} Icon={BookMarked} tone="indigo" />
                <StatCard label="Students in My Courses" value={stats.totalEnrolledStudents} subtitle="Unique enrolled students" Icon={GraduationCap} tone="emerald" />
                <StatCard label="Campus Students" value={stats.totalStudents} subtitle="Directory records accessible" Icon={Users} tone="violet" />
                <StatCard label="Department" value={user.department || "Faculty"} subtitle={user.specialization || "Academic staff"} Icon={Award} tone="amber" />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-900">Assigned Courses</h2>
                        <Link to="/faculty/courses" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                            Open workspace →
                        </Link>
                    </div>
                    {assignedCourses.length ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                            {assignedCourses.map((course) => (
                                <Link
                                    key={course._id}
                                    to={`/faculty/courses/${course._id}`}
                                    className="group rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</span>
                                        <Badge tone={statusBadgeTone(course.status || "Active")}>{course.status || "Active"}</Badge>
                                    </div>
                                    <p className="mt-2 font-semibold text-slate-900 group-hover:text-indigo-700">{course.courseName}</p>
                                    <p className="mt-1 text-xs text-slate-500">{course.department} · Semester {course.semester} · {course.credits} credits</p>
                                    <p className="mt-3 text-xs font-semibold text-slate-700">{course.enrolledCount} enrolled students</p>
                                </Link>
                            ))}
                        </div>
                    ) : <EmptyState title="No assigned courses" description="Courses assigned to you by an administrator will appear here." />}
                </Card>

                <Card>
                    <h2 className="mb-4 text-base font-semibold text-slate-900">Recent Course Enrollments</h2>
                    {recentEnrollments.length ? (
                        <ul className="divide-y divide-slate-100">
                            {recentEnrollments.map((entry) => (
                                <li key={entry._id} className="py-3 first:pt-0 last:pb-0">
                                    <p className="text-sm font-semibold text-slate-800">{entry.student?.name}</p>
                                    <p className="text-xs text-slate-500">{entry.course?.courseCode} · {entry.course?.courseName}</p>
                                    <p className="mt-1 text-[11px] text-slate-400">{formatDate(entry.createdAt)}</p>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-sm text-slate-500">No students have enrolled in your assigned courses yet.</p>}
                </Card>
            </div>
        </div>
    );
}

function StudentDashboardView({ user, data }) {
    const { stats, enrolledCourses = [], recentActivities = [] } = data;
    return (
        <div className="space-y-6">
            <PageHeader
                eyebrow="Student Workspace"
                title={`Welcome back, ${user.name}`}
                description="Explore active courses, manage your enrollments, and keep your student profile current."
                actions={(
                    <>
                        <Link to="/courses"><Button icon={BookOpen} size="sm">Browse Course Catalog</Button></Link>
                        <Link to="/student/courses"><Button variant="secondary" icon={BookMarked} size="sm">My Courses</Button></Link>
                    </>
                )}
            />

            <div className="grid gap-4 sm:grid-cols-3">
                <StatCard label="Available Courses" value={stats.availableCoursesCount} subtitle="Active courses open for enrollment" Icon={BookOpen} tone="indigo" />
                <StatCard label="My Enrolled Courses" value={stats.enrolledCoursesCount} subtitle="Current active enrollments" Icon={BookMarked} tone="emerald" />
                <StatCard label="Enrolled Credits" value={stats.totalCredits} subtitle={`Semester ${user.semester || "—"} · ${user.department || "Student"}`} Icon={GraduationCap} tone="violet" />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <div className="mb-4 flex items-center justify-between">
                        <h2 className="text-base font-semibold text-slate-900">My Enrolled Courses</h2>
                        <Link to="/student/courses" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700">
                            View all →
                        </Link>
                    </div>
                    {enrolledCourses.length ? (
                        <div className="grid gap-3 sm:grid-cols-2">
                            {enrolledCourses.map((course) => (
                                <Link
                                    key={course._id}
                                    to={`/student/courses/${course._id}`}
                                    className="group rounded-xl border border-slate-200 p-4 transition hover:border-indigo-300 hover:bg-indigo-50/30"
                                >
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</span>
                                        <Badge tone="indigo">{course.credits} credits</Badge>
                                    </div>
                                    <p className="mt-2 font-semibold text-slate-900 group-hover:text-indigo-700">{course.courseName}</p>
                                    <p className="mt-1 text-xs text-slate-500">{course.department} · Semester {course.semester}</p>
                                    <p className="mt-2 text-xs text-slate-500">
                                        {course.instructors?.length
                                            ? `Instructor: ${course.instructors.map((item) => item.name).join(", ")}`
                                            : "Instructor pending assignment"}
                                    </p>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <EmptyState
                            title="No enrolled courses yet"
                            description="Browse the course catalog to enroll in courses for your semester."
                            action={<Link to="/courses"><Button size="sm">Browse Catalog</Button></Link>}
                        />
                    )}
                </Card>

                <Card>
                    <h2 className="mb-4 text-base font-semibold text-slate-900">Recent Enrollment Activity</h2>
                    {recentActivities.length ? (
                        <ul className="divide-y divide-slate-100">
                            {recentActivities.map((item) => (
                                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                                    <p className="text-sm font-semibold text-slate-800">Enrolled in {item.courseCode}</p>
                                    <p className="text-xs text-slate-500">{item.courseName}</p>
                                    <p className="mt-1 text-[11px] text-slate-400">{formatDate(item.createdAt)}</p>
                                </li>
                            ))}
                        </ul>
                    ) : <p className="text-sm text-slate-500">Your recent course enrollments will appear here.</p>}
                </Card>
            </div>
        </div>
    );
}

export default function Dashboard() {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadDashboard = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await getDashboardSummary(user.role);
            setData(response.data);
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not load dashboard summary.");
        } finally {
            setLoading(false);
        }
    }, [user.role]);

    useEffect(() => {
        let active = true;
        getDashboardSummary(user.role)
            .then((response) => {
                if (active) setData(response.data);
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || requestError.message || "Could not load dashboard summary.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [user.role]);

    if (loading) return <LoadingState message="Loading workspace analytics…" />;
    if (error || !data) return <AlertBanner message={error || "Dashboard data unavailable."} onRetry={loadDashboard} />;

    if (user.role === "admin") return <AdminDashboardView user={user} data={data} />;
    if (user.role === "faculty") return <FacultyDashboardView user={user} data={data} />;
    return <StudentDashboardView user={user} data={data} />;
}
