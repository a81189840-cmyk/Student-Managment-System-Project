import { useEffect, useState } from "react";
import { KeyRound, Save, UserCircle } from "lucide-react";
import { changePassword, getCurrentUser, updateCurrentUser } from "../api/authApi";
import { updateMyFacultyProfile } from "../api/facultyApi";
import { updateMyStudentProfile } from "../api/studentApi";
import AlertBanner from "../components/AlertBanner";
import Badge from "../components/Badge";
import { statusBadgeTone } from "../utils/badgeUtils";
import Button from "../components/Button";
import Card from "../components/Card";
import Input from "../components/Input";
import LoadingState from "../components/LoadingState";
import PageHeader from "../components/PageHeader";
import { useAuth } from "../context/authContext";
import { useToast } from "../context/toastContext";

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
    const toast = useToast();

    const [profileData, setProfileData] = useState(null);
    const [values, setValues] = useState({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const [passwordForm, setPasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
    const [changingPassword, setChangingPassword] = useState(false);
    const [passwordError, setPasswordError] = useState("");

    useEffect(() => {
        let active = true;
        getCurrentUser()
            .then((response) => {
                if (!active) return;
                const profile = response.user || response.data || response;
                setProfileData(profile);
                setValues(Object.fromEntries(
                    profileFields[user.role].map((field) => [field.name, toFormValue(profile[field.name], field.type)])
                ));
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
        const payload = { ...values };
        if (payload.experience !== undefined) payload.experience = Number(payload.experience);
        try {
            let response;
            if (user.role === "student") response = await updateMyStudentProfile(payload);
            else if (user.role === "faculty") response = await updateMyFacultyProfile(payload);
            else response = await updateCurrentUser(payload);

            const updatedProfile = response.user || response.data || response;
            setProfileData(updatedProfile);
            updateUser({ ...user, ...updatedProfile });
            setValues(Object.fromEntries(profileFields[user.role].map((field) => [
                field.name,
                toFormValue(updatedProfile[field.name] ?? payload[field.name], field.type)
            ])));
            toast.success("Profile updated successfully.");
        } catch (requestError) {
            const msg = requestError.response?.data?.message || requestError.message || "Could not update your profile.";
            setError(msg);
            toast.error(msg);
        } finally {
            setSaving(false);
        }
    };

    const handleChangePassword = async (event) => {
        event.preventDefault();
        setPasswordError("");
        if (passwordForm.newPassword.length < 8) {
            setPasswordError("New password must be at least 8 characters long.");
            return;
        }
        if (passwordForm.newPassword !== passwordForm.confirmPassword) {
            setPasswordError("New password and confirmation do not match.");
            return;
        }
        setChangingPassword(true);
        try {
            await changePassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword
            });
            setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
            toast.success("Password updated successfully.");
        } catch (requestError) {
            const msg = requestError.response?.data?.message || requestError.message || "Could not change password.";
            setPasswordError(msg);
            toast.error(msg);
        } finally {
            setChangingPassword(false);
        }
    };

    if (loading) return <LoadingState message="Loading your profile…" />;

    const info = profileData || user;

    return (
        <section className="mx-auto max-w-4xl space-y-6">
            <PageHeader
                eyebrow="Account Settings"
                title="My Profile"
                description={`Manage details permitted for your ${user.role} account and keep your password secure.`}
            />

            <Card>
                <div className="flex flex-col justify-between gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                            <UserCircle className="h-7 w-7" />
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">{info.name}</h2>
                            <p className="text-sm text-slate-500">{info.email}</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge tone="indigo" className="capitalize">{info.role}</Badge>
                        {info.status && <Badge tone={statusBadgeTone(info.status)}>{info.status}</Badge>}
                    </div>
                </div>

                <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-3">
                    <div>
                        <dt className="text-xs font-semibold uppercase text-slate-400">Department</dt>
                        <dd className="mt-1 font-medium text-slate-800">{info.department || "—"}</dd>
                    </div>
                    {user.role === "student" ? (
                        <>
                            <div>
                                <dt className="text-xs font-semibold uppercase text-slate-400">Enrollment Number</dt>
                                <dd className="mt-1 font-medium text-slate-800">{info.enrollmentNumber || "—"}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold uppercase text-slate-400">Semester</dt>
                                <dd className="mt-1 font-medium text-slate-800">{info.semester ? `Semester ${info.semester}` : "—"}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold uppercase text-slate-400">Date of Birth</dt>
                                <dd className="mt-1 font-medium text-slate-800">{toFormValue(info.DOB, "date") || "—"}</dd>
                            </div>
                        </>
                    ) : (
                        <>
                            <div>
                                <dt className="text-xs font-semibold uppercase text-slate-400">Employee ID</dt>
                                <dd className="mt-1 font-medium text-slate-800">{info.employeeId || "—"}</dd>
                            </div>
                            <div>
                                <dt className="text-xs font-semibold uppercase text-slate-400">Specialization</dt>
                                <dd className="mt-1 font-medium text-slate-800">{info.specialization || "—"}</dd>
                            </div>
                        </>
                    )}
                </dl>
            </Card>

            <Card>
                <h2 className="text-base font-semibold text-slate-900">Editable Profile Details</h2>
                <p className="mt-1 text-xs text-slate-500">
                    {user.role === "student"
                        ? "Students can update their contact phone number and mailing address."
                        : "Update your name, department, specialization, and years of experience."}
                </p>
                <form onSubmit={saveProfile} className="mt-5 grid gap-5 sm:grid-cols-2">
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
                    <div className="sm:col-span-2"><AlertBanner message={error} /></div>
                    <div className="sm:col-span-2">
                        <Button type="submit" icon={Save} loading={saving}>
                            {saving ? "Saving…" : "Save profile"}
                        </Button>
                    </div>
                </form>
            </Card>

            <Card>
                <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-indigo-600" />
                    <h2 className="text-base font-semibold text-slate-900">Change Password</h2>
                </div>
                <p className="mt-1 text-xs text-slate-500">Choose a strong password with at least 8 characters.</p>
                <form onSubmit={handleChangePassword} className="mt-5 grid gap-5 sm:grid-cols-3">
                    <Input
                        label="Current password"
                        name="currentPassword"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={passwordForm.currentPassword}
                        onChange={(event) => setPasswordForm((prev) => ({ ...prev, currentPassword: event.target.value }))}
                    />
                    <Input
                        label="New password"
                        name="newPassword"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        value={passwordForm.newPassword}
                        onChange={(event) => setPasswordForm((prev) => ({ ...prev, newPassword: event.target.value }))}
                    />
                    <Input
                        label="Confirm new password"
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        minLength={8}
                        required
                        value={passwordForm.confirmPassword}
                        onChange={(event) => setPasswordForm((prev) => ({ ...prev, confirmPassword: event.target.value }))}
                    />
                    <div className="sm:col-span-3"><AlertBanner message={passwordError} /></div>
                    <div className="sm:col-span-3">
                        <Button type="submit" variant="secondary" loading={changingPassword}>
                            {changingPassword ? "Updating password…" : "Update password"}
                        </Button>
                    </div>
                </form>
            </Card>
        </section>
    );
}
