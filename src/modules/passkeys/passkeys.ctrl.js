import passkeys_services from "./passkeys.service.js";

const passkeys_ctrl = {

    register: {
        generate_options: async(req, res, next) => {
            try {
                const user = res?.locals?.user_session?.id;
                const options = await passkeys_services.register.generate_options(user);
                res.locals.user_session.current_challenge = options.challenge;
                res.status(200).send(options);
            } catch (error) {
                next(error);
            }
        },

        verify: async(req, res, next) => {
            try {
                
            } catch (error) {
                next(error);
            }
        },
    },

    login: {
        generate_options: async(req, res, next) => {
            try {
                
            } catch (error) {
                next(error);
            }
        },

        verify: async(req, res, next) => {
            try {
                
            } catch (error) {
                next(error);
            }
        },
    }

};

export default passkeys_ctrl;