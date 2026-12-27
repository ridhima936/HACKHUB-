const Hackathon = require("../models/Hackathon");
const User = require("../models/User");
const { generateEmbedding, MODEL, EMBEDDING_DIMENSIONS } = require("../services/embeddingService");
const { escapeRegex, isValidId, parseList } = require("../utils/helpers");
const { rankByCosine } = require("../utils/vector");

const INDEX_NAME = "hackathon_vector_index";
const LIMIT = 5;

const PROJECTION = {
    name: 1,
    description: 1,
    techStack: 1,
    skills: 1,
    deadline: 1,
    platform: 1,
    officialUrl: 1,
    githubUrl: 1,
    vercelUrl: 1
};

const normalize = (values = []) =>
    [...new Set(values.map((v) => String(v).trim().toLowerCase()).filter(Boolean))];

const overlap = (userSkills, hackathonSkills = []) => {
    const user = new Set(normalize(userSkills));
    const hack = normalize(hackathonSkills);
    return hack.filter((s) => user.has(s));
};

const isUsableUrl = (value) => {
    if (typeof value !== "string" || !value.trim()) return false;
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:";
    } catch {
        return false;
    }
};

const isExpired = (deadline) => {
    if (!deadline) return false;
    const d = new Date(deadline);
    if (Number.isNaN(d.getTime())) return false;
    return d < new Date();
};

const buildReason = (matchedTech, matchedSkills) => {
    const parts = [];
    if (matchedTech.length) parts.push(`tech stack match: ${matchedTech.slice(0, 4).join(", ")}`);
    if (matchedSkills.length) parts.push(`skill match: ${matchedSkills.slice(0, 4).join(", ")}`);
    if (parts.length === 0) return "Recommended based on semantic similarity to your profile.";
    return `Recommended because of ${parts.join(" and ")}.`;
};

const matchLabel = (score) => {
    if (score >= 0.75) return "Strong match";
    if (score >= 0.55) return "Good match";
    return "Possible match";
};

const atlasSearch = (queryVector) =>
    Hackathon.aggregate([
        {
            $vectorSearch: {
                index: INDEX_NAME,
                path: "embedding",
                queryVector,
                numCandidates: 100,
                limit: 50
            }
        },
        { $project: { ...PROJECTION, score: { $meta: "vectorSearchScore" } } }
    ]);

const localSearch = async (queryVector, limit = 50) => {
    const docs = await Hackathon.find({
        "embedding.0": { $exists: true },
        officialUrl: { $type: "string", $ne: "" },
        $or: [{ deadline: { $exists: false } }, { deadline: null }, { deadline: { $gte: new Date() } }]
    }).lean();
    const usable = docs.filter((h) => isUsableUrl(h.officialUrl) && !isExpired(h.deadline));
    return rankByCosine(queryVector, usable, limit);
};

const bookmarkHackathon = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid hackathon id" });
        const hackathon = await Hackathon.findById(req.params.id).select("_id");
        if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { $addToSet: { savedHackathons: hackathon._id } },
            { returnDocument: "after" }
        ).select("savedHackathons");
        res.json({ message: "Hackathon bookmarked", savedHackathons: user?.savedHackathons || [] });
    } catch (error) {
        res.status(500).json({ message: "Failed to bookmark hackathon" });
    }
};

const unbookmarkHackathon = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid hackathon id" });
        const user = await User.findByIdAndUpdate(
            req.user.userId,
            { $pull: { savedHackathons: req.params.id } },
            { returnDocument: "after" }
        ).select("savedHackathons");
        res.json({ message: "Bookmark removed", savedHackathons: user?.savedHackathons || [] });
    } catch (error) {
        res.status(500).json({ message: "Failed to remove bookmark" });
    }
};

const getSavedHackathons = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).populate({
            path: "savedHackathons",
            select: "-embedding",
            options: { sort: { deadline: 1 } }
        });
        res.json(user?.savedHackathons || []);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch saved hackathons" });
    }
};

const getHackathons = async (req, res) => {
    try {
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const techStack = typeof req.query.techStack === "string" ? req.query.techStack.trim() : "";
        const platform = typeof req.query.platform === "string" ? req.query.platform.trim() : "";
        const deadlineBefore = typeof req.query.deadlineBefore === "string" ? req.query.deadlineBefore.trim() : "";
        const includeExpired = req.query.includeExpired === "true";
        const filter = {};

        if (search) {
            if (search.length > 100) return res.status(400).json({ message: "Search query is too long" });
            const rx = new RegExp(escapeRegex(search), "i");
            filter.$or = [{ name: rx }, { description: rx }, { techStack: rx }, { skills: rx }, { platform: rx }];
        }
        if (techStack) {
            if (techStack.length > 60) return res.status(400).json({ message: "Tech stack filter is too long" });
            filter.techStack = new RegExp(`^${escapeRegex(techStack)}$`, "i");
        }
        if (platform) {
            if (platform.length > 40) return res.status(400).json({ message: "Platform filter is too long" });
            filter.platform = new RegExp(`^${escapeRegex(platform)}$`, "i");
        }
        if (!includeExpired) {
            filter.deadline = { $type: "date", $gte: new Date() };
        }
        if (deadlineBefore) {
            const d = new Date(deadlineBefore);
            if (!Number.isNaN(d.getTime())) {
                filter.deadline = { ...(filter.deadline || {}), $lte: d };
            }
        }

        const pageRaw = req.query.page;
        const limitRaw = req.query.limit;
        const wantsPaging = pageRaw !== undefined || limitRaw !== undefined;
        const page = Math.max(1, parseInt(pageRaw, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(limitRaw, 10) || 10));

        const baseQuery = Hackathon.find(filter).select("-embedding").sort({ deadline: 1 }).lean();
        if (!wantsPaging) {
            const hackathons = await baseQuery;
            return res.json(hackathons);
        }
        const [items, total] = await Promise.all([
            Hackathon.find(filter).select("-embedding").sort({ deadline: 1 }).skip((page - 1) * limit).limit(limit).lean(),
            Hackathon.countDocuments(filter)
        ]);
        res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch hackathons" });
    }
};

