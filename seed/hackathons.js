const mongoose = require("mongoose");
const path = require("path");
const Hackathon = require("../models/Hackathon");
require("dotenv").config({ quiet: true });

const dataPath = path.join(__dirname, "hackathons.json");
const hackathons = JSON.parse(fs.readFileSync(dataPath, "utf8"));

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

        for (const item of hackathons) {
            if (!item.officialUrl) {
                console.warn(`Skipping record without officialUrl: ${item.name || "(unnamed)"}`);
                continue;
            }

            const result = await Hackathon.updateOne(
                { officialUrl: item.officialUrl },
                { $set: item },
                { upsert: true, runValidators: true }
            );

            if (result.upsertedCount > 0) created++;
            else if (result.modifiedCount > 0 || result.matchedCount > 0) updated++;
        }

        console.log(`Hackathon seed complete: ${created} created, ${updated} updated.`);
    } catch (error) {
        console.error("Hackathon seed error:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close().catch(() => {});
    }
};

seed();
