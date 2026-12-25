const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, minlength: 3, maxlength: 60 },
        email: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        },
        password: { type: String, required: true, minlength: 6 },
        skills: { type: [String], default: [] },
        savedHackathons: [{ type: mongoose.Schema.Types.ObjectId, ref: "Hackathon" }]
    },
    { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
