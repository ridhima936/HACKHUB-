import { useCallback, useEffect, useMemo, useState } from "react";
import api, { errorMessage } from "../services/api";
import { EmptyState, Loading, PageHeader } from "./Ui";
import { HackathonCard, Recommender } from "./HackathonParts";

const RECENT_KEY = "hackhub_recent_hackathons";

function readRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch { return []; }
}
function saveRecent(h) {
    const item = { _id: h._id, name: h.name, platform: h.platform, deadline: h.deadline, officialUrl: h.officialUrl };
    const next = [item, ...readRecent().filter((x) => x._id !== h._id)].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
}

function Hackathons({ user }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [tech, setTech] = useState("");
    const [platform, setPlatform] = useState("");
    const [deadlineWindow, setDeadlineWindow] = useState("all");
    const [page, setPage] = useState(1);
    const [total, setTotal] = useState(0);
    const [recent, setRecent] = useState(() => readRecent());
    const limit = 12;

    useEffect(() => {
        const t = setTimeout(() => setDebouncedSearch(search.trim().toLowerCase()), 300);
        return () => clearTimeout(t);
    }, [search]);

    const fetchPage = useCallback(async (nextPage, append) => {
        try {
            if (append) setLoadingMore(true); else setLoading(true);
            const { data } = await api.get("/hackathons", { params: { page: nextPage, limit } });
            const list = Array.isArray(data) ? data : (data.items || []);
            setItems((prev) => append ? [...prev, ...list.filter((n) => !prev.some((p) => p._id === n._id))] : list);
            setTotal(Array.isArray(data) ? list.length : (data.total || list.length));
            setError("");
        } catch (err) {
            setError(errorMessage(err, "Failed to load hackathons"));
        } finally {
            setLoading(false);
            setLoadingMore(false);
        }
    }, []);

    useEffect(() => { fetchPage(1, false); // eslint-disable-line react-hooks/set-state-in-effect
    }, [fetchPage]);

    const techOptions = useMemo(
        () => [...new Set(items.flatMap((h) => h.techStack || []))].sort((a, b) => a.localeCompare(b)),
        [items]
    );
    const platformOptions = useMemo(
        () => [...new Set(items.map((h) => h.platform).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
        [items]
    );

    const visible = useMemo(() => {
        const q = debouncedSearch;
        const now = new Date();
        const maxMs = deadlineWindow === "7" ? 7 : deadlineWindow === "30" ? 30 : deadlineWindow === "90" ? 90 : null;
        return items.filter((h) => {
            const d = h.deadline ? new Date(h.deadline) : null;
            const within = !maxMs || (d && d >= now && d <= new Date(now.getTime() + maxMs * 86400000));
            return within &&
                (!q || h.name.toLowerCase().includes(q) || h.description.toLowerCase().includes(q) || (h.skills || []).some((s) => s.toLowerCase().includes(q)) || (h.platform || "").toLowerCase().includes(q)) &&
                (!tech || (h.techStack || []).includes(tech)) &&
                (!platform || h.platform === platform);
        });
    }, [items, debouncedSearch, tech, platform, deadlineWindow]);

    const onOpen = (h) => setRecent(saveRecent(h));
    const canLoadMore = items.length < total;

    return (
        <section>
            <PageHeader eyebrow="The Hackathon Archives" title="Discover Your Next Quest"
                subtitle="Browse every challenge, or let the AI chamber match them to your skills." />

            <Recommender defaultSkills={user?.skills || []} />

            {recent.length > 0 && (
                <div className="panel">
                    <div className="panel-head"><h2>Recently viewed</h2></div>
                    <div className="chips">
                        {recent.map((r) => (
                            <a key={r._id} className="chip chip-btn" href={r.officialUrl} target="_blank" rel="noopener noreferrer">{r.name}</a>
                        ))}
                    </div>
                </div>
            )}

            <div className="section-title">
                <h2>All Hackathons</h2>
                <span className="count">{visible.length} shown{total ? ` of ${total}` : ""}</span>
            </div>

            <div className="toolbar">
                <input type="search" placeholder="Search by name, skill or topic…" value={search}
                    onChange={(e) => setSearch(e.target.value)} aria-label="Search hackathons" />
                <select value={tech} onChange={(e) => setTech(e.target.value)} aria-label="Technology">
                    <option value="">All technologies</option>
                    {techOptions.map((t) => <option key={t}>{t}</option>)}
                </select>
                <select value={platform} onChange={(e) => setPlatform(e.target.value)} aria-label="Platform">
                    <option value="">All platforms</option>
                    {platformOptions.map((p) => <option key={p}>{p}</option>)}
                </select>
                <select value={deadlineWindow} onChange={(e) => setDeadlineWindow(e.target.value)} aria-label="Deadline">
                    <option value="all">Any deadline</option>
                    <option value="7">Within 7 days</option>
                    <option value="30">Within 30 days</option>
                    <option value="90">Within 90 days</option>
                </select>
            </div>

            {loading ? (
                <Loading text="Unrolling the archives…" />
            ) : error ? (
                <EmptyState icon="⚠" title="The archives are unreachable" text={error}
                    action={<button className="btn btn-ghost" onClick={() => fetchPage(1, false)}>Try again</button>} />
            ) : visible.length === 0 ? (
                <EmptyState icon="🔮" title="No hackathons found"
                    text={items.length === 0 ? "No active hackathons are available right now. Check back soon." : "Try a different search or filter."} />
            ) : (
                <>
                    <div className="grid">{visible.map((h) => <HackathonCard key={h._id} h={h} onOpen={onOpen} />)}</div>
                    {canLoadMore && (
                        <div style={{ display: "flex", justifyContent: "center", marginTop: 20 }}>
                            <button className="btn btn-ghost" disabled={loadingMore} onClick={() => { const next = page + 1; setPage(next); fetchPage(next, true); }}>
                                {loadingMore ? "Loading..." : "Load more"}
                            </button>
                        </div>
                    )}
                </>
            )}
        </section>
    );
}

export default Hackathons;
