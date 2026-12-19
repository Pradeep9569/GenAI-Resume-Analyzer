
import {
    createContext,
    useEffect,
    useState,
    useCallback
} from "react";

import {
    getMe,
    logout as logoutApi
} from "./services/auth.api.js";

// ============================================
// AUTH CONTEXT
// ============================================

export const AuthContext = createContext(null);

// ============================================
// AUTH PROVIDER
// ============================================

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // ============================================
    // FETCH LOGGED-IN USER
    // ============================================

    const fetchUser = useCallback(async () => {

        setLoading(true);

        try {
            const response = await getMe();

            setUser(
                response?.user ||
                response?.data?.user ||
                null
            );

        } catch (error) {

            console.error(
                "Fetch User Error:",
                error.response?.data || error.message
            );

            setUser(null);

        } finally {
            setLoading(false);
        }

    }, []);

    // ============================================
    // LOGOUT FUNCTIONALITY
    // ============================================

    const handleLogout = useCallback(async () => {

        try {

            // Call backend logout API
            await logoutApi();

            // Clear logged-in user from context
            setUser(null);

            return true;

        } catch (error) {

            console.error(
                "Logout Error:",
                error.response?.data || error.message
            );

            throw error;
        }

    }, []);

    // ============================================
    // CHECK AUTHENTICATION ON APP LOAD
    // ============================================

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    // ============================================
    // CONTEXT VALUE
    // ============================================

    const value = {
        user,
        setUser,

        loading,
        setLoading,

        fetchUser,

        handleLogout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};
