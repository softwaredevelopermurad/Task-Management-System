"use strict";

/**
 * routers/dashboard.js
 * ------------------------------------------------------------
 * GET /api/v1/dashboard → protect → getDashboard
 * Ana səhifənin xülasəsi (bax: controllers/dashboard.js).
 * Query/body parametri yoxdur, ona görə validate da yoxdur.
 */

const express = require("express");
const controller = require("../controllers/dashboard");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/", protect, controller.getDashboard);

module.exports = router;
