import mysql from 'mysql2/promise';
import pg from 'pg';

const mariaDb = await mysql.createConnection({
    host: 'localhost', user: 'root', password: 'GNRDJR02050323h!', database: 'Haciendas'
});
const pgPool = new pg.Pool({
    host: 'localhost', user: 'eurynoma_admin', password: 'GNRDJR02050323h!936877539', database: 'kca'
});
const CONGREGATION_ID = 'd0a99f18-327e-44cc-8ba7-8c122c5cf916'; 

const migrateReports = async () => {
    const mysqlConn = mariaDb;
    const pgClient = await pgPool.connect();

    try {
        console.log(`\n======== [Iniciando Migración ETL] 🚀 ========`);
        console.log(`[ANTONIOJS: ${new Date().toLocaleString()}]`);
        
        // 1. FASE DE RECONOCIMIENTO
        console.log(`🔸 Construyendo mapas de traducción desde PostgreSQL...`);
        
        const personMap = {};
        const pgPersons = await pgClient.query('SELECT id, legacy_id FROM persons WHERE legacy_id IS NOT NULL');
        pgPersons.rows.forEach(row => {
            personMap[row.legacy_id] = row.id;
        });

        const groupMap = {};
        const pgGroups = await pgClient.query('SELECT id, group_number FROM service_groups WHERE group_number IS NOT NULL');
        pgGroups.rows.forEach(row => {
            groupMap[row.group_number] = row.id;
        });

        console.log(`   ✓ ${Object.keys(personMap).length} personas mapeadas.`);
        console.log(`   ✓ ${Object.keys(groupMap).length} grupos mapeados.\n`);

        // 2. FASE DE EXTRACCIÓN
        console.log(`🔸 Extrayendo reportes viejitos de MariaDB...`);
        const [rows] = await mysqlConn.execute(`
            SELECT Id, personId, reportDate, participated, totalCourses, 
                   isAuxiliarPioneer, isRegularPioneer, isSpecialPioneer, 
                   totalHours, remarks, editedBy, lastEdition, savedGroupId, savedStatus
            FROM personRecords
        `);
        console.log(`   ✓ ${rows.length} reportes encontrados listos para migrar.\n`);

        // 3. FASE DE TRANSFORMACIÓN Y CARGA
        const BATCH_SIZE = 500;
        let processedCount = 0;
        let errorCount = 0;

        // 🚀 ELIMINAMOS EL AWAIT pgClient.query('BEGIN') AQUÍ

        for (let i = 0; i < rows.length; i += BATCH_SIZE) {
            const batch = rows.slice(i, i + BATCH_SIZE);
            
            for (const row of batch) {
                try {
                    const pgPersonId = personMap[row.personId];
                    const pgGroupId = groupMap[row.savedGroupId] || null;

                    if (!pgPersonId) {
                        throw new Error(`El personId ${row.personId} de MariaDB no tiene un legacy_id equivalente en Postgres.`);
                    }

                    let pioneerType = null;
                    if (row.isSpecialPioneer) pioneerType = 'special';
                    else if (row.isRegularPioneer) pioneerType = 'regular';
                    else if (row.isAuxiliarPioneer) pioneerType = 'auxiliary';

                    const dateObj = new Date(row.reportDate);
                    const reportMonth = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-01`;

                    const bibleCourses = row.totalCourses || null;
                    const hours = row.totalHours || null;
                    const participated = row.participated === 1;
                    const status = row.savedStatus ? row.savedStatus.toLowerCase() : 'active';

                    const insertQuery = `
                        INSERT INTO preaching_reports (
                            person_id, report_month, service_group, designation, 
                            participated, bible_courses, hours, remarks, status, 
                            updated_by, updated_at
                        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
                        ON CONFLICT (person_id, report_month) DO NOTHING;
                    `;

                    const values = [
                        pgPersonId, reportMonth, pgGroupId, pioneerType,
                        participated, bibleCourses, hours, row.remarks, status,
                        row.editedBy, row.lastEdition || new Date()
                    ];

                    await pgClient.query(insertQuery, values);
                    processedCount++;

                } catch (rowError) {
                    errorCount++;
                    // 🚀 AHORA SÍ VEREMOS EL ERROR REAL
                    console.error(`❌ Error en reporte (MariaDB ID ${row.Id}): ${rowError.message}`);
                }
            }
        }

        // 🚀 ELIMINAMOS EL AWAIT pgClient.query('COMMIT') AQUÍ
        
        console.log(`\n======== 🟢 [Migración Completada] ========`);
        console.log(`🔸 Éxitos:   ${processedCount}`);
        console.log(`🔸 Errores:  ${errorCount}`);
        console.log(`===========================================\n`);

    } catch (error) {
        // 🚀 ELIMINAMOS EL ROLLBACK AQUÍ
        console.error(`\n======== 🛑 [Fallo Crítico en Migración] ========`);
        console.error(error.message);
        console.error(`=================================================\n`);
    } finally {
        await mysqlConn.end();
        pgClient.release(); // Como usamos pool.connect(), debemos hacer release(), no end()
    }
};

migrateReports();