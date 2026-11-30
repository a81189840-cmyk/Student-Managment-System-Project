import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import dotenv from "dotenv";

dotenv.config({ path: ".env.test", override: true });

const mongoUri = process.env.MONGO_URI;
if (!mongoUri) throw new Error("MONGO_URI must be configured in .env.test");
const databaseName = decodeURIComponent(new URL(mongoUri).pathname.split("/").filter(Boolean).pop() || "");
if (databaseName !== "LMS_Test") {
    throw new Error("Refusing to run integration tests: .env.test must point to LMS_Test");
}
if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET must be configured in .env.test");
process.env.DOTENV_CONFIG_PATH = ".env.test";

const mongoose = (await import("mongoose")).default;
const jwt = (await import("jsonwebtoken")).default;
const Student = (await import("../models/Student.js")).default;
const Faculty = (await import("../models/Faculty.js")).default;
const Course = (await import("../models/Courses.js")).default;
const CourseAssignment = (await import("../models/CourseAssignment.js")).default;
const Enrollment = (await import("../models/Enrollment.js")).default;
const app = (await import("../index.js")).default;

const suffix = randomBytes(6).toString("hex");
const tracked = { students: [], faculty: [], courses: [], assignments: [], enrollments: [] };
let server;

const tokenFor = (id, role) => jwt.sign({ userId: id.toString(), role }, process.env.JWT_SECRET, { expiresIn: "10m" });
const request = async (path, { token, method = "GET", body } = {}) => {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
        method,
        headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(body ? { "Content-Type": "application/json" } : {})
        },
        ...(body ? { body: JSON.stringify(body) } : {})
    });
    const data = await response.json();
    return { status: response.status, data };
};
const addCourse = async (adminToken, courseName, status = "Active") => {
    const response = await request("/courses", {
        token: adminToken,
        method: "POST",
        body: {
            courseName,
            courseCode: `C-${courseName.slice(-6)}`,
            description: "Course used by the LMS integration workflow test.",
            department: "Testing",
            semester: 2,
            credits: 3,
            status
        }
    });
    assert.equal(response.status, 201, `Create course: ${JSON.stringify(response.data)}`);
    return response.data.data;
};

