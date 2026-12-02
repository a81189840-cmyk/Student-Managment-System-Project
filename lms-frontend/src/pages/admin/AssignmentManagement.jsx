import { useCallback, useEffect, useState } from "react";
import { Pencil, Plus, Search, Trash2, X } from "lucide-react";
import {
    createAssignment,
    deleteAssignment,
    getAssignments,
    getCourses,
    updateAssignment
} from "../../api/courseApi";
import { getFaculty } from "../../api/facultyApi";
import AlertBanner from "../../components/AlertBanner";
import Badge from "../../components/Badge";
import { statusBadgeTone } from "../../utils/badgeUtils";
import Button from "../../components/Button";
import Card from "../../components/Card";
import ConfirmModal from "../../components/ConfirmModal";
import Input from "../../components/Input";
import Modal from "../../components/Modal";
import PageHeader from "../../components/PageHeader";
import Select from "../../components/Select";
import Table from "../../components/Table";
import { useToast } from "../../context/toastContext";

const PAGE_LIMIT = 10;

export default function AssignmentManagement() {
    const toast = useToast();
    const [assignments, setAssignments] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 });
    const [faculty, setFaculty] = useState([]);
    const [courses, setCourses] = useState([]);

    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [facultyFilter, setFacultyFilter] = useState("");
    const [page, setPage] = useState(1);

    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [values, setValues] = useState({ facultyId: "", courseId: "" });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [modalError, setModalError] = useState("");

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const buildParams = useCallback(() => ({
        page,
        limit: PAGE_LIMIT,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(facultyFilter ? { facultyId: facultyFilter } : {})
    }), [page, debouncedSearch, facultyFilter]);

    const loadAssignments = useCallback(async () => {
        setLoading(true);
        setLoadError("");
        try {
            const response = await getAssignments(buildParams());
            setAssignments(response.data || []);
            setPagination(response.pagination || { page: 1, limit: PAGE_LIMIT, total: (response.data || []).length, totalPages: 1 });
        } catch (requestError) {
            setLoadError(requestError.response?.data?.message || requestError.message || "Could not load faculty course assignments.");
        } finally {
            setLoading(false);
        }
    }, [buildParams]);

    useEffect(() => {
        let active = true;
        Promise.all([getFaculty(), getCourses()])
            .then(([facultyResponse, courseResponse]) => {
                if (!active) return;
                setFaculty((facultyResponse.data || []).filter((member) => member.role === "faculty"));
                setCourses(courseResponse.data || []);
            })
            .catch(() => {});
        return () => { active = false; };
    }, []);

    useEffect(() => {
        let active = true;
        getAssignments(buildParams())
            .then((response) => {
                if (!active) return;
                setLoadError("");
                setAssignments(response.data || []);
                setPagination(response.pagination || { page: 1, limit: PAGE_LIMIT, total: (response.data || []).length, totalPages: 1 });
            })
            .catch((requestError) => {
                if (active) setLoadError(requestError.response?.data?.message || requestError.message || "Could not load faculty course assignments.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [buildParams]);

    const openForm = (assignment) => {
        setEditing(assignment || "create");
        setValues({
            facultyId: assignment?.faculty?._id || "",
            courseId: assignment?.course?._id || ""
        });
        setModalError("");
    };

    const save = async (event) => {
        event.preventDefault();
        setSaving(true);
        setModalError("");
        try {
            if (editing === "create") await createAssignment(values);
            else await updateAssignment(editing._id, values);
            toast.success(`Course ${editing === "create" ? "assigned to faculty" : "assignment updated"} successfully.`);
            setEditing(null);
            await loadAssignments();
        } catch (requestError) {
            const msg = requestError.response?.data?.message || requestError.message || "Could not save this assignment.";
            setModalError(msg);
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        setSaving(true);
        setModalError("");
        try {
            await deleteAssignment(deleting._id);
            toast.success("Course assignment removed.");
            setDeleting(null);
            await loadAssignments();
        } catch (requestError) {
            const msg = requestError.response?.data?.message || requestError.message || "Could not remove this assignment.";
            setModalError(msg);
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    const columns = [
        {
            key: "faculty",
            label: "Faculty Member",
            render: (row) => (
                <div>
                    <p className="font-semibold text-slate-900">{row.faculty?.name || "Faculty unavailable"}</p>
                    <p className="text-xs text-slate-500">{row.faculty?.employeeId || "—"} {row.faculty?.department ? `· ${row.faculty.department}` : ""}</p>
                </div>
            )
        },
        {
            key: "course",
            label: "Course",
            render: (row) => (
                <div>
                    <p className="font-semibold text-slate-900">{row.course?.courseName || "Course unavailable"}</p>
                    <p className="text-xs text-slate-500">{row.course?.courseCode || "—"} {row.course?.department ? `· ${row.course.department}` : ""}</p>
                </div>
            )
        },
        {
            key: "semester",
            label: "Semester",
            render: (row) => row.course?.semester ? `Sem ${row.course.semester}` : "—"
        },
        {
            key: "status",
            label: "Course Status",
            render: (row) => (
                <Badge tone={statusBadgeTone(row.course?.status || "Active")}>{row.course?.status || "Active"}</Badge>
            )
        },
        {
            key: "actions",
            label: "Actions",
            render: (row) => (
                <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openForm(row)}>Edit</Button>
                    <Button
                        variant="danger"
                        size="sm"
                        icon={Trash2}
                        onClick={() => {
                            setModalError("");
                            setDeleting(row);
                        }}
                    >
                        Remove
                    </Button>
                </div>
            )
        }
    ];

    const hasFilters = Boolean(searchInput || facultyFilter);

    return (
        <section className="space-y-6">
            <PageHeader
                eyebrow="Administration"
                title="Course Assignments"
                description="Assign courses to faculty members and manage teaching responsibilities."
                actions={<Button icon={Plus} onClick={() => openForm(null)}>Assign Course</Button>}
            />

            <AlertBanner message={loadError} onRetry={loadAssignments} />

            <Card padding="p-4">
                <div className="grid gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                        <Input
                            name="assignment-search"
                            type="search"
                            icon={Search}
                            placeholder="Search by faculty, employee ID, course name, or code…"
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                        />
                    </div>
                    <Select
                        name="assignment-faculty-filter"
                        value={facultyFilter}
                        placeholder="All faculty members"
                        options={faculty.map((member) => ({ value: member._id, label: `${member.name} (${member.employeeId})` }))}
                        onChange={(event) => {
                            setFacultyFilter(event.target.value);
                            setPage(1);
                        }}
                    />
                </div>
                {hasFilters && (
                    <div className="mt-3 flex justify-end">
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={X}
                            onClick={() => {
                                setSearchInput("");
                                setDebouncedSearch("");
                                setFacultyFilter("");
                                setPage(1);
                            }}
                        >
                            Clear filters
                        </Button>
                    </div>
                )}
            </Card>

            <Table
                columns={columns}
                rows={assignments}
                loading={loading}
                error={loadError}
                onRetry={loadAssignments}
                pagination={pagination}
                onPageChange={setPage}
                emptyTitle="No assignments found"
                emptyMessage={hasFilters ? "Try adjusting your search or faculty filter." : "No courses have been assigned to faculty yet."}
            />

            {editing && (
                <Modal
                    title={editing === "create" ? "Assign course to faculty" : "Update course assignment"}
                    onClose={() => setEditing(null)}
                >
                    <form onSubmit={save} className="space-y-4">
                        <Select
                            label="Faculty member"
                            name="facultyId"
                            required
                            value={values.facultyId}
                            placeholder="Select faculty member"
                            options={faculty.map((member) => ({
                                value: member._id,
                                label: `${member.name} (${member.employeeId}) · ${member.department}`
                            }))}
                            onChange={(event) => setValues((current) => ({ ...current, facultyId: event.target.value }))}
                        />
                        <Select
                            label="Course"
                            name="courseId"
                            required
                            value={values.courseId}
                            placeholder="Select course"
                            options={courses.map((course) => ({
                                value: course._id,
                                label: `${course.courseName} (${course.courseCode}) · Sem ${course.semester}`
                            }))}
                            onChange={(event) => setValues((current) => ({ ...current, courseId: event.target.value }))}
                        />
                        <AlertBanner message={modalError} />
                        <div className="flex justify-end gap-3 pt-2">
                            <Button variant="secondary" onClick={() => setEditing(null)} disabled={saving}>Cancel</Button>
                            <Button type="submit" loading={saving}>Save assignment</Button>
                        </div>
                    </form>
                </Modal>
            )}

            {deleting && (
                <ConfirmModal
                    title="Remove course assignment?"
                    message={<>Remove <strong>{deleting.course?.courseName}</strong> from <strong>{deleting.faculty?.name}</strong>?</>}
                    confirmLabel="Remove assignment"
                    loading={saving}
                    error={modalError}
                    onCancel={() => setDeleting(null)}
                    onConfirm={remove}
                />
            )}
        </section>
    );
}
