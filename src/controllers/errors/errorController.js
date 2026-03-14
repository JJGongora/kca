const sendErrorAPI = (err, req, res) => {
    if (process.env.ENVIRONMENT == 'development') {
        return res.status(err.statusCode).json({
            success: false,
            status: err.status,
            error: err,
            message: err.message,
            stack: err.stack
        });
    }

    if (err.isOperational) {
        return res.status(err.statusCode).json({
            success: false,
            status: err.status,
            message: err.message
        });
    }

    console.error('ERROR 💥', err);
    return res.status(500).json({
        success: false,
        status: 'error',
        message: 'Something went wrong on the server side.'
    });
};

const sendErrorWeb = (err, req, res) => {
    let title = 'SYSTEM_ERROR';
    let description = 'Critical failure in runtime execution.';
    let button = { text: 'RETRY_CONNECTION', url: '/' };

    if (err.statusCode == 404) {
        title = 'RUTA_NO_ENCONTRADA';
        description = `El endpoint solicitado <strong>${req.originalUrl}</strong> no figura en la tabla de enrutamiento del servidor.`;
        button = { text: 'VOLVER_AL_INICIO', url: '/admin/dashboard' };
    } 
    else if (err.statusCode == 403) {
        title = 'ACCESO_DENEGADO'; 
        description = 'Credenciales de seguridad insuficientes para el alcance de este recurso.';
        button = { text: 'REGRESAR_SEGURO', url: '/admin/dashboard' };
    }
    else if (err.statusCode == 401) {
        title = 'SESION_EXPIRADA';
        description = 'El token de autenticación ha caducado o es inválido.';
        button = { text: 'RE_AUTENTICAR', url: '/auth/login' };
    }
    else {
        description = err.message || "Estamos experimentando inestabilidad interna. Consulte los registros del sistema.";
    }

    res.status(err.statusCode).render('pages/error', {
        title: `ERR: ${err.statusCode}`,
        layout: 'layouts/main',
        
        error: {
            code: err.statusCode,
            title: title,
            description: description,
            button: button,
            
            meta: {
                requestId: (Math.random().toString(36).substring(7)).toUpperCase(),
                timestamp: new Date().toISOString(),
                method: req.method,
                path: req.originalUrl,
                ip: req.ip,
                user: res.locals.userSession ? `${res.locals.userSession.username} [ID:${res.locals.userSession.id}]` : 'GUEST',
                env: process.env.ENVIRONMENT
            }
        },
        
        err: (process.env.ENVIRONMENT == 'development' || res.locals.userSession?.accessLevel >= 10) ? err.stack : null
    });
};

const globalErrorHandler = (err, req, res, next) => {
    err.statusCode = err.statusCode || 500;
    err.status = err.status || 'error';

    if (process.env.ENVIRONMENT == 'development') {
        console.error('🔥 ERROR LOG:', err);
    }

    const isApiRoute = req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/services');
    const isAsset = /\.(css|js|png|jpg|ico|svg|webp|jpeg|woff|woff2|ttf)$/i.test(req.originalUrl);
    const wantsHtml = req.accepts('html');

    if (isApiRoute || isAsset || !wantsHtml) {
        if (isAsset) return res.status(err.statusCode).send('Resource not found.');
        return sendErrorAPI(err, req, res);
    }

    return sendErrorWeb(err, req, res);
};

export default globalErrorHandler;