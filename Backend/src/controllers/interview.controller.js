
const mongoose = require("mongoose");
const pdfParse = require("pdf-parse");

const {
    generateInterviewReport,
    generateResumePdf
} = require("../services/ai.service");

const interviewReportModel = require("../models/interviewReport.model");

// ============================================
// COMMON HELPERS
// ============================================

const getAuthenticatedUserId = (req) => {
    return req.user?._id || req.user?.id || null;
};

const sendError = (res, status, message, error = null) => {
    console.error(`[API ERROR ${status}]`, message);

    if (error) {
        console.error("Original error:", error.message);
        console.error("Stack:", error.stack);
    }

    return res.status(status).json({
        success: false,
        message,
        ...(error ? {
            error: error.message
        } : {})
    });
};

const isValidId = (id) => {
    return mongoose.Types.ObjectId.isValid(id);
};

const isValidPdfBuffer = (buffer) => {
    return Buffer.isBuffer(buffer) &&
        buffer.length > 0 &&
        buffer.subarray(0, 5).toString() === "%PDF-";
};

// ============================================
// GENERATE INTERVIEW REPORT
// ============================================

async function generateInterViewReportController(req, res) {

    let parser = null;

    try {

        console.log("========== GENERATE REPORT STARTED ==========");

        const userId = getAuthenticatedUserId(req);

        if (!userId) {
            return sendError(
                res,
                401,
                "User authentication required."
            );
        }

        console.log("Authenticated user:", userId);

        // Validate uploaded PDF
        if (!req.file || !isValidPdfBuffer(req.file.buffer)) {
            return sendError(
                res,
                400,
                "A valid resume PDF is required."
            );
        }

        if (
            req.file.mimetype !== "application/pdf" &&
            !req.file.originalname?.toLowerCase().endsWith(".pdf")
        ) {
            return sendError(
                res,
                400,
                "Only PDF files are allowed."
            );
        }

        const { selfDescription, jobDescription } = req.body;

        if (
            typeof selfDescription !== "string" ||
            !selfDescription.trim() ||
            typeof jobDescription !== "string" ||
            !jobDescription.trim()
        ) {
            return sendError(
                res,
                400,
                "Self description and job description are required."
            );
        }

        console.log("Resume:", req.file.originalname);
        console.log("Resume size:", req.file.size);

        // ====================================
        // PDF TEXT EXTRACTION
        // ====================================

        console.log("Starting PDF text extraction...");

        parser = new pdfParse.PDFParse({
            data: new Uint8Array(req.file.buffer)
        });

        const extractedData = await parser.getText();

        const resumeText = extractedData?.text?.trim();

        if (!resumeText) {
            return sendError(
                res,
                400,
                "Unable to extract text from resume PDF."
            );
        }

        console.log(
            "Resume extracted successfully. Characters:",
            resumeText.length
        );

        // ====================================
        // GEMINI AI REPORT GENERATION
        // ====================================

        console.log("Calling AI service...");

        const aiReport = await generateInterviewReport({
            resume: resumeText,
            selfDescription: selfDescription.trim(),
            jobDescription: jobDescription.trim()
        });

        if (
            !aiReport ||
            typeof aiReport !== "object" ||
            Array.isArray(aiReport)
        ) {
            throw new Error("AI service returned invalid report data.");
        }

        console.log("AI report generated successfully.");

        // ====================================
        // SAVE TO MONGODB
        // ====================================

        console.log("Saving interview report to MongoDB...");

        const interviewReport = await interviewReportModel.create({
            ...aiReport,
            user: userId,
            resume: resumeText,
            selfDescription: selfDescription.trim(),
            jobDescription: jobDescription.trim()
        });

        console.log(
            "Report saved successfully:",
            interviewReport._id
        );

        return res.status(201).json({
            success: true,
            message: "Interview report generated successfully.",
            interviewReport
        });

    } catch (error) {

        console.error("========== GENERATE REPORT ERROR ==========");
        console.error(error.name);
        console.error(error.message);
        console.error(error.stack);
        console.error("===========================================");

        return sendError(
            res,
            500,
            "Failed to generate interview report.",
            error
        );

    } finally {

        if (parser) {
            try {
                await parser.destroy();
            } catch (cleanupError) {
                console.error(
                    "PDF parser cleanup error:",
                    cleanupError.message
                );
            }
        }

    }
}

