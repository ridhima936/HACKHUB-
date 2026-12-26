const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");
const Hackathon = require("../models/Hackathon");
require("dotenv").config({ quiet: true });

const dataPath = path.join(__dirname, "hackathons.json");
const hackathons = JSON.parse(fs.readFileSync(dataPath, "utf8"));

const contentChanged = (existing, item) => {
    const keys = ["name", "description", "techStack", "skills", "deadline", "platform", "officialUrl", "githubUrl", "vercelUrl"];
    return keys.some((key) => JSON.stringify(existing[key] ?? null) !== JSON.stringify(item[key] ?? null));
};

const seed = async () => {
    if (!process.env.MONGO_URI) {
        console.error("MONGO_URI is not set. Add it to your .env file (see .env.example).");
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log("MongoDB connected");

        let created = 0;
        let updated = 0;
        let embeddingReset = 0;

        for (const item of hackathons) {
            if (!item.officialUrl) {
                console.warn(`Skipping record without officialUrl: ${item.name || "(unnamed)"}`);
                continue;
            }

            const existing = await Hackathon.findOne({ officialUrl: item.officialUrl });
            if (!existing) {
                await Hackathon.create(item);
                created++;
                continue;
            }

            const changed = contentChanged(existing, item);
            Object.assign(existing, item);
            if (changed) {
                existing.embedding = [];
                embeddingReset++;
            }
            await existing.save();
            updated++;
        }

        console.log(`Hackathon seed complete: ${created} created, ${updated} updated, ${embeddingReset} embeddings marked for regeneration.`);
    } catch (error) {
        console.error("Hackathon seed error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close().catch(() => {});
    }
};

seed();
