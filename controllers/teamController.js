const Team = require("../models/Team");
const { escapeRegex, isValidId, parseList } = require("../utils/helpers");

const asString = (v) => (typeof v === "string" ? v.trim() : "");
const DEFAULT_MAX_MEMBERS = 5;

const cleanSkills = (value) => {
    const skills = parseList(value).map((s) => String(s).trim()).filter(Boolean);
    return [...new Set(skills)].slice(0, 20);
};

const dedupeTeams = (teams) => {
    // Display-only dedupe (no DB deletion). Collapse accidental duplicates.
    const score = (team) => {
        const members = Array.isArray(team.members) ? team.members.length : 0;
        const hasOwner = team.owner?.name ? 1 : 0;
        const ts = team.createdAt ? new Date(team.createdAt).getTime() : 0;
        return { members, hasOwner, ts };
    };
    const isBetter = (candidate, current) => {
        const a = score(candidate); const b = score(current);
        if (a.members !== b.members) return a.members > b.members;
        if (a.hasOwner !== b.hasOwner) return a.hasOwner > b.hasOwner;
        return a.ts > 0 && b.ts > 0 ? a.ts < b.ts : a.ts >= b.ts; // earlier wins
    };

    const nameMap = new Map(); // normalized name -> best team
    const ownerNameMap = new Map(); // owner+name -> best team
    const passthrough = [];

    for (const team of teams) {
        const teamName = String(team.name || "").trim().toLowerCase();
        if (!teamName) { passthrough.push(team); continue; }
        const ownerId = team.owner?._id?.toString?.() || team.owner?.toString?.() || "";
        const ownerName = typeof team.owner?.name === "string" ? team.owner.name.trim().toLowerCase() : "";
        const ownerKey = ownerId ? `id:${ownerId}::${teamName}` : (ownerName ? `name:${ownerName}::${teamName}` : "");

        // Collapse same-owner same-name duplicates (e.g. Team Rocket).
        if (ownerKey) {
            const existingOwner = ownerNameMap.get(ownerKey);
            if (existingOwner) {
                if (isBetter(team, existingOwner)) ownerNameMap.set(ownerKey, team);
                continue;
            }
            ownerNameMap.set(ownerKey, team);
        }

        // Collapse same normalized team name duplicates (e.g. Fighters/fighters).
        const existing = nameMap.get(teamName);
        if (!existing) {
            nameMap.set(teamName, team);
        } else if (isBetter(team, existing)) {
            // replace with better representative
            // also remove old ownerKey mapping if present
            const oldOwnerId = existing.owner?._id?.toString?.() || existing.owner?.toString?.() || "";
            const oldOwnerName = typeof existing.owner?.name === "string" ? existing.owner.name.trim().toLowerCase() : "";
            const oldOwnerKey = oldOwnerId ? `id:${oldOwnerId}::${teamName}` : (oldOwnerName ? `name:${oldOwnerName}::${teamName}` : "");
            if (oldOwnerKey) ownerNameMap.delete(oldOwnerKey);
            nameMap.set(teamName, team);
            if (ownerKey) ownerNameMap.set(ownerKey, team);
        }
        // else duplicate name - skip
    }

    const result = [];
    const seenIds = new Set();
    for (const team of teams) {
        const id = team._id?.toString?.() || "";
        if (!id) { if (passthrough.includes(team)) result.push(team); continue; }
        const teamName = String(team.name || "").trim().toLowerCase();
        if (!teamName) { if (!seenIds.has(id)) { seenIds.add(id); result.push(team); } continue; }
        const winner = nameMap.get(teamName);
        const winnerId = winner?._id?.toString?.() || "";
        if (winnerId && !seenIds.has(winnerId)) {
            // emit winner at the position of first occurrence
            if (id === winnerId || !seenIds.has(id)) {
                // only emit when we encounter the winner
            }
        }
        if (winnerId === id && !seenIds.has(id)) {
            seenIds.add(id);
            result.push(winner);
        }
    }
    // include passthrough (no-name teams)
    for (const t of passthrough) { if (!result.includes(t)) result.push(t); }
    return result;
};

const getTeams = async (req, res) => {
    try {
        const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
        const pageRaw = req.query.page;
        const limitRaw = req.query.limit;
        const wantsPaging = pageRaw !== undefined || limitRaw !== undefined;
        const page = Math.max(1, parseInt(pageRaw, 10) || 1);
        const limit = Math.min(50, Math.max(1, parseInt(limitRaw, 10) || 10));
        const filter = {};
        if (search) {
            if (search.length > 100) return res.status(400).json({ message: "Search query is too long" });
            filter.name = new RegExp(escapeRegex(search), "i");
        }

        const query = Team.find(filter)
            .sort({ createdAt: -1 })
            .populate("owner", "name")
            .populate("members", "name")
            .populate("joinRequests.user", "name");

        if (!wantsPaging) {
            const teams = dedupeTeams(await query);
            return res.json(teams);
        }
        const teams = dedupeTeams(await query);
        const total = teams.length;
        const items = teams.slice((page - 1) * limit, page * limit);
        res.json({ items, page, limit, total, totalPages: Math.ceil(total / limit) });
    } catch (error) {
        res.status(500).json({ message: "Failed to fetch teams" });
    }
};

