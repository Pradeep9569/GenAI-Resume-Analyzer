
import {
    getAllInterviewReports,
    generateInterviewReport,
    getInterviewReportById,
    generateResumePdf
} from "../services/interview.api.js";

import {
    useContext,
    useEffect,
    useCallback
} from "react";

import { InterviewContext } from "../interview.context";
import { useParams } from "react-router";

// ============================================
// CUSTOM INTERVIEW HOOK
// ============================================

export const useInterview = () => {

    const context = useContext(InterviewContext);
    const { interviewId } = useParams();

    if (!context) {
        throw new Error(
            "useInterview must be used within an InterviewProvider"
        );
    }

    const {
        loading,
        setLoading,
        report,
        setReport,
        reports,
        setReports
    } = context;

    // ========================================
    // GENERATE INTERVIEW REPORT
    // ========================================

    const generateReport = useCallback(async ({
        jobDescription,
        selfDescription,
        resumeFile
    }) => {

        setLoading(true);

        try {

            const response = await generateInterviewReport({
                jobDescription,
                selfDescription,
                resumeFile
            });

            if (!response?.interviewReport) {
                throw new Error(
                    response?.message ||
                    "Interview report was not generated."
                );
            }

            setReport(response.interviewReport);

            return response.interviewReport;

        } catch (error) {

            console.error(
                "Generate Report Error:",
                error
            );

            throw error;

        } finally {

            setLoading(false);

        }

    }, [setLoading, setReport]);

    // ========================================
    // GET SINGLE INTERVIEW REPORT
    // ========================================

    const getReportById = useCallback(async (id) => {

        if (!id) {
            throw new Error("Interview ID is required.");
        }

        setLoading(true);

        try {

            const response = await getInterviewReportById(id);

            if (!response?.interviewReport) {
                throw new Error(
                    response?.message ||
                    "Interview report not found."
                );
            }

            setReport(response.interviewReport);

            return response.interviewReport;

        } catch (error) {

            console.error(
                "Get Report By ID Error:",
                error
            );

            throw error;

        } finally {

            setLoading(false);

        }

    }, [setLoading, setReport]);

    // ========================================
    // GET ALL INTERVIEW REPORTS
    // ========================================

    const getReports = useCallback(async () => {

        setLoading(true);

        try {

            const response = await getAllInterviewReports();

            const interviewReports =
                response?.interviewReports || [];

            setReports(interviewReports);

            return interviewReports;

        } catch (error) {

            console.error(
                "Get All Reports Error:",
                error
            );

            throw error;

        } finally {

            setLoading(false);

        }

    }, [setLoading, setReports]);

    // ========================================
    // GENERATE AND DOWNLOAD RESUME PDF
    // ========================================

    const getResumePdf = useCallback(async (interviewReportId) => {

        if (!interviewReportId) {
            throw new Error("Interview Report ID is required.");
        }

        setLoading(true);

        let pdfUrl = null;

        try {

            const response = await generateResumePdf({
                interviewReportId
            });

            if (!(response instanceof Blob) || response.size === 0) {
                throw new Error("Generated PDF is empty or invalid.");
            }

            // Check whether backend returned an error as a Blob
            if (response.type.includes("application/json")) {
                const errorText = await response.text();
                const errorData = JSON.parse(errorText);

                throw new Error(
                    errorData.message || "PDF generation failed."
                );
            }

            const pdfBlob = new Blob(
                [response],
                { type: "application/pdf" }
            );

            pdfUrl = window.URL.createObjectURL(pdfBlob);

            const link = document.createElement("a");

            link.href = pdfUrl;
            link.download = `resume_${interviewReportId}.pdf`;

            document.body.appendChild(link);
            link.click();

            document.body.removeChild(link);

            return true;

        } catch (error) {

            console.error(
                "Generate Resume PDF Error:",
                error
            );

            throw error;

        } finally {

            if (pdfUrl) {
                window.URL.revokeObjectURL(pdfUrl);
            }

            setLoading(false);

        }

    }, [setLoading]);

    // ========================================
    // AUTOMATICALLY FETCH REPORTS
    // ========================================

    useEffect(() => {

        let isMounted = true;

        const fetchData = async () => {

            try {

                if (interviewId) {

                    await getReportById(interviewId);

                } else {

                    await getReports();

                }

            } catch (error) {

                if (isMounted) {
                    console.error(
                        "Interview Fetch Error:",
                        error
                    );
                }

            }

        };

        fetchData();

        return () => {
            isMounted = false;
        };

    }, [interviewId, getReportById, getReports]);

    // ========================================
    // RETURN VALUES
    // ========================================

    return {
        loading,
        report,
        reports,

        generateReport,
        getReportById,
        getReports,
        getResumePdf
    };
};