try {
    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    await Promise.all([Student.init(), Faculty.init(), Course.init(), CourseAssignment.init(), Enrollment.init()]);

    const student = await Student.create({
        name: `Test Student ${suffix}`,
        email: `student-${suffix}@example.test`,
        phone: `9${suffix.slice(0, 9)}`,
        DOB: new Date("2000-01-01"),
        address: "LMS integration test",
        enrollmentNumber: `EN-${suffix}`,
        department: "Testing",
        semester: 2,
        password: "test-only-password"
    });
    tracked.students.push(student._id);

    const facultyA = await Faculty.create({
        name: `Test Faculty A ${suffix}`,
        email: `faculty-a-${suffix}@example.test`,
        employeeId: `FA-${suffix}`,
        department: "Testing",
        specialization: "Integration testing",
        experience: 1,
        password: "test-only-password",
        role: "faculty"
    });
    tracked.faculty.push(facultyA._id);
    const facultyB = await Faculty.create({
        name: `Test Faculty B ${suffix}`,
        email: `faculty-b-${suffix}@example.test`,
        employeeId: `FB-${suffix}`,
        department: "Testing",
        specialization: "Integration testing",
        experience: 1,
        password: "test-only-password",
        role: "faculty"
    });
    tracked.faculty.push(facultyB._id);
    const admin = await Faculty.create({
        name: `Test Admin ${suffix}`,
        email: `admin-${suffix}@example.test`,
        employeeId: `AD-${suffix}`,
        department: "Testing",
        specialization: "Integration testing",
        experience: 1,
        password: "test-only-password",
        role: "admin"
    });
    tracked.faculty.push(admin._id);

    const adminToken = tokenFor(admin._id, "admin");
    const studentToken = tokenFor(student._id, "student");
    const facultyAToken = tokenFor(facultyA._id, "faculty");
    const facultyBToken = tokenFor(facultyB._id, "faculty");

    server = app.listen(0, "127.0.0.1");
    await new Promise((resolve, reject) => {
        server.once("listening", resolve);
        server.once("error", reject);
    });

    const unauthorized = await request("/courses");
    assert.equal(unauthorized.status, 401, "Unauthenticated requests are rejected");
    const facultyList = await request("/faculty/faculty", { token: adminToken });
    assert.ok(facultyList.data.data.every((member) => member.role === "faculty"), "Faculty list and dashboard count exclude admin accounts");
    const ownStudentRecord = await request(`/students/${student._id}`, { token: studentToken });
    assert.equal(ownStudentRecord.status, 200, "Students can view their own record");
    const invalidStudentRecord = await request("/students/not-an-id", { token: studentToken });
    assert.equal(invalidStudentRecord.status, 400, "Invalid student identifiers are rejected");
    const forbiddenStudentRecord = await request(`/students/${admin._id}`, { token: studentToken });
    assert.equal(forbiddenStudentRecord.status, 403, "Students cannot view another student's record");
    const forbiddenStudentProfileEdit = await request("/students/me", {
        token: studentToken,
        method: "PUT",
        body: { name: "Changed name" }
    });
    assert.equal(forbiddenStudentProfileEdit.status, 400, "Students cannot change fields outside their limited profile");
    const permittedStudentProfileEdit = await request("/students/me", {
        token: studentToken,
        method: "PUT",
        body: { address: "Updated LMS integration test address" }
    });
    assert.equal(permittedStudentProfileEdit.status, 200, "Students can update permitted own-profile fields");
    const studentForbiddenStudentCreate = await request("/students", {
        token: studentToken,
        method: "POST",
        body: {
            name: `Forbidden Student ${suffix}`,
            email: `forbidden-student-${suffix}@example.test`,
            phone: `8${suffix.slice(0, 9)}`,
            DOB: "2000-01-01",
            address: "Forbidden test",
            enrollmentNumber: `FS-${suffix}`,
            department: "Testing",
            semester: 2,
            password: "test-only-password"
        }
    });
    assert.equal(studentForbiddenStudentCreate.status, 403, "Students cannot create student records");
    const studentForbiddenStudentUpdate = await request(`/students/${student._id}`, {
        token: studentToken,
        method: "PUT",
        body: { name: "Forbidden update" }
    });
    assert.equal(studentForbiddenStudentUpdate.status, 403, "Students cannot update student records");
    const studentForbiddenStudentDelete = await request(`/students/${student._id}`, {
        token: studentToken,
        method: "DELETE"
    });
    assert.equal(studentForbiddenStudentDelete.status, 403, "Students cannot delete student records");

    const facultyForbiddenStudentCreate = await request("/students", {
        token: facultyAToken,
        method: "POST",
        body: {
            name: `Faculty Created Student ${suffix}`,
            email: `faculty-created-student-${suffix}@example.test`,
            phone: `7${suffix.slice(0, 9)}`,
            DOB: "2000-01-01",
            address: "Forbidden test",
            enrollmentNumber: `FCS-${suffix}`,
            department: "Testing",
            semester: 2,
            password: "test-only-password"
        }
    });
    assert.equal(facultyForbiddenStudentCreate.status, 403, "Faculty cannot create student records");
    const facultyForbiddenStudentUpdate = await request(`/students/${student._id}`, {
        token: facultyAToken,
        method: "PUT",
        body: { semester: 3 }
    });
    assert.equal(facultyForbiddenStudentUpdate.status, 403, "Faculty cannot update student records");
    const facultyForbiddenStudentDelete = await request(`/students/${student._id}`, {
        token: facultyAToken,
        method: "DELETE"
    });
    assert.equal(facultyForbiddenStudentDelete.status, 403, "Faculty cannot delete student records");

    const adminCreatedStudent = await request("/students", {
        token: adminToken,
        method: "POST",
        body: {
            name: `Admin Student ${suffix}`,
            email: `admin-created-student-${suffix}@example.test`,
            phone: `6${String(parseInt(suffix.slice(0, 8), 16) % 1000000000).padStart(9, "0")}`,
            DOB: "2000-01-01",
            address: "Authorized LMS test",
            enrollmentNumber: `ACS-${suffix}`,
            department: "Testing",
            semester: 2,
            password: "test-only-password"
        }
    });
    assert.equal(adminCreatedStudent.status, 201, "Admin can create student records");
    const adminCreatedStudentId = adminCreatedStudent.data.data._id;
    tracked.students.push(adminCreatedStudentId);
    const adminUpdatedStudent = await request(`/students/${adminCreatedStudentId}`, {
        token: adminToken,
        method: "PUT",
        body: { semester: 3 }
    });
    assert.equal(adminUpdatedStudent.status, 200, "Admin can update student records");
    const adminDeletedStudent = await request(`/students/${adminCreatedStudentId}`, {
        token: adminToken,
        method: "DELETE"
    });
    assert.equal(adminDeletedStudent.status, 200, "Admin can delete student records");

    const facultyForbiddenCreate = await request("/faculty/faculty", {
        token: facultyAToken,
        method: "POST",
        body: {
            name: `Forbidden Faculty ${suffix}`,
            email: `forbidden-faculty-${suffix}@example.test`,
            employeeId: `FF-${suffix}`,
            department: "Testing",
            specialization: "Forbidden test",
            experience: 1,
            password: "test-only-password"
        }
    });
    assert.equal(facultyForbiddenCreate.status, 403, "Faculty cannot create faculty accounts");
    const facultyForbiddenUpdate = await request(`/faculty/faculty/${facultyB._id}`, {
        token: facultyAToken,
        method: "PUT",
        body: { department: "Forbidden update" }
    });
    assert.equal(facultyForbiddenUpdate.status, 403, "Faculty cannot update another faculty account");
    const facultyForbiddenDelete = await request(`/faculty/faculty/${facultyB._id}`, {
        token: facultyAToken,
        method: "DELETE"
    });
    assert.equal(facultyForbiddenDelete.status, 403, "Faculty cannot delete faculty accounts");
    const facultyOwnProfile = await request("/faculty/faculty/me", {
        token: facultyAToken,
        method: "PUT",
        body: { department: "Updated Testing" }
    });
    assert.equal(facultyOwnProfile.status, 200, "Faculty can update their own profile");
    const studentForbiddenFacultyList = await request("/faculty/faculty", {
        token: studentToken
    });
    assert.equal(studentForbiddenFacultyList.status, 403, "Students cannot access faculty management APIs");

    const adminCreatedFaculty = await request("/faculty/faculty", {
        token: adminToken,
        method: "POST",
        body: {
            name: `Admin Faculty ${suffix}`,
            email: `admin-faculty-${suffix}@example.test`,
            employeeId: `AF-${suffix}`,
            department: "Testing",
            specialization: "Authorization test",
            experience: 1,
            password: "test-only-password"
        }
    });
    assert.equal(adminCreatedFaculty.status, 201, "Admin can create faculty accounts");
    const adminCreatedFacultyId = adminCreatedFaculty.data.data._id;
    tracked.faculty.push(adminCreatedFacultyId);
    const adminUpdatedFaculty = await request(`/faculty/faculty/${adminCreatedFacultyId}`, {
        token: adminToken,
        method: "PUT",
        body: { department: "Updated Testing" }
    });
    assert.equal(adminUpdatedFaculty.status, 200, "Admin can update faculty accounts");
    const adminDeletedFaculty = await request(`/faculty/faculty/${adminCreatedFacultyId}`, {
        token: adminToken,
        method: "DELETE"
    });
    assert.equal(adminDeletedFaculty.status, 200, "Admin can delete faculty accounts");

    const course = await addCourse(adminToken, `Workflow ${suffix}`);
    tracked.courses.push(course._id);
    const inactiveCourse = await addCourse(adminToken, `Inactive ${suffix}`, "Inactive");
    tracked.courses.push(inactiveCourse._id);
    const disposableCourse = await addCourse(adminToken, `Delete ${suffix}`);
    tracked.courses.push(disposableCourse._id);

    const createdList = await request("/courses", { token: adminToken });
    assert.ok(createdList.data.data.some((item) => item._id === course._id), "Admin can list all courses");
    assert.ok(createdList.data.data.some((item) => item._id === inactiveCourse._id), "Admin can list inactive courses");

    const invalidCourse = await request("/courses", {
        token: adminToken,
        method: "POST",
        body: { courseName: "Invalid course", semester: 12 }
    });
    assert.equal(invalidCourse.status, 400, "Invalid course data is rejected");

    const updatedCourse = await request(`/courses/${course._id}`, {
        token: adminToken,
        method: "PUT",
        body: { description: "Updated integration test course description." }
    });
    assert.equal(updatedCourse.status, 200, "Admin can update course details");
    assert.equal(updatedCourse.data.data.description, "Updated integration test course description.");
    const deactivatedCourse = await request(`/courses/${course._id}`, {
        token: adminToken,
        method: "PUT",
        body: { status: "Inactive" }
    });
    assert.equal(deactivatedCourse.status, 200, "Admin can update course status");
    const deactivatedCatalog = await request("/courses", { token: studentToken });
    assert.ok(!deactivatedCatalog.data.data.some((item) => item._id === course._id), "Deactivated courses leave the student catalog");
    const reactivatedCourse = await request(`/courses/${course._id}`, {
        token: adminToken,
        method: "PUT",
        body: { status: "Active" }
    });
    assert.equal(reactivatedCourse.status, 200, "Admin can reactivate a course");

    const studentForbiddenCreate = await request("/courses", {
        token: studentToken,
        method: "POST",
        body: { courseName: "Forbidden" }
    });
    assert.equal(studentForbiddenCreate.status, 403, "Students cannot manage courses");
    const facultyCourse = await addCourse(facultyAToken, `Faculty ${suffix}`);
    tracked.courses.push(facultyCourse._id);
    const facultyCourseUpdate = await request(`/courses/${facultyCourse._id}`, {
        token: facultyAToken,
        method: "PUT",
        body: { description: "Updated by faculty during the integration workflow." }
    });
    assert.equal(facultyCourseUpdate.status, 200, "Faculty course create/update permissions are preserved");
    const facultyCourseDelete = await request(`/courses/${facultyCourse._id}`, {
        token: facultyAToken,
        method: "DELETE"
    });
    assert.equal(facultyCourseDelete.status, 403, "Faculty cannot delete courses");

    const activeCourses = await request("/courses", { token: studentToken });
    assert.ok(activeCourses.data.data.some((item) => item._id === course._id), "Students can view active courses");
    assert.ok(!activeCourses.data.data.some((item) => item._id === inactiveCourse._id), "Inactive courses are hidden from students");
    assert.equal(activeCourses.data.count, activeCourses.data.data.length, "Course count reflects visible available courses");

    const inactiveEnroll = await request("/enrollments", {
        token: studentToken,
        method: "POST",
        body: { courseId: inactiveCourse._id }
    });
    assert.equal(inactiveEnroll.status, 409, "Students cannot enroll in inactive courses");

    const assignmentCreate = await request("/assignments", {
        token: adminToken,
        method: "POST",
        body: { facultyId: facultyA._id, courseId: course._id }
    });
    assert.equal(assignmentCreate.status, 201, `Admin can assign a course to faculty: ${JSON.stringify(assignmentCreate.data)}`);
    const assignmentId = assignmentCreate.data.data._id;
    tracked.assignments.push(assignmentId);
    const adminAssignments = await request("/assignments", { token: adminToken });
    assert.ok(adminAssignments.data.data.some((item) => item._id === assignmentId), "Admin can view all assignments");

    const duplicateAssignment = await request("/assignments", {
        token: adminToken,
        method: "POST",
        body: { facultyId: facultyA._id, courseId: course._id }
    });
    assert.equal(duplicateAssignment.status, 409, "Duplicate faculty-course assignments are prevented");
    const facultyAssignments = await request("/assignments", { token: facultyAToken });
    assert.equal(facultyAssignments.data.count, 1, "Faculty sees their own assignment");
    const facultyCourses = await request("/courses", { token: facultyAToken });
    assert.deepEqual(facultyCourses.data.data.map((item) => item._id), [course._id.toString()], "Faculty sees only assigned courses");
    const studentCourseDetails = await request(`/courses/${course._id}`, { token: studentToken });
    assert.equal(studentCourseDetails.status, 200, "Student can view active course details");
    assert.equal(studentCourseDetails.data.data.instructors[0].name, facultyA.name, "Course details include assigned instructor");

    const updatedAssignment = await request(`/assignments/${assignmentId}`, {
        token: adminToken,
        method: "PUT",
        body: { facultyId: facultyB._id, courseId: inactiveCourse._id }
    });
    assert.equal(updatedAssignment.status, 200, "Admin can update faculty assignments");
    assert.equal(updatedAssignment.data.data.faculty._id, facultyB._id.toString());
    assert.equal((await request("/assignments", { token: facultyAToken })).data.count, 0, "Updated assignment is removed from previous faculty's view");
    const facultyBCourses = await request("/courses", { token: facultyBToken });
    assert.deepEqual(facultyBCourses.data.data.map((item) => item._id), [inactiveCourse._id.toString()], "Faculty sees newly assigned courses only");

    const studentInactiveDetails = await request(`/courses/${inactiveCourse._id}`, { token: studentToken });
    assert.equal(studentInactiveDetails.status, 404, "Students cannot view inactive course details");
    const studentAssignmentAccess = await request("/assignments", { token: studentToken });
    assert.equal(studentAssignmentAccess.status, 403, "Students cannot view faculty assignments");
    const facultyAssignmentWrite = await request("/assignments", {
        token: facultyAToken,
        method: "POST",
        body: { facultyId: facultyA._id, courseId: course._id }
    });
    assert.equal(facultyAssignmentWrite.status, 403, "Faculty cannot manage assignments");

    const enrollment = await request("/enrollments", {
        token: studentToken,
        method: "POST",
        body: { courseId: course._id }
    });
    assert.equal(enrollment.status, 201, "Student can enroll in an active course");
    tracked.enrollments.push(enrollment.data.data._id);
    const duplicateEnrollment = await request("/enrollments", {
        token: studentToken,
        method: "POST",
        body: { courseId: course._id }
    });
    assert.equal(duplicateEnrollment.status, 409, "Duplicate student enrollments are prevented");
    const myEnrollments = await request("/enrollments/me", { token: studentToken });
    assert.equal(myEnrollments.data.count, 1, "Student can view their enrollment");
    assert.equal(myEnrollments.data.data[0].course._id, course._id.toString());
    assert.equal((await request("/enrollments/me", { token: adminToken })).status, 403, "Admin cannot access student-only enrollment list");
    const enrollmentInactiveCourse = await request(`/courses/${course._id}`, {
        token: adminToken,
        method: "PUT",
        body: { status: "Inactive" }
    });
    assert.equal(enrollmentInactiveCourse.status, 200);
    const enrolledInactiveCourseDetails = await request(`/courses/${course._id}`, { token: studentToken });
    assert.equal(enrolledInactiveCourseDetails.status, 200, "An enrolled student can still view course details after it is deactivated");

    const linkedCourseDelete = await request(`/courses/${course._id}`, { token: adminToken, method: "DELETE" });
    assert.equal(linkedCourseDelete.status, 409, "A course with enrollment history cannot be deleted");
    const assignmentDelete = await request(`/assignments/${assignmentId}`, { token: adminToken, method: "DELETE" });
    assert.equal(assignmentDelete.status, 200, "Admin can remove a course assignment");
    assert.equal(await CourseAssignment.exists({ _id: assignmentId }), null, "Removing an assignment deletes the selected record");

    const deletedCourse = await request(`/courses/${disposableCourse._id}`, { token: adminToken, method: "DELETE" });
    assert.equal(deletedCourse.status, 200, "Admin can delete an unlinked course");
    console.log("Course workflow integration tests passed against LMS_Test.");
} finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    if (mongoose.connection.readyState === 1) {
        const assignmentFilters = [];
        if (tracked.assignments.length) assignmentFilters.push({ _id: { $in: tracked.assignments } });
        if (tracked.faculty.length) assignmentFilters.push({ faculty: { $in: tracked.faculty } });
        if (tracked.courses.length) assignmentFilters.push({ course: { $in: tracked.courses } });
        if (assignmentFilters.length) await CourseAssignment.deleteMany({ $or: assignmentFilters });
        const enrollmentFilters = [];
        if (tracked.enrollments.length) enrollmentFilters.push({ _id: { $in: tracked.enrollments } });
        if (tracked.students.length) enrollmentFilters.push({ student: { $in: tracked.students } });
        if (tracked.courses.length) enrollmentFilters.push({ course: { $in: tracked.courses } });
        if (enrollmentFilters.length) await Enrollment.deleteMany({ $or: enrollmentFilters });
        if (tracked.courses.length) await Course.deleteMany({ _id: { $in: tracked.courses } });
        if (tracked.students.length) await Student.deleteMany({ _id: { $in: tracked.students } });
        if (tracked.faculty.length) await Faculty.deleteMany({ _id: { $in: tracked.faculty } });
        await mongoose.disconnect();
    }
}
