import { Router } from 'express';
import sessionMiddleware from '../../core/middlewares/sessionLocals.js';
import passkeys_ctrl from './passkeys.ctrl.js';

const router = Router();

router.get(`/register/options`, sessionMiddleware.active_session, passkeys_ctrl.register.generate_options);
router.get(`/register/verify`, sessionMiddleware.active_session, passkeys_ctrl.register.verify);

router.post(`/login/options`, sessionMiddleware.denySession, passkeys_ctrl.login.generate_options);
router.post(`/login/verify`, sessionMiddleware.denySession, passkeys_ctrl.login.verify);

export default router;