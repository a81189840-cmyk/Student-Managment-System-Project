import { useCallback, useEffect, useState } from "react";
import { enrollInCourse, getCourses, getMyEnrollments } from "../api/courseApi";
import Button from "../components/Button";
import Table from "../components/Table";
import { useAuth } from "../context/authContext";

async function fetchCatalogData(role) {
    const responses = role === "student"
        ? await Promise.all([getCourses(), getMyEnrollments()])
        : [await getCourses(), null];
    const [courseResponse, enrollmentResponse] = responses;
    return {
        courses: courseResponse.data || [],
        enrolledIds: (enrollmentResponse?.data || []).map((enrollment) => enrollment.course?._id).filter(Boolean)
    };
}

export default function CourseCatalog() {
    const { user } = useAuth();
    const [courses, setCourses] = useState([]);
    const [enrolledIds, setEnrolledIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [enrollingId, setEnrollingId] = useState("");
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadCourses = useCallback(async () => {
        try {
            const data = await fetchCatalogData(user.role);
            setCourses(data.courses);
            setEnrolledIds(data.enrolledIds);
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not load the course catalog.");
        } finally {
            setLoading(false);
        }
    }, [user.role]);

    useEffect(() => {
        let active = true;
        fetchCatalogData(user.role)
            .then((data) => {
                if (active) {
                    setCourses(data.courses);
                    setEnrolledIds(data.enrolledIds);
                }
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || requestError.message || "Could not load the course catalog.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [user.role]);
    const retryLoad = async () => {
        setLoading(true);
        setError("");
        await loadCourses();
    };

    const enroll = async (courseId) => {
        setEnrollingId(courseId);
        setError("");
        setNotice("");
        try {
            await enrollInCourse(courseId);
            setNotice("You enrolled in the course successfully.");
            await loadCourses();
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not enroll in this course.");
        } finally {
            setEnrollingId("");
        }
    };

    const columns = [
        { key: "courseName", label: "Course" },
        { key: "courseCode", label: "Code" },
        { key: "department", label: "Department" },
        { key: "semester", label: "Semester" },
        { key: "credits", label: "Credits" },
        { key: "description", label: "Description" },
        { key: "status", label: "Status", render: (course) => course.status || "Active" },
        ...(user.role === "student" ? [{
            key: "enrollment",
            label: "Enrollment",
            render: (course) => enrolledIds.includes(course._id)
                ? <Button variant="secondary" disabled>Enrolled</Button>
                : <Button disabled={enrollingId === course._id} onClick={() => enroll(course._id)}>{enrollingId === course._id ? "Enrolling…" : "Enroll"}</Button>
        }] : [])
    ];

    return (
        <section className="space-y-6">
            <header>
                <p className="text-sm font-semibold text-indigo-600">Academic resources</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{user.role === "faculty" ? "My assigned courses" : "Course catalog"}</h1>
                <p className="mt-2 text-sm text-slate-500">{user.role === "faculty" ? "Courses assigned to you by an administrator." : "Active courses available for enrollment."}</p>
            </header>
            {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
            {error && <div role="alert" className="flex flex-col gap-3 rounded-xl bg-rose-50 p-4 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between"><span>{error}</span><Button variant="secondary" onClick={retryLoad}>Try again</Button></div>}
            {loading ? <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading courses…</div>
                : <Table columns={columns} rows={courses} emptyMessage={user.role === "faculty" ? "No courses have been assigned to you yet." : "No active courses are available right now."} />}
        </section>
    );
}
