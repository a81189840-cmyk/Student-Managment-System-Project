import { useAuth } from "../../context/authContext";
import ManagementPage from "../../components/ManagementPage";

export default function StudentList({ readOnly = false, formMode }) {
    const { user } = useAuth();
    return <ManagementPage resource="students" readOnly={readOnly || user?.role !== "admin"} formMode={formMode} />;
}