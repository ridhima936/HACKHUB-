const Project = require("../models/Project");
const { escapeRegex, isValidId, parseList } = require("../utils/helpers");

const STATUSES = ["Planning", "In Progress", "Completed"];

const asString = (v) => (typeof v === "string" ? v.trim() : "");

const dedupeProjects = (projects) => {
    const seen = new Set();
    return projects.filter((project) => {
        const ownerId = project.owner?._id?.toString?.() || project.owner?.toString?.() || "";
        const key = `${ownerId}::${String(project.name || "").trim().toLowerCase()}`;
        if (!project.name) return true;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
};

const validationResponse = (res, error) =>
    res.status(400).json({
        message: "Validation failed",
        errors: Object.values(error.errors).map((e) => e.message)
    });

const getProjects = async (req, res) => {
    try {
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
        const pageRaw = req.query.page;
        const limitRaw = req.query.limit;
        const wantsPaging = pageRaw !== undefined || limitRaw !== undefined;
        const page = Math.max(1, parseInt(pageRaw, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(limitRaw, 10) || 10));
        const filter = {};

        if (search) {
            if (search.length > 100) return res.status(400).json({ message: "Search query is too long" });
            const rx = new RegExp(escapeRegex(search), "i");
            filter.$or = [{ name: rx }, { description: rx }];
        }
        if (category) {
            if (category.length > 60) return res.status(400).json({ message: "Category is too long" });
            filter.category = category;
        }

        const query = Project.find(filter)
            .populate("owner", "name")
            .populate("team", "name")
            .sort({ createdAt: -1 });

        if (!wantsPaging) {
            const projects = dedupeProjects(await query);
            return res.json(projects);
        }

        const projects = dedupeProjects(await Project.find(filter)
            .populate("owner", "name")
            .populate("team", "name")
            .sort({ createdAt: -1 }));
        const total = projects.length;
        const items = projects.slice((page - 1) * limit, page * limit);
        res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch projects" });
    }
};

const getMyProjects = async (req, res) => {
    try {
        const projects = dedupeProjects(await Project.find({ owner: req.user.userId })
            .populate("owner", "name")
            .populate("team", "name")
            .sort({ createdAt: -1 }));
        res.json(projects);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch your projects" });
    }
};

const getProject = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid project id" });
        }
        const project = await Project.findById(req.params.id).populate("owner", "name").populate("team", "name");
        if (!project) return res.status(404).json({ message: "Project not found" });
        res.json(project);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch project" });
    }
};

