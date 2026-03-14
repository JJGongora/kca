import dotenv from "dotenv";
dotenv.config();
import app from "./src/server.js";
import cron from "node-cron";

const PORT = process.env.PORT || 3000;
const projectName = process.env.PROJECT || "Proyecto";

async function startSystem() {
    try {
        // ==========================
        // Cron jobs
        // ==========================
        // cron.schedule("*/15 * * * *", ejecutarTarea);
        app.listen(PORT, '0.0.0.0', () => { console.log(`\n\n\n\n\n\n===================\n${projectName}\nrunning at ${PORT} port\n===================`) });
    } catch (error) {
        console.error(`Error fatal al iniciar ${projectName}:`, error);
        process.exit(1); //Si falla la conexión a la DB, se cierra el proceso.
    }
}

await startSystem();