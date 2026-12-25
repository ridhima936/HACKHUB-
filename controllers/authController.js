const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_PASSWORD_BYTES = 72;

const byteLength = (value) => Buffer.byteLength(String(value), "utf8");

const registerUser = async (req, res) => {
    try {
        const rawName = req.body?.name;
        const rawEmail = req.body?.email;
        const { password } = req.body || {};

        const name = typeof rawName === "string" ? rawName.trim() : "";
        const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";

        if (!name || !email || !password) {
            return res.status(400).json({ message: "Name, email and password are required" });
        }
        if (name.length < 3 || name.length > 60) {
            return res.status(400).json({ message: "Name must be between 3 and 60 characters" });
        }
        if (typeof password !== "string" || password.length < 8) {
            return res.status(400).json({ message: "Password must be at least 8 characters" });
        }
        if (byteLength(password) > MAX_PASSWORD_BYTES) {
            return res.status(400).json({ message: "Password must be at most 72 bytes" });
        }
        if (email.length > 254 || !EMAIL_RE.test(email)) {
            return res.status(400).json({ message: "Please enter a valid email address" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ name, email, password: hashedPassword });

        res.status(201).json({
            message: "User registered successfully",
            user: { id: user._id, name: user.name, email: user.email }
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: Object.values(error.errors).map((e) => e.message).join(". ")
            });
        }
        if (error.code === 11000) {
            return res.status(400).json({ message: "Email already exists" });
        }
        console.error("Register error:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
};

const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};

        if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }
        if (email.length > 254 || password.length > 1024) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user || !(await bcrypt.compare(password, user.password))) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        const token = jwt.sign(
            { userId: user._id, email: user.email },
            process.env.JWT_SECRET,
            { expiresIn: "1d" }
        );

        res.json({
            message: "Login successful",
            token,
            user: { id: user._id, name: user.name, email: user.email }
        });
    } catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({ message: "Internal server error" });
    }
};

const getMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("-password");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        res.json({ user });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch user" });
    }
};

const updateMe = async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user) return res.status(404).json({ message: "User not found" });

        if (req.body?.name !== undefined) {
            if (typeof req.body.name !== "string") return res.status(400).json({ message: "Name must be a string" });
            const name = req.body.name.trim();
            if (name.length < 3 || name.length > 60) return res.status(400).json({ message: "Name must be between 3 and 60 characters" });
            user.name = name;
        }

        if (req.body?.skills !== undefined) {
            const raw = req.body.skills;
            const skills = Array.isArray(raw)
                ? raw
                : typeof raw === "string"
                    ? raw.split(",")
                    : null;
            if (!skills) return res.status(400).json({ message: "Skills must be an array or comma-separated string" });
            const cleaned = [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))];
            if (cleaned.length > 30) return res.status(400).json({ message: "You can add at most 30 skills" });
            if (cleaned.some((s) => s.length > 40)) return res.status(400).json({ message: "Each skill must be at most 40 characters" });
            user.skills = cleaned;
        }

        await user.save();
        res.json({
            message: "Profile updated successfully",
            user: { id: user._id, name: user.name, email: user.email, skills: user.skills || [] }
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({ message: Object.values(error.errors).map((e) => e.message).join(". ") });
        }
        res.status(500).json({ message: "Failed to update profile" });
    }
};

module.exports = { registerUser, loginUser, getMe, updateMe };
