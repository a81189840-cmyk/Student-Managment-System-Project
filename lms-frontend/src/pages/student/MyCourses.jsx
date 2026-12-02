import { useCallback, useEffect, useState } from "react";
import { ArrowRight, BookMarked, BookOpen } from "lucide-react";
import { Link } from "react-router-dom";
import { getMyEnrollments } from "../../api/courseApi";
import AlertBanner from "../../components/AlertBanner";
import Badge from "../../components/Badge";
import Button from "../../components/Button";
import Card from "../../components/Card";
import EmptyState from "../../components/EmptyState";
import LoadingState from "../../components/LoadingState";
import PageHeader from "../../components/PageHeader";

export default function MyCourses() {
    const [enrollments, setEnrollments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadEnrollments = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const response = await getMyEnrollments();
            setEnrollments((response.data || []).filter((item) => item.course));
        } catch (requestError) {
            setError(requestError.response?.data?.message || "Could not load your enrolled courses.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        getMyEnrollments()
            .then((response) => {
                if (active) setEnrollments((response.data || []).filter((item) => item.course));
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || "Could not load your enrolled courses.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, []);

    if (loading) return <LoadingState message="Loading your enrolled courses…" />;

    return (
        <section className="space-y-6">
            <PageHeader
                eyebrow="My Learning"
                title="My Courses"
                description="Courses you are currently enrolled in across semesters."
                actions={<Link to="/courses"><Button icon={BookOpen} size="sm">Browse Catalog</Button></Link>}
            />

            <AlertBanner message={error} onRetry={loadEnrollments} />

            {enrollments.length === 0 ? (
                <EmptyState
                    icon={BookMarked}
                    title="No enrolled courses yet"
                    description="Browse the course catalog to enroll in active courses."
                    action={<Link to="/courses"><Button size="sm">Browse Course Catalog</Button></Link>}
                />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {enrollments.map(({ _id, course, createdAt }) => (
                        <Card key={_id} className="flex flex-col justify-between transition-shadow hover:shadow-md">
                            <div>
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</span>
                                    <Badge tone="indigo">{course.credits} credits</Badge>
                                </div>
                                <h2 className="mt-2.5 text-lg font-semibold text-slate-900">{course.courseName}</h2>
                                <p className="mt-1 text-xs font-medium text-slate-500">{course.department} · Semester {course.semester}</p>
                                <p className="mt-3 line-clamp-2 text-sm text-slate-600">{course.description}</p>
                            </div>
                            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                                <span className="text-xs text-slate-400">
                                    Enrolled {new Date(createdAt).toLocaleDateString()}
                                </span>
                                <Link to={`/student/courses/${course._id}`}>
                                    <Button variant="secondary" size="sm">
                                        View Details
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
