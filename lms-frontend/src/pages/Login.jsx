import { useState } from "react";
import { Eye, EyeOff, GraduationCap, Lock, Mail } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AlertBanner from "../components/AlertBanner";
import Button from "../components/Button";
import Input from "../components/Input";
import { useAuth } from "../context/authContext";
import { useToast } from "../context/toastContext";

function Login({ sessionError = "" }) {
    const { login } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);
        try {
            const response = await login(email, password);
            toast.success(`Welcome back, ${response.user?.name || "user"}!`);
            const homes = { admin: "/admin/dashboard", faculty: "/faculty/dashboard", student: "/student/dashboard" };
            navigate(homes[response.user?.role] || "/", { replace: true });
            return response;
        } catch (err) {
            const msg = err.response?.data?.message || err.message || "Login failed";
            setError(msg);
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="grid min-h-screen bg-slate-950 lg:grid-cols-2">
            <section className="hidden flex-col justify-between bg-gradient-to-br from-indigo-700 via-indigo-800 to-slate-950 p-12 text-white lg:flex">
                <div className="flex items-center gap-2.5">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 backdrop-blur">
                        <GraduationCap className="h-6 w-6 text-white" />
                    </div>
                    <span className="text-xl font-bold">Campus<span className="text-indigo-200">Hub</span></span>
                </div>
                <div className="max-w-xl pb-12">
                    <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-indigo-200">Student Management System</p>
                    <h1 className="text-5xl font-bold leading-tight">A smarter space for your campus.</h1>
                    <p className="mt-5 max-w-lg text-lg leading-8 text-indigo-100/80">
                        Manage academic records, connect faculty and students, and keep your learning community moving forward.
                    </p>
                </div>
                <p className="text-sm text-indigo-200/70">Secure role-based access for administrators, faculty, and students.</p>
            </section>
            <section className="flex items-center justify-center bg-slate-50 px-5 py-12">
                <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-900/5 sm:p-9">
                    <div className="mb-7">
                        <div className="mb-3 flex items-center gap-2 lg:hidden">
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                                <GraduationCap className="h-4 w-4" />
                            </div>
                            <span className="text-sm font-bold text-slate-900">Campus<span className="text-indigo-600">Hub</span></span>
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h2>
                        <p className="mt-2 text-sm text-slate-500">Sign in to continue to your workspace.</p>
                        {location.state?.message && (
                            <div className="mt-4">
                                <AlertBanner tone="success" message={location.state.message} />
                            </div>
                        )}
                        {sessionError && (
                            <div className="mt-4">
                                <AlertBanner tone="warning" message={sessionError} />
                            </div>
                        )}
                    </div>
                    <form onSubmit={handleSubmit} className="space-y-5">
                        <Input
                            label="Email address"
                            name="email"
                            type="email"
                            icon={Mail}
                            autoComplete="email"
                            placeholder="you@school.edu"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                        <Input
                            label="Password"
                            name="password"
                            type={showPassword ? "text" : "password"}
                            icon={Lock}
                            autoComplete="current-password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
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
                        <AlertBanner message={error} />
                        <Button type="submit" className="w-full py-3" loading={loading}>
                            {loading ? "Signing in…" : "Sign in"}
                        </Button>
                    </form>
                    <p className="mt-6 text-center text-sm text-slate-500">
                        New student?{" "}
                        <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
                            Create an account
                        </Link>
                    </p>
                </div>
            </section>
        </main>
    );
}

export default Login;
