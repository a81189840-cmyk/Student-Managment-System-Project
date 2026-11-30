import { useAuth } from "../context/authContext";
import Button from "./Button";

export default function Navbar({ onMenuClick }) {
    const { user, logout } = useAuth();
    return (
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
            <div className="flex items-center gap-3">
                <button className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" onClick={onMenuClick} aria-label="Open navigation">☰</button>
                <span className="text-lg font-bold tracking-tight text-slate-900">Campus<span className="text-indigo-600">Hub</span></span>
            </div>
            <div className="flex items-center gap-3">
                <div className="hidden text-right sm:block">
                    <p className="text-sm font-semibold text-slate-800">{user?.name}</p>
                    <p className="text-xs capitalize text-slate-500">{user?.role}</p>
                </div>
                <Button variant="secondary" className="px-3 py-2" onClick={logout}>Sign out</Button>
            </div>
        </header>
    );
}