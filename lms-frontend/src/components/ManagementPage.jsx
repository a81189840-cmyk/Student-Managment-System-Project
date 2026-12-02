import { useCallback, useEffect, useState } from "react";
import { Eye, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { createCourse, deleteCourse, getCourse, getCourses, updateCourse } from "../api/courseApi";
import { createFaculty, deleteFaculty, getFaculty, getFacultyMember, updateFaculty } from "../api/facultyApi";
import { createStudent, deleteStudent, getStudent, getStudents, updateStudent } from "../api/studentApi";
import { useToast } from "../context/toastContext";
import AlertBanner from "./AlertBanner";
import Badge from "./Badge";
import { statusBadgeTone } from "../utils/badgeUtils";
import Button from "./Button";
import Card from "./Card";
import ConfirmModal from "./ConfirmModal";
import Input from "./Input";
import Modal from "./Modal";
import PageHeader from "./PageHeader";
import Select from "./Select";
import Table from "./Table";

const PAGE_LIMIT = 10;

const resourceConfig = {
    students: {
        eyebrow: "Directory",
        title: "Students",
        description: "Manage student records, academic details, and enrollment statuses.",
        api: { list: getStudents, get: getStudent, create: createStudent, update: updateStudent, remove: deleteStudent },
        fields: [
            { name: "name", label: "Full name", required: true },
            { name: "email", label: "Email address", type: "email", required: true, createOnly: true },
            { name: "phone", label: "Phone number", required: true },
            { name: "DOB", label: "Date of birth", type: "date", required: true },
            { name: "address", label: "Address", required: true },
            { name: "enrollmentNumber", label: "Enrollment number", required: true, createOnly: true },
            { name: "department", label: "Department", required: true },
            { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true },
            { name: "status", label: "Status", type: "select", options: ["Active", "Inactive", "Graduated"] },
            { name: "password", label: "Initial password (8+ chars)", type: "password", required: true, createOnly: true, minLength: 8 }
        ],
        identity: "name",
        initial: { status: "Active", semester: 1 },
        numericFields: ["semester"],
        defaultSort: { sortBy: "createdAt", sortOrder: "desc" },
        searchPlaceholder: "Search by name, email, or enrollment ID…"
    },
    faculty: {
        eyebrow: "Administration",
        title: "Faculty",
        description: "Manage faculty accounts, departments, specializations, and course assignments.",
        api: { list: getFaculty, get: getFacultyMember, create: createFaculty, update: updateFaculty, remove: deleteFaculty },
        fields: [
            { name: "name", label: "Full name", required: true },
            { name: "email", label: "Email address", type: "email", required: true, createOnly: true },
            { name: "employeeId", label: "Employee ID", required: true, createOnly: true },
            { name: "department", label: "Department", required: true },
            { name: "specialization", label: "Specialization", required: true },
            { name: "experience", label: "Experience (years)", type: "number", min: 0, required: true },
            { name: "password", label: "Initial password (6+ chars)", type: "password", required: true, createOnly: true, minLength: 6 }
        ],
        identity: "name",
        numericFields: ["experience"],
        defaultSort: { sortBy: "createdAt", sortOrder: "desc" },
        searchPlaceholder: "Search by name, email, employee ID, or specialization…"
    },
    courses: {
        eyebrow: "Catalog",
        title: "Courses",
        description: "Manage the campus course catalog, credits, assigned faculty, and enrollments.",
        api: { list: getCourses, get: getCourse, create: createCourse, update: updateCourse, remove: deleteCourse },
        fields: [
            { name: "courseName", label: "Course name", required: true },
            { name: "courseCode", label: "Course code", required: true },
            { name: "department", label: "Department", required: true },
            { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true },
            { name: "credits", label: "Credits", type: "number", min: 1, required: true },
            { name: "description", label: "Description", required: true },
            { name: "status", label: "Status", type: "select", options: ["Active", "Inactive"] }
        ],
        identity: "courseName",
        initial: { status: "Active", semester: 1, credits: 3 },
        numericFields: ["semester", "credits"],
        defaultSort: { sortBy: "courseName", sortOrder: "asc" },
        searchPlaceholder: "Search by course name, code, or department…"
    }
};

const singularLabels = { students: "Student", faculty: "Faculty member", courses: "Course" };

function getFieldValue(value, type) {
    if (type === "date" && value) return new Date(value).toISOString().slice(0, 10);
    return value ?? "";
}

function RecordFormModal({ config, resource, mode, record, error, saving, onClose, onSubmit }) {
    const [values, setValues] = useState(() => {
        const initial = { ...(config.initial || {}) };
        if (record) {
            config.fields.filter((field) => !field.createOnly).forEach((field) => {
                initial[field.name] = field.name === "status" && !record[field.name]
                    ? "Active"
                    : getFieldValue(record[field.name], field.type);
            });
        }
        return initial;
    });
    const visibleFields = config.fields.filter((field) => mode === "create" || !field.createOnly);

    const save = (event) => {
        event.preventDefault();
        const payload = { ...values };
        for (const field of config.numericFields || []) {
            if (payload[field] !== undefined && payload[field] !== "") payload[field] = Number(payload[field]);
        }
        onSubmit(payload);
    };

    return (
        <Modal title={`${mode === "create" ? "Add" : "Edit"} ${singularLabels[resource]}`} onClose={onClose} size="max-w-2xl">
            <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
                {visibleFields.map((field) => (
                    <div className={field.name === "description" || field.name === "address" ? "sm:col-span-2" : ""} key={field.name}>
                        {field.type === "select" ? (
                            <Select
                                label={field.label}
                                name={field.name}
                                value={values[field.name] ?? ""}
                                placeholder={`Select ${field.label.toLowerCase()}`}
                                options={field.options}
                                onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                            />
                        ) : (
                            <Input
                                label={field.label}
                                name={field.name}
                                type={field.type || "text"}
                                min={field.min}
                                max={field.max}
                                minLength={field.minLength}
                                required={field.required}
                                value={values[field.name] ?? ""}
                                onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                            />
                        )}
                    </div>
                ))}
                {error && <div className="sm:col-span-2"><AlertBanner message={error} /></div>}
                <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
                    <Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button>
                    <Button type="submit" loading={saving}>Save changes</Button>
                </div>
            </form>
        </Modal>
    );
}

function DetailModal({ resource, detail, loading, error, onClose }) {
    const title = resource === "students"
        ? detail?.name || "Student details"
        : resource === "faculty"
            ? detail?.name || "Faculty details"
            : detail?.courseName || "Course details";

    return (
        <Modal title={title} subtitle={`Full ${singularLabels[resource].toLowerCase()} profile`} onClose={onClose} size="max-w-2xl">
            {loading ? (
                <p className="py-6 text-center text-sm text-slate-500">Loading details…</p>
            ) : error ? (
                <AlertBanner message={error} />
            ) : detail ? (
                <div className="space-y-6">
                    {resource === "students" && (
                        <>
                            <dl className="grid gap-4 sm:grid-cols-2">
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Enrollment ID</dt><dd className="mt-1 text-sm font-medium text-slate-900">{detail.enrollmentNumber}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Status</dt><dd className="mt-1"><Badge tone={statusBadgeTone(detail.status)}>{detail.status}</Badge></dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Email</dt><dd className="mt-1 text-sm text-slate-700">{detail.email}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Phone</dt><dd className="mt-1 text-sm text-slate-700">{detail.phone}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Department</dt><dd className="mt-1 text-sm text-slate-700">{detail.department}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Semester</dt><dd className="mt-1 text-sm text-slate-700">Semester {detail.semester}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Date of birth</dt><dd className="mt-1 text-sm text-slate-700">{getFieldValue(detail.DOB, "date") || "—"}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Address</dt><dd className="mt-1 text-sm text-slate-700">{detail.address}</dd></div>
                            </dl>
                            <div className="border-t border-slate-100 pt-4">
                                <h3 className="text-sm font-semibold text-slate-900">Enrolled Courses ({detail.enrollments?.length || 0})</h3>
                                {detail.enrollments?.length ? (
                                    <ul className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200">
                                        {detail.enrollments.map((item) => (
                                            <li key={item._id} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                                                <span className="font-medium text-slate-800">{item.course.courseCode} · {item.course.courseName}</span>
                                                <Badge tone="indigo">{item.course.credits} credits</Badge>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="mt-2 text-sm text-slate-500">Not enrolled in any courses yet.</p>}
                            </div>
                        </>
                    )}

                    {resource === "faculty" && (
                        <>
                            <dl className="grid gap-4 sm:grid-cols-2">
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Employee ID</dt><dd className="mt-1 text-sm font-medium text-slate-900">{detail.employeeId}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Email</dt><dd className="mt-1 text-sm text-slate-700">{detail.email}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Department</dt><dd className="mt-1 text-sm text-slate-700">{detail.department}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Specialization</dt><dd className="mt-1 text-sm text-slate-700">{detail.specialization}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Experience</dt><dd className="mt-1 text-sm text-slate-700">{detail.experience} years</dd></div>
                            </dl>
                            <div className="border-t border-slate-100 pt-4">
                                <h3 className="text-sm font-semibold text-slate-900">Assigned Courses ({detail.assignedCourses?.length || 0})</h3>
                                {detail.assignedCourses?.length ? (
                                    <ul className="mt-2.5 divide-y divide-slate-100 rounded-xl border border-slate-200">
                                        {detail.assignedCourses.map((course) => (
                                            <li key={course._id} className="flex items-center justify-between px-3.5 py-2.5 text-sm">
                                                <span className="font-medium text-slate-800">{course.courseCode} · {course.courseName}</span>
                                                <Badge tone={statusBadgeTone(course.status || "Active")}>{course.status || "Active"}</Badge>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="mt-2 text-sm text-slate-500">No courses assigned yet.</p>}
                            </div>
                        </>
                    )}

                    {resource === "courses" && (
                        <>
                            <dl className="grid gap-4 sm:grid-cols-2">
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Course code</dt><dd className="mt-1 text-sm font-medium text-slate-900">{detail.courseCode}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Status</dt><dd className="mt-1"><Badge tone={statusBadgeTone(detail.status || "Active")}>{detail.status || "Active"}</Badge></dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Department</dt><dd className="mt-1 text-sm text-slate-700">{detail.department}</dd></div>
                                <div><dt className="text-xs font-semibold uppercase text-slate-400">Semester / Credits</dt><dd className="mt-1 text-sm text-slate-700">Semester {detail.semester} · {detail.credits} credits</dd></div>
                            </dl>
                            <div>
                                <p className="text-xs font-semibold uppercase text-slate-400">Description</p>
                                <p className="mt-1 text-sm leading-6 text-slate-600">{detail.description}</p>
                            </div>
                            <div className="border-t border-slate-100 pt-4">
                                <h3 className="text-sm font-semibold text-slate-900">Assigned Faculty ({detail.instructors?.length || 0})</h3>
                                {detail.instructors?.length ? (
                                    <div className="mt-2 flex flex-wrap gap-2">
                                        {detail.instructors.map((inst) => (
                                            <Badge key={inst._id} tone="violet">{inst.name} ({inst.employeeId})</Badge>
                                        ))}
                                    </div>
                                ) : <p className="mt-2 text-sm text-slate-500">No faculty assigned yet.</p>}
                            </div>
                            <div className="border-t border-slate-100 pt-4">
                                <h3 className="text-sm font-semibold text-slate-900">Enrolled Students ({detail.enrolledStudents?.length || 0})</h3>
                                {detail.enrolledStudents?.length ? (
                                    <ul className="mt-2.5 max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200">
                                        {detail.enrolledStudents.map((student) => (
                                            <li key={student._id} className="flex items-center justify-between px-3.5 py-2 text-sm">
                                                <span className="font-medium text-slate-800">{student.name}</span>
                                                <span className="text-xs text-slate-500">{student.enrollmentNumber}</span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="mt-2 text-sm text-slate-500">No students enrolled yet.</p>}
                            </div>
                        </>
                    )}
                </div>
            ) : null}
        </Modal>
    );
}

export default function ManagementPage({ resource, readOnly = false, formMode }) {
    const config = resourceConfig[resource];
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = useParams();
    const toast = useToast();
    const basePath = `/admin/${resource}`;

    const [rows, setRows] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, limit: PAGE_LIMIT, total: 0, totalPages: 1 });
    const [filterOptions, setFilterOptions] = useState({ departments: [], specializations: [] });
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const [searchInput, setSearchInput] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("");
    const [semesterFilter, setSemesterFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");
    const [specializationFilter, setSpecializationFilter] = useState("");
    const [sortBy, setSortBy] = useState(config.defaultSort.sortBy);
    const [sortOrder, setSortOrder] = useState(config.defaultSort.sortOrder);
    const [page, setPage] = useState(1);

    const [saving, setSaving] = useState(false);
    const [modalError, setModalError] = useState("");
    const [deleting, setDeleting] = useState(null);
    const [deleteError, setDeleteError] = useState("");

    const [detailModal, setDetailModal] = useState({ open: false, data: null, loading: false, error: "" });
    const [directEditRecord, setDirectEditRecord] = useState(null);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setPage(1);
        }, 250);
        return () => window.clearTimeout(timer);
    }, [searchInput]);

    const buildListParams = useCallback(() => ({
        page,
        limit: PAGE_LIMIT,
        sortBy,
        sortOrder,
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
        ...(departmentFilter ? { department: departmentFilter } : {}),
        ...(semesterFilter ? { semester: semesterFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
        ...(specializationFilter ? { specialization: specializationFilter } : {})
    }), [page, sortBy, sortOrder, debouncedSearch, departmentFilter, semesterFilter, statusFilter, specializationFilter]);

    const applyListResponse = useCallback((response) => {
        setRows(response.data || []);
        setPagination(response.pagination || { page: 1, limit: PAGE_LIMIT, total: (response.data || []).length, totalPages: 1 });
        if (response.filters) {
            setFilterOptions((prev) => ({
                departments: response.filters.departments || prev.departments,
                specializations: response.filters.specializations || prev.specializations
            }));
        }
    }, []);

    const fetchRows = useCallback(async () => {
        setLoading(true);
        setLoadError("");
        try {
            const response = await config.api.list(buildListParams());
            applyListResponse(response);
        } catch (requestError) {
            setLoadError(requestError.response?.data?.message || requestError.message || "Could not load records.");
        } finally {
            setLoading(false);
        }
    }, [config, buildListParams, applyListResponse]);

    useEffect(() => {
        let active = true;
        config.api.list(buildListParams())
            .then((response) => {
                if (active) {
                    setLoadError("");
                    applyListResponse(response);
                }
            })
            .catch((requestError) => {
                if (active) setLoadError(requestError.response?.data?.message || requestError.message || "Could not load records.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [config, buildListParams, applyListResponse]);

    // Fetch specific record if navigated directly to /edit and it isn't on current page
    const rowMatch = formMode === "edit" ? rows.find((row) => row._id === id) : null;
    useEffect(() => {
        if (formMode !== "edit" || !id || rowMatch) return undefined;
        let active = true;
        config.api.get(id)
            .then((res) => { if (active) setDirectEditRecord(res.data); })
            .catch(() => { if (active) setDirectEditRecord(null); });
        return () => { active = false; };
    }, [formMode, id, rowMatch, config]);

    const formRecord = formMode === "edit" ? (rowMatch || (directEditRecord?._id === id ? directEditRecord : null)) : null;
    const formReady = formMode === "create" || (formMode === "edit" && Boolean(formRecord));

    const openForm = (record) => {
        setModalError("");
        navigate(record ? `${basePath}/${record._id}/edit` : `${basePath}/new`);
    };

    const closeForm = () => {
        setModalError("");
        navigate(basePath);
    };

    const openDetails = async (record) => {
        setDetailModal({ open: true, data: null, loading: true, error: "" });
        try {
            const response = await config.api.get(record._id);
            setDetailModal({ open: true, data: response.data, loading: false, error: "" });
        } catch (requestError) {
            setDetailModal({
                open: true,
                data: null,
                loading: false,
                error: requestError.response?.data?.message || "Could not load record details."
            });
        }
    };

    const save = async (payload) => {
        setSaving(true);
        setModalError("");
        try {
            if (formMode === "create") await config.api.create(payload);
            else await config.api.update(formRecord._id, payload);
            const message = `${singularLabels[resource]} ${formMode === "create" ? "created" : "updated"} successfully.`;
            toast.success(message);
            navigate(basePath, { replace: true });
            await fetchRows();
        } catch (requestError) {
            const msg = requestError.response?.data?.message || requestError.message || "Could not save this record.";
            setModalError(msg);
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        setSaving(true);
        setDeleteError("");
        try {
            await config.api.remove(deleting._id);
            toast.success(`${singularLabels[resource]} deleted successfully.`);
            setDeleting(null);
            await fetchRows();
        } catch (requestError) {
            const msg = requestError.response?.data?.message || requestError.message || "Could not delete this record.";
            setDeleteError(msg);
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    const handleSort = (key) => {
        setPage(1);
        if (sortBy === key) {
            setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(key);
            setSortOrder("asc");
        }
    };

    const clearFilters = () => {
        setSearchInput("");
        setDebouncedSearch("");
        setDepartmentFilter("");
        setSemesterFilter("");
        setStatusFilter("");
        setSpecializationFilter("");
        setPage(1);
    };

    const hasActiveFilters = Boolean(searchInput || departmentFilter || semesterFilter || statusFilter || specializationFilter);

    const columnsByResource = {
        students: [
            {
                key: "name",
                label: "Student",
                sortKey: "name",
                render: (row) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.name}</p>
                        <p className="text-xs text-slate-500">{row.email}</p>
                    </div>
                )
            },
            { key: "enrollmentNumber", label: "Enrollment ID", sortKey: "enrollmentNumber" },
            { key: "department", label: "Department", sortKey: "department" },
            { key: "semester", label: "Semester", sortKey: "semester", render: (row) => `Sem ${row.semester}` },
            {
                key: "status",
                label: "Status",
                sortKey: "status",
                render: (row) => <Badge tone={statusBadgeTone(row.status)}>{row.status}</Badge>
            }
        ],
        faculty: [
            {
                key: "name",
                label: "Faculty Member",
                sortKey: "name",
                render: (row) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.name}</p>
                        <p className="text-xs text-slate-500">{row.email}</p>
                    </div>
                )
            },
            { key: "employeeId", label: "Employee ID", sortKey: "employeeId" },
            { key: "department", label: "Department", sortKey: "department" },
            { key: "specialization", label: "Specialization", sortKey: "specialization" },
            { key: "experience", label: "Experience", sortKey: "experience", render: (row) => `${row.experience} yrs` },
            {
                key: "assignedCourses",
                label: "Assigned Courses",
                render: (row) => row.assignedCourses?.length ? (
                    <div className="flex flex-wrap gap-1">
                        {row.assignedCourses.slice(0, 2).map((course) => (
                            <Badge key={course._id} tone="indigo">{course.courseCode}</Badge>
                        ))}
                        {row.assignedCourses.length > 2 && <Badge tone="slate">+{row.assignedCourses.length - 2}</Badge>}
                    </div>
                ) : <span className="text-xs text-slate-400">None</span>
            }
        ],
        courses: [
            {
                key: "courseName",
                label: "Course",
                sortKey: "courseName",
                render: (row) => (
                    <div>
                        <p className="font-semibold text-slate-900">{row.courseName}</p>
                        <p className="text-xs text-slate-500">{row.courseCode}</p>
                    </div>
                )
            },
            { key: "department", label: "Department", sortKey: "department" },
            { key: "semester", label: "Semester", sortKey: "semester", render: (row) => `Sem ${row.semester}` },
            { key: "credits", label: "Credits", sortKey: "credits" },
            {
                key: "instructors",
                label: "Assigned Faculty",
                render: (row) => row.instructors?.length
                    ? row.instructors.map((inst) => inst.name).join(", ")
                    : <span className="text-xs text-slate-400">Unassigned</span>
            },
            {
                key: "enrollmentCount",
                label: "Enrolled",
                render: (row) => <Badge tone="violet">{row.enrollmentCount ?? 0} students</Badge>
            },
            {
                key: "status",
                label: "Status",
                sortKey: "status",
                render: (row) => <Badge tone={statusBadgeTone(row.status || "Active")}>{row.status || "Active"}</Badge>
            }
        ]
    };

    const columns = [
        ...columnsByResource[resource],
        {
            key: "actions",
            label: "Actions",
            render: (row) => (
                <div className="flex items-center gap-1.5">
                    <Button variant="ghost" size="sm" icon={Eye} onClick={() => openDetails(row)}>
                        View
                    </Button>
                    {!readOnly && (
                        <>
                            <Button variant="secondary" size="sm" icon={Pencil} onClick={() => openForm(row)}>
                                Edit
                            </Button>
                            <Button
                                variant="danger"
                                size="sm"
                                icon={Trash2}
                                onClick={() => {
                                    setDeleteError("");
                                    setDeleting(row);
                                }}
                            >
                                Delete
                            </Button>
                        </>
                    )}
                </div>
            )
        }
    ];

    return (
        <section className="space-y-6">
            <PageHeader
                eyebrow={config.eyebrow}
                title={config.title}
                description={config.description}
                actions={!readOnly && (
                    <Button icon={Plus} onClick={() => openForm(null)}>
                        Add {singularLabels[resource]}
                    </Button>
                )}
            />

            {location.state?.notice && <AlertBanner tone="success" message={location.state.notice} />}
            <AlertBanner message={loadError} onRetry={fetchRows} />

            <Card padding="p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="sm:col-span-2 lg:col-span-2">
                        <Input
                            name={`${resource}-search`}
                            type="search"
                            icon={Search}
                            placeholder={config.searchPlaceholder}
                            value={searchInput}
                            onChange={(event) => setSearchInput(event.target.value)}
                        />
                    </div>
                    <Select
                        name={`${resource}-department`}
                        value={departmentFilter}
                        placeholder="All departments"
                        options={filterOptions.departments}
                        onChange={(event) => {
                            setDepartmentFilter(event.target.value);
                            setPage(1);
                        }}
                    />
                    {resource === "students" && (
                        <>
                            <Select
                                name="student-semester"
                                value={semesterFilter}
                                placeholder="All semesters"
                                options={[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({ value: String(sem), label: `Semester ${sem}` }))}
                                onChange={(event) => {
                                    setSemesterFilter(event.target.value);
                                    setPage(1);
                                }}
                            />
                            <Select
                                name="student-status"
                                value={statusFilter}
                                placeholder="All statuses"
                                options={["Active", "Inactive", "Graduated"]}
                                onChange={(event) => {
                                    setStatusFilter(event.target.value);
                                    setPage(1);
                                }}
                            />
                        </>
                    )}
                    {resource === "faculty" && (
                        <Select
                            name="faculty-specialization"
                            value={specializationFilter}
                            placeholder="All specializations"
                            options={filterOptions.specializations}
                            onChange={(event) => {
                                setSpecializationFilter(event.target.value);
                                setPage(1);
                            }}
                        />
                    )}
                    {resource === "courses" && (
                        <>
                            <Select
                                name="course-semester"
                                value={semesterFilter}
                                placeholder="All semesters"
                                options={[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({ value: String(sem), label: `Semester ${sem}` }))}
                                onChange={(event) => {
                                    setSemesterFilter(event.target.value);
                                    setPage(1);
                                }}
                            />
                            <Select
                                name="course-status"
                                value={statusFilter}
                                placeholder="All statuses"
                                options={["Active", "Inactive"]}
                                onChange={(event) => {
                                    setStatusFilter(event.target.value);
                                    setPage(1);
                                }}
                            />
                        </>
                    )}
                </div>
                {hasActiveFilters && (
                    <div className="mt-3 flex justify-end">
                        <Button variant="ghost" size="sm" icon={X} onClick={clearFilters}>
                            Clear filters
                        </Button>
                    </div>
                )}
            </Card>

            <Table
                columns={columns}
                rows={rows}
                loading={loading}
                error={loadError}
                onRetry={fetchRows}
                sortBy={sortBy}
                sortOrder={sortOrder}
                onSort={handleSort}
                pagination={pagination}
                onPageChange={setPage}
                emptyTitle={`No ${config.title.toLowerCase()} found`}
                emptyMessage={hasActiveFilters
                    ? "Try clearing or adjusting your search and filter options."
                    : `No ${config.title.toLowerCase()} have been added yet.`}
            />

            {formReady && (
                <RecordFormModal
                    key={`${resource}:${formMode}:${formRecord?._id || "new"}`}
                    config={config}
                    resource={resource}
                    mode={formMode}
                    record={formRecord}
                    error={modalError}
                    saving={saving}
                    onClose={closeForm}
                    onSubmit={save}
                />
            )}

            {detailModal.open && (
                <DetailModal
                    resource={resource}
                    detail={detailModal.data}
                    loading={detailModal.loading}
                    error={detailModal.error}
                    onClose={() => setDetailModal({ open: false, data: null, loading: false, error: "" })}
                />
            )}

            {deleting && (
                <ConfirmModal
                    title={`Delete ${singularLabels[resource]}?`}
                    message={<>This will permanently remove <strong>{deleting[config.identity]}</strong>. This action cannot be undone.</>}
                    confirmLabel="Delete"
                    loading={saving}
                    error={deleteError}
                    onCancel={() => setDeleting(null)}
                    onConfirm={remove}
                />
            )}
        </section>
    );
}
