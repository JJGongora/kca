import filterHelper from "../../core/utils/filterHelper.js";
import authServices from "./auth.service.js";
import jwt from "jsonwebtoken";
import redis_client from "../../core/database/redis.js";

const auth_ctrl = {

    login: async (req, res, next) => {
        try {
            
            if(res?.locals?.user_session) {
                throw({statusCode: 400, message: `Ya cuenta con una sesión activa.`});
            }

            const data = await filterHelper.cleanEmptyFields(req?.body);
            const user_session = await authServices.login(data);

            const token = jwt.sign(
                { user_session },
                process.env.JWT_SECRET,
                { expiresIn: process.env.JWT_EXPIRATION }
            );
            const cookieParams = {
                expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRATION * 24 * 60 * 60 * 1000),
                path: "/",
                httpOnly: true,
                //secure: (req?.host?.includes(process.env.HOST_IP))
            };
            res.cookie("jwt", token, cookieParams);
            req.user_session = user_session;
            res.locals.user_session = user_session;
            await redis_client.set(`session_v:${user_session?.username}`, user_session?.session_version?.toString(), {
                EX: 3600 
            });

            return res.status(200).send({success: true, session: [ user_session?.username, user_session?.name ]});

        } catch(error) {
            next(error);
        }
    },

    logout: async(req, res, next) => {
        try {
            res.clearCookie('jwt');
            await redis_client.del(`session_v:${res?.locals?.user_session?.username}`);
            return res.redirect('/login');
        } catch (error) {
            next(error);
        }
    }

};

export default auth_ctrl;