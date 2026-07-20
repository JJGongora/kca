import mysql from 'mysql2/promise';
import pg from 'pg';

const mariaDb = await mysql.createConnection({
    host: 'localhost', user: 'root', password: 'GNRDJR02050323h!', database: 'Haciendas'
});
const pgPool = new pg.Pool({
    host: 'localhost', user: 'eurynoma_admin', password: 'GNRDJR02050323h!936877539', database: 'kca'
});
const CONGREGATION_ID = 'd0a99f18-327e-44cc-8ba7-8c122c5cf916'; 


const toLower = (str) => (str ? str.toLowerCase().trim() : null);
const toSnakeCase = (str) => {
    if (!str) return null;
    return str
        .replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
        .replace(/^_/, '') 
        .toLowerCase()
        .trim();
};

const parseDate = (dateStr) => {
    if (!dateStr) return null;
    const cleanDate = dateStr.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) {
        return cleanDate;
    }
    return null; 
};

async function ejecutarMigracion() {
    console.log("🚀 Iniciando súper migración de MariaDB a PostgreSQL...");
    const [oldPersons] = await mariaDb.execute('SELECT * FROM Persons');
    const client = await pgPool.connect();

    const serviceGroupCache = new Map();

    try {
        await client.query('BEGIN');

        for (const row of oldPersons) {
            // 1. DATOS BÁSICOS
            const name = toLower(row.Name);
            const lastname = toLower(row.Lastname);
            const display_name = toLower(row.PreferredName) || name;
            const gender = toLower(row.Gender) || 'unknown'; 
            const hope = toSnakeCase(row.Hope);
            const address = toLower(row.Address);
            const email = toLower(row.eMail);
            const phone = row.Tel ? row.Tel.trim() : null;
            
            const birth_date = parseDate(row.BirthDate);
            const baptism_date = parseDate(row.BaptismDate);

            // 2. CLASIFICACIÓN DE ESTADOS
            let spiritual_status = 'publisher'; 
            let designations = [];
            let is_removed = false;
            let is_reproved = false;
            let is_inactive = false;

            if (row.SpiritualStatus) {
                const statusParts = row.SpiritualStatus.split(';');
                for (const part of statusParts) {
                    const cleanPart = toSnakeCase(part);
                    // Añadimos 'reproved' a las validaciones de estado base
                    if (['inactive', 'publisher', 'unbaptized_publisher', 'irregular', 'removed', 'reproved'].includes(cleanPart)) {
                        spiritual_status = cleanPart;
                        if (cleanPart === 'removed') is_removed = true;
                        if (cleanPart === 'reproved') is_reproved = true;
                        if (cleanPart === 'inactive') is_inactive = true;
                    } else if (cleanPart) {
                        designations.push(cleanPart); 
                    }
                }
            }

            if (row.Enrollments) {
                const enrollmentsParts = row.Enrollments.split(';');
                for (const part of enrollmentsParts) {
                    const cleanPart = toSnakeCase(part);
                    if (cleanPart && !designations.includes(cleanPart)) {
                        designations.push(cleanPart);
                    }
                }
            }

            // 3. PARSEO DEL NÚMERO DE GRUPO
            let rawGroupNum = null;
            if (row.ServiceGroup) {
                const match = row.ServiceGroup.toString().match(/-?\d+/);
                if (match) rawGroupNum = parseInt(match[0], 10);
            }

            // 4. REGLA DE NEGOCIO: ¿ESTÁ ACTIVO EL USUARIO?
            const is_deceased = (row.Deceased && row.Deceased.trim().length > 0);
            const is_archived_by_group = (rawGroupNum === 0);
            
            // False si: Falleció, es inactivo, fue removido, censurado, o está en el grupo 0
            const is_active = !(is_deceased || is_inactive || is_removed || is_reproved || is_archived_by_group);

            // 5. REGLA DE NEGOCIO: ASIGNACIÓN DE GRUPO
            let serviceGroupId = null;
            
            // NO se asigna grupo si: falleció, removido, censurado, o grupo es 0 o -1
            const shouldHaveGroup = !(is_deceased || is_removed || is_reproved || rawGroupNum === 0 || rawGroupNum === -1);

            if (shouldHaveGroup && rawGroupNum !== null && rawGroupNum > 0) {
                if (serviceGroupCache.has(rawGroupNum)) {
                    serviceGroupId = serviceGroupCache.get(rawGroupNum);
                } else {
                    const sgCheck = await client.query(
                        'SELECT id FROM service_groups WHERE group_number = $1 AND congregation = $2',
                        [rawGroupNum, CONGREGATION_ID]
                    );
                    
                    if (sgCheck.rows.length > 0) {
                        serviceGroupId = sgCheck.rows[0].id;
                    } else {
                        console.log(`✨ Creando Grupo de Servicio #${rawGroupNum}...`);
                        const sgInsert = await client.query(
                            'INSERT INTO service_groups (group_number, congregation, is_active) VALUES ($1, $2, true) RETURNING id',
                            [rawGroupNum, CONGREGATION_ID]
                        );
                        serviceGroupId = sgInsert.rows[0].id;
                    }
                    serviceGroupCache.set(rawGroupNum, serviceGroupId);
                }
            }

            // 6. HISTORIAL LEGACY
            let legacyText = row.Assignments || '';
            if (row.DesignationHistory) legacyText += `\n[Historial Designaciones]: ${row.DesignationHistory}`;
            if (row.SpiritualStatusHistory) legacyText += `\n[Historial Espiritual]: ${row.SpiritualStatusHistory}`;
            const legacy_assignments = legacyText.trim() || null;

            // 7. INSERCIÓN EN POSTGRESQL
            const insertPersonQuery = `
                INSERT INTO persons 
                (name, lastname, display_name, gender, hope, spiritual_status, birth_date, baptism_date, address, email, phone, congregation, service_group, is_active, legacy_assignments, legacy_id)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
                RETURNING id;
            `;
            const personValues = [
                name, lastname, display_name, gender, hope, spiritual_status, 
                birth_date, baptism_date, address, email, phone, 
                CONGREGATION_ID, serviceGroupId, is_active, legacy_assignments, 
                row.ID
            ];
            
            const personResult = await client.query(insertPersonQuery, personValues);
            const newPersonId = personResult.rows[0].id;

            for (const desig of designations) {
                await client.query(`
                    INSERT INTO designations (person, type) 
                    VALUES ($1, $2)
                `, [newPersonId, desig]);
            }

            if (row.EmergencyContact) {
                const ecParts = row.EmergencyContact.split(';');
                const ecName = toLower(ecParts[0]);
                const ecKinship = ecParts[1] ? toLower(ecParts[1]) : null;
                const ecPhone = ecParts[2] ? ecParts[2].trim() : null;

                if (ecName) {
                    await client.query(`
                        INSERT INTO emergency_contacts (person, name, kinship, phone)
                        VALUES ($1, $2, $3, $4)
                    `, [newPersonId, ecName, ecKinship, ecPhone]);
                }
            }
        }

        await client.query('COMMIT'); 
        console.log("✅ ¡Migración completada con éxito!");

    } catch (error) {
        await client.query('ROLLBACK'); 
        console.error("❌ Error mortal. Haciendo rollback para mantener la BD limpia.", error);
    } finally {
        client.release();
        await mariaDb.end();
        await pgPool.end();
    }
}

ejecutarMigracion();