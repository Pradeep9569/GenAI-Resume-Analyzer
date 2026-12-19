
require("dotenv").config();

const { GoogleGenAI, Type } = require("@google/genai");
const { z } = require("zod");
const puppeteer = require("puppeteer");

// ============================================
// ENVIRONMENT CONFIGURATION
// ============================================

const API_KEY = process.env.GOOGLE_GENAI_API_KEY;

if (!API_KEY) {
    throw new Error(
        "GOOGLE_GENAI_API_KEY is missing in environment variables."
    );
}

const GEMINI_MODEL =
    process.env.GEMINI_MODEL || "gemini-2.5-flash";

const ai = new GoogleGenAI({
    apiKey: API_KEY
});

// ============================================
// INTERVIEW REPORT VALIDATION
// ============================================

const interviewReportSchema = z.object({

    title: z.string().min(1),

    matchScore: z.number().min(0).max(100),

    technicalQuestions: z.array(
        z.object({
            question: z.string().min(1),
            intention: z.string().min(1),
            answer: z.string().min(1)
        })
    ),

    behavioralQuestions: z.array(
        z.object({
            question: z.string().min(1),
            intention: z.string().min(1),
            answer: z.string().min(1)
        })
    ),

    skillGaps: z.array(
        z.object({
            skill: z.string().min(1),
            severity: z.enum(["low", "medium", "high"])
        })
    ),

    preparationPlan: z.array(
        z.object({
            day: z.number(),
            focus: z.string().min(1),
            tasks: z.array(z.string())
        })
    )

});

// ============================================
// RESUME HTML VALIDATION
// ============================================

const resumePdfSchema = z.object({
    html: z.string().min(1)
});

// ============================================
// GEMINI STRUCTURED RESPONSE SCHEMA
// ============================================

const interviewResponseSchema = {

    type: Type.OBJECT,

    properties: {

        title: {
            type: Type.STRING
        },

        matchScore: {
            type: Type.NUMBER
        },

        technicalQuestions: {
            type: Type.ARRAY,

            items: {
                type: Type.OBJECT,

                properties: {
                    question: { type: Type.STRING },
                    intention: { type: Type.STRING },
                    answer: { type: Type.STRING }
                },

                required: [
                    "question",
                    "intention",
                    "answer"
                ]
            }
        },

        behavioralQuestions: {
            type: Type.ARRAY,

            items: {
                type: Type.OBJECT,

                properties: {
                    question: { type: Type.STRING },
                    intention: { type: Type.STRING },
                    answer: { type: Type.STRING }
                },

                required: [
                    "question",
                    "intention",
                    "answer"
                ]
            }
        },

        skillGaps: {
            type: Type.ARRAY,

            items: {
                type: Type.OBJECT,

                properties: {
                    skill: { type: Type.STRING },

                    severity: {
                        type: Type.STRING,
                        enum: ["low", "medium", "high"]
                    }
                },

                required: [
                    "skill",
                    "severity"
                ]
            }
        },

        preparationPlan: {
            type: Type.ARRAY,

            items: {
                type: Type.OBJECT,

                properties: {
                    day: { type: Type.NUMBER },
                    focus: { type: Type.STRING },

                    tasks: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.STRING
                        }
                    }
                },

                required: [
                    "day",
                    "focus",
                    "tasks"
                ]
            }
        }

    },

    required: [
        "title",
        "matchScore",
        "technicalQuestions",
        "behavioralQuestions",
        "skillGaps",
        "preparationPlan"
    ]

};

// ============================================
// RESUME RESPONSE SCHEMA
// ============================================

const resumeResponseSchema = {

    type: Type.OBJECT,

    properties: {

        html: {
            type: Type.STRING
        }

    },

    required: ["html"]

};

// ============================================
// INPUT VALIDATION
// ============================================

function validateInput({
    resume,
    selfDescription,
    jobDescription
}) {

    if (
        typeof resume !== "string" ||
        !resume.trim()
    ) {
        throw new Error("Resume text is required.");
    }

    if (
        typeof selfDescription !== "string" ||
        !selfDescription.trim()
    ) {
        throw new Error("Self description is required.");
    }

    if (
        typeof jobDescription !== "string" ||
        !jobDescription.trim()
    ) {
        throw new Error("Job description is required.");
    }

}

// ============================================
// GEMINI RESPONSE PARSER
// ============================================

