const pageController = {

    home: async(req, res, next) => {
        try {
            res.render('pages/home', {
                title: `${congregation || 'KCA'} | Inicio`,
                page: 'home',
                userSession: res?.locals?.userSession || null
            });
        } catch (error) {
            next(error);
        }
    }

};

export default pageController;