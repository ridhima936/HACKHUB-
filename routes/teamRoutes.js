const express = require("express");
const {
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
} = require("../controllers/teamController");

const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", getTeams);
router.post("/", authMiddleware, createTeam);
router.patch("/:id", authMiddleware, updateTeam);
router.delete("/:id", authMiddleware, deleteTeam);
router.post("/:id/join", authMiddleware, joinTeam);
router.post("/:id/leave", authMiddleware, leaveTeam);
router.post("/:id/requests/:userId/approve", authMiddleware, approveJoinRequest);
router.post("/:id/requests/:userId/reject", authMiddleware, rejectJoinRequest);
router.delete("/:id/members/:userId", authMiddleware, removeMember);
router.post("/:id/transfer-owner", authMiddleware, transferOwnership);

module.exports = router;