const getHackathon = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid hackathon id" });
        }
        const hackathon = await Hackathon.findById(req.params.id).select("-embedding");
        if (!hackathon) return res.status(404).json({ message: "Hackathon not found" });
        res.json(hackathon);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch hackathon" });
    }
};

const recommendHackathons = async (req, res) => {
    try {
        const bodySkills = parseList(req.body?.techStack);
        let profileSkills = [];

        if (req.user?.userId) {
            const user = await User.findById(req.user.userId).select("skills");
            profileSkills = parseList(user?.skills);
        }

        const techStack = [...new Set([...profileSkills, ...bodySkills].map((s) => String(s).trim()).filter(Boolean))];

        if (techStack.length === 0) {
            return res.status(400).json({ message: "Please provide your skills or tech stack" });
        }
        if (techStack.length > 30) {
            return res.status(400).json({ message: "Please provide at most 30 skills" });
        }

        let embeddedCount = await Hackathon.countDocuments({ "embedding.0": { $exists: true } });
        const missingActive = await Hackathon.find({
            $and: [
                { $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }, { embedding: null }] },
                { $or: [{ deadline: { $exists: false } }, { deadline: null }, { deadline: { $gte: new Date() } }] }
            ]
        }).select("name description techStack skills deadline officialUrl").limit(20);
        const missingActiveUsable = missingActive.filter((h) => isUsableUrl(h.officialUrl) && !isExpired(h.deadline));
        if (embeddedCount === 0 || missingActiveUsable.length > 0) {
            // Best-effort: generate missing embeddings so recommendations work without manual seeding.
            const toEmbed = missingActiveUsable.length > 0 ? missingActiveUsable : await Hackathon.find({
                $or: [{ embedding: { $exists: false } }, { embedding: { $size: 0 } }, { embedding: null }]
            }).select("name description techStack skills").limit(20);
            for (const doc of toEmbed) {
                try {
                    const text = `Hackathon: ${doc.name}. Description: ${doc.description || ""}. Technologies: ${(doc.techStack || []).join(", ")}. Skills: ${(doc.skills || []).join(", ")}.`;
                    doc.embedding = await generateEmbedding(text);
                    await doc.save();
                } catch (e) {
                    console.warn("On-demand embedding failed for", doc.name, e.message);
                }
            }
            embeddedCount = await Hackathon.countDocuments({ "embedding.0": { $exists: true } });
        }
        if (embeddedCount === 0) {
            return res.status(503).json({
                message: "No hackathon embeddings found yet. Run `npm run seed` on the server to build the semantic index.",
                method: "unavailable",
                recommendations: []
            });
        }

        const queryVector = await generateEmbedding(
            `Student profile skills and technologies: ${techStack.join(", ")}. Looking for hackathons matching these skills.`
        );

        let candidates = [];
        let method = "atlas-vector-search";

        try {
            candidates = await atlasSearch(queryVector);
        } catch (err) {
            console.warn(
                `Atlas $vectorSearch unavailable (${err.codeName || err.message}); using local cosine search.`
            );
            method = "local-cosine";
        }

        const pick = (list) => {
            const seen = new Set();
            return list
                .filter((h) => h && h._id && !seen.has(String(h._id)) && (seen.add(String(h._id)) || true))
                .filter((h) => isUsableUrl(h.officialUrl))
                .filter((h) => !isExpired(h.deadline));
        };

        let filtered = pick(candidates);
        if (filtered.length === 0) {
            const local = await localSearch(queryVector);
            if (local.length > 0) method = "local-cosine";
            filtered = pick(local);
        }

        const recommendations = filtered
            .map((h) => {
                const matchedTech = overlap(techStack, h.techStack);
                const matchedSkills = overlap(techStack, h.skills);
                const overlapBoost = Math.min(0.25, (matchedTech.length + matchedSkills.length) * 0.03);
                const semantic = typeof h.score === "number" ? h.score : 0;
                const finalScore = Math.min(1, semantic + overlapBoost);
                return {
                    ...h,
                    score: finalScore,
                    semanticScore: semantic,
                    matchLabel: matchLabel(finalScore),
                    matchedTech,
                    matchedSkills,
                    reason: buildReason(matchedTech, matchedSkills)
                };
            })
            .sort((a, b) => b.score - a.score)
            .slice(0, LIMIT);

        res.json({
            message: "Hackathons recommended successfully",
            method,
            model: MODEL,
            total: embeddedCount,
            recommendations
        });
    } catch (error) {
        console.error("RAG recommendation error:", error.message);
        res.status(500).json({ message: "Failed to generate recommendations" });
    }
};

module.exports = {
    getHackathons,
    getHackathon,
    recommendHackathons,
    bookmarkHackathon,
    unbookmarkHackathon,
    getSavedHackathons,
    PROJECTION,
    INDEX_NAME,
    EMBEDDING_DIMENSIONS
};
