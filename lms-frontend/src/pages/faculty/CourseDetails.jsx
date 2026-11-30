import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { getCourse } from "../../api/courseApi";
import Table from "../../components/Table";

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

    const students = course.enrolledStudents || [];
    return (
        <section className="space-y-6">
            <Link to="/faculty/courses" className="text-sm font-semibold text-indigo-600">← Back to my courses</Link>
            <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm font-semibold text-indigo-600">{course.courseCode}</p>
                <h1 className="mt-2 text-3xl font-bold text-slate-900">{course.courseName}</h1>
                <p className="mt-2 text-sm text-slate-500">{course.department} · Semester {course.semester} · {course.credits} credits</p>
                <p className="mt-5 text-sm leading-7 text-slate-600">{course.description}</p>
            </article>
            <div>
                <h2 className="text-lg font-semibold text-slate-900">Enrolled students</h2>
                <div className="mt-4">
                    <Table
                        columns={[
                            { key: "name", label: "Student" },
                            { key: "enrollmentNumber", label: "Enrollment" },
                            { key: "email", label: "Email" },
                            { key: "department", label: "Department" },
                            { key: "semester", label: "Semester" }
                        ]}
                        rows={students}
                        emptyMessage="No students are enrolled in this course yet."
                    />
                </div>
            </div>
        </section>
    );
}