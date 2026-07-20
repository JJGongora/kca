const website_ctrl = {

    home: async(req, res, next) => {
        try {
            
            //console.log(res?.locals?.user_session);
            return res.render(`pages/public/home`, {
                title: `Bienvenido | ${process.env.APP_NAME_PUBLIC}`
            });

        } catch (error) {
            next(error);
        }
    },

    auth: {
        login: async(req, res, next) => {
            try {
                if (res?.locals?.user_session) return res.redirect(`/`);

                return res.render(`pages/public/login`, {
                    title: `Iniciar sesión | ${process.env.APP_NAME_PUBLIC}`,
                    layout: `layouts/public/visitor`,
                    useTurnstile: true
                });
            } catch (error) {
                next(error);
            }
        }        
    }   

};

export default website_ctrl;