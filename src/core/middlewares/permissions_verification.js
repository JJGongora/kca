import misc from "../utils/misc.js";

const permissionsMiddleware = {
    check: (required_permissions, fetchResourceFn = null) => {
        return async(req, res, next) => {
            try {
                if(!res?.locals?.user_session) { 
                    const error = new Error(res?.locals?.t("errors:403.not-session"));
                    error.statusCode = 403;
                    throw error; 
                }

                const req_perms = Array.isArray(required_permissions) 
                    ? required_permissions 
                    : [ required_permissions ];

                let resource = {};
                if (fetchResourceFn) {
                    resource = await fetchResourceFn(req, res);
                    
                    if (!resource) {
                        const error = new Error(res?.locals?.t("errors:404.not-found") || "Recurso no encontrado");
                        error.statusCode = 404;
                        throw error;
                    }
                }

                const granted = misc.permissions.evaluate_context(
                    req_perms, 
                    res?.locals?.user_session, 
                    resource
                ); //console.log(granted);
                
                const hasAccess = req_perms.some(perm => granted.includes(perm));

                if(hasAccess) {
                    if (fetchResourceFn) {
                        res.locals.fetchedResource = resource;
                    }
                    res.locals.granted_permissions = granted;
                    return next();
                } else {
                    const error = new Error(res?.locals?.t("errors:403.not-permission"));
                    error.statusCode = 403;
                    throw error; 
                }

            } catch (error) {
                next(error);
            }
        };
    }
}

export default permissionsMiddleware;