function parseGeminiResponse(response, schema, operation) {

    if (!response) {
        throw new Error(
            `${operation}: Gemini returned an empty response.`
        );
    }

    // @google/genai exposes response.text as a string.
    const responseText = response.text;

    if (
        typeof responseText !== "string" ||
        !responseText.trim()
    ) {

        const finishReason =
            response.candidates?.[0]?.finishReason;

        const blockReason =
            response.promptFeedback?.blockReason;

        console.error("Gemini response metadata:", {
            finishReason,
            blockReason
        });

        throw new Error(
            `${operation}: Gemini returned no text. ` +
            `Finish reason: ${finishReason || "Unknown"}; ` +
            `Block reason: ${blockReason || "None"}`
        );

    }

    let parsedData;

    try {

        let cleanedText = responseText.trim();

        // Remove Markdown JSON fences if present.
        cleanedText = cleanedText
            .replace(/^```(?:json)?\s*/i, "")
            .replace(/\s*```$/i, "");

        parsedData = JSON.parse(cleanedText);

    } catch (error) {

        console.error(
            `${operation} JSON parsing failed:`,
            error.message
        );

        console.error(
            "Gemini response preview:",
            responseText.slice(0, 1000)
        );

        throw new Error(
            `${operation}: Gemini returned invalid JSON.`
        );

    }

    const validation = schema.safeParse(parsedData);

    if (!validation.success) {

        console.error(
            `${operation} Zod validation errors:`,
            validation.error.issues
        );

        throw new Error(
            `${operation}: Gemini response validation failed.`
        );

    }

    return validation.data;

}

// ============================================
// GENERATE INTERVIEW REPORT
// ============================================

async function generateInterviewReport({
    resume,
    selfDescription,
    jobDescription
}) {

    try {

        validateInput({
            resume,
            selfDescription,
            jobDescription
        });

        console.log("================================");
        console.log("GEMINI INTERVIEW GENERATION");
        console.log("Model:", GEMINI_MODEL);
        console.log("Resume characters:", resume.length);
        console.log("================================");

        const prompt = `
You are an expert technical interviewer and career advisor.

Analyze the candidate's resume, self description and job description.

RESUME:
${resume}

SELF DESCRIPTION:
${selfDescription}

JOB DESCRIPTION:
${jobDescription}

INSTRUCTIONS:

1. Generate a suitable job title.
2. Generate a realistic match score from 0 to 100.
3. Generate 8 to 12 relevant technical interview questions.
4. Generate 5 to 8 behavioral interview questions.
5. Every question must contain:
   - question
   - intention
   - answer
6. Identify relevant missing skills.
7. Give each skill gap low, medium or high severity.
8. Generate a practical 7-day preparation plan.
9. Give clear answers suitable for a fresher.
10. Never invent qualifications, experience or achievements.
11. Use the exact required JSON structure.
12. Do not include Markdown or explanations outside JSON.
`;

        console.log("Sending request to Gemini...");

        const response = await ai.models.generateContent({

            model: GEMINI_MODEL,

            contents: prompt,

            config: {
                responseMimeType: "application/json",
                responseSchema: interviewResponseSchema
            }

        });

        console.log("Gemini response received.");

        const validatedReport = parseGeminiResponse(
            response,
            interviewReportSchema,
            "Interview Report"
        );

        console.log(
            "Interview report generated successfully."
        );

        return validatedReport;

    } catch (error) {

        console.error(
            "INTERVIEW AI SERVICE ERROR:",
            error.message
        );

        console.error(error.stack);

        throw error;

    }

}

// ============================================
// PREPARE HTML
// ============================================

function prepareSafeHtml(htmlContent) {

    if (
        typeof htmlContent !== "string" ||
        !htmlContent.trim()
    ) {
        throw new Error("Valid HTML content is required.");
    }

    const securityMeta = `
        <meta charset="UTF-8">

        <meta
            http-equiv="Content-Security-Policy"
            content="
                default-src 'none';
                script-src 'none';
                style-src 'unsafe-inline' data:;
                img-src data:;
                font-src data:;
            "
        >
    `;

    let html = htmlContent.trim();

    if (/<html[\s>]/i.test(html)) {

        if (/<head[\s>]/i.test(html)) {

            html = html.replace(
                /<head[^>]*>/i,
                (match) => `${match}${securityMeta}`
            );

        } else {

            html = html.replace(
                /<html[^>]*>/i,
                (match) =>
                    `${match}<head>${securityMeta}</head>`
            );

        }

    } else {

        html = `
            <!DOCTYPE html>

            <html>

                <head>
                    ${securityMeta}

                    <meta
                        name="viewport"
                        content="width=device-width, initial-scale=1"
                    >
                </head>

                <body>
                    ${html}
                </body>

            </html>
        `;

    }

    return html;

}

