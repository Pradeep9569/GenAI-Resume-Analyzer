
const mongoose = require("mongoose");

// ============================================
// TECHNICAL QUESTION SCHEMA
// ============================================

const technicalQuestionSchema = new mongoose.Schema(
    {
        question: {
            type: String,
            required: [true, "Technical question is required"],
            trim: true
        },

        intention: {
            type: String,
            required: [true, "Intention is required"],
            trim: true
        },

        answer: {
            type: String,
            required: [true, "Answer is required"],
            trim: true
        }
    },
    {
        _id: false
    }
);

// ============================================
// BEHAVIORAL QUESTION SCHEMA
// ============================================

const behavioralQuestionSchema = new mongoose.Schema(
    {
        question: {
            type: String,
            required: [true, "Behavioral question is required"],
            trim: true
        },

        intention: {
            type: String,
            required: [true, "Intention is required"],
            trim: true
        },

        answer: {
            type: String,
            required: [true, "Answer is required"],
            trim: true
        }
    },
    {
        _id: false
    }
);

// ============================================
// SKILL GAP SCHEMA
// ============================================

const skillGapSchema = new mongoose.Schema(
    {
        skill: {
            type: String,
            required: [true, "Skill is required"],
            trim: true
        },

        severity: {
            type: String,
            enum: {
                values: ["low", "medium", "high"],
                message: "Severity must be low, medium, or high"
            },
            required: [true, "Severity is required"],
            lowercase: true,
            trim: true
        }
    },
    {
        _id: false
    }
);

// ============================================
// PREPARATION PLAN SCHEMA
// ============================================

const preparationPlanSchema = new mongoose.Schema(
    {
        day: {
            type: Number,
            required: [true, "Day is required"],
            min: [1, "Day must be at least 1"]
        },

        focus: {
            type: String,
            required: [true, "Focus is required"],
            trim: true
        },

        tasks: {
            type: [
                {
                    type: String,
                    trim: true
                }
            ],
            default: []
        }
    },
    {
        _id: false
    }
);

// ============================================
// MAIN INTERVIEW REPORT SCHEMA
// ============================================

const interviewReportSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Job title is required"],
            trim: true
        },

        jobDescription: {
            type: String,
            required: [true, "Job description is required"],
            trim: true
        },

        resume: {
            type: String,
            required: [true, "Resume is required"],
            trim: true
        },

        selfDescription: {
            type: String,
            required: [true, "Self description is required"],
            trim: true
        },

        matchScore: {
            type: Number,
            required: [true, "Match score is required"],
            min: [0, "Match score cannot be less than 0"],
            max: [100, "Match score cannot be greater than 100"]
        },

        technicalQuestions: {
            type: [technicalQuestionSchema],
            default: []
        },

        behavioralQuestions: {
            type: [behavioralQuestionSchema],
            default: []
        },

        skillGaps: {
            type: [skillGapSchema],
            default: []
        },

        preparationPlan: {
            type: [preparationPlanSchema],
            default: []
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            required: [true, "User ID is required"]
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

// ============================================
// INDEXES
// ============================================

interviewReportSchema.index({
    user: 1,
    createdAt: -1
});

// ============================================
// CREATE MODEL
// ============================================

const interviewReportModel = mongoose.model(
    "InterviewReport",
    interviewReportSchema
);

// ============================================
// EXPORT MODEL
// ============================================

module.exports = interviewReportModel;
