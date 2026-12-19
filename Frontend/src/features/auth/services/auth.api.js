
import axios from "axios";

// ============================================
// AXIOS CONFIGURATION
// ============================================

const api = axios.create({
    baseURL: "https://genai-resume-analyzer-tnm3.onrender.com",
    withCredentials: true,
    headers: {
        "Content-Type": "application/json"
    },
    timeout: 30000
});

// ============================================
// REGISTER API
// ============================================

export async function register({ username, email, password }) {
    try {
        const response = await api.post("/api/auth/register", {
            username,
            email,
            password
        });

        return response.data;

    } catch (err) {
        console.error(
            "Register error:",
            err.response?.data || err.message
        );

        throw err;
    }
}

// ============================================
// LOGIN API
// ============================================

export async function login({ email, password }) {
    try {
        const response = await api.post("/api/auth/login", {
            email,
            password
        });

        return response.data;

    } catch (err) {
        console.error(
            "Login error:",
            err.response?.data || err.message
        );

        throw err;
    }
}

// ============================================
// LOGOUT API
// ============================================

export async function logout() {
    try {
        const response = await api.get("/api/auth/logout");

        console.log("Logout successful:", response.data);

        return response.data;

    } catch (err) {
        console.error(
            "Logout error:",
            err.response?.data || err.message
        );

        throw err;
    }
}

// ============================================
// GET CURRENT USER API
// ============================================

export async function getMe() {
    try {
        const response = await api.get("/api/auth/get-me");

        return response.data;

    } catch (err) {
        console.error(
            "Get Me error:",
            err.response?.data || err.message
        );

        throw err;
    }
}

// ============================================
// DEFAULT EXPORT
// ============================================

export default api;
