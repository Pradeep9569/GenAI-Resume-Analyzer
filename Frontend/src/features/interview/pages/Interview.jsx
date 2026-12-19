
import React, { useState } from "react";
import "../style/interview.scss";

import { useInterview } from "../hooks/useInterview.js";
import { useAuth } from "../../auth/hooks/useAuth.js";
import { useNavigate, useParams } from "react-router";

// ============================================
// NAVIGATION ITEMS
// ============================================

const NAV_ITEMS = [
    {
        id: "technical",
        label: "Technical Questions",
        icon: (
            <svg width="16" height="16" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <polyline points="16 18 22 12 16 6" />
                <polyline points="8 6 2 12 8 18" />
            </svg>
        )
    },
    {
        id: "behavioral",
        label: "Behavioral Questions",
        icon: (
            <svg width="16" height="16" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
            </svg>
        )
    },
    {
        id: "roadmap",
        label: "Road Map",
        icon: (
            <svg width="16" height="16" viewBox="0 0 24 24"
                fill="none" stroke="currentColor" strokeWidth="2"
                strokeLinecap="round" strokeLinejoin="round">
                <polygon points="3 11 22 2 13 21 11 13 3 11" />
            </svg>
        )
    }
];

// ============================================
// ERROR MESSAGE HELPER
// ============================================

const getErrorMessage = async (error) => {
    const data = error?.response?.data;

    if (data instanceof Blob) {
        const errorText = await data.text();

        try {
            const errorData = JSON.parse(errorText);

            return (
                errorData.message ||
                errorData.error ||
                "Server failed to generate PDF."
            );
        } catch {
            return errorText || "Server failed to generate PDF.";
        }
    }

    return (
        data?.message ||
        data?.error ||
        error?.message ||
        "Something went wrong. Please try again."
    );
};

// ============================================
// QUESTION CARD
// ============================================

const QuestionCard = ({ item, index }) => {
    const [open, setOpen] = useState(false);

    return (
        <article className="q-card">

            <button
                type="button"
                className="q-card__header"
                onClick={() => setOpen(prev => !prev)}
                aria-expanded={open}
            >
                <span className="q-card__index">
                    Q{index + 1}
                </span>

                <span className="q-card__question">
                    {item.question || "Question not available"}
                </span>

                <span className={`q-card__chevron ${
                    open ? "q-card__chevron--open" : ""
                }`}>
                    <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <polyline points="6 9 12 15 18 9" />
                    </svg>
                </span>
            </button>

            {open && (
                <div className="q-card__body">

                    <div className="q-card__section">
                        <span className="q-card__tag q-card__tag--intention">
                            Intention
                        </span>

                        <p>
                            {item.intention || "No intention available."}
                        </p>
                    </div>

                    <div className="q-card__section">
                        <span className="q-card__tag q-card__tag--answer">
                            Model Answer
                        </span>

                        <p>
                            {item.answer || "No answer available."}
                        </p>
                    </div>

                </div>
            )}

        </article>
    );
};

// ============================================
// ROADMAP DAY
// ============================================

const RoadMapDay = ({ day }) => (
    <div className="roadmap-day">

        <div className="roadmap-day__header">
            <span className="roadmap-day__badge">
                Day {day.day}
            </span>

            <h3 className="roadmap-day__focus">
                {day.focus || "Preparation"}
            </h3>
        </div>

        <ul className="roadmap-day__tasks">
            {(Array.isArray(day.tasks) ? day.tasks : []).map(
                (task, index) => (
                    <li key={index}>
                        <span className="roadmap-day__bullet" />
                        {task}
                    </li>
                )
            )}
        </ul>

    </div>
);

// ============================================
// MAIN INTERVIEW COMPONENT
// ============================================

