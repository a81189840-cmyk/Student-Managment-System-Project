import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/authContext";

export default function PrivateRoute({ roles }) {
    const { user, loading } = useAuth();

    if (loading) {
        return <div className="grid min-h-screen place-items-center text-sm font-medium text-slate-600">Checking your session…</div>;
    }
    if (!user) return <Navigate to="/login" replace />;
    if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
    return <Outlet />;
}