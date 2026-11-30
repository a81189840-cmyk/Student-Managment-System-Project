import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { createCourse, deleteCourse, getCourses, updateCourse } from "../api/courseApi";
import { createFaculty, deleteFaculty, getFaculty, updateFaculty } from "../api/facultyApi";
import { createStudent, deleteStudent, getStudents, updateStudent } from "../api/studentApi";
import Button from "./Button";
import Input from "./Input";
import Modal from "./Modal";
import Table from "./Table";

const resourceConfig = {
    students: {
        title: "Students",
        description: "Manage student records and enrollment details.",
        api: { list: getStudents, create: createStudent, update: updateStudent, remove: deleteStudent },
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
            { name: "password", label: "Initial password", type: "password", required: true, createOnly: true }
        ],
        columns: [
            { key: "name", label: "Student" }, { key: "enrollmentNumber", label: "Enrollment" },
            { key: "email", label: "Email" }, { key: "department", label: "Department" },
            { key: "semester", label: "Semester" }, { key: "status", label: "Status" }
        ],
        searchFields: ["name", "enrollmentNumber", "email", "department", "semester", "status"],
        identity: "name",
        initial: { status: "Active" },
        numericFields: ["semester"]
    },
    faculty: {
        title: "Faculty",
        description: "Manage faculty accounts and professional details.",
        api: { list: getFaculty, create: createFaculty, update: updateFaculty, remove: deleteFaculty },
        fields: [
            { name: "name", label: "Full name", required: true },
            { name: "email", label: "Email address", type: "email", required: true, createOnly: true },
            { name: "employeeId", label: "Employee ID", required: true, createOnly: true },
            { name: "department", label: "Department", required: true },
            { name: "specialization", label: "Specialization", required: true },
            { name: "experience", label: "Experience (years)", type: "number", min: 0, required: true },
            { name: "password", label: "Initial password", type: "password", required: true, createOnly: true }
        ],
        columns: [
            { key: "name", label: "Faculty member" }, { key: "employeeId", label: "Employee ID" },
            { key: "email", label: "Email" }, { key: "department", label: "Department" },
            { key: "specialization", label: "Specialization" }, { key: "experience", label: "Experience (years)" }
        ],
        searchFields: ["name", "employeeId", "email", "department", "specialization"],
        identity: "name",
        numericFields: ["experience"]
    },
    courses: {
        title: "Courses",
        description: "Manage the course catalog available to your campus.",
        api: { list: getCourses, create: createCourse, update: updateCourse, remove: deleteCourse },
        fields: [
            { name: "courseName", label: "Course name", required: true },
            { name: "courseCode", label: "Course code", required: true },
            { name: "department", label: "Department", required: true },
            { name: "semester", label: "Semester", type: "number", min: 1, max: 8, required: true },
            { name: "credits", label: "Credits", type: "number", min: 1, required: true },
            { name: "description", label: "Description", required: true },
            { name: "status", label: "Status", type: "select", options: ["Active", "Inactive"] }
        ],
        columns: [
            { key: "courseName", label: "Course" }, { key: "courseCode", label: "Code" },
            { key: "department", label: "Department" }, { key: "semester", label: "Semester" },
            { key: "credits", label: "Credits" }, { key: "description", label: "Description" },
            { key: "status", label: "Status" }
        ],
        searchFields: ["courseName", "courseCode", "department", "description", "status"],
        identity: "courseName",
        initial: { status: "Active" },
        numericFields: ["semester", "credits"]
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
                            <label className="block space-y-1.5 text-sm font-medium text-slate-700">
                                <span>{field.label}</span>
                                <select className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-4 focus:ring-indigo-100" value={values[field.name] ?? ""} onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}>
                                    <option value="">Select status</option>
                                    {field.options.map((option) => <option key={option} value={option}>{option}</option>)}
                                </select>
                            </label>
                        ) : <Input
                            label={field.label}
                            name={field.name}
                            type={field.type || "text"}
                            min={field.min}
                            max={field.max}
                            required={field.required}
                            value={values[field.name] ?? ""}
                            onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                        />}
                    </div>
                ))}
                {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700 sm:col-span-2">{error}</p>}
                <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save changes"}</Button>
                </div>
            </form>
        </Modal>
    );
}

