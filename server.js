import http from 'http';
import app from './src/app.js';
import 'dotenv/config';
import { testDbConnection, closeDbConnection } from './src/core/database/postgres.js';
//import whatsapp_ctrl from './src/modules/whatsapp/whatsapp.ctrl.js';
import { initBrowser, closeBrowser } from './src/core/services/puppeteer.js';

process.stdout.write('\x1B[2J\x1B[3J\x1B[H');
const PORT = process.env.PORT || 3000;
const server = http.createServer(app);

const startServer = async () => {
    try {
        await testDbConnection();
        await initBrowser();
        process.once('SIGUSR2', async () => {
            console.log('\n\n======== [Nodemon] 🛑🛑 Reiniciando servidor...');            
            server.closeAllConnections();
            try {
                if (closeDbConnection) await closeDbConnection(); 
                await closeBrowser();
                console.log('======== 🔌 Conexiones a bases de datos y Chromium cerradas.');
            } catch (err) {
                console.error('Error cerrando bases de datos:', err);
            }           
            server.close(() => {                
                console.log('======== 💀 Proceso viejo terminado limpiamente.');
                process.kill(process.pid, 'SIGUSR2'); 
            });
        });
        
        process.on('SIGINT', async () => {
            server.closeAllConnections();
            try {
                if (closeDbConnection) await closeDbConnection();
                await closeBrowser();
            } catch (err) {
                console.error('Error cerrando base de datos:', err);
            }
            server.close();
            process.exit(0);
        });
        
        server.listen(PORT, () => {
            console.log(`\n===============\n[Core] ✅✅ Sistema inicializado en puerto ${PORT}.`);
            /*whatsapp_ctrl.api.whatsapp_listener();*/
        });
        
    } catch (error) {
        console.error(`\n===============\n[Fatal Error]`, error);
        process.exit(1);
    }
};

startServer();