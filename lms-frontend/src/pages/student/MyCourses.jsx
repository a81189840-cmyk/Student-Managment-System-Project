import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getMyEnrollments } from "../../api/courseApi";
import Button from "../../components/Button";

export default function MyCourses() {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        getMyEnrollments()
            .then((response) => {
                if (active) setCourses((response.data || []).map((enrollment) => enrollment.course).filter(Boolean));
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || "Could not load your enrolled courses.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, []);

    if (loading) return <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading your courses…</div>;

    return (
        <section className="space-y-6">
            <header>
                <p className="text-sm font-semibold text-indigo-600">My learning</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">My courses</h1>
                <p className="mt-2 text-sm text-slate-500">Courses you are currently enrolled in.</p>
            </header>
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            {courses.length === 0
                ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">You are not enrolled in any courses yet.</p>
                : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {courses.map((course) => (
                        <article key={course._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</p>
                            <h2 className="mt-2 text-lg font-semibold text-slate-900">{course.courseName}</h2>
                            <p className="mt-2 line-clamp-2 text-sm text-slate-500">{course.description}</p>
                            <Link to={`/student/courses/${course._id}`} className="mt-4 inline-block"><Button variant="secondary">View details</Button></Link>
                        </article>
                    ))}
                </div>}
        </section>
    );
}