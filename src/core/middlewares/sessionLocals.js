import jwt from "jsonwebtoken";
import { v4 as uuidv4 } from "uuid";

import redis_client from "../database/redis.js";
import usersServices from "../../modules/users/users.service.js";
import misc from "../utils/misc.js";
import * as utilities from "../utils/utilities.js";

const sessionMiddleware = {
    initSession: async (req, res, next) => {
        try {
            // =================================
            //   Adición de variables globales
            // =================================

            res.locals.assets_address = process?.env?.APP_ASSETS_ADDRESS || '';
            res.locals.app_name = process?.env?.APP_NAME_PUBLIC;
            res.locals.date = new Date();
            res.locals.turnstileSiteKey = (req?.host == `192.168.1.11:${process.env.PORT}`)
                ? process?.env?.TURNSTILE_PUBLIC_TEST
                : process?.env?.TURNSTILE_PUBLIC;
            res.locals.current_path = req?.path;
            res.locals.language = req?.cookies?.i18next;

            // =================================
            //   Excepciones de ejecución
            // =================================
            const public_routes = ['/login', '/webhooks', '/api/auth/login'];
            const is_public_route = public_routes.some(route => req?.path?.startsWith(route));
            
            // =================================
            //   Manejo de ausencia de token
            // =================================
            const jwtToken = req?.cookies?.jwt; 
            if (!jwtToken) {
                res.locals.user_session = null;
                if (is_public_route) return next();
                return res.redirect(`/login`);
            }

            // =================================
            //   Construcción de la sesión
            // =================================
            const decodedJwtToken = jwt.verify(jwtToken, process.env.JWT_SECRET); //console.log(decodedJwtToken);
            const session_user = decodedJwtToken?.user_session?.username;
            const session_version = decodedJwtToken?.user_session?.session_version?.toString() || "1";                

            let session_current_version = await redis_client.get(`session_v:${session_user}`);
        
            if (!session_current_version || session_current_version != session_version) { 

                const userData = await usersServices.get.userData({username: session_user});
                
                if(!userData?.is_active || !userData) {
                    res.clearCookie('jwt');
                    if (is_public_route) return next();
                    return res.redirect(`/login`);
                }                  

                session_current_version = userData?.session_version?.toString() || "1";
                await redis_client.set(`session_v:${userData?.username}`, session_current_version, {
                    EX: 3600 
                });

                const active_congregation = decodedJwtToken?.user_session?.current_congregation?.id;

                const sessionData = await usersServices.get.sessionData(userData, active_congregation);
                const newJwtToken = jwt.sign(
                    { user_session: sessionData },
                    process.env.JWT_SECRET,
                    { expiresIn: process.env.JWT_EXPIRATION }
                );
                res.cookie("jwt", newJwtToken, {
                    expires: new Date(Date.now() + parseInt(process.env.JWT_COOKIE_EXPIRATION) * 24 * 60 * 60 * 1000),
                    path: "/", 
                    httpOnly: true,
                    secure: process.env.NODE_ENV == 'production'
                });

                req.user_session = sessionData;
                res.locals.user_session = sessionData;
                //console.log(`\n\n[Session Locals]:\nNueva sesión encontrada:\n`, sessionData);

            } else {
                req.user_session = decodedJwtToken?.user_session;
                res.locals.user_session = decodedJwtToken?.user_session;
            }
            
            res.locals.misc = misc;
            res.locals.utilities = utilities;

            return next();

        } catch (error) {
            console.error('\n\n\n\n======== ❗❗ [Session Services] Error al procesar la sesión del usuario:\n', error);
            res.clearCookie('jwt');
            
            const public_routes = ['/login', '/webhooks', '/api/auth/login'];
            if (public_routes.some(route => req?.path?.startsWith(route))) {
                res.locals.user_session = null;
                return next();
            }
            
            return res.redirect(`/login`);
        }
    },

    denySession: async(req, res, next) => {
        // Este middleware impide que un usuario acceda a cierto recurso si tiene una sesión activa.

        return (res?.locals?.user_session) 
            ? res.redirect("/")
            : next()
        ;
    },

    adminSession: async(req, res, next) => {
        // Este middleware impide que un usuario que no sea administrativo acceda al contenido.

        return (!res?.locals?.user_session?.roles?.some(role => role.id > 1)) 
            ? res.redirect("/")
            : next()
        ;
    },

    active_session: async(req, res, next) => {
        // Este middleware redirecciona al home si el usuario no cuenta con una sesión activa.
            
        if (!res?.locals?.user_session) {
            if (req?.originalUrl?.startsWith('/api')) {
                return res.status(403).send({sucess: false});
            } else {
                return res.redirect("/")
            }
        }
        return next()
    },
};

export default sessionMiddleware;