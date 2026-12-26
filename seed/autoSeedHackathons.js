const fs = require("fs");
const path = require("path");
const Hackathon = require("../models/Hackathon");

const dataPath = path.join(__dirname, "hackathons.json");

const contentChanged = (existing, item) => {
    const keys = ["name", "description", "techStack", "skills", "deadline", "platform", "officialUrl", "githubUrl", "vercelUrl"];
    return keys.some((key) => JSON.stringify(existing[key] ?? null) !== JSON.stringify(item[key] ?? null));
};

const autoSeedHackathons = async () => {
    try {
        const hackathons = JSON.parse(fs.readFileSync(dataPath, "utf8"));
        let created = 0;
        let updated = 0;
        for (const item of hackathons) {
            if (!item?.officialUrl) continue;
            const existing = await Hackathon.findOne({ officialUrl: item.officialUrl });
            if (!existing) {
                await Hackathon.create(item);
                created++;
                continue;
            }
            if (contentChanged(existing, item)) {
                const hadEmbedding = Array.isArray(existing.embedding) && existing.embedding.length > 0;
                Object.assign(existing, item);
                if (hadEmbedding) existing.embedding = undefined; // regenerate later
                await existing.save();
                updated++;
            }
        }
        console.log(`Hackathon auto-seed: ${created} created, ${updated} updated (upsert only).`);
    } catch (error) {
        console.warn("Hackathon auto-seed skipped:", error.message);
    }
};

module.exports = { autoSeedHackathons };
