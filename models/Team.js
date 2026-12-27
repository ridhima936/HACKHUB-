const mongoose = require("mongoose");

const teamSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 60
    },

    description: {
        type: String,
        trim: true,
        maxlength: 500
    },

    skillsNeeded: {
        type: [String],
        default: []
    },

    maxMembers: {
        type: Number,
        default: 5,
        min: 2,
        max: 20
    },

    owner: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    members: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User"
        }
    ],

    joinRequests: [
        {
            user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
            status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
            createdAt: { type: Date, default: Date.now }
        }
    ]
});

teamSchema.set("timestamps", true);

teamSchema.index({ owner: 1, createdAt: -1 });
teamSchema.index({ createdAt: -1 });
teamSchema.index({ name: 1 });

const Team = mongoose.model("Team", teamSchema);
module.exports = Team;
