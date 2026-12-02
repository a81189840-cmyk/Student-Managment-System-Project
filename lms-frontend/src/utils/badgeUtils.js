export function statusBadgeTone(status) {
    if (status === "Active") return "emerald";
    if (status === "Graduated") return "indigo";
    if (status === "Inactive") return "amber";
    return "slate";
}