// ============================================
// GET INTERVIEW REPORT BY ID
// ============================================

async function getInterviewReportByIdController(req, res) {

    try {

        const userId = getAuthenticatedUserId(req);

        if (!userId) {
            return sendError(
                res,
                401,
                "User authentication required."
            );
        }

        const { interviewId } = req.params;

        if (!isValidId(interviewId)) {
            return sendError(
                res,
                400,
                "Invalid interview report ID."
            );
        }

        const interviewReport = await interviewReportModel.findOne({
            _id: interviewId,
            user: userId
        });

        if (!interviewReport) {
            return sendError(
                res,
                404,
                "Interview report not found."
            );
        }

        return res.status(200).json({
            success: true,
            message: "Interview report fetched successfully.",
            interviewReport
        });

    } catch (error) {

        return sendError(
            res,
            500,
            "Failed to fetch interview report.",
            error
        );

    }
}

// ============================================
// GET ALL INTERVIEW REPORTS
// ============================================

async function getAllInterviewReportsController(req, res) {

    try {

        const userId = getAuthenticatedUserId(req);

        if (!userId) {
            return sendError(
                res,
                401,
                "User authentication required."
            );
        }

        const interviewReports = await interviewReportModel
            .find({ user: userId })
            .sort({ createdAt: -1 })
            .select(
                "-resume -selfDescription -jobDescription -__v"
            );

        return res.status(200).json({
            success: true,
            message: "Interview reports fetched successfully.",
            count: interviewReports.length,
            interviewReports
        });

    } catch (error) {

        return sendError(
            res,
            500,
            "Failed to fetch interview reports.",
            error
        );

    }
}

// ============================================
// GENERATE RESUME PDF
// ============================================

async function generateResumePdfController(req, res) {

    try {

        console.log("========== RESUME PDF STARTED ==========");

        const userId = getAuthenticatedUserId(req);

        if (!userId) {
            return sendError(
                res,
                401,
                "User authentication required."
            );
        }

        const { interviewReportId } = req.params;

        if (!isValidId(interviewReportId)) {
            return sendError(
                res,
                400,
                "Invalid interview report ID."
            );
        }

        const interviewReport = await interviewReportModel.findOne({
            _id: interviewReportId,
            user: userId
        });

        if (!interviewReport) {
            return sendError(
                res,
                404,
                "Interview report not found."
            );
        }

        const resume = interviewReport.resume;
        const selfDescription = interviewReport.selfDescription;
        const jobDescription = interviewReport.jobDescription;

        if (
            !resume?.trim() ||
            !selfDescription?.trim() ||
            !jobDescription?.trim()
        ) {
            return sendError(
                res,
                422,
                "Resume information is missing. Generate a new report."
            );
        }

        console.log("Calling resume PDF service...");

        const generatedPdf = await generateResumePdf({
            resume: resume.trim(),
            selfDescription: selfDescription.trim(),
            jobDescription: jobDescription.trim()
        });

        if (
            !generatedPdf ||
            (!(Buffer.isBuffer(generatedPdf)) &&
            !(generatedPdf instanceof Uint8Array)) ||
            generatedPdf.length === 0
        ) {
            throw new Error("Invalid PDF returned by AI service.");
        }

        const pdfBuffer = Buffer.from(generatedPdf);

        if (pdfBuffer.subarray(0, 5).toString() !== "%PDF-") {
            throw new Error("Generated document is not a valid PDF.");
        }

        const fileName = `resume_${interviewReportId}.pdf`;

        res.set({
            "Content-Type": "application/pdf",
            "Content-Length": String(pdfBuffer.length),
            "Content-Disposition": `attachment; filename="${fileName}"`,
            "Cache-Control": "no-store"
        });

        return res.status(200).send(pdfBuffer);

    } catch (error) {

        console.error("========== RESUME PDF ERROR ==========");
        console.error(error.message);
        console.error(error.stack);

        if (res.headersSent) {
            return res.end();
        }

        return sendError(
            res,
            500,
            "Failed to generate resume PDF.",
            error
        );

    }
}

// ============================================
// EXPORT CONTROLLERS
// ============================================

module.exports = {
    generateInterViewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    generateResumePdfController
};
