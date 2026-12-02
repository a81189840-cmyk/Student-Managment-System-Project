import { Component } from "react";
import Button from "./Button";

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, errorMessage: "" };
    }

    static getDerivedStateFromError(error) {
        return { hasError: true, errorMessage: error?.message || "An unexpected interface error occurred." };
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="grid min-h-screen place-items-center bg-slate-50 p-6">
                    <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-lg">
                        <h1 className="text-xl font-bold text-slate-900">Something went wrong</h1>
                        <p className="mt-2 text-sm text-slate-600">{this.state.errorMessage}</p>
                        <Button className="mt-6" onClick={() => window.location.reload()}>
                            Reload application
                        </Button>
                    </div>
                </div>
            );
        }
        return this.props.children;
    }
}
