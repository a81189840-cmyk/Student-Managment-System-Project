import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./authContext";

import {
    loginUser,
    getCurrentUser
} from "../api/authApi";

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [authError, setAuthError] = useState("");

    useEffect(() => {
        const checkAuth = async () => {
            const token = localStorage.getItem("token");
            if (!token) {
                setLoading(false);
                return;
            }
            try {
                const response = await getCurrentUser();
                setUser(response.user || response.data || response);
            } catch (error) {
                if (error.response?.status === 401) {
                    localStorage.removeItem("token");
                } else {
                    setAuthError(error.response?.data?.message || "Unable to verify your saved session. Check the server connection and sign in again.");
                }
                setUser(null);
            } finally {
                setLoading(false);
            }
        };

        checkAuth();
        const clearUser = () => setUser(null);
        window.addEventListener("auth:unauthorized", clearUser);
        return () => window.removeEventListener("auth:unauthorized", clearUser);
    }, []);

    const login = async (email, password) => {
        const response = await loginUser({
            email,
            password
        });
        const token = response.token;
        if (!token) {
            throw new Error("Login response does not contain a token");
        }
        localStorage.setItem("token", token);
        setAuthError("");
        const loggedInUser = response.user || response.data?.user;
        if (loggedInUser) {
            setUser(loggedInUser);
        } else {
            const currentResponse = await getCurrentUser();
            setUser(currentResponse.user || currentResponse.data || currentResponse);
        }
        return response;
    };

    const logout = useCallback(() => {
        localStorage.removeItem("token");
        setUser(null);
    }, []);

    const value = {
        user,
        loading,
        authError,
        login,
        logout,
        updateUser: setUser,
        isAuthenticated: Boolean(user)
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};