const createProject = async (req, res) => {
    try {
        const name = asString(req.body?.name);
        const description = asString(req.body?.description);
        const category = asString(req.body?.category);
        const status = asString(req.body?.status);
        const techStack = parseList(req.body?.techStack);

        if (name.length < 3 || name.length > 120) return res.status(400).json({ message: "Project name must be between 3 and 120 characters" });
        if (description.length < 10 || description.length > 2000) return res.status(400).json({ message: "Description must be between 10 and 2000 characters" });
        if (!category || category.length > 60) return res.status(400).json({ message: "Category is required and must be at most 60 characters" });
        if (techStack.length > 20) return res.status(400).json({ message: "Tech stack can have at most 20 items" });

        const team = req.body?.team;
        if (team !== undefined && team !== null && team !== "" && !isValidId(team)) {
            return res.status(400).json({ message: "Invalid team id" });
        }

        const existing = await Project.findOne({ owner: req.user.userId, name: new RegExp(`^${escapeRegex(name)}const Project = require("../models/Project");
const { escapeRegex, isValidId, parseList } = require("../utils/helpers");

const STATUSES = ["Planning", "In Progress", "Completed"];

const asString = (v) => (typeof v === "string" ? v.trim() : "");

const dedupeProjects = (projects) => {
    const seen = new Set();
    return projects.filter((project) => {
        const ownerId = project.owner?._id?.toString?.() || project.owner?.toString?.() || "";
        const key = `${ownerId}::${String(project.name || "").trim().toLowerCase()}`;
        if (!project.name) return true;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
};

const validationResponse = (res, error) =>
    res.status(400).json({
        message: "Validation failed",
        errors: Object.values(error.errors).map((e) => e.message)
    });

const getProjects = async (req, res) => {
    try {
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
        const pageRaw = req.query.page;
        const limitRaw = req.query.limit;
        const wantsPaging = pageRaw !== undefined || limitRaw !== undefined;
        const page = Math.max(1, parseInt(pageRaw, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(limitRaw, 10) || 10));
        const filter = {};

        if (search) {
            if (search.length > 100) return res.status(400).json({ message: "Search query is too long" });
            const rx = new RegExp(escapeRegex(search), "i");
            filter.$or = [{ name: rx }, { description: rx }];
        }
        if (category) {
            if (category.length > 60) return res.status(400).json({ message: "Category is too long" });
            filter.category = category;
        }

        const query = Project.find(filter)
            .populate("owner", "name")
            .populate("team", "name")
            .sort({ createdAt: -1 });

        if (!wantsPaging) {
            const projects = dedupeProjects(await query);
            return res.json(projects);
        }

        const projects = dedupeProjects(await Project.find(filter)
            .populate("owner", "name")
            .populate("team", "name")
            .sort({ createdAt: -1 }));
        const total = projects.length;
        const items = projects.slice((page - 1) * limit, page * limit);
        res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch projects" });
    }
};

const getMyProjects = async (req, res) => {
    try {
        const projects = dedupeProjects(await Project.find({ owner: req.user.userId })
            .populate("owner", "name")
            .populate("team", "name")
            .sort({ createdAt: -1 }));
        res.json(projects);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch your projects" });
    }
};

const getProject = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid project id" });
        }
        const project = await Project.findById(req.params.id).populate("owner", "name").populate("team", "name");
        if (!project) return res.status(404).json({ message: "Project not found" });
        res.json(project);
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch project" });
    }
};

const createProject = async (req, res) => {
    try {
        const name = asString(req.body?.name);
        const description = asString(req.body?.description);
        const category = asString(req.body?.category);
        const status = asString(req.body?.status);
        const techStack = parseList(req.body?.techStack);

        if (name.length < 3 || name.length > 120) return res.status(400).json({ message: "Project name must be between 3 and 120 characters" });
        if (description.length < 10 || description.length > 2000) return res.status(400).json({ message: "Description must be between 10 and 2000 characters" });
        if (!category || category.length > 60) return res.status(400).json({ message: "Category is required and must be at most 60 characters" });
        if (techStack.length > 20) return res.status(400).json({ message: "Tech stack can have at most 20 items" });

, "i") });
        if (existing) {
            return res.status(400).json({ message: "You already created a project with this name" });
        }

        const project = await Project.create({
            name,
            description,
            category,
            techStack,
            status: STATUSES.includes(status) ? status : undefined,
            owner: req.user.userId,
            team: team || null
        });
        res.status(201).json(project);
    } catch (error) {
        if (error.name === "ValidationError") return validationResponse(res, error);
        res.status(500).json({ message: "Failed to create project" });
    }
};

const updateProject = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid project id" });
        }
        const project = await Project.findById(req.params.id);
        if (!project) return res.status(404).json({ message: "Project not found" });

        if (project.owner.toString() !== req.user.userId) {
            return res.status(403).json({ message: "You are not allowed to update this project" });
        }

        const { name, description, category, status } = req.body || {};
        if (name !== undefined) {
            if (typeof name !== "string" || name.trim().length < 3 || name.trim().length > 120) return res.status(400).json({ message: "Project name must be between 3 and 120 characters" });
            project.name = name.trim();
        }
        if (description !== undefined) {
            if (typeof description !== "string" || description.trim().length < 10 || description.trim().length > 2000) return res.status(400).json({ message: "Description must be between 10 and 2000 characters" });
            project.description = description.trim();
        }
        if (category !== undefined) {
            if (typeof category !== "string" || !category.trim() || category.trim().length > 60) return res.status(400).json({ message: "Category is required and must be at most 60 characters" });
            project.category = category.trim();
        }
        if (status !== undefined) {
            if (typeof status !== "string" || !STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });
            project.status = status;
        }
        if (req.body?.techStack !== undefined) {
            const techStack = parseList(req.body.techStack);
            if (techStack.length > 20) return res.status(400).json({ message: "Tech stack can have at most 20 items" });
            project.techStack = techStack;
        }
        if (req.body?.team !== undefined) {
            const team = req.body.team;
            if (team !== null && team !== "" && !isValidId(team)) {
                return res.status(400).json({ message: "Invalid team id" });
            }
            project.team = team || null;
        }

        await project.save();
        await project.populate("owner", "name");
        res.json(project);
    } catch (error) {
        if (error.name === "ValidationError") return validationResponse(res, error);
        res.status(500).json({ message: "Failed to update project" });
    }
};

const deleteProject = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) {
            return res.status(400).json({ message: "Invalid project id" });
        }
        const project = await Project.findById(req.params.id);
        if (!project) return res.status(404).json({ message: "Project not found" });

        if (project.owner.toString() !== req.user.userId) {
            return res.status(403).json({ message: "You are not allowed to delete this project" });
        }

        await project.deleteOne();
        res.json({ message: "Project deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete project" });
    }
};

module.exports = { getProjects, getMyProjects, getProject, createProject, updateProject, deleteProject };