export default function ManagementPage({ resource, readOnly = false, formMode }) {
    const config = resourceConfig[resource];
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = useParams();
    const basePath = `/admin/${resource}`;
    const [rows, setRows] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [loadError, setLoadError] = useState("");
    const [search, setSearch] = useState("");
    const [deleting, setDeleting] = useState(null);
    const [notice, setNotice] = useState("");

    const loadRows = useCallback(async () => {
        try {
            const response = await config.api.list();
            setRows(response.data || []);
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not load records.");
        } finally {
            setLoading(false);
        }
    }, [config]);

    useEffect(() => {
        let active = true;
        config.api.list()
            .then((response) => {
                if (active) setRows(response.data || []);
            })
            .catch((requestError) => {
                if (active) setLoadError(requestError.response?.data?.message || requestError.message || "Could not load records.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [config]);
    const retryLoad = async () => {
        setLoading(true);
        setError("");
        setLoadError("");
        await loadRows();
    };

    const filteredRows = useMemo(() => {
        const query = search.trim().toLocaleLowerCase();
        if (!query) return rows;
        return rows.filter((row) => config.searchFields.some((field) => (
            String(row[field] ?? "").toLocaleLowerCase().includes(query)
        )));
    }, [config.searchFields, rows, search]);

    const openForm = (record) => {
        setError("");
        setNotice("");
        navigate(record ? `${basePath}/${record._id}/edit` : `${basePath}/new`);
    };

    const closeForm = () => navigate(basePath);
    const formRecord = formMode === "edit" ? rows.find((row) => row._id === id) : null;
    const formReady = formMode === "create" || (formMode === "edit" && Boolean(formRecord));
    const save = async (payload) => {
        setSaving(true);
        setError("");
        try {
            if (formMode === "create") await config.api.create(payload);
            else await config.api.update(formRecord._id, payload);
            const message = `${singularLabels[resource]} ${formMode === "create" ? "created" : "updated"} successfully.`;
            await loadRows();
            setNotice(message);
            navigate(basePath, { replace: true, state: { notice: message } });
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not save this record.");
        } finally {
            setSaving(false);
        }
    };

    const remove = async () => {
        setSaving(true);
        setError("");
        try {
            await config.api.remove(deleting._id);
            setDeleting(null);
            setNotice(`${singularLabels[resource]} deleted successfully.`);
            await loadRows();
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not delete this record.");
        } finally {
            setSaving(false);
        }
    };

    const columns = readOnly ? config.columns : [
        ...config.columns,
        {
            key: "actions",
            label: "Actions",
            render: (row) => (
                <div className="flex items-center gap-2">
                    <Button variant="secondary" className="px-3 py-1.5" onClick={() => openForm(row)}>Edit</Button>
                    <Button variant="danger" className="px-3 py-1.5" onClick={() => setDeleting(row)}>Delete</Button>
                </div>
            )
        }
    ];

    return (
        <section className="space-y-6">
            <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <p className="text-sm font-semibold text-indigo-600">Administration</p>
                    <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{config.title}</h1>
                    <p className="mt-2 text-sm text-slate-500">{config.description}</p>
                </div>
                {!readOnly && <Button onClick={() => openForm(null)}>Add {singularLabels[resource]}</Button>}
            </header>
            {(location.state?.notice || notice) && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{location.state?.notice || notice}</p>}
            {(loadError || (!formMode && error) || (formMode === "edit" && !formRecord && error)) && <div role="alert" className="flex flex-col justify-between gap-3 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center"><span>{loadError || error}</span><Button variant="secondary" onClick={retryLoad}>Try again</Button></div>}
            {loading ? <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading {config.title.toLowerCase()}…</div>
                : <>
                    <Input
                        label={`Search ${config.title.toLowerCase()}`}
                        name={`${resource}-search`}
                        type="search"
                        placeholder={`Search ${config.title.toLowerCase()}…`}
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                    <Table
                        columns={columns}
                        rows={filteredRows}
                        emptyMessage={rows.length ? `No matching ${config.title.toLowerCase()} found.` : `No ${config.title.toLowerCase()} have been added yet.`}
                    />
                </>}

            {formMode && formMode === "edit" && !loading && !formRecord && !loadError && !error
                ? <div role="alert" className="rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">This record could not be found. <button className="font-semibold underline" onClick={closeForm}>Return to {config.title.toLowerCase()}</button></div>
                : formReady && <RecordFormModal
                    key={`${resource}:${formMode}:${formRecord?._id || "new"}`}
                    config={config}
                    resource={resource}
                    mode={formMode}
                    record={formRecord}
                    error={error}
                    saving={saving}
                    onClose={closeForm}
                    onSubmit={save}
                />}

            {deleting && <Modal title={`Delete ${singularLabels[resource]}?`} onClose={() => setDeleting(null)}>
                <p className="text-sm leading-6 text-slate-600">This will permanently remove <strong>{deleting[config.identity]}</strong>. This action cannot be undone.</p>
                {error && <p role="alert" className="mt-4 rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
                <div className="mt-6 flex justify-end gap-3">
                    <Button variant="secondary" onClick={() => setDeleting(null)}>Cancel</Button>
                    <Button variant="danger" disabled={saving} onClick={remove}>{saving ? "Deleting…" : "Delete"}</Button>
                </div>
            </Modal>}
        </section>
    );
}
