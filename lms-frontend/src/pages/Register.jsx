import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../api/authApi";
import Button from "../components/Button";
import Input from "../components/Input";

const initialForm = {
    name: "", email: "", password: "", phone: "", DOB: "",
    address: "", enrollmentNumber: "", department: "", semester: "1"
};

export default function Register() {
    const [form, setForm] = useState(initialForm);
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
            navigate("/login", { replace: true, state: { message: "Registration successful. Sign in with your new account." } });
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Registration failed.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="min-h-screen bg-slate-50 px-4 py-10">
            <section className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-9">
                <p className="text-sm font-bold text-indigo-600">CampusHub</p>
                <h1 className="mt-2 text-3xl font-bold text-slate-900">Create your student account</h1>
                <p className="mt-2 text-sm text-slate-500">Enter your details to register. Faculty and admin accounts are created by an administrator.</p>
                <form onSubmit={handleSubmit} className="mt-7 grid gap-5 sm:grid-cols-2">
                    <Input label="Full name" name="name" autoComplete="name" value={form.name} onChange={updateField} required minLength={2} />
                    <Input label="Email address" name="email" type="email" autoComplete="email" value={form.email} onChange={updateField} required />
                    <Input label="Password (8+ characters)" name="password" type="password" autoComplete="new-password" value={form.password} onChange={updateField} required minLength={8} />
                    <Input label="Phone number" name="phone" type="tel" value={form.phone} onChange={updateField} required pattern="[0-9]{10}" title="Enter exactly 10 digits" />
                    <Input label="Date of birth" name="DOB" type="date" value={form.DOB} onChange={updateField} required />
                    <Input label="Enrollment number" name="enrollmentNumber" value={form.enrollmentNumber} onChange={updateField} required minLength={3} />
                    <Input label="Department" name="department" value={form.department} onChange={updateField} required />
                    <Input label="Semester" name="semester" type="number" min="1" max="8" value={form.semester} onChange={updateField} required />
                    <div className="sm:col-span-2">
                        <Input label="Address" name="address" value={form.address} onChange={updateField} required />
                    </div>
                    {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700 sm:col-span-2">{error}</p>}
                    <div className="flex items-center justify-between gap-4 sm:col-span-2">
                        <Link to="/login" className="text-sm font-medium text-indigo-600 hover:text-indigo-700">Back to sign in</Link>
                        <Button type="submit" disabled={loading}>{loading ? "Creating account…" : "Create account"}</Button>
                    </div>
                </form>
            </section>
        </main>
    );
}
