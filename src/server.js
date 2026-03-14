import express from "express";
import path from "path";
import routes from "./routes/index.js";
import { fileURLToPath } from "url";
import cookieParser from "cookie-parser";
import cors from "cors";
import expressLayouts from "express-ejs-layouts";
import tenantHandler from "./middlewares/tenantsHandler.js";
import globalErrorHandler from "./controllers/errors/errorController.js";
import appError from "./utils/appError.js";
//import initSession from "./middlewares/initSession.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pageTitle = process?.env?.FRONT_TITLE || "New project";
const developerAccessLevel = 10;

process.on('unhandledRejection', (reason, promise) => {
    // Manejo de errores de promesas rechazadas no controladas. 
    console.error("Rejected promise:", reason); 
});
process.on('uncaughtException', (error) => {
    // Manejo de errores de excepciones no atrapadas.
    console.error("Uncaught exception:", error); 
});

const app = express();
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, 'views'));

app.use(expressLayouts);
app.set('layout', 'layouts/main');       // Layout por defecto
app.set("layout extractScripts", true); //Envía a los scripts al final del body.
app.set("layout extractStyles", true);

app.use("/api", tenantHandler);

app.use(express.static(path.join(__dirname, '../public')));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.json());
//app.use(initSession);
app.use(routes);

// === Controlador de errores.
app.all(/(.*)/, (req, res, next) => {
    next(new appError(`No se ha encontrado la ruta ${req.originalUrl}.`, 404));
});
app.use(globalErrorHandler);

// === CORS
app.use(cors({
    origin: [`127.0.0.1:${process.env.PORT}`]
}));

export default app;