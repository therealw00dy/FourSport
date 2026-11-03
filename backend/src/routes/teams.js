// Fantasy team rotes /api/teams

const express = require("express");
const Team = require("../models/Team");
const Player = require("../models/Player");

const router = express.Router();

// All teams
router.get("/", async (req, res) => {
    const teams = await Team.find();
    res.json(teams);
});

// One team plus full roster across 4 sports
router.get("/:id", async (req, res) => {
    const team = await Team.findById(req.params.id);
    if (!team) {
        return res.status(404).json ({ error: "Team not found" });
    }

    const roster = await Player.find({ fantasyTeam: team._id }).sort({ sport: 1, position: 1});
    res.json({ team, roster });
});

// CREATE a team
router.post("/", async (req, res) => {
    const { name, owner } = req.body;
    const team = await Team.create({ name, owner });
    res.status(201).json(team);
});

// UPDATE team (name / owner change)
router.put("/:id", async (req, res) => {
    const { name, owner } = req.body;
    const team = await Team.findByIdAndUpdate(
        req.params.id,
        { name, owner },
        { new: true, runValidators: true }
    );
    if (!team) {
        return res.status(404).json({ error: "Team not found" });
    }
    res.json(team);
});

// DELETE a team
// Players get sent to free agency
router.delete("/:id", async (req, res) => {
    const team = await Team.findByIdAndDelete(req.params.id);
    if (!team) {
        return res.status(404).json({ error: "Team not found" });
    }
    
    const result = await Player.updateMany ({ fantasyTeam: team._id }, { fantasyTeam: null });
    res.json({ message: "Team deleted", playersReleased: result.modifiedCount });
});

module.exports = router;

