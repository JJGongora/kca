import express from 'express';
import helmet from 'helmet';
import expressLayouts from 'express-ejs-layouts';
import path from 'path';
import cors from "cors";
import cookieParser from 'cookie-parser';
import { fileURLToPath } from "url";

import { globalErrorHandler } from './core/middlewares/errorHandler.js';
import mainRouter from "./core/routes.js";
import i18nMiddleware from './core/i18n.js';
import sessionMiddleware from './core/middlewares/sessionLocals.js';
import IconHelper from './core/middlewares/iconHelper.js';
import { response_formatter } from './core/middlewares/response_formatter.js';

process.on('unhandledRejection', (reason, promise) => {
    console.error("\n\n\n\n======== [Promesa rechazada] ❗❗\n", reason); 
});
process.on('uncaughtException', (error) => {
    console.error("\n\n\n\n======== [Excepción atrapada] ❗❗\n", error); 
});

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.disable('x-powered-by');
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
    origin: [
        `127.0.0.1:${process.env.PORT}`,
        `https://eurynoma.com`,
        `https://www.levount.com`,
        `http://assets.kca.eurynoma.com`,
        `http://192.168.1.11:${process.env.PORT}`,
    ],
    methods: ['GET', 'POST', 'OPTIONS', 'DELETE', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.text());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(cookieParser());

app.set('views', path.join(process.cwd(), 'src/core/views'));
app.set('view engine', 'ejs');
if (!process?.env?.APP_ASSETS_ADDRESS) {
    console.log("\n===============\n[Express] ℹ️ℹ️ Se está utilizando Express para servir archivos estáticos.");
    app.use('/', express.static(path.join(__dirname, '../assets')));
    app.use('/intl-input', express.static(path.join(__dirname, '../node_modules/intl-tel-input')));
    app.use(`/tom-select`, express.static(path.join(__dirname, '../node_modules/tom-select')));

    app.use((req, res, next) => {
        if (req.path.match(/\.(jpg|jpeg|png|gif|svg|ico|css|js|woff|woff2|ttf|webm|mp4)$/i)) {
            return res.status(404).send('Archivo estático no encontrado');
        }
        next();
    });
}

app.use(i18nMiddleware);
app.use(sessionMiddleware.initSession);
app.use(IconHelper.inject);
app.use(response_formatter);

app.use(expressLayouts);
app.set('layout extractScripts', true);
app.set('layout extractStyles', true);
app.set('layout extractMetas', true);

app.use('/', mainRouter);
app.use((req, res, next) => {
    const error = new Error(req?.t(`errors:404.description`));
    error.statusCode = 404;
    next(error);
});
app.use(globalErrorHandler);

export default app;