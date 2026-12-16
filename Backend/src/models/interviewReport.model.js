
const mongoose = require("mongoose");


// ============================================
// TECHNICAL QUESTION SCHEMA
// ============================================

const technicalQuestionSchema = new mongoose.Schema({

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

}, {
    _id: false
});


// ============================================
// BEHAVIORAL QUESTION SCHEMA
// ============================================

const behavioralQuestionSchema = new mongoose.Schema({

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

}, {
    _id: false
});


// ============================================
// SKILL GAP SCHEMA
// ============================================

const skillGapSchema = new mongoose.Schema({

    skill: {
        type: String,
        required: [true, "Skill is required"],
        trim: true
    },

    severity: {
        type: String,
        enum: ["low", "medium", "high"],
        required: [true, "Severity is required"]
    }

}, {
    _id: false
});


// ============================================
// PREPARATION PLAN SCHEMA
// ============================================

const preparationPlanSchema = new mongoose.Schema({

    day: {
        type: Number,
        required: [true, "Day is required"],
        min: 1
    },

    focus: {
        type: String,
        required: [true, "Focus is required"],
        trim: true
    },

    tasks: {
        type: [{
            type: String,
            trim: true
        }],
        required: true
    }

}, {
    _id: false
});


// ============================================
// INTERVIEW REPORT MAIN SCHEMA
// ============================================

const interviewReportSchema = new mongoose.Schema({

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
        required: [true, "Resume is required"]
    },

    selfDescription: {
        type: String,
        required: [true, "Self description is required"],
        trim: true
    },

    matchScore: {
        type: Number,
        min: 0,
        max: 100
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

}, {
    timestamps: true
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
