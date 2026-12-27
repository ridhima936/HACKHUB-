import { Suspense, lazy, useCallback, useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import api from "./services/api";
import Login from "./components/Login";
import Register from "./components/Register";
import { Crest, EmptyState, Loading } from "./components/Ui";
import { useToast } from "./components/Toast";
import Snowfall from "./components/Snowfall";

const Dashboard = lazy(() => import("./components/Dashboard"));
const Projects = lazy(() => import("./components/Projects"));
const CreateProject = lazy(() => import("./components/CreateProject"));
const Team = lazy(() => import("./components/Team"));
const Hackathons = lazy(() => import("./components/Hackathons"));
const Profile = lazy(() => import("./components/Profile"));

const NAV = [
    { id: "dashboard", path: "/", icon: "⌂", label: "Great Hall", hint: "Your dashboard" },
    { id: "projects", path: "/projects", icon: "▦", label: "Project Library", hint: "Explore all projects" },
    { id: "my-projects", path: "/my-projects", icon: "◈", label: "My Projects", hint: "Your creations" },
    { id: "create", path: "/create", icon: "+", label: "Create Project", hint: "Begin something new" },
    { id: "teams", path: "/teams", icon: "◎", label: "Teams", hint: "Find your fellowship" },
    { id: "hackathons", path: "/hackathons", icon: "⚑", label: "Hackathon Archives", hint: "Quests & AI guidance" },
    { id: "profile", path: "/profile", icon: "◉", label: "Profile", hint: "Your skills & details" }
];

function Shell({ user, logout, onUserUpdate }) {
    const [menuOpen, setMenuOpen] = useState(false);
    const [theme, setTheme] = useState(() => localStorage.getItem("hackhub_theme") || "dark");
    const [snow, setSnow] = useState(() => localStorage.getItem("hackhub_snow") !== "off");

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("hackhub_theme", theme);
    }, [theme]);
    useEffect(() => { localStorage.setItem("hackhub_snow", snow ? "on" : "off"); }, [snow]);
    const navigate = useNavigate();
    const location = useLocation();
    const go = (path) => { navigate(path); setMenuOpen(false); window.scrollTo({ top: 0, behavior: "smooth" }); };

    return (
        <div className="app-shell">
            <div className="mobile-bar">
                <button className="icon-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu" aria-expanded={menuOpen}>☰</button>
                <span className="mobile-title">HackHub</span>
                <Crest size={30} />
            </div>
            {menuOpen && <div className="scrim" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
            <aside className={`sidebar ${menuOpen ? "open" : ""}`}>
                <div className="brand">
                    <Crest />
                    <div>
                        <strong>HackHub</strong>
                        <span>The Developer Academy</span>
                    </div>
                </div>
                <nav className="nav" aria-label="Main navigation">
                    {NAV.map((item) => (
                        <button key={item.id} className={`nav-item ${location.pathname === item.path ? "active" : ""}`} onClick={() => go(item.path)}>
                            <span className="nav-icon" aria-hidden="true">{item.icon}</span>
                            <span className="nav-text"><b>{item.label}</b><small>{item.hint}</small></span>
                        </button>
                    ))}
                </nav>
                <div className="sidebar-foot">
                    <div className="student">
                        <div className="avatar">{(user?.name || "?").charAt(0).toUpperCase()}</div>
                        <div className="student-info"><b>{user?.name || "Student"}</b><small>{user?.email}</small></div>
                    </div>
                    <div style={{ display: "grid", gap: 8 }}>
                        <button className="btn btn-ghost btn-block" onClick={() => setTheme((t) => t === "dark" ? "light" : "dark")}>{theme === "dark" ? "Light mode" : "Dark mode"}</button>
                        <button className="btn btn-ghost btn-block" onClick={() => setSnow((v) => !v)}>{snow ? "Snow: On" : "Snow: Off"}</button>
                    </div>
                    <button className="btn btn-ghost btn-block" onClick={logout}>Leave the Academy</button>
                </div>
            </aside>
            <Snowfall enabled={snow} />
            <main className="main">
                <Suspense fallback={<Loading text="Opening the next chamber..." />}>
                    <Routes>
                        <Route path="/" element={<Dashboard user={user} go={(id) => go(NAV.find((n) => n.id === id)?.path || "/")} />} />
                        <Route path="/projects" element={<Projects key="all" mode="all" user={user} onCreate={() => go("/create")} />} />
                        <Route path="/my-projects" element={<Projects key="mine" mode="mine" user={user} onCreate={() => go("/create")} />} />
                        <Route path="/create" element={<CreateProject onDone={() => go("/my-projects")} />} />
                        <Route path="/teams" element={<Team user={user} />} />
                        <Route path="/hackathons" element={<Hackathons user={user} />} />
                        <Route path="/profile" element={<Profile user={user} onUserUpdate={onUserUpdate} />} />
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </Suspense>
            </main>
        </div>
    );
}

function App() {
    const { notify } = useToast();
    const [token, setToken] = useState(() => localStorage.getItem("token"));
    const [user, setUser] = useState(null);
    const [authMode, setAuthMode] = useState("login");
    const [loadError, setLoadError] = useState("");
    const [reloadKey, setReloadKey] = useState(0);

    const logout = useCallback(() => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
        setLoadError("");
        setAuthMode("login");
    }, []);

    useEffect(() => {
        if (!token) return;
        let cancelled = false;
        api.get("/auth/me")
            .then((res) => { if (!cancelled) setUser({ ...res.data.user, id: res.data.user._id }); })
            .catch((err) => { if (!cancelled && err?.response?.status !== 401) setLoadError("We could not reach the academy servers."); });
        return () => { cancelled = true; };
    }, [token, reloadKey]);

    useEffect(() => {
        const onForcedLogout = () => { logout(); notify("Your session has ended. Please sign in again.", "error"); };
        window.addEventListener("hackhub:logout", onForcedLogout);
        return () => window.removeEventListener("hackhub:logout", onForcedLogout);
    }, [logout, notify]);

    const handleLoginSuccess = (newToken) => {
        setLoadError("");
        localStorage.setItem("token", newToken);
        setToken(newToken);
    };

    if (!token) {
        return authMode === "login"
            ? <Login onRegister={() => setAuthMode("register")} onLoginSuccess={handleLoginSuccess} />
            : <Register onLogin={() => setAuthMode("login")} onLoginSuccess={handleLoginSuccess} />;
    }

    if (!user) {
        if (loadError) {
            return <EmptyState icon="!" title="Could not load your profile" text={loadError} action={<button className="btn btn-gold" onClick={() => { setLoadError(""); setReloadKey((k) => k + 1); }}>Try again</button>} />;
        }
        return <Loading text="Opening the academy gates..." />;
    }

    return (
        <BrowserRouter>
            <Shell user={user} logout={logout} onUserUpdate={setUser} />
        </BrowserRouter>
    );
}

export default App;
