import express from "express";
const router = express.Router();
import domainController from "../controllers/web/domainController.js";
import apiVerification from "../services/apiVerification.js";

router.use(apiVerification);
router.get('/domains', domainController.congregations);

export default router;
