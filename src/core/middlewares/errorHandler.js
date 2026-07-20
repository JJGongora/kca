import { error_parser } from "../utils/error_parser.js";

export const globalErrorHandler = (err, req, res, next) => {
    let debug_permission = res?.locals?.user_session?.permissions?.includes(`system:debug`) || res?.locals?.user_session?.roles?.some(role => role?.name === 'developer');

    err = error_parser(err);

    if (err?.statusCode != 404) {
        console.error(`\n\n\n\n======== [Error detectado] ❗❗\n[${res?.locals?.user_session?.name || 'Invitado'}: ${(new Date())?.toLocaleString()}]\n${err.pgConsoleFormat || err.message}\n\n\n\n`);
        if (process.env.NODE_ENV === 'development' && !err.isPgError) {
            console.error(err.stack);
        }
    }
    
    const statusCode = err.statusCode || 500;    
    const isClientError = statusCode >= 400 && statusCode < 500;
    const isApiRequest = req.originalUrl.startsWith('/api');
    const isAdmin = req.originalUrl.startsWith('/admin');
    const isAsset = /\.(css|js|png|jpg|ico|svg|webp|jpeg|woff|woff2|ttf|webm|mp4)$/i.test(req.originalUrl);    
    const wantsHtml = req.accepts('html');

    if (isApiRequest || isAsset || !wantsHtml) {
        return res.status(statusCode).json({
            success: false,
            error: {
                message: isClientError 
                    ? (err.isPgError ? ((debug_permission) ? err.message : req.t('errors:500.description')) : req.t(err.message))
                    : (debug_permission 
                        ? err.message
                        : req.t('errors:500.description')),
                
                ...((debug_permission) && { stack: err.stack }) 
            }
        });
    }

    return res.status(statusCode).render('pages/errors/general', {
        status_code: statusCode,
        message: isClientError 
            ? (err.isPgError ? err.message : req.t(err.message)) 
            : (statusCode === 500 ? req.t('errors:500.description') : err.message),
        layout: (isAdmin) ? `layouts/admin/main` : `layouts/public/main`,
        title: `${req?.t(`errors:${statusCode}.title`)} | ${(isAdmin) ? process.env.APP_NAME_ADMIN : process.env.APP_NAME_PUBLIC}`,
        stack: (debug_permission) ? err.stack : null
    });
};