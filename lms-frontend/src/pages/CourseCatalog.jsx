import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, CheckCircle2, Eye, Search, Users, X } from "lucide-react";
import { enrollInCourse, getCourses, getMyEnrollments } from "../api/courseApi";
import AlertBanner from "../components/AlertBanner";
import Badge from "../components/Badge";
import Button from "../components/Button";
import Card from "../components/Card";
import ConfirmModal from "../components/ConfirmModal";
import EmptyState from "../components/EmptyState";
import Input from "../components/Input";
import LoadingState from "../components/LoadingState";
import Modal from "../components/Modal";
import PageHeader from "../components/PageHeader";
import Select from "../components/Select";
import { useAuth } from "../context/authContext";
import { useToast } from "../context/toastContext";

export default function CourseCatalog() {
    const { user } = useAuth();
    const toast = useToast();

    const [courses, setCourses] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [enrolledIds, setEnrolledIds] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const [search, setSearch] = useState("");
    const [departmentFilter, setDepartmentFilter] = useState("");
    const [semesterFilter, setSemesterFilter] = useState("");

    const [confirmCourse, setConfirmCourse] = useState(null);
    const [enrolling, setEnrolling] = useState(false);
    const [enrollError, setEnrollError] = useState("");
    const [selectedCourse, setSelectedCourse] = useState(null);

    const loadCatalog = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const [courseResponse, enrollmentResponse] = await Promise.all([
                getCourses(),
                user.role === "student" ? getMyEnrollments() : Promise.resolve({ data: [] })
            ]);
            setCourses(courseResponse.data || []);
            setDepartments(courseResponse.filters?.departments || []);
            setEnrolledIds((enrollmentResponse.data || []).map((item) => item.course?._id).filter(Boolean));
        } catch (requestError) {
            setError(requestError.response?.data?.message || requestError.message || "Could not load the course catalog.");
        } finally {
            setLoading(false);
        }
    }, [user.role]);

    useEffect(() => {
        let active = true;
        Promise.all([
            getCourses(),
            user.role === "student" ? getMyEnrollments() : Promise.resolve({ data: [] })
        ])
            .then(([courseResponse, enrollmentResponse]) => {
                if (!active) return;
                setCourses(courseResponse.data || []);
                setDepartments(courseResponse.filters?.departments || []);
                setEnrolledIds((enrollmentResponse.data || []).map((item) => item.course?._id).filter(Boolean));
            })
            .catch((requestError) => {
                if (active) setError(requestError.response?.data?.message || requestError.message || "Could not load the course catalog.");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [user.role]);

    const filteredCourses = useMemo(() => {
        const q = search.trim().toLowerCase();
        return courses.filter((course) => {
            if (departmentFilter && course.department !== departmentFilter) return false;
            if (semesterFilter && String(course.semester) !== semesterFilter) return false;
            if (!q) return true;
            return (
                course.courseName?.toLowerCase().includes(q) ||
                course.courseCode?.toLowerCase().includes(q) ||
                course.department?.toLowerCase().includes(q) ||
                course.description?.toLowerCase().includes(q)
            );
        });
    }, [courses, search, departmentFilter, semesterFilter]);

    const handleConfirmEnroll = async () => {
        if (!confirmCourse) return;
        setEnrolling(true);
        setEnrollError("");
        try {
            await enrollInCourse(confirmCourse._id);
            toast.success(`Enrolled in ${confirmCourse.courseCode} · ${confirmCourse.courseName}`);
            setConfirmCourse(null);
            await loadCatalog();
        } catch (requestError) {
            const msg = requestError.response?.data?.message || requestError.message || "Could not enroll in this course.";
            setEnrollError(msg);
            toast.error(msg);
        } finally {
            setEnrolling(false);
        }
    };

    const hasFilters = Boolean(search || departmentFilter || semesterFilter);

    return (
        <section className="space-y-6">
            <PageHeader
                eyebrow="Academic Catalog"
                title="Course Catalog"
                description="Browse active courses, review instructor details, and enroll in courses for your semester."
            />

            <AlertBanner message={error} onRetry={loadCatalog} />

            <Card padding="p-4">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="sm:col-span-2">
                        <Input
                            name="catalog-search"
                            type="search"
                            icon={Search}
                            placeholder="Search by course name, code, or description…"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                        />
                    </div>
                    <Select
                        name="catalog-department"
                        value={departmentFilter}
                        placeholder="All departments"
                        options={departments}
                        onChange={(event) => setDepartmentFilter(event.target.value)}
                    />
                    <Select
                        name="catalog-semester"
                        value={semesterFilter}
                        placeholder="All semesters"
                        options={[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => ({ value: String(sem), label: `Semester ${sem}` }))}
                        onChange={(event) => setSemesterFilter(event.target.value)}
                    />
                </div>
                {hasFilters && (
                    <div className="mt-3 flex justify-end">
                        <Button
                            variant="ghost"
                            size="sm"
                            icon={X}
                            onClick={() => {
                                setSearch("");
                                setDepartmentFilter("");
                                setSemesterFilter("");
                            }}
                        >
                            Clear filters
                        </Button>
                    </div>
                )}
            </Card>

            {loading ? (
                <LoadingState message="Loading available courses…" />
            ) : filteredCourses.length === 0 ? (
                <EmptyState
                    icon={BookOpen}
                    title="No courses match your filters"
                    description={hasFilters ? "Try clearing your search or selecting a different department or semester." : "No active courses are available right now."}
                />
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {filteredCourses.map((course) => {
                        const isEnrolled = enrolledIds.includes(course._id);
                        return (
                            <Card key={course._id} className="flex flex-col justify-between transition-shadow hover:shadow-md">
                                <div>
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600">{course.courseCode}</span>
                                        <div className="flex items-center gap-1.5">
                                            <Badge tone="indigo">{course.credits} credits</Badge>
                                            {isEnrolled && <Badge tone="emerald">Enrolled</Badge>}
                                        </div>
                                    </div>
                                    <h2 className="mt-2.5 text-lg font-semibold text-slate-900">{course.courseName}</h2>
                                    <p className="mt-1 text-xs font-medium text-slate-500">{course.department} · Semester {course.semester}</p>
                                    <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-600">{course.description}</p>
                                </div>

                                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                                    <div className="flex items-center justify-between text-xs text-slate-500">
                                        <span className="truncate">
                                            {course.instructors?.length
                                                ? `Instructor: ${course.instructors.map((item) => item.name).join(", ")}`
                                                : "Instructor pending"}
                                        </span>
                                        <span className="inline-flex shrink-0 items-center gap-1 font-medium text-slate-600">
                                            <Users className="h-3.5 w-3.5" />
                                            {course.enrollmentCount ?? 0}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="secondary"
                                            size="sm"
                                            icon={Eye}
                                            className="flex-1"
                                            onClick={() => setSelectedCourse(course)}
                                        >
                                            Details
                                        </Button>
                                        {user.role === "student" && (
                                            isEnrolled ? (
                                                <Button variant="secondary" size="sm" icon={CheckCircle2} disabled className="flex-1">
                                                    Enrolled
                                                </Button>
                                            ) : (
                                                <Button
                                                    size="sm"
                                                    className="flex-1"
                                                    onClick={() => {
                                                        setEnrollError("");
                                                        setConfirmCourse(course);
                                                    }}
                                                >
                                                    Enroll
                                                </Button>
                                            )
                                        )}
                                    </div>
                                </div>
                            </Card>
                        );
                    })}
                </div>
            )}

            {selectedCourse && (
                <Modal
                    title={selectedCourse.courseName}
                    subtitle={`${selectedCourse.courseCode} · ${selectedCourse.department}`}
                    onClose={() => setSelectedCourse(null)}
                >
                    <div className="space-y-4">
                        <dl className="grid grid-cols-2 gap-4 text-sm">
                            <div><dt className="text-xs font-semibold uppercase text-slate-400">Semester</dt><dd className="mt-1 font-medium text-slate-800">Semester {selectedCourse.semester}</dd></div>
                            <div><dt className="text-xs font-semibold uppercase text-slate-400">Credits</dt><dd className="mt-1 font-medium text-slate-800">{selectedCourse.credits} credits</dd></div>
                            <div><dt className="text-xs font-semibold uppercase text-slate-400">Enrolled Students</dt><dd className="mt-1 font-medium text-slate-800">{selectedCourse.enrollmentCount ?? 0}</dd></div>
                            <div><dt className="text-xs font-semibold uppercase text-slate-400">Status</dt><dd className="mt-1"><Badge tone="emerald">{selectedCourse.status || "Active"}</Badge></dd></div>
                        </dl>
                        <div>
                            <p className="text-xs font-semibold uppercase text-slate-400">Course Description</p>
                            <p className="mt-1 text-sm leading-6 text-slate-600">{selectedCourse.description}</p>
                        </div>
                        <div>
                            <p className="text-xs font-semibold uppercase text-slate-400">Assigned Instructors</p>
                            {selectedCourse.instructors?.length ? (
                                <div className="mt-2 flex flex-wrap gap-2">
                                    {selectedCourse.instructors.map((inst) => (
                                        <Badge key={inst._id} tone="indigo">{inst.name}</Badge>
                                    ))}
                                </div>
                            ) : <p className="mt-1 text-sm text-slate-500">No instructor assigned yet.</p>}
                        </div>
                        <div className="flex justify-end gap-3 border-t border-slate-100 pt-4">
                            <Button variant="secondary" onClick={() => setSelectedCourse(null)}>Close</Button>
                            {user.role === "student" && !enrolledIds.includes(selectedCourse._id) && (
                                <Button
                                    onClick={() => {
                                        const course = selectedCourse;
                                        setSelectedCourse(null);
                                        setEnrollError("");
                                        setConfirmCourse(course);
                                    }}
                                >
                                    Enroll in Course
                                </Button>
                            )}
                        </div>
                    </div>
                </Modal>
            )}

            {confirmCourse && (
                <ConfirmModal
                    title="Confirm course enrollment"
                    message={<>Enroll in <strong>{confirmCourse.courseCode} · {confirmCourse.courseName}</strong> ({confirmCourse.credits} credits)?</>}
                    confirmLabel="Confirm enrollment"
                    confirmVariant="primary"
                    loading={enrolling}
                    error={enrollError}
                    onCancel={() => setConfirmCourse(null)}
                    onConfirm={handleConfirmEnroll}
                />
            )}
        </section>
    );
}
