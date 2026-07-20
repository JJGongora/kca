import { Router } from 'express';
import auth_ctrl from './auth.ctrl.js';
import turnstile_verify from '../../core/middlewares/turnstileVerify.js';
const router = Router();

router.post(`/login`, turnstile_verify.verify, auth_ctrl.login);
router.get(`/logout`, auth_ctrl.logout);

export default router;