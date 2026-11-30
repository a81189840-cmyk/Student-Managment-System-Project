import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getCourses } from "../../api/courseApi";
import Button from "../../components/Button";

export default function MyCourses() {
    const [courses, setCourses] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        getCourses()
            .then((response) => { if (active) setCourses(response.data || []); })
            .catch((requestError) => { if (active) setError(requestError.response?.data?.message || "Could not load assigned courses."); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, []);

    if (loading) return <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading assigned courses…</div>;

    return (
        <section className="space-y-6">
            <header>
                <p className="text-sm font-semibold text-indigo-600">Teaching workspace</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">My courses</h1>
                <p className="mt-2 text-sm text-slate-500">Courses assigned to your faculty account.</p>
            </header>
            {error && <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>}
            {courses.length === 0
                ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">No courses have been assigned to you yet.</p>
                : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {courses.map((course) => (
                        <article key={course._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</p>
                            <h2 className="mt-2 text-lg font-semibold text-slate-900">{course.courseName}</h2>
                            <p className="mt-2 text-sm text-slate-500">{course.department}</p>
                            <Link to={`/faculty/courses/${course._id}`} className="mt-4 inline-block"><Button variant="secondary">View students</Button></Link>
                        </article>
                    ))}
                </div>}
        </section>
    );
}