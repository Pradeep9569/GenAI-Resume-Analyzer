
const pdfParse = require("pdf-parse");
const mongoose = require("mongoose");

const {
    generateInterviewReport,
    generateResumePdf
} = require("../services/ai.service");

const interviewReportModel = require("../models/interviewReport.model");


/**
 * Generate interview report using resume, self-description and job description.
 */
async function generateInterViewReportController(req, res) {
    let parser;

    try {
        // 1. Validate uploaded resume
        if (!req.file || !req.file.buffer) {
            return res.status(400).json({
                message: "Resume PDF is required. Upload it using the field name 'resume'."
            });
        }

        // 2. Validate form fields
        const { selfDescription, jobDescription } = req.body;

        if (!selfDescription || !jobDescription) {
            return res.status(400).json({
                message: "Self description and job description are required."
            });
        }

        // 3. Extract PDF text (pdf-parse v2 API)
        parser = new pdfParse.PDFParse({
            data: new Uint8Array(req.file.buffer)
        });

        const resumeContent = await parser.getText();
        const resumeText = resumeContent.text?.trim();

        if (!resumeText) {
            return res.status(400).json({
                message: "Could not extract text from the uploaded PDF."
            });
        }

        // 4. Generate report using AI
        const aiReport = await generateInterviewReport({
            resume: resumeText,
            selfDescription,
            jobDescription
        });

        if (!aiReport || typeof aiReport !== "object") {
            throw new Error("AI service returned an invalid interview report.");
        }

        // 5. Save report in MongoDB
        const interviewReport = await interviewReportModel.create({
            ...aiReport,
            user: req.user.id,
            resume: resumeText,
            selfDescription,
            jobDescription
        });

        return res.status(201).json({
            message: "Interview report generated successfully.",
            interviewReport
        });

    } catch (error) {
        console.error("Generate Interview Report Error:", error);

        return res.status(500).json({
            message: "Failed to generate interview report."
        });

    } finally {
        if (parser) {
            try {
                await parser.destroy();
            } catch (error) {
                console.error("PDF parser cleanup error:", error.message);
            }
        }
    }
}


/**
 * Get a single interview report.
 */
async function getInterviewReportByIdController(req, res) {
    try {
        const { interviewId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(interviewId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            });
        }

        const interviewReport = await interviewReportModel.findOne({
            _id: interviewId,
            user: req.user.id
        });

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found."
            });
        }

        return res.status(200).json({
            message: "Interview report fetched successfully.",
            interviewReport
        });

    } catch (error) {
        console.error("Get Interview Report Error:", error);

        return res.status(500).json({
            message: "Failed to fetch interview report."
        });
    }
}


/**
 * Get all interview reports of the logged-in user.
 */
async function getAllInterviewReportsController(req, res) {
    try {
        const interviewReports = await interviewReportModel
            .find({ user: req.user.id })
            .sort({ createdAt: -1 })
            .select(
                "-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan"
            );

        return res.status(200).json({
            message: "Interview reports fetched successfully.",
            interviewReports
        });

    } catch (error) {
        console.error("Get All Interview Reports Error:", error);

        return res.status(500).json({
            message: "Failed to fetch interview reports."
        });
    }
}


/**
 * Generate resume PDF.
 */
async function generateResumePdfController(req, res) {
    try {
        const { interviewReportId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(interviewReportId)) {
            return res.status(400).json({
                message: "Invalid interview report ID."
            });
        }

        // Only allow the owner to access their report
        const interviewReport = await interviewReportModel.findOne({
            _id: interviewReportId,
            user: req.user.id
        });

        if (!interviewReport) {
            return res.status(404).json({
                message: "Interview report not found."
            });
        }

        const { resume, jobDescription, selfDescription } = interviewReport;

        const pdfBuffer = await generateResumePdf({
            resume,
            jobDescription,
            selfDescription
        });

        if (!pdfBuffer) {
            throw new Error("Resume PDF generation returned an empty result.");
        }

        res.set({
            "Content-Type": "application/pdf",
            "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
        });

        return res.send(pdfBuffer);

    } catch (error) {
        console.error("Generate Resume PDF Error:", error);

        return res.status(500).json({
            message: "Failed to generate resume PDF."
        });
    }
}


module.exports = {
    generateInterViewReportController,
    getInterviewReportByIdController,
    getAllInterviewReportsController,
    generateResumePdfController
};
