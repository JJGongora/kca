import express from "express";
const router = express.Router();
import authController from "../controllers/api/authController.js";
import apiVerification from "../services/apiVerification.js";

router.use(apiVerification);
router.post('/login', authController.login);
router.post('/verify', authController.verifyUser);

export default router;