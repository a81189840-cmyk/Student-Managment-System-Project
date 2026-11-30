import { useCallback, useEffect, useState } from "react";
import {
    createAssignment,
    deleteAssignment,
    getAssignments,
    getCourses,
    updateAssignment
} from "../../api/courseApi";
import { getFaculty } from "../../api/facultyApi";
import Button from "../../components/Button";
import Modal from "../../components/Modal";
import Table from "../../components/Table";

export default function AssignmentManagement() {
    const [assignments, setAssignments] = useState([]);
    const [faculty, setFaculty] = useState([]);
    const [courses, setCourses] = useState([]);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [values, setValues] = useState({ facultyId: "", courseId: "" });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loadData = useCallback(async () => {
        try {
            const [assignmentResponse, facultyResponse, courseResponse] = await Promise.all([
                getAssignments(),
                getFaculty(),
                getCourses()
            ]);
            setAssignments(assignmentResponse.data || []);
            setFaculty((facultyResponse.data || []).filter((member) => member.role === "faculty"));
            setCourses(courseResponse.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not load faculty course assignments.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        let active = true;
        Promise.all([getAssignments(), getFaculty(), getCourses()])
            .then(([assignmentResponse, facultyResponse, courseResponse]) => {
                if (!active) return;
                setAssignments(assignmentResponse.data || []);
                setFaculty((facultyResponse.data || []).filter((member) => member.role === "faculty"));
                setCourses(courseResponse.data || []);
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || requestError.message || "Could not load faculty course assignments.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, []);

    const openForm = (assignment) => {
        setEditing(assignment || "create");
        setValues({
            facultyId: assignment?.faculty?._id || "",
            courseId: assignment?.course?._id || ""
        });
        setError("");
        setNotice("");
    };

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        try {
            if (editing === "create") await createAssignment(values);
            else await updateAssignment(editing._id, values);
            setEditing(null);
            setNotice(`Course ${editing === "create" ? "assigned" : "assignment updated"} successfully.`);
            await loadData();
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not save this assignment.");
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        setSaving(true);
        setError("");
        try {
            await deleteAssignment(deleting._id);
            setDeleting(null);
            setNotice("Course assignment removed.");
            await loadData();
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not remove this assignment.");
        } finally {
            setSaving(false);
        }
    };

    const columns = [
        { key: "faculty", label: "Faculty", render: (row) => row.faculty?.name || "Faculty unavailable" },
        { key: "employeeId", label: "Employee ID", render: (row) => row.faculty?.employeeId || "—" },
        { key: "course", label: "Course", render: (row) => row.course?.courseName || "Course unavailable" },
        { key: "courseCode", label: "Course code", render: (row) => row.course?.courseCode || "—" },
        {
            key: "actions",
            label: "Actions",
            render: (row) => <div className="flex items-center gap-2">
                <Button variant="secondary" className="px-3 py-1.5" onClick={() => openForm(row)}>Edit</Button>
                <Button variant="danger" className="px-3 py-1.5" onClick={() => setDeleting(row)}>Remove</Button>
            </div>
        }
    ];

    return (
        <section className="space-y-6">
            <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-semibold text-indigo-600">Administration</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">Faculty course assignments</h1>
                    <p className="mt-2 text-sm text-slate-500">Assign courses and manage each faculty member’s teaching list.</p>
                </div>
                <Button onClick={() => openForm(null)}>Assign course</Button>
            </header>
            {notice && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{notice}</p>}
            {error && !editing && <div role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
            {loading ? <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading assignments…</div>
                : <Table columns={columns} rows={assignments} emptyMessage="No courses have been assigned to faculty yet." />}

            {editing && <Modal title={editing === "create" ? "Assign course to faculty" : "Update course assignment"} onClose={() => setEditing(null)}>
                <form onSubmit={save} className="space-y-4">
                    <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                        <span>Faculty member</span>
                        <select required value={values.facultyId} onChange={(event) => setValues((current) => ({ ...current, facultyId: event.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100">
                            <option value="">Select faculty</option>
                            {faculty.map((member) => <option key={member._id} value={member._id}>{member.name} ({member.employeeId})</option>)}
                        </select>
                    </label>
                    <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                        <span>Course</span>
                        <select required value={values.courseId} onChange={(event) => setValues((current) => ({ ...current, courseId: event.target.value }))} className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100">
                            <option value="">Select course</option>
                            {courses.map((course) => <option key={course._id} value={course._id}>{course.courseName} ({course.courseCode})</option>)}
                        </select>
                    </label>
                    {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
                    <div className="flex justify-end gap-3 pt-2">
                        <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
                        <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save assignment"}</Button>
                    </div>
                </form>
            </Modal>}

            {deleting && <Modal title="Remove course assignment?" onClose={() => setDeleting(null)}>
                <p className="text-sm leading-6 text-slate-600">Remove <strong>{deleting.course?.courseName}</strong> from <strong>{deleting.faculty?.name}</strong>?</p>
                {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
                <div className="mt-6 flex justify-end gap-3">
                    <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
                    <Button variant="danger" disabled={saving} onClick={remove}>{saving ? "Removing…" : "Remove assignment"}</Button>
                </div>
            </Modal>}
        </section>
    );
}
