import { Navigate, Outlet } from "react-router-dom";
import LoadingState from "./LoadingState";
import { useAuth } from "../context/authContext";

export default function PrivateRoute({ roles }) {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
                <LoadingState message="Checking your session…" />
            </div>
        );
    }
    if (!user) return <Navigate to="/login" replace />;
    if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
    return <Outlet />;
}
