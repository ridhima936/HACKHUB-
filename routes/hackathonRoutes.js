const express = require("express");
const {
    getHackathons,
    getHackathon,
    recommendHackathons
} = require("../controllers/hackathonController");
const optionalAuth = require("../middleware/optionalAuth");

const router = express.Router();

router.get("/", getHackathons);
router.post("/recommend", optionalAuth, recommendHackathons);
router.get("/:id", getHackathon);

module.exports = router;
