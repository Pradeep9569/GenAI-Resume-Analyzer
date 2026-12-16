
import {
    createContext,
    useEffect,
    useState,
    useCallback
} from "react";

import { getMe } from "./services/auth.api.js";

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {

    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Fetch logged-in user
    const fetchUser = useCallback(async () => {
        setLoading(true);

        try {
            const response = await getMe();

            setUser(
                response.user ||
                response.data?.user ||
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

    // Check authentication when app loads
    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                loading,
                setLoading,
                fetchUser
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};
