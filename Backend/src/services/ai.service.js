
const dotenv = require("dotenv");
dotenv.config();

const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");
const { zodToJsonSchema } = require("zod-to-json-schema");
const puppeteer = require("puppeteer");

// Check API key
if (!process.env.GOOGLE_GENAI_API_KEY) {
    throw new Error("GOOGLE_GENAI_API_KEY is missing in environment variables.");
}

// Initialize Gemini
const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
});


// ============================================
// INTERVIEW REPORT ZOD SCHEMA
// ============================================

const interviewReportSchema = z.object({

    title: z.string().describe(
        "The title of the job for which the interview report is generated"
    ),

    matchScore: z.number().min(0).max(100).describe(
        "A score between 0 and 100 indicating how well the candidate's profile matches the job description"
    ),

    technicalQuestions: z.array(
        z.object({
            question: z.string().describe(
                "The technical question that can be asked in the interview"
            ),

            intention: z.string().describe(
                "The intention of interviewer behind asking this question"
            ),

            answer: z.string().describe(
                "How to answer this question and what points to cover"
            )
        })
    ),

    behavioralQuestions: z.array(
        z.object({
            question: z.string().describe(
                "The behavioral question that can be asked in the interview"
            ),

            intention: z.string().describe(
                "The intention of interviewer behind asking this question"
            ),

            answer: z.string().describe(
                "How to answer this question and what points to cover"
            )
        })
    ),

    skillGaps: z.array(
        z.object({
            skill: z.string().describe(
                "The skill which the candidate is lacking"
            ),

            severity: z.enum(["low", "medium", "high"]).describe(
                "The severity of this skill gap"
            )
        })
    ),

    preparationPlan: z.array(
        z.object({
            day: z.number().describe(
                "The day number in the preparation plan, starting from 1"
            ),

            focus: z.string().describe(
                "The main focus of this day in the preparation plan"
            ),

            tasks: z.array(z.string()).describe(
                "List of tasks to be done on this day"
            )
        })
    )

});


// ============================================
// GENERATE INTERVIEW REPORT
// ============================================

async function generateInterviewReport({
    resume,
    selfDescription,
    jobDescription
}) {

    try {

        if (!resume || !selfDescription || !jobDescription) {
            throw new Error(
                "Resume, self description and job description are required."
            );
        }

        const prompt = `
You are an expert technical interviewer and career advisor.

Generate a detailed interview preparation report for the candidate.

CANDIDATE RESUME:
${resume}

CANDIDATE SELF DESCRIPTION:
${selfDescription}

JOB DESCRIPTION:
${jobDescription}

INSTRUCTIONS:

1. Generate a suitable job title based on the job description.
2. Give a realistic match score between 0 and 100.
3. Generate relevant technical interview questions.
4. Generate behavioral interview questions.
5. Every question must contain:
   - question
   - intention
   - answer
6. Identify missing skills and assign severity:
   low, medium or high.
7. Generate a practical day-wise interview preparation plan.
8. Make answers detailed, clear and useful for a fresher.
9. Do not invent experience or qualifications that are not present in the resume.
10. Return all required fields in the specified JSON structure.
`;

        const response = await ai.models.generateContent({

            model: "gemini-3-flash-preview",

            contents: prompt,

            config: {
                responseMimeType: "application/json",

                responseSchema: zodToJsonSchema(
                    interviewReportSchema
                )
            }

        });

        // Check Gemini response
        if (!response || !response.text) {
            throw new Error("Gemini returned an empty response.");
        }

        // Parse Gemini JSON response
        let parsedResponse;

        try {
            parsedResponse = JSON.parse(response.text);
        } catch (error) {
            console.error("Gemini JSON Parsing Error:", error.message);
            throw new Error("Gemini returned invalid JSON.");
        }

        // Validate AI response
        const validatedReport = interviewReportSchema.parse(
            parsedResponse
        );

        return validatedReport;

    } catch (error) {

        console.error(
            "Generate Interview Report Error:",
            error
        );

        throw error;
    }
}


// ============================================
// GENERATE PDF FROM HTML
// ============================================

async function generatePdfFromHtml(htmlContent) {

    let browser;

    try {

        if (!htmlContent) {
            throw new Error("HTML content is required to generate PDF.");
        }

        browser = await puppeteer.launch({
            headless: true,
            args: ["--no-sandbox", "--disable-setuid-sandbox"]
        });

        const page = await browser.newPage();

        await page.setContent(htmlContent, {
            waitUntil: "networkidle0",
            timeout: 60000
        });

        const pdfBuffer = await page.pdf({

            format: "A4",

            printBackground: true,

            margin: {
                top: "20mm",
                bottom: "20mm",
                left: "15mm",
                right: "15mm"
            }

        });

        return pdfBuffer;

    } catch (error) {

        console.error("Generate PDF Error:", error);

        throw error;

    } finally {

        if (browser) {
            await browser.close();
        }
    }
}


// ============================================
// RESUME PDF ZOD SCHEMA
// ============================================

const resumePdfSchema = z.object({

    html: z.string().describe(
        "Complete HTML content of the professionally formatted ATS-friendly resume"
    )

});


// ============================================
// GENERATE RESUME PDF
// ============================================

async function generateResumePdf({
    resume,
    selfDescription,
    jobDescription
}) {

    try {

        if (!resume || !selfDescription || !jobDescription) {
            throw new Error(
                "Resume, self description and job description are required."
            );
        }

        const prompt = `
You are an expert professional resume writer.

Generate a professional ATS-friendly resume using the candidate details.

ORIGINAL RESUME:
${resume}

SELF DESCRIPTION:
${selfDescription}

JOB DESCRIPTION:
${jobDescription}

REQUIREMENTS:

1. Tailor the resume according to the job description.
2. Highlight relevant technical skills and strengths.
3. Do not invent work experience, projects, education or achievements.
4. Keep the resume concise, ideally 1-2 pages.
5. Use a clean professional design.
6. Use proper HTML structure.
7. Use inline CSS for styling.
8. Make the resume ATS-friendly.
9. Do not include unnecessary graphics, icons or tables.
10. Return complete HTML inside the "html" field.
`;

        const response = await ai.models.generateContent({

            model: "gemini-3-flash-preview",

            contents: prompt,

            config: {
                responseMimeType: "application/json",

                responseSchema: zodToJsonSchema(
                    resumePdfSchema
                )
            }

        });

        // Validate Gemini response
        if (!response || !response.text) {
            throw new Error("Gemini returned an empty resume response.");
        }

        let jsonContent;

        try {
            jsonContent = JSON.parse(response.text);
        } catch (error) {
            console.error("Resume JSON Parsing Error:", error.message);
            throw new Error("Gemini returned invalid resume JSON.");
        }

        // Validate HTML field
        const validatedResume = resumePdfSchema.parse(jsonContent);

        // Generate PDF
        const pdfBuffer = await generatePdfFromHtml(
            validatedResume.html
        );

        return pdfBuffer;

    } catch (error) {

        console.error("Generate Resume PDF Error:", error);

        throw error;
    }
}


// ============================================
// EXPORT FUNCTIONS
// ============================================

module.exports = {
    generateInterviewReport,
    generateResumePdf
};
