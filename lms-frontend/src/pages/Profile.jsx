import { useEffect, useState } from "react";
import { getCurrentUser, updateCurrentUser } from "../api/authApi";
import { updateMyFacultyProfile } from "../api/facultyApi";
import { updateMyStudentProfile } from "../api/studentApi";
import Button from "../components/Button";
import Input from "../components/Input";
import { useAuth } from "../context/authContext";

const profileFields = {
    student: [
        { name: "phone", label: "Phone number", required: true },
        { name: "address", label: "Address", required: true }
    ],
    faculty: [
        { name: "name", label: "Full name", required: true },
        { name: "department", label: "Department", required: true },
        { name: "specialization", label: "Specialization", required: true },
        { name: "experience", label: "Experience (years)", type: "number", min: 0, required: true }
    ],
    admin: [
        { name: "name", label: "Full name", required: true },
        { name: "department", label: "Department", required: true },
        { name: "specialization", label: "Specialization", required: true },
        { name: "experience", label: "Experience (years)", type: "number", min: 0, required: true }
    ]
};

function toFormValue(value, type) {
    if (type === "date" && value) return new Date(value).toISOString().slice(0, 10);
    return value ?? "";
}

export default function Profile() {
    const { user, updateUser } = useAuth();
    const [values, setValues] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    useEffect(() => {
        let active = true;
        getCurrentUser()
            .then((response) => {
                if (!active) return;
                const profile = response.user || response.data || response;
                setValues(Object.fromEntries(profileFields[user.role].map((field) => [field.name, toFormValue(profile[field.name], field.type)])));
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || requestError.message || "Could not load your profile.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [user.role]);

    const saveProfile = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setNotice("");
        const payload = { ...values };
        if (payload.experience !== undefined) payload.experience = Number(payload.experience);
        try {
            let response;
            if (user.role === "student") response = await updateMyStudentProfile(payload);
            else if (user.role === "faculty") response = await updateMyFacultyProfile(payload);
            else response = await updateCurrentUser(payload);
            const updatedProfile = response.user || response.data || response;
            updateUser({ ...user, ...updatedProfile });
            setValues(Object.fromEntries(profileFields[user.role].map((field) => [
                field.name,
                toFormValue(updatedProfile[field.name] ?? payload[field.name], field.type)
            ])));
            setNotice("Your profile has been updated.");
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not update your profile.");
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <p className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">Loading profile…</p>;

    return (
        <section className="mx-auto max-w-3xl space-y-6">
            <header>
                <p className="text-sm font-semibold text-indigo-600">Account settings</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">My profile</h1>
                <p className="mt-2 text-sm text-slate-500">Update information permitted for your {user.role} account. Email and account identifiers are managed by an administrator.</p>
            </header>
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                <div className="mb-6 border-b border-slate-100 pb-5">
                    <p className="text-sm text-slate-500">Signed in as</p>
                    <p className="mt-1 font-semibold text-slate-900">{user.email}</p>
                    <span className="mt-2 inline-flex rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold capitalize text-indigo-700">{user.role}</span>
                </div>
                <form onSubmit={saveProfile} className="grid gap-5 sm:grid-cols-2">
                    {profileFields[user.role].map((field) => (
                        <Input
                            key={field.name}
                            label={field.label}
                            name={field.name}
                            type={field.type || "text"}
                            min={field.min}
                            required={field.required}
                            value={values[field.name] ?? ""}
                            onChange={(event) => setValues((current) => ({ ...current, [field.name]: event.target.value }))}
                        />
                    ))}
                    {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700 sm:col-span-2">{error}</p>}
                    {notice && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700 sm:col-span-2">{notice}</p>}
                    <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save profile"}</Button></div>
                </form>
            </div>
        </section>
    );
}
