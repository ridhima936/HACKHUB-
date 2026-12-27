const mongoose = require("mongoose");

const hackathonSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        techStack: {
            type: [String],
            default: []
        },

        skills: {
            type: [String],
            default: []
        },

        deadline: {
            type: Date
        },

        platform: {
            type: String,
            default: "Unstop"
        },

        officialUrl: {
            type: String,
            required: true
        },

        githubUrl: {
            type: String,
            default: null
        },

        vercelUrl: {
            type: String,
            default: null
        },

        embedding: {
            type: [Number],
            default: []
        }
    },
    {
        timestamps: true
    }
);

// Query/index support for listing active hackathons and upsert-by-URL.
hackathonSchema.index({ deadline: 1 });
hackathonSchema.index({ officialUrl: 1 });
hackathonSchema.index({ createdAt: -1 });

const Hackathon = mongoose.model("Hackathon", hackathonSchema);

module.exports = Hackathon;