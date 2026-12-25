const express = require("express");
const {
    getHackathons,
    getHackathon,
    recommendHackathons,
    bookmarkHackathon,
    unbookmarkHackathon,
    getSavedHackathons
} = require("../controllers/hackathonController");
const optionalAuth = require("../middleware/optionalAuth");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/", getHackathons);
router.get("/saved", authMiddleware, getSavedHackathons);
router.post("/recommend", optionalAuth, recommendHackathons);
router.post("/:id/bookmark", authMiddleware, bookmarkHackathon);
router.delete("/:id/bookmark", authMiddleware, unbookmarkHackathon);
router.get("/:id", getHackathon);

module.exports = router;
