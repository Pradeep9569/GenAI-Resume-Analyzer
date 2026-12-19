
import axios from "axios";

// ============================================
// AXIOS INSTANCE
// ============================================

const api = axios.create({
    baseURL:
        import.meta.env.VITE_API_URL ||
        "https://genai-resume-analyzer-tnm3.onrender.com",

    withCredentials: true,

    timeout: 120000,

    headers: {
        Accept: "application/json"
    }
});

// ============================================
// COMMON ERROR HANDLER
// ============================================

const handleApiError = (error, functionName) => {
    console.error(`${functionName} Error:`, error);

    if (error.response) {
        console.error("Status:", error.response.status);
        console.error("Backend Response:", error.response.data);
    } else if (error.request) {
        console.error("No response received from server.");
    } else {
        console.error("Request Error:", error.message);
    }

    throw error;
};

// ============================================
// GENERATE INTERVIEW REPORT
// ============================================

export const generateInterviewReport = async ({
    jobDescription,
    selfDescription,
    resumeFile
}) => {
    try {
        // Validate required fields
        if (!jobDescription?.trim()) {
            throw new Error("Job description is required.");
        }

        if (!selfDescription?.trim()) {
            throw new Error("Self description is required.");
        }

        if (!resumeFile) {
            throw new Error("Please upload your resume PDF.");
        }

        if (
            resumeFile.type !== "application/pdf" &&
            !resumeFile.name?.toLowerCase().endsWith(".pdf")
        ) {
            throw new Error("Only PDF files are allowed.");
        }

        // Create FormData
        const formData = new FormData();

        formData.append("jobDescription", jobDescription.trim());
        formData.append("selfDescription", selfDescription.trim());
        formData.append("resume", resumeFile);

        // Send API request
        const response = await api.post(
            "/api/interview/",
            formData
        );

        return response.data;

    } catch (error) {
        handleApiError(error, "Generate Report");
    }
};

// ============================================
// GET INTERVIEW REPORT BY ID
// ============================================

export const getInterviewReportById = async (interviewId) => {
    try {
        if (!interviewId) {
            throw new Error("Interview ID is required.");
        }

        const response = await api.get(
            `/api/interview/report/${interviewId}`
        );

        return response.data;

    } catch (error) {
        handleApiError(error, "Get Interview Report");
    }
};

// ============================================
// GET ALL INTERVIEW REPORTS
// ============================================

export const getAllInterviewReports = async () => {
    try {
        const response = await api.get("/api/interview/");

        return response.data;

    } catch (error) {
        handleApiError(error, "Get All Interview Reports");
    }
};

// ============================================
// GENERATE RESUME PDF
// ============================================

export const generateResumePdf = async ({ interviewReportId }) => {
    try {
        if (!interviewReportId) {
            throw new Error("Interview Report ID is required.");
        }

        const response = await api.post(
            `/api/interview/resume/pdf/${interviewReportId}`,
            null,
            {
                responseType: "blob"
            }
        );

        return response.data;

    } catch (error) {
        handleApiError(error, "Generate Resume PDF");
    }
};

export default api;
