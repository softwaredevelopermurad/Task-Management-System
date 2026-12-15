"use strict";

const express = require("express");
const controller = require("../controllers/dashboard");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, controller.getDashboard);

module.exports = router;
