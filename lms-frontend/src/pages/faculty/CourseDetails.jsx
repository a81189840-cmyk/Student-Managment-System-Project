import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Search, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getCourse } from "../../api/courseApi";
import AlertBanner from "../../components/AlertBanner";
import Badge from "../../components/Badge";
import { statusBadgeTone } from "../../utils/badgeUtils";
import Card from "../../components/Card";
import Input from "../../components/Input";
import LoadingState from "../../components/LoadingState";
import Table from "../../components/Table";

export default function CourseDetails() {
    const { id } = useParams();
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    const loadDetails = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await getCourse(id);
            setCourse(response.data);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Could not load course details.");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        let active = true;
        getCourse(id)
            .then((response) => { if (active) setCourse(response.data); })
            .catch((requestError) => { if (active) setError(requestError.response?.data?.message || "Could not load course details."); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [id]);

    const filteredStudents = useMemo(() => {
        const list = course?.enrolledStudents || [];
        const q = search.trim().toLowerCase();
        if (!q) return list;
        return list.filter((student) => (
            student.name?.toLowerCase().includes(q) ||
            student.email?.toLowerCase().includes(q) ||
            student.enrollmentNumber?.toLowerCase().includes(q) ||
            student.department?.toLowerCase().includes(q)
        ));
    }, [course, search]);

    if (loading) return <LoadingState message="Loading course details…" />;
    if (error) return <AlertBanner message={error} onRetry={loadDetails} />;
    if (!course) return null;

    return (
        <section className="space-y-6">
            <Link to="/faculty/courses" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                <ArrowLeft className="h-4 w-4" />
                Back to my courses
            </Link>

            <Card>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="text-sm font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</span>
                    <div className="flex items-center gap-2">
                        <Badge tone="indigo">{course.credits} credits</Badge>
                        <Badge tone={statusBadgeTone(course.status || "Active")}>{course.status || "Active"}</Badge>
                    </div>
                </div>
                <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{course.courseName}</h1>
                <p className="mt-2 text-sm text-slate-500">
                    {course.department} · Semester {course.semester} · {course.enrolledStudents?.length || 0} enrolled students
                </p>
                <p className="mt-4 border-t border-slate-100 pt-4 text-sm leading-7 text-slate-600">{course.description}</p>
            </Card>

            <div className="space-y-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-2">
                        <Users className="h-5 w-5 text-indigo-600" />
                        <h2 className="text-lg font-semibold text-slate-900">Enrolled Students ({filteredStudents.length})</h2>
                    </div>
                    <div className="w-full sm:w-72">
                        <Input
                            name="roster-search"
                            type="search"
                            icon={Search}
                            placeholder="Filter enrolled students…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                </div>

                <Table
                    columns={[
                        {
                            key: "name",
                            label: "Student",
                            render: (row) => (
                                <div>
                                    <p className="font-semibold text-slate-900">{row.name}</p>
                                    <p className="text-xs text-slate-500">{row.email}</p>
                                </div>
                            )
                        },
                        { key: "enrollmentNumber", label: "Enrollment ID" },
                        { key: "department", label: "Department" },
                        { key: "semester", label: "Semester", render: (row) => `Sem ${row.semester}` },
                        {
                            key: "status",
                            label: "Status",
                            render: (row) => <Badge tone={statusBadgeTone(row.status || "Active")}>{row.status || "Active"}</Badge>
                        }
                    ]}
                    rows={filteredStudents}
                    emptyTitle="No enrolled students"
                    emptyMessage={search ? "No enrolled students match your filter." : "No students are enrolled in this course yet."}
                />
            </div>
        </section>
    );
}
