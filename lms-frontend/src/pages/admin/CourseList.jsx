import ManagementPage from "../../components/ManagementPage";

export default function CourseList({ formMode }) {
    return <ManagementPage resource="courses" formMode={formMode} />;
}