const Interview = () => {

    const navigate = useNavigate();
    const { interviewId } = useParams();

    // Get logout function from AuthContext
    const { handleLogout: logout } = useAuth();

    const [activeNav, setActiveNav] = useState("technical");

    const [pdfError, setPdfError] = useState("");
    const [pdfLoading, setPdfLoading] = useState(false);

    const [logoutLoading, setLogoutLoading] = useState(false);
    const [logoutError, setLogoutError] = useState("");

    const {
        report,
        loading,
        getResumePdf
    } = useInterview();

    // ========================================
    // DOWNLOAD PDF
    // ========================================

    const handleDownloadPdf = async () => {

        if (!interviewId) {
            setPdfError("Interview report ID not found.");
            return;
        }

        try {
            setPdfError("");
            setPdfLoading(true);

            const pdfBlob = await getResumePdf(interviewId);

            if (!(pdfBlob instanceof Blob)) {
                throw new Error(
                    "Invalid PDF response received from server."
                );
            }

            if (pdfBlob.size === 0) {
                throw new Error("Generated PDF file is empty.");
            }

            const pdfUrl = window.URL.createObjectURL(pdfBlob);

            const link = document.createElement("a");

            link.href = pdfUrl;
            link.download = "AI-Resume-Analyzer-Resume.pdf";

            document.body.appendChild(link);
            link.click();
            link.remove();

            // Cleanup after browser starts downloading.
            window.setTimeout(() => {
                window.URL.revokeObjectURL(pdfUrl);
            }, 1000);

        } catch (error) {

            console.error("PDF Download Error:", error);

            const message = await getErrorMessage(error);

            setPdfError(message);

        } finally {
            setPdfLoading(false);
        }
    };

    // ========================================
    // LOGOUT
    // ========================================

    const handleLogout = async () => {

        if (logoutLoading) return;

        if (typeof logout !== "function") {
            setLogoutError(
                "Logout function is not connected to AuthContext."
            );
            return;
        }

        try {

            setLogoutError("");
            setLogoutLoading(true);

            // Call logout API through AuthContext
            await logout();

            // Redirect after successful logout
            navigate("/login", {
                replace: true
            });

        } catch (error) {

            console.error("Logout Error:", error);

            const message = await getErrorMessage(error);

            setLogoutError(message);

        } finally {
            setLogoutLoading(false);
        }
    };

    // ========================================
    // LOADING STATE
    // ========================================

    if (loading && !report) {
        return (
            <main className="loading-screen">
                <h1>Loading your interview plan...</h1>
            </main>
        );
    }

    // ========================================
    // REPORT NOT FOUND
    // ========================================

    if (!report && !loading) {
        return (
            <main className="loading-screen">

                <h1>Interview report not found.</h1>

                <p>Please generate your interview report again.</p>

                <button
                    type="button"
                    className="interview-logout"
                    onClick={handleLogout}
                    disabled={logoutLoading}
                >
                    {logoutLoading ? "Logging out..." : "Logout"}
                </button>

                {logoutError && (
                    <p role="alert" className="pdf-error">
                        {logoutError}
                    </p>
                )}

            </main>
        );
    }

    if (!report) {
        return (
            <main className="loading-screen">
                <h1>Loading your interview plan...</h1>
            </main>
        );
    }

    // ========================================
    // SAFE DATA
    // ========================================

    const technicalQuestions = Array.isArray(report.technicalQuestions)
        ? report.technicalQuestions
        : [];

    const behavioralQuestions = Array.isArray(report.behavioralQuestions)
        ? report.behavioralQuestions
        : [];

    const preparationPlan = Array.isArray(report.preparationPlan)
        ? report.preparationPlan
        : [];

    const skillGaps = Array.isArray(report.skillGaps)
        ? report.skillGaps
        : [];

    // ========================================
    // MATCH SCORE
    // ========================================

    const score = Math.min(
        100,
        Math.max(0, Number(report.matchScore) || 0)
    );

    const scoreColor =
        score >= 80
            ? "score--high"
            : score >= 60
                ? "score--mid"
                : "score--low";

    // ========================================
    // RENDER
    // ========================================

    return (
        <div className="interview-page">

            <div className="interview-layout">

                {/* LEFT NAVIGATION */}

                <nav className="interview-nav">

                    <div className="nav-content">

                        <p className="interview-nav__label">
                            Sections
                        </p>

                        {NAV_ITEMS.map(item => (
                            <button
                                type="button"
                                key={item.id}
                                className={`interview-nav__item ${
                                    activeNav === item.id
                                        ? "interview-nav__item--active"
                                        : ""
                                }`}
                                onClick={() => setActiveNav(item.id)}
                            >
                                <span className="interview-nav__icon">
                                    {item.icon}
                                </span>

                                {item.label}
                            </button>
                        ))}

                    </div>

                    {/* SIDEBAR ACTIONS */}

                    <div className="interview-nav__actions">

                        {/* PDF DOWNLOAD */}

                        <button
                            type="button"
                            onClick={handleDownloadPdf}
                            disabled={pdfLoading || loading}
                            className="button primary-button"
                        >

                            <svg
                                width="18"
                                height="18"
                                style={{ marginRight: "0.6rem" }}
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                                <polyline points="7 10 12 15 17 10" />
                                <line x1="12" y1="15" x2="12" y2="3" />
                            </svg>

                            {pdfLoading
                                ? "Generating PDF..."
                                : "Download Resume"}

                        </button>

                        {pdfError && (
                            <p role="alert" className="pdf-error">
                                {pdfError}
                            </p>
                        )}

                        {/* LOGOUT */}

                        <button
                            type="button"
                            className="interview-logout"
                            onClick={handleLogout}
                            disabled={logoutLoading}
                        >

                            <svg
                                width="18"
                                height="18"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            >
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                                <polyline points="16 17 21 12 16 7" />
                                <line x1="21" y1="12" x2="9" y2="12" />
                            </svg>

                            {logoutLoading ? "Logging out..." : "Logout"}

                        </button>

                        {logoutError && (
                            <p role="alert" className="pdf-error">
                                {logoutError}
                            </p>
                        )}

                    </div>

                </nav>

                <div className="interview-divider" />

                {/* CENTER CONTENT */}

                <main className="interview-content">

                    {/* TECHNICAL QUESTIONS */}

                    {activeNav === "technical" && (
                        <section>

                            <div className="content-header">
                                <h2>Technical Questions</h2>

                                <span className="content-header__count">
                                    {technicalQuestions.length} questions
                                </span>
                            </div>

                            <div className="q-list">

                                {technicalQuestions.length > 0 ? (
                                    technicalQuestions.map((question, index) => (
                                        <QuestionCard
                                            key={question._id || index}
                                            item={question}
                                            index={index}
                                        />
                                    ))
                                ) : (
                                    <p>No technical questions available.</p>
                                )}

                            </div>

                        </section>
                    )}

                    {/* BEHAVIORAL QUESTIONS */}

                    {activeNav === "behavioral" && (
                        <section>

                            <div className="content-header">
                                <h2>Behavioral Questions</h2>

                                <span className="content-header__count">
                                    {behavioralQuestions.length} questions
                                </span>
                            </div>

                            <div className="q-list">

                                {behavioralQuestions.length > 0 ? (
                                    behavioralQuestions.map((question, index) => (
                                        <QuestionCard
                                            key={question._id || index}
                                            item={question}
                                            index={index}
                                        />
                                    ))
                                ) : (
                                    <p>No behavioral questions available.</p>
                                )}

                            </div>

                        </section>
                    )}

                    {/* PREPARATION ROADMAP */}

                    {activeNav === "roadmap" && (
                        <section>

                            <div className="content-header">
                                <h2>Preparation Road Map</h2>

                                <span className="content-header__count">
                                    {preparationPlan.length}-day plan
                                </span>
                            </div>

                            <div className="roadmap-list">

                                {preparationPlan.length > 0 ? (
                                    preparationPlan.map((day, index) => (
                                        <RoadMapDay
                                            key={day._id || day.day || index}
                                            day={day}
                                        />
                                    ))
                                ) : (
                                    <p>No preparation plan available.</p>
                                )}

                            </div>

                        </section>
                    )}

                </main>

                <div className="interview-divider" />

                {/* RIGHT SIDEBAR */}

                <aside className="interview-sidebar">

                    {/* MATCH SCORE */}

                    <div className="match-score">

                        <p className="match-score__label">
                            Match Score
                        </p>

                        <div className={`match-score__ring ${scoreColor}`}>

                            <span className="match-score__value">
                                {score}
                            </span>

                            <span className="match-score__pct">
                                %
                            </span>

                        </div>

                        <p className="match-score__sub">
                            {score >= 80
                                ? "Strong match for this role"
                                : score >= 60
                                    ? "Good match, but improvement needed"
                                    : "More preparation is needed"}
                        </p>

                    </div>

                    <div className="sidebar-divider" />

                    {/* SKILL GAPS */}

                    <div className="skill-gaps">

                        <p className="skill-gaps__label">
                            Skill Gaps
                        </p>

                        <div className="skill-gaps__list">

                            {skillGaps.length > 0 ? (
                                skillGaps.map((gap, index) => (
                                    <span
                                        key={gap._id || index}
                                        className={`skill-tag skill-tag--${gap.severity || "medium"}`}
                                    >
                                        {gap.skill}
                                    </span>
                                ))
                            ) : (
                                <p>No skill gaps found.</p>
                            )}

                        </div>

                    </div>

                </aside>

            </div>

        </div>
    );
};

export default Interview;
