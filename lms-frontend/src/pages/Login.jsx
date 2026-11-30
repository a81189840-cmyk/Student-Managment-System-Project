import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";
import Button from "../components/Button";
import Input from "../components/Input";

function Login({ sessionError = "" }) {
    const { login } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const response = await login(email, password);
            const homes = { admin: "/admin/dashboard", faculty: "/faculty/dashboard", student: "/student/dashboard" };
            navigate(homes[response.user?.role] || "/", { replace: true });
            return response;
        } catch (err) {
            setError(err.response?.data?.message || err.message || "Login failed");
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="grid min-h-screen bg-slate-950 lg:grid-cols-2">
            <section className="hidden flex-col justify-between bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-950 p-12 text-white lg:flex">
                <span className="text-xl font-bold">Campus<span className="text-indigo-200">Hub</span></span>
                <div className="max-w-xl pb-12">
                    <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">Student Management System</p>
                    <h1 className="text-5xl font-bold leading-tight">A smarter space for your campus.</h1>
                    <p className="mt-5 max-w-lg text-lg leading-8 text-indigo-100/80">Manage academic records, connect faculty and students, and keep your learning community moving forward.</p>
                </div>
                <p className="text-sm text-indigo-200/70">Secure access for administrators, faculty and students.</p>
            </section>
            <section className="flex items-center justify-center bg-slate-50 px-5 py-12">
                <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
                    <div className="mb-8">
                        <span className="text-sm font-bold text-indigo-600 lg:hidden">CampusHub</span>
                        <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Welcome back</h2>
                        <p className="mt-2 text-sm text-slate-500">Sign in to continue to your workspace.</p>
                        {location.state?.message && <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700">{location.state.message}</p>}
                        {sessionError && <p role="status" className="mt-4 rounded-lg bg-amber-50 px-3 py-2.5 text-sm text-amber-800">{sessionError}</p>}
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <Input label="Email address" name="email" type="email" autoComplete="email" placeholder="you@school.edu" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        <Input label="Password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(e) => setPassword(e.target.value)} required />
                        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-700">{error}</p>}
                        <Button type="submit" className="w-full py-3" disabled={loading}>{loading ? "Signing in…" : "Sign in"}</Button>
                    </form>
                    <p className="mt-6 text-center text-sm text-slate-500">New student? <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">Create an account</Link></p>
                </div>
            </section>
        </main>
    );
}

export default Login;