const createTeam = async (req, res) => {
    try {
        const name = asString(req.body?.name);
        const description = asString(req.body?.description);
        const skillsNeeded = cleanSkills(req.body?.skillsNeeded);
        const maxMembersRaw = req.body?.maxMembers;
        const maxMembers = Number.isInteger(maxMembersRaw) ? maxMembersRaw : DEFAULT_MAX_MEMBERS;

        if (name.length < 3 || name.length > 60) {
            return res.status(400).json({ message: "Team name must be between 3 and 60 characters" });
        }
        if (description.length > 500) {
            return res.status(400).json({ message: "Description must be at most 500 characters" });
        }
        if (maxMembers < 2 || maxMembers > 20) {
            return res.status(400).json({ message: "maxMembers must be between 2 and 20" });
        }

        const existing = await Team.findOne({ owner: req.user.userId, name: new RegExp(`^${escapeRegex(name)}$`, "i") });
        if (existing) {
            return res.status(400).json({ message: "You already created a team with this name" });
        }

        const team = await Team.create({
            name,
            description,
            skillsNeeded,
            maxMembers,
            owner: req.user.userId,
            members: [req.user.userId]
        });

        res.status(201).json({ message: "Team created successfully", team });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                message: "Validation failed",
                errors: Object.values(error.errors).map((err) => err.message)
            });
        }
        res.status(500).json({ message: "Failed to create team" });
    }
};

const updateTeam = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid team id" });
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: "Team not found" });
        if (team.owner.toString() !== req.user.userId) return res.status(403).json({ message: "Only the team owner can update this team" });

        if (req.body?.name !== undefined) {
            const name = asString(req.body.name);
            if (name.length < 3 || name.length > 60) return res.status(400).json({ message: "Team name must be between 3 and 60 characters" });
            team.name = name;
        }
        if (req.body?.description !== undefined) {
            const description = asString(req.body.description);
            if (description.length > 500) return res.status(400).json({ message: "Description must be at most 500 characters" });
            team.description = description;
        }
        if (req.body?.skillsNeeded !== undefined) {
            team.skillsNeeded = cleanSkills(req.body.skillsNeeded);
        }
        if (req.body?.maxMembers !== undefined) {
            const maxMembers = Number(req.body.maxMembers);
            if (!Number.isInteger(maxMembers) || maxMembers < 2 || maxMembers > 20) {
                return res.status(400).json({ message: "maxMembers must be between 2 and 20" });
            }
            if (maxMembers < team.members.length) {
                return res.status(400).json({ message: "maxMembers cannot be less than current member count" });
            }
            team.maxMembers = maxMembers;
        }

        await team.save();
        await team.populate("owner", "name");
        await team.populate("members", "name");
        await team.populate("joinRequests.user", "name");
        res.json({ message: "Team updated successfully", team });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({ message: "Validation failed", errors: Object.values(error.errors).map((e) => e.message) });
        }
        res.status(500).json({ message: "Failed to update team" });
    }
};

const deleteTeam = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid team id" });
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: "Team not found" });
        if (team.owner.toString() !== req.user.userId) return res.status(403).json({ message: "Only the team owner can delete this team" });
        await team.deleteOne();
        res.json({ message: "Team deleted successfully" });
    } catch (error) {
        res.status(500).json({ message: "Failed to delete team" });
    }
};

const joinTeam = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid team id" });
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: "Team not found" });

        const userId = req.user.userId;
        if (team.members.some((m) => m.toString() === userId)) {
            return res.status(400).json({ message: "You are already a member of this team" });
        }
        if (team.members.length >= (team.maxMembers || DEFAULT_MAX_MEMBERS)) {
            return res.status(400).json({ message: "Team is full" });
        }
        const existing = (team.joinRequests || []).find((r) => r.user.toString() === userId && r.status === "pending");
        if (existing) return res.status(400).json({ message: "Join request already pending" });

        team.joinRequests.push({ user: userId, status: "pending" });
        await team.save();
        res.json({ message: "Join request sent", team });
    } catch (error) {
        res.status(500).json({ message: "Failed to request joining team" });
    }
};

