import { useState } from "react";
import { ArrowLeft, Eye, EyeOff, GraduationCap } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../api/authApi";
import AlertBanner from "../components/AlertBanner";
import Button from "../components/Button";
import Input from "../components/Input";
import { useToast } from "../context/toastContext";

const initialForm = {
    name: "", email: "", password: "", phone: "", DOB: "",
    address: "", enrollmentNumber: "", department: "", semester: "1"
};

export default function Register() {
    const toast = useToast();
    const [form, setForm] = useState(initialForm);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const updateField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

    const handleSubmit = async (event) => {
        event.preventDefault();
        setError("");
        setLoading(true);
        const { name, email, password, ...profile } = form;
        try {
            await registerUser({ name, email, password, role: "student", profile: { ...profile, semester: Number(profile.semester) } });
            toast.success("Account registered successfully. Sign in to continue.");
            navigate("/login", { replace: true, state: { message: "Registration successful. Sign in with your new account." } });
        } catch (requestError) {
            const msg = requestError.response?.data?.message || requestError.message || "Registration failed.";
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-10">
            <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                        <GraduationCap className="h-4 w-4" />
                    </div>
                    <span className="text-sm font-bold text-slate-900">Campus<span className="text-indigo-600">Hub</span></span>
                </div>
                <h1 className="mt-4 text-2xl font-bold text-slate-900 sm:text-3xl">Create your student account</h1>
                <p className="mt-2 text-sm text-slate-500">
                    Enter your academic details to register. Faculty and admin accounts are provisioned by an administrator.
                </p>
                <form onSubmit={handleSubmit} className="mt-7 grid gap-5 sm:grid-cols-2">
                    <Input label="Full name" name="name" autoComplete="name" value={form.name} onChange={updateField} required minLength={2} />
                    <Input label="Email address" name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required />
                    <Input
                        label="Password (8+ characters)"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={form.password}
                        onChange={updateField}
                        required
                        minLength={8}
                        rightElement={(
                            <button
                                type="button"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="rounded-md p-1 text-slate-400 transition hover:text-slate-600"
                            >
                                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                            </button>
                        )}
                    />
                    <Input label="Phone number" name="phone" type="tel" value={form.phone} onChange={updateField} required pattern="[0-9]{10}" title="Enter exactly 10 digits" />
                    <Input label="Date of birth" name="DOB" type="date" value={form.DOB} onChange={updateField} required />
                    <Input label="Enrollment number" name="enrollmentNumber" value={form.enrollmentNumber} onChange={updateField} required minLength={3} />
                    <Input label="Department" name="department" value={form.department} onChange={updateField} required />
                    <Input label="Semester" name="semester" type="number" min="1" max="8" value={form.semester} onChange={updateField} required />
                    <div className="sm:col-span-2">
                        <Input label="Address" name="address" value={form.address} onChange={updateField} required />
                    </div>
                    <div className="sm:col-span-2"><AlertBanner message={error} /></div>
                    <div className="flex flex-wrap items-center justify-between gap-4 sm:col-span-2">
                        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700">
                            <ArrowLeft className="h-4 w-4" />
                            Back to sign in
                        </Link>
                        <Button type="submit" loading={loading}>
                            {loading ? "Creating account…" : "Create account"}
                        </Button>
                    </div>
                </form>
            </section>
        </main>
    );
}
