import AlertBanner from "./AlertBanner";
import Button from "./Button";
import Modal from "./Modal";

export default function ConfirmModal({
    title,
    message,
    confirmLabel = "Confirm",
    confirmVariant = "danger",
    loading = false,
    error = "",
    onCancel,
    onConfirm
}) {
    return (
        <Modal title={title} onClose={onCancel} size="max-w-md">
            <div className="space-y-4">
                <p className="text-sm leading-6 text-slate-600">{message}</p>
                <AlertBanner message={error} />
                <div className="flex justify-end gap-3 pt-2">
                    <Button variant="secondary" onClick={onCancel} disabled={loading}>
                        Cancel
                    </Button>
                    <Button variant={confirmVariant} loading={loading} onClick={onConfirm}>
                        {confirmLabel}
                    </Button>
                </div>
            </div>
        </Modal>
    );
}
