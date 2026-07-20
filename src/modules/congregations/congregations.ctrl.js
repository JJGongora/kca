import congregations_services from "./congregations.service.js";
import filterHelper from "../../core/utils/filterHelper.js";
import jwt from "jsonwebtoken";
import usersServices from "../users/users.service.js";

const congregations_ctrl = {

    api: {
        list: async(req, res, next) => {
            try {
                const filters = await filterHelper.cleanEmptyFields(req?.query);
                const result = await congregations_services.list();
                return res.status(200).send({success: true, congregations: result?.rows});
            } catch (error) {
                next(error);
            }
        },

        switch: async(req, res, next) => {
            try {
                const data = await filterHelper.cleanEmptyFields(req?.body);
                const current_session = req?.user_session;
                const new_session = await usersServices.get.sessionData(
                    await usersServices.get.userData({username: current_session?.username}),
                    data?.target
                );

                const jwt_token = jwt.sign(
                    { user_session: new_session },
                    process.env.JWT_SECRET,
                    { expiresIn: process.env.JWT_EXPIRATION }
                );

                res.cookie("jwt", jwt_token, {
                    expires: new Date(Date.now() + parseInt(process.env.JWT_COOKIE_EXPIRATION) * 24 * 60 * 60 * 1000),
                    path: "/", 
                    httpOnly: true,
                    //secure: (req?.host?.includes(process.env.HOST_IP))
                });

                return res.status(200).send({
                    success: true,
                    message: `${new_session?.name || new_session?.display_name} ha cambiado a
                        la vista de la congregación ${new_session?.current_congregation?.name}-${new_session?.current_congregation?.location}`
                });
            } catch (error) {
                next(error);
            }
        },
    }

};

export default congregations_ctrl;