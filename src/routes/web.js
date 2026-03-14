import express from "express";
const router = express.Router();
import domainController from "../controllers/web/domainController.js";

router.get('/', (req, res) => {
    try {
        res.render('login');
    } catch (error) {
        console.error(error);
    }
});


export default router;