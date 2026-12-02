import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, UserCheck } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { getCourse } from "../../api/courseApi";
import AlertBanner from "../../components/AlertBanner";
import Badge from "../../components/Badge";
import { statusBadgeTone } from "../../utils/badgeUtils";
import Card from "../../components/Card";
import LoadingState from "../../components/LoadingState";

export default function CourseDetails() {
    const { id } = useParams();
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const loadCourse = useCallback(async () => {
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

    if (loading) return <LoadingState message="Loading course details…" />;
    if (error) return <AlertBanner message={error} onRetry={loadCourse} />;
    if (!course) return null;

    return (
        <section className="mx-auto max-w-3xl space-y-6">
            <Link to="/student/courses" className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                <ArrowLeft className="h-4 w-4" />
                Back to my courses
            </Link>
            <Card padding="p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</p>
                    <Badge tone={statusBadgeTone(course.status || "Active")}>{course.status || "Active"}</Badge>
                </div>
                <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">{course.courseName}</h1>
                <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div><dt className="text-xs font-semibold uppercase text-slate-400">Department</dt><dd className="mt-1 font-medium text-slate-800">{course.department}</dd></div>
                    <div><dt className="text-xs font-semibold uppercase text-slate-400">Semester</dt><dd className="mt-1 font-medium text-slate-800">Semester {course.semester}</dd></div>
                    <div><dt className="text-xs font-semibold uppercase text-slate-400">Credits</dt><dd className="mt-1 font-medium text-slate-800">{course.credits} credits</dd></div>
                    <div><dt className="text-xs font-semibold uppercase text-slate-400">Total Enrolled</dt><dd className="mt-1 font-medium text-slate-800">{course.enrollmentCount ?? 0} students</dd></div>
                </dl>
                <div className="mt-6 border-t border-slate-100 pt-6">
                    <h2 className="text-xs font-semibold uppercase text-slate-400">Assigned Instructor</h2>
                    {course.instructors?.length ? (
                        <ul className="mt-3 space-y-2">
                            {course.instructors.map((instructor) => (
                                <li key={instructor._id} className="flex items-center gap-2.5 text-sm font-medium text-slate-800">
                                    <UserCheck className="h-4 w-4 text-indigo-600" />
                                    <span>{instructor.name}</span>
                                    {instructor.department && <span className="text-slate-500">· {instructor.department}</span>}
                                </li>
                            ))}
                        </ul>
                    ) : <p className="mt-2 text-sm text-slate-500">No instructor has been assigned yet.</p>}
                </div>
                <div className="mt-6 border-t border-slate-100 pt-6">
                    <h2 className="text-xs font-semibold uppercase text-slate-400">Course Description</h2>
                    <p className="mt-2 text-sm leading-7 text-slate-600">{course.description}</p>
                </div>
            </Card>
        </section>
    );
}
