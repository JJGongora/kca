import userModel from "../../models/userModel.js";
import appError from "../../utils/appError.js";
import authHelper from "../../utils/authHelper.js";


const authController = {

    login: async(req, res, next) => {
        try {
            
            let { username, password, tenantid } = req?.body;
            let user = null;

            username = username.toLowerCase();
            const loginUser = await userModel.getLoginUser(req?.db, username);

            if (user?.length == 0) { 
                return res.status(400).send({ success: false, message: "Este usuario no se encuentra registrado." }); 
            } else {
                const passVerif = await authHelper.comparePass(password, loginUser?.[0]?.Password);
                if (!passVerif) { return res.status(400).send({ success: false, message: "Credenciales inválidas. Por favor, verifique su usuario y contraseña." }); }
                user = {
                    id: loginUser[0].ID,
                    name: loginUser[0].PreferredName,
                    passReset: loginUser[0].PasswordReset,
                    accessLevel: loginUser[0].AccessLevel,
                    roleGroups: loginUser[0].Permissions,
                    congregation: req.tenantName,
                    logo: req.logo,
                    tenantId: tenantid
                }
            }

            return res.status(200).send({ success: true, user: user });
        } catch (error) {
            next(error);
        }
    },

    verifyUser: async(req, res, next) => {
        try {
            const { userId } = req.body; console.log(req.db);
            const userVerification = await userModel.getUser(req?.db, userId);

            const verifiedUser = {
                id: userVerification?.[0]?.ID,
                name: userVerification?.[0]?.PreferredName,
                passReset: userVerification?.[0]?.PasswordReset,
                accessLevel: userVerification[0].AccessLevel,
                roleGroups: userVerification[0].Permissions,
                congregation: req.tenantName,
                logo: req.logo
            }; //console.log(userId, verifiedUser);

            return res.status(200).send({ success: true, user: verifiedUser });
        } catch (error) {
            next(error);
        }
    },

};

export default authController;