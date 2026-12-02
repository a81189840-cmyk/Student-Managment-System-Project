import { lazy, Suspense, useState } from "react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import LoadingState from "./components/LoadingState";
import Navbar from "./components/Navbar";
import PrivateRoute from "./components/PrivateRoute";
import Sidebar from "./components/Sidebar";
import { useAuth } from "./context/authContext";
import Login from "./pages/Login";
import Register from "./pages/Register";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Profile = lazy(() => import("./pages/Profile"));
const CourseCatalog = lazy(() => import("./pages/CourseCatalog"));
const StudentList = lazy(() => import("./pages/admin/StudentList"));
const FacultyList = lazy(() => import("./pages/admin/FacultyList"));
const CourseList = lazy(() => import("./pages/admin/CourseList"));
const AssignmentManagement = lazy(() => import("./pages/admin/AssignmentManagement"));
const MyFacultyCourses = lazy(() => import("./pages/faculty/MyCourses"));
const FacultyCourseDetails = lazy(() => import("./pages/faculty/CourseDetails"));
const MyStudentCourses = lazy(() => import("./pages/student/MyCourses"));
const StudentCourseDetails = lazy(() => import("./pages/student/CourseDetails"));

function RoleDashboardRedirect() {
    const { user } = useAuth();
    const homes = { admin: "/admin/dashboard", faculty: "/faculty/dashboard", student: "/student/dashboard" };
    return <Navigate to={homes[user?.role] || "/login"} replace />;
}

function DashboardLayout() {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(false);

    return (
        <div className="flex min-h-screen bg-slate-50 text-slate-900">
            <Sidebar
                open={sidebarOpen}
                collapsed={collapsed}
                onToggleCollapse={() => setCollapsed((prev) => !prev)}
                onNavigate={() => setSidebarOpen(false)}
            />
            <div className="flex min-w-0 flex-1 flex-col">
                <Navbar onMenuClick={() => setSidebarOpen(true)} />
                <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
                    <Suspense fallback={<LoadingState message="Loading workspace view…" />}>
                        <Outlet />
                    </Suspense>
                </main>
            </div>
        </div>
    );
}

function AppRoutes() {
    const { user, loading, authError } = useAuth();
    if (loading) {
        return (
            <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
                <LoadingState message="Loading your CampusHub workspace…" />
            </div>
        );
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
    return (
        <BrowserRouter>
            <AppRoutes />
        </BrowserRouter>
    );
}

export default App;
