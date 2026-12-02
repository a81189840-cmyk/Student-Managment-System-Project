import { useCallback, useEffect, useState } from "react";
import { ArrowRight, BookMarked, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { getCourses } from "../../api/courseApi";
import AlertBanner from "../../components/AlertBanner";
import Badge from "../../components/Badge";
import { statusBadgeTone } from "../../utils/badgeUtils";
import Button from "../../components/Button";
import Card from "../../components/Card";
import EmptyState from "../../components/EmptyState";
import LoadingState from "../../components/LoadingState";
import PageHeader from "../../components/PageHeader";

export default function MyCourses() {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadCourses = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await getCourses();
            setCourses(response.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Could not load assigned courses.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        getCourses()
            .then((response) => { if (active) setCourses(response.data || []); })
            .catch((requestError) => { if (active) setError(requestError.response?.data?.message || "Could not load assigned courses."); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);

    if (loading) return <LoadingState message="Loading your assigned courses…" />;

    return (
        <section className="space-y-6">
            <PageHeader
                eyebrow="Teaching Workspace"
                title="My Assigned Courses"
                description="Review your assigned courses, enrollment counts, and student rosters."
            />

            <AlertBanner message={error} onRetry={loadCourses} />

            {courses.length === 0 ? (
                <EmptyState
                    icon={BookMarked}
                    title="No assigned courses"
                    description="Courses assigned to your faculty account by an administrator will appear here."
                />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {courses.map((course) => (
                        <Card key={course._id} className="flex flex-col justify-between transition-shadow hover:shadow-md">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</span>
                                    <Badge tone={statusBadgeTone(course.status || "Active")}>{course.status || "Active"}</Badge>
                                </div>
                                <h2 className="mt-2.5 text-lg font-semibold text-slate-900">{course.courseName}</h2>
                                <p className="mt-1 text-xs font-medium text-slate-500">
                                    {course.department} · Semester {course.semester} · {course.credits} credits
                                </p>
                                <p className="mt-3 line-clamp-2 text-sm text-slate-600">{course.description}</p>
                            </div>

                            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                                    <Users className="h-4 w-4 text-indigo-500" />
                                    {course.enrollmentCount ?? 0} enrolled
                                </span>
                                <Link to={`/faculty/courses/${course._id}`}>
                                    <Button variant="secondary" size="sm">
                                        View Roster
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </Button>
                                </Link>
                            </div>
                        </Card>
                    ))}
                </div>
            )}
        </section>
    );
}
