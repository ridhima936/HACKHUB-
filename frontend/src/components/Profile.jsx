import { useState } from "react";
import api, { errorMessage } from "../services/api";
import { PageHeader } from "./Ui";
import { useToast } from "./Toast";

function Profile({ user, onUserUpdate }) {
    const { notify } = useToast();
    const [name, setName] = useState(user?.name || "");
    const [skillsText, setSkillsText] = useState((user?.skills || []).join(", "));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const save = async (e) => {
        e.preventDefault();
        setError("");
        setSaving(true);
        try {
            const skills = skillsText.split(",").map((s) => s.trim()).filter(Boolean);
            const { data } = await api.patch("/auth/me", { name: name.trim(), skills });
            onUserUpdate({ ...user, ...data.user });
            notify("Profile updated");
        } catch (err) {
            setError(errorMessage(err, "Failed to update profile"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <section>
            <PageHeader
                eyebrow="Student Profile"
                title="Your Profile"
                subtitle="Update your name and skills so hackathon recommendations can match your profile."
            />

            <form className="panel form" onSubmit={save}>
                <label>
                    Name
                    <input value={name} onChange={(e) => setName(e.target.value)} minLength={3} maxLength={60} required />
                </label>
                <label>
                    Skills (comma separated, max 30)
                    <textarea
                        value={skillsText}
                        onChange={(e) => setSkillsText(e.target.value)}
                        placeholder="React, Node.js, MongoDB, AI"
                        rows={4}
                    />
                </label>
                {error && <div className="form-error" role="alert">{error}</div>}
                <div className="form-actions">
                    <button className="btn btn-gold" disabled={saving}>{saving ? "Saving..." : "Save profile"}</button>
                </div>
            </form>
        </section>
    );
}

export default Profile;
