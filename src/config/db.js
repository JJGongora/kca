import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

const pools = {};

const getTenantDb = async(dbName) => {

    if (pools[dbName]) {
        return pools[dbName];
    }
    
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: dbName,
        port: process.env.DB_PORT || 3306,
        
        // Opciones de Resiliencia
        waitForConnections: true, // Si todas las conexiones están ocupadas, esperar.
        connectionLimit: 10,      // Máximo 10 conexiones simultáneas.
        queueLimit: 0,            // Cola infinita de peticiones.
        timezone: 'Z'
    });

    pools[dbName] = pool;
    return pool;
};

export default getTenantDb;