const approveJoinRequest = async (req, res) => {
    try {
        if (!isValidId(req.params.id) || !isValidId(req.params.userId)) {
            return res.status(400).json({ message: "Invalid id" });
        }
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: "Team not found" });
        if (team.owner.toString() !== req.user.userId) return res.status(403).json({ message: "Only the team owner can approve requests" });

        const request = (team.joinRequests || []).find((r) => r.user.toString() === req.params.userId && r.status === "pending");
        if (!request) return res.status(404).json({ message: "Pending join request not found" });

        const updated = await Team.findOneAndUpdate(
            { _id: team._id, members: { $ne: req.params.userId }, $expr: { $lt: [{ $size: "$members" }, "$maxMembers"] } },
            {
                $addToSet: { members: req.params.userId },
                $set: { "joinRequests.$[req].status": "approved" }
            },
            {
                returnDocument: "after",
                arrayFilters: [{ "req.user": req.params.userId, "req.status": "pending" }]
            }
        );

        if (!updated) {
            return res.status(400).json({ message: "Team is full or request could not be approved" });
        }

        await updated.populate("owner", "name");
        await updated.populate("members", "name");
        await updated.populate("joinRequests.user", "name");
        res.json({ message: "Join request approved", team: updated });
    } catch (error) {
        res.status(500).json({ message: "Failed to approve join request" });
    }
};

const rejectJoinRequest = async (req, res) => {
    try {
        if (!isValidId(req.params.id) || !isValidId(req.params.userId)) {
            return res.status(400).json({ message: "Invalid id" });
        }
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: "Team not found" });
        if (team.owner.toString() !== req.user.userId) return res.status(403).json({ message: "Only the team owner can reject requests" });

        const request = (team.joinRequests || []).find((r) => r.user.toString() === req.params.userId && r.status === "pending");
        if (!request) return res.status(404).json({ message: "Pending join request not found" });

        request.status = "rejected";
        await team.save();
        await team.populate("owner", "name");
        await team.populate("members", "name");
        await team.populate("joinRequests.user", "name");
        res.json({ message: "Join request rejected", team });
    } catch (error) {
        res.status(500).json({ message: "Failed to reject join request" });
    }
};

const removeMember = async (req, res) => {
    try {
        if (!isValidId(req.params.id) || !isValidId(req.params.userId)) {
            return res.status(400).json({ message: "Invalid id" });
        }
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: "Team not found" });
        if (team.owner.toString() !== req.user.userId) return res.status(403).json({ message: "Only the team owner can remove members" });
        if (req.params.userId === team.owner.toString()) return res.status(400).json({ message: "Owner cannot be removed" });
        if (!team.members.some((m) => m.toString() === req.params.userId)) return res.status(404).json({ message: "Member not found in team" });

        team.members = team.members.filter((m) => m.toString() !== req.params.userId);
        await team.save();
        await team.populate("owner", "name");
        await team.populate("members", "name");
        await team.populate("joinRequests.user", "name");
        res.json({ message: "Member removed", team });
    } catch (error) {
        res.status(500).json({ message: "Failed to remove member" });
    }
};

const transferOwnership = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid team id" });
        const newOwnerId = asString(req.body?.newOwnerId);
        if (!isValidId(newOwnerId)) return res.status(400).json({ message: "Invalid new owner id" });

        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: "Team not found" });
        if (team.owner.toString() !== req.user.userId) return res.status(403).json({ message: "Only the team owner can transfer ownership" });
        if (!team.members.some((m) => m.toString() === newOwnerId)) return res.status(400).json({ message: "New owner must be a team member" });

        team.owner = newOwnerId;
        await team.save();
        await team.populate("owner", "name");
        await team.populate("members", "name");
        await team.populate("joinRequests.user", "name");
        res.json({ message: "Ownership transferred", team });
    } catch (error) {
        res.status(500).json({ message: "Failed to transfer ownership" });
    }
};

const leaveTeam = async (req, res) => {
    try {
        if (!isValidId(req.params.id)) return res.status(400).json({ message: "Invalid team id" });
        const team = await Team.findById(req.params.id);
        if (!team) return res.status(404).json({ message: "Team not found" });

        if (!team.members.some((m) => m.toString() === req.user.userId)) {
            return res.status(400).json({ message: "You are not a member of this team" });
        }
        if (team.owner.toString() === req.user.userId) {
            return res.status(400).json({ message: "Team owner cannot leave the team. Transfer ownership first." });
        }

        team.members = team.members.filter((member) => member.toString() !== req.user.userId);
        await team.save();
        res.json({ message: "Left team successfully", team });
    } catch (error) {
        res.status(500).json({ message: "Failed to leave team" });
    }
};

module.exports = {
    createTeam,
    getTeams,
    updateTeam,
    deleteTeam,
    joinTeam,
    approveJoinRequest,
    rejectJoinRequest,
    removeMember,
    transferOwnership,
    leaveTeam
};
