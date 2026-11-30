import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getCourse } from "../../api/courseApi";

export default function CourseDetails() {
    const { id } = useParams();
    const [course, setCourse] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        let active = true;
        getCourse(id)
            .then((response) => { if (active) setCourse(response.data); })
            .catch((requestError) => { if (active) setError(requestError.response?.data?.message || "Could not load course details."); })
            .finally(() => { if (active) setLoading(false); });
        return () => { active = false; };
    }, [id]);

    if (loading) return <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading course details…</div>;
    if (error) return <p role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</p>;
    if (!course) return null;

    return (
        <section className="mx-auto max-w-3xl space-y-6">
            <Link to="/student/courses" className="text-sm font-semibold text-indigo-600">← Back to my courses</Link>
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <p className="text-sm font-semibold text-indigo-600">{course.courseCode}</p>
                <h1 className="mt-2 text-3xl font-bold text-slate-900">{course.courseName}</h1>
                <dl className="mt-6 grid gap-5 sm:grid-cols-2">
                    <div><dt className="text-xs font-semibold uppercase text-slate-400">Department</dt><dd className="mt-1 font-medium text-slate-800">{course.department}</dd></div>
                    <div><dt className="text-xs font-semibold uppercase text-slate-400">Semester</dt><dd className="mt-1 font-medium text-slate-800">{course.semester}</dd></div>
                    <div><dt className="text-xs font-semibold uppercase text-slate-400">Credits</dt><dd className="mt-1 font-medium text-slate-800">{course.credits}</dd></div>
                    <div><dt className="text-xs font-semibold uppercase text-slate-400">Status</dt><dd className="mt-1 font-medium text-slate-800">{course.status || "Active"}</dd></div>
                </dl>
                <div className="mt-6 border-t border-slate-100 pt-6">
                    <h2 className="text-xs font-semibold uppercase text-slate-400">Instructor</h2>
                    {course.instructors?.length
                        ? <ul className="mt-2 space-y-1">
                            {course.instructors.map((instructor) => <li key={instructor._id} className="text-sm font-medium text-slate-800">
                                {instructor.name}{instructor.department ? ` · ${instructor.department}` : ""}
                            </li>)}
                        </ul>
                        : <p className="mt-2 text-sm text-slate-500">No instructor has been assigned yet.</p>}
                </div>
                <p className="mt-6 border-t border-slate-100 pt-6 text-sm leading-7 text-slate-600">{course.description}</p>
            </article>
        </section>
    );
}