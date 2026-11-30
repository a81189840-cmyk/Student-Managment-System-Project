import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { useState } from "react";
import CourseList from "./pages/admin/CourseList";
import FacultyList from "./pages/admin/FacultyList";
import StudentList from "./pages/admin/StudentList";
import CourseCatalog from "./pages/CourseCatalog";
import MyStudentCourses from "./pages/student/MyCourses";
import StudentCourseDetails from "./pages/student/CourseDetails";
import MyFacultyCourses from "./pages/faculty/MyCourses";
import FacultyCourseDetails from "./pages/faculty/CourseDetails";
import AssignmentManagement from "./pages/admin/AssignmentManagement";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import { useAuth } from "./context/authContext";
import Navbar from "./components/Navbar";
import PrivateRoute from "./components/PrivateRoute";
import Sidebar from "./components/Sidebar";

function RoleDashboardRedirect() {
    const { user } = useAuth();
    const homes = { admin: "/admin/dashboard", faculty: "/faculty/dashboard", student: "/student/dashboard" };
    return <Navigate to={homes[user?.role] || "/login"} replace />;
}

function DashboardLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    return (
        <div className="min-h-screen bg-slate-50">
            <Navbar onMenuClick={() => setSidebarOpen(true)} />
            <div className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-[1600px]">
                <Sidebar open={sidebarOpen} onNavigate={() => setSidebarOpen(false)} />
                <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}

function AppRoutes() {
    const { user, loading, authError } = useAuth();
    if (loading) {
        return <div className="grid min-h-screen place-items-center text-sm font-medium text-slate-600">Loading your workspace…</div>;
    }
    return (
        <Routes>
            <Route path="/login" element={user ? <Navigate to="/" replace /> : <Login sessionError={authError} />} />
            <Route path="/register" element={user ? <Navigate to="/" replace /> : <Register />} />
            <Route element={<PrivateRoute />}>
                <Route element={<DashboardLayout />}>
                    <Route index element={<RoleDashboardRedirect />} />
                    <Route path="profile" element={<Profile />} />
                    <Route element={<PrivateRoute roles={["admin"]} />}>
                        <Route path="admin/dashboard" element={<Dashboard />} />
                        <Route path="admin/students" element={<StudentList />} />
                        <Route path="admin/students/new" element={<StudentList formMode="create" />} />
                        <Route path="admin/students/:id/edit" element={<StudentList formMode="edit" />} />
                        <Route path="admin/faculty" element={<FacultyList />} />
                        <Route path="admin/faculty/new" element={<FacultyList formMode="create" />} />
                        <Route path="admin/faculty/:id/edit" element={<FacultyList formMode="edit" />} />
                        <Route path="admin/courses" element={<CourseList />} />
                        <Route path="admin/courses/new" element={<CourseList formMode="create" />} />
                        <Route path="admin/courses/:id/edit" element={<CourseList formMode="edit" />} />
                        <Route path="admin/assignments" element={<AssignmentManagement />} />
                    </Route>
                    <Route element={<PrivateRoute roles={["faculty"]} />}>
                        <Route path="faculty/dashboard" element={<Dashboard />} />
                        <Route path="faculty/students" element={<StudentList readOnly />} />
                        <Route path="faculty/courses" element={<MyFacultyCourses />} />
                        <Route path="faculty/courses/:id" element={<FacultyCourseDetails />} />
                    </Route>
                    <Route element={<PrivateRoute roles={["student"]} />}>
                        <Route path="student/dashboard" element={<Dashboard />} />
                        <Route path="student/courses" element={<MyStudentCourses />} />
                        <Route path="student/courses/:id" element={<StudentCourseDetails />} />
                        <Route path="courses" element={<CourseCatalog />} />
                    </Route>
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
}

function App() {
    return <BrowserRouter><AppRoutes /></BrowserRouter>;
}

export default App;
