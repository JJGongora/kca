import express from "express";
const router = express.Router();

import webRoutes from "./web.js";
router.use("/", webRoutes);

import apiRoutes from "./api.js";
router.use("/api", apiRoutes);

import servicesRoutes from "./services.js";
router.use("/services", servicesRoutes);

import authRoutes from "./auth.js";
router.use("/api/auth", authRoutes);

export default router;