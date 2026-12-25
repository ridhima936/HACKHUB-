import { useState } from "react";
import api, { errorMessage } from "../services/api";
import { daysLeft, formatDate } from "../utils";

const QUICK_SKILLS = ["React", "Node.js", "MongoDB", "Python", "AI", "Docker", "Linux", "C++", "Flutter", "TypeScript"];

export function HackathonCard({ h, score, saved = false, onToggleSave }) {
    const left = daysLeft(h.deadline);
    const hasOfficialUrl = typeof h.officialUrl === "string" && /^https?:\/\//.test(h.officialUrl);
    const label = h.matchLabel || (typeof score === "number"
        ? (score >= 0.75 ? "Strong match" : score >= 0.55 ? "Good match" : "Possible match")
        : null);
    const matched = [...new Set([...(h.matchedTech || []), ...(h.matchedSkills || [])])];

    return (
        <article className="card hack-card">
            <div className="card-top">
                <span className="tag">{h.platform || "Hackathon"}</span>
                {left !== null && (
                    <span className={`deadline ${left < 0 ? "closed" : left <= 14 ? "soon" : ""}`}>
                        {left < 0 ? "Closed" : left === 0 ? "Ends today" : `${left} days left`}
                    </span>
                )}
            </div>

            {label && (
                <div className="match" aria-label={label}>
                    <div className="match-head"><span>Match</span><b>{label}</b></div>
                    {matched.length > 0 && <small className="muted">Matched skills: {matched.join(", ")}</small>}
                </div>
            )}

            <h3>{h.name}</h3>
            <p className="clamp">{h.description}</p>

            {h.reason && <p className="muted"><b>Why recommended:</b> {h.reason}</p>}

            {h.techStack?.length > 0 && (
                <div className="chips">{h.techStack.map((t) => <span className="chip" key={t}>{t}</span>)}</div>
            )}
            {h.skills?.length > 0 && (
                <div className="chips">{h.skills.map((s) => <span className="chip chip-soft" key={s}>{s}</span>)}</div>
            )}

            <div className="card-meta">
                <span>Deadline</span>
                <b>{formatDate(h.deadline)}</b>
            </div>

            <div className="card-actions">
                {hasOfficialUrl ? (
                    <a className="btn btn-gold" href={h.officialUrl} target="_blank" rel="noopener noreferrer">
                        View Hackathon
                    </a>
                ) : (
                    <span className="muted">Official link unavailable</span>
                )}
                {onToggleSave && (
                    <button className="btn btn-ghost" type="button" onClick={() => onToggleSave(h)}>
                        {saved ? "Saved" : "Save"}
                    </button>
                )}
                {h.githubUrl && <a className="btn btn-ghost" href={h.githubUrl} target="_blank" rel="noopener noreferrer">GitHub</a>}
                {h.vercelUrl && <a className="btn btn-ghost" href={h.vercelUrl} target="_blank" rel="noopener noreferrer">Live demo</a>}
            </div>
        </article>
    );
}

export function Recommender({ compact = false, defaultSkills = [] }) {
    const [skills, setSkills] = useState(() => (defaultSkills || []).join(", "));
    const [results, setResults] = useState(null);
    const [method, setMethod] = useState("");
    const [model, setModel] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const addSkill = (skill) => {
        const list = skills.split(",").map((s) => s.trim()).filter(Boolean);
        if (!list.some((s) => s.toLowerCase() === skill.toLowerCase())) list.push(skill);
        setSkills(list.join(", "));
    };

    const consult = async (e) => {
        e.preventDefault();
        const techStack = skills.split(",").map((s) => s.trim()).filter(Boolean);
        if (techStack.length === 0) {
            setError("Enter at least one skill or technology.");
            return;
        }
        setError("");
        setLoading(true);
        try {
            const { data } = await api.post("/hackathons/recommend", { techStack });
            setResults(data.recommendations || []);
            setMethod(data.method || "");
            setModel(data.model || "");
        } catch (err) {
            setResults(null);
            setError(errorMessage(err, "The recommendation service is unavailable right now."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="chamber">
            <div className="chamber-head">
                <span className="orb" aria-hidden="true" />
                <div>
                    <h2>AI Recommendation Chamber</h2>
                    <p>Enter your skills to get hackathon recommendations based on semantic similarity and skill overlap.</p>
                </div>
            </div>

            <form className="chamber-form" onSubmit={consult}>
                <input
                    value={skills}
                    onChange={(e) => setSkills(e.target.value)}
                    placeholder="React, Node.js, MongoDB..."
                    aria-label="Your skills and technologies"
                />
                <button className="btn btn-gold" disabled={loading}>{loading ? "Finding matches..." : "Find my hackathons"}</button>
            </form>

            <div className="chips quick">
                {QUICK_SKILLS.map((s) => (
                    <button type="button" key={s} className="chip chip-btn" onClick={() => addSkill(s)}>+ {s}</button>
                ))}
            </div>

            {error && <div className="form-error" role="alert">{error}</div>}

            {results && (
                results.length === 0 ? (
                    <p className="muted">No active matching hackathons found. Try different skills or update the hackathon dataset.</p>
                ) : (
                    <>
                        <div className="results-head">
                            <b>Top {results.length} matches</b>
                            <small>
                                {method === "atlas-vector-search"
                                    ? "MongoDB Atlas Vector Search (cosine)"
                                    : "Semantic search (local cosine fallback)"}
                                {model ? ` · ${model}` : ""}
                            </small>
                        </div>
                        <div className={compact ? "grid grid-compact" : "grid"}>
                            {results.map((h) => <HackathonCard key={h._id} h={h} score={h.score} />)}
                        </div>
                    </>
                )
            )}
        </div>
    );
}