// ============================================
// GENERATE PDF USING PUPPETEER
// ============================================

async function generatePdfFromHtml(htmlContent) {

    let browser = null;

    try {

        const safeHtml = prepareSafeHtml(htmlContent);

        console.log("Launching Puppeteer...");

        browser = await puppeteer.launch({

            headless: true,

            args: [
                "--no-sandbox",
                "--disable-setuid-sandbox",
                "--disable-dev-shm-usage",
                "--disable-gpu",
                "--no-zygote"
            ]

        });

        console.log("Puppeteer launched successfully.");

        const page = await browser.newPage();

        await page.setViewport({
            width: 1200,
            height: 1600,
            deviceScaleFactor: 1
        });

        await page.setJavaScriptEnabled(false);

        page.setDefaultTimeout(60000);

        // Block external network requests.
        await page.setRequestInterception(true);

        page.on("request", (request) => {

            const url = request.url();

            if (
                url.startsWith("data:") ||
                url.startsWith("about:")
            ) {

                request.continue().catch(() => {});

            } else {

                request.abort().catch(() => {});

            }

        });

        await page.setContent(safeHtml, {
            waitUntil: "domcontentloaded",
            timeout: 60000
        });

        await page.emulateMediaType("print");

        console.log("Generating PDF...");

        const pdfData = await page.pdf({

            format: "A4",

            printBackground: true,

            preferCSSPageSize: true,

            displayHeaderFooter: false,

            margin: {
                top: "15mm",
                bottom: "15mm",
                left: "15mm",
                right: "15mm"
            }

        });

        const pdfBuffer = Buffer.from(pdfData);

        if (!pdfBuffer.length) {
            throw new Error("Generated PDF is empty.");
        }

        if (
            pdfBuffer.subarray(0, 5).toString("ascii") !== "%PDF-"
        ) {
            throw new Error("Generated file is not a valid PDF.");
        }

        console.log(
            "PDF generated successfully:",
            pdfBuffer.length,
            "bytes"
        );

        return pdfBuffer;

    } catch (error) {

        console.error(
            "PUPPETEER PDF GENERATION ERROR:",
            error.message
        );

        console.error(error.stack);

        throw error;

    } finally {

        if (browser) {

            try {

                await browser.close();

                console.log("Puppeteer browser closed.");

            } catch (closeError) {

                console.error(
                    "Puppeteer close error:",
                    closeError.message
                );

            }

        }

    }

}

// ============================================
// GENERATE RESUME PDF
// ============================================

async function generateResumePdf({
    resume,
    selfDescription,
    jobDescription
}) {

    try {

        validateInput({
            resume,
            selfDescription,
            jobDescription
        });

        console.log("================================");
        console.log("AI RESUME PDF GENERATION");
        console.log("================================");

        const prompt = `
You are an expert resume writer and ATS specialist.

Create a professional, ATS-friendly resume.

ORIGINAL RESUME:
${resume}

SELF DESCRIPTION:
${selfDescription}

JOB DESCRIPTION:
${jobDescription}

REQUIREMENTS:

1. Tailor the resume to the job description.
2. Highlight relevant technical skills.
3. Do not invent experience or achievements.
4. Do not invent contact details.
5. Keep the resume concise.
6. Use professional HTML and inline CSS.
7. Use simple headings and readable typography.
8. Avoid complex tables, icons and graphics.
9. Include available sections:
   - Contact Information
   - Professional Summary
   - Technical Skills
   - Projects
   - Education
   - Certifications
10. Return only valid HTML inside the required JSON field.
`;

        console.log("Requesting resume HTML from Gemini...");

        const response = await ai.models.generateContent({

            model: GEMINI_MODEL,

            contents: prompt,

            config: {
                responseMimeType: "application/json",
                responseSchema: resumeResponseSchema
            }

        });

        const validatedResume = parseGeminiResponse(
            response,
            resumePdfSchema,
            "Resume PDF"
        );

        console.log("Resume HTML generated.");

        const pdfBuffer = await generatePdfFromHtml(
            validatedResume.html
        );

        console.log("Resume PDF completed.");

        return pdfBuffer;

    } catch (error) {

        console.error(
            "RESUME PDF SERVICE ERROR:",
            error.message
        );

        console.error(error.stack);

        throw error;

    }

}

// ============================================
// EXPORT
// ============================================

module.exports = {
    generateInterviewReport,
    generateResumePdf
};
