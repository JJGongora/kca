import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASS,
    database: process.env.DB_NAME,
    
    max: 20, // Número máximo de conexiones simultáneas.
    idleTimeoutMillis: 30000, // Cierra conexiones inactivas después de 30s.
    connectionTimeoutMillis: 2000, // Tiempo máximo esperando para conectarse.
});

pool.on('error', (err, client) => {
    console.error('\n===============\n[PostgreSQL Error] ❗❗ Un error inesperado ocurrió en una conexión inactiva:\n', err);
    process.exit(-1);
});

export const testDbConnection = async () => {
    try {
        const client = await pool.connect();
        console.log(`\n===============\n[PostgreSQL] ✅✅ Conexión establecida con éxito a la base de datos: ${process.env.DB_NAME}.`);
        client.release();
    } catch (error) {
        console.error('\n===============\n[PostgreSQL Fatal] ❗❗ No se pudo conectar a la base de datos:\n', error.message);
        process.exit(1);
    }
};

export const closeDbConnection = async () => {
    try {
        await pool.end();
        console.log('\n===============\n[PostgreSQL] ✅✅ Pool de conexiones cerrado limpiamente.');
    } catch (error) {
        console.error('\n===============\n[PostgreSQL Error] ❗❗ Falla al intentar cerrar el pool:\n', error.message);
    }
};

export const query = (text, params) => {
    return pool.query(text, params);
};

export const getClient = async () => {
    const client = await pool.connect();
    return client;
};