import { query as dbQuery } from "../../core/database/postgres.js";
import misc from "../../core/utils/misc.js";

const reports_model = {

    get: {
        all: async (filters) => {
            // console.log(`\n\n===============\n[Reports Model] ✅✅ Llamada al modelo de reportes.`);

            let limit = null; // Math.min(parseInt(filters?.limit) || 30, 100);
            const page = parseInt(filters?.page) || 1;        
            const offset = null; // (page - 1) * limit;

            let conditions = [];
            let params = [];   
            let paramIndex = 1; 
            let specific_register = null;
            
            const target_date = filters?.target_date 
                ? `'${filters.target_date}'::date` 
                : 'CURRENT_DATE';

            let group_by = `service_group`;
            let cte_select = `service_group AS group_data`;
            let final_json = `
                jsonb_build_object(
                    'total_members', COALESCE(SUM(group_total)::int, 0),
                    'service_group', 
                        CASE 
                            WHEN COUNT(group_data) = 1 THEN (MAX(group_data::text))::jsonb 
                            ELSE NULL 
                        END,
                    'groups', COALESCE(
                        jsonb_agg(
                            jsonb_build_object(
                                'service_group', group_data,
                                'members', members
                            ) ORDER BY (group_data->>'number')::int ASC NULLS LAST
                        ), 
                        '[]'::jsonb
                    )
                )
            `;

            // ==============================
            //          Filtros if
            // ==============================
            if (filters?.id) {
                specific_register = true;
                conditions.push(`p.id = $${paramIndex++}`);
                params.push(filters?.id);
            }
            if (filters?.service_group) {
                conditions.push(`p.service_group = $${paramIndex++}`);
                params.push(filters?.service_group);
            }
            if (filters?.group_by_designation) {
                group_by = `preaching_designation`;
                cte_select = `preaching_designation AS group_key, (MAX(service_group::text))::jsonb AS group_data`;
                final_json = `
                    jsonb_build_object(
                        'total_members', COALESCE(SUM(group_total)::int, 0),
                        'service_group',
                            CASE 
                                WHEN COUNT(DISTINCT group_data::text) = 1 THEN (MAX(group_data::text))::jsonb 
                                ELSE NULL 
                            END
                    ) 
                    || 
                    COALESCE(jsonb_object_agg(group_key, members), '{}'::jsonb)
                `;
            }

            if (filters?.name) {
                const search_words = filters?.name?.trim()?.split(/\s+/); 
                search_words?.forEach(word => { 
                    const search_term = `%${word}%`;
                    conditions.push(`
                        (
                            p.name ILIKE $${paramIndex} OR
                            p.lastname ILIKE $${paramIndex + 1}
                        )
                    `);
                    params.push(search_term, search_term);
                    paramIndex += 2;
                });      
            }

            let where_clause = "";
            if (conditions?.length > 0) {
                where_clause += " WHERE " + conditions.join(" AND ");
            }

            let query_params = [...params]; 
            let pagination_clause = "";

            if (limit !== null && limit !== undefined) {
                query_params.push(limit);
                pagination_clause += ` LIMIT $${paramIndex++}`;
            }

            if (offset !== null && offset !== undefined) {
                query_params.push(offset);
                pagination_clause += ` OFFSET $${paramIndex++}`;
            }

            let sort = (specific_register) ? `` : `ORDER BY p.name ASC NULLS LAST`;

            // ==============================
            //        Consulta SQL
            // ==============================
            const query = `
                WITH matched_persons AS (
                    SELECT 
                        p.id,
                        p.name,
                        p.lastname,
                        p.display_name,
                        COALESCE(pub_status.is_inactive, false) AS is_inactive,
                        CASE 
                            WHEN pub_status.is_inactive = true THEN 'inactive'
                            ELSE COALESCE(
                                (
                                    SELECT 
                                        CASE 
                                            WHEN bool_or(ds.type = 'special_pioneer') THEN 'special_pioneer'
                                            WHEN bool_or(ds.type = 'regular_pioneer') THEN 'regular_pioneer'
                                            WHEN bool_or(ds.type = 'auxiliary_pioneer') THEN 'auxiliary_pioneer'
                                            ELSE 'publisher'
                                        END
                                    FROM designations ds
                                    WHERE ds.person = p.id
                                    AND (ds.since IS NULL OR ds.since <= ${target_date})
                                    AND (ds.until IS NULL OR ds.until >= ${target_date})
                                ), 'publisher'
                            )
                        END AS preaching_designation,
                        
                        CASE 
                            WHEN p.id = sg.overseer THEN 'overseer'
                            WHEN p.id = sg.overseer_auxiliar THEN 'auxiliar'
                            ELSE NULL 
                        END AS group_role,

                        jsonb_build_object(
                            'id', sg.id,
                            'number', sg.group_number
                        ) as service_group,
                        (
                            SELECT row_to_json(pr)
                            FROM preaching_reports pr
                            WHERE pr.person_id = p.id
                              AND date_trunc('month', pr.report_month::date) = date_trunc('month', ${target_date})
                            LIMIT 1
                        ) AS current_report

                    FROM
                        persons p
                    LEFT JOIN 
                        service_groups sg ON p.service_group = sg.id
                    LEFT JOIN 
                        publisher_status(${target_date}) pub_status ON p.id = pub_status.person_id
                    
                    ${where_clause}
                    ${sort}
                    ${pagination_clause}
                )
                ${
                    (specific_register)
                        ? `
                            SELECT * FROM matched_persons
                        ` 
                        : `
                            , grouped_persons AS (
                                SELECT 
                                    ${cte_select},
                                    COUNT(id) AS group_total,
                                    json_agg(
                                        json_build_object(
                                            'id', id,
                                            'name', name,
                                            'lastname', lastname,
                                            'display_name', display_name,
                                            'preaching_designation', preaching_designation,
                                            'is_inactive', is_inactive,
                                            'group_role', group_role,
                                            'current_report', current_report
                                        ) ORDER BY name ASC NULLS LAST
                                    ) AS members
                                FROM matched_persons
                                GROUP BY ${group_by}
                            )
                            
                            SELECT 
                                (
                                    ${final_json}
                                ) AS final_result
                            FROM grouped_persons
                        `
                }
            `;
            const sqlCount = `
                SELECT
                    COUNT(p.id) as total
                FROM
                    persons p
                ${where_clause}
            `;
            
            const [result, count_result] = await Promise.all([
                dbQuery(query, query_params),
                dbQuery(sqlCount, params)
            ]);

            const rows = result?.rows || []; 
            const total_rows = parseInt(count_result?.rows[0]?.total || 0);

            let formatted_rows = rows;

            if (!specific_register && rows.length > 0) {
                formatted_rows = rows[0].final_result;
            }

            return {
                success: (rows.length > 0),
                message: ``,
                rows: formatted_rows,
                metrics: {},
                pagination: {
                    page: page,
                    limit: limit,
                    total_registers: total_rows,
                    total_pages: limit ? Math.ceil(total_rows / limit) : 1
                }
            };
        }
    },

    insert: async(data, client) => {
        const reports = Array.isArray(data?.reports) ? data?.reports : [data];
        if (reports?.length == 0) throw { message: "No se han recibido informes que guardar." };
        const formatted_reports = reports?.map(report => ({
            ...report,
            designation: report?.auxiliary ? 'auxiliary' : ''
        }));

        const unnested = misc.databases.build_unnest_data(formatted_reports, {
            person_id: null,
            designation: null,
            participated: (v) => v === true || v === 'on',
            bible_courses: (v) => parseInt(v || 0, 10),
            hours: (v) => parseInt(v || 0, 10),
            remarks: null
        });
        const values = [
            ...unnested,
            data?.report_month || misc.dates.get_report_month(),
            data?.service_group,
            data?.username
        ];
        const query = `
            INSERT INTO preaching_reports 
                (person_id, report_month, service_group, designation, participated, bible_courses, hours, remarks, registered_by, registered_at)
            SELECT
                u.person_id,
                $7::date,
                $8::uuid,
                u.designation,
                u.participated,
                u.bible_courses,
                u.hours,
                u.remarks,
                $9::text,
                CURRENT_TIMESTAMP
            FROM UNNEST(
                $1::uuid[],  
                $2::text[], 
                $3::boolean[], 
                $4::integer[],
                $5::integer[],
                $6::text[]
            ) AS u (person_id, designation, participated, bible_courses, hours, remarks)
            ON CONFLICT (person_id, report_month) 
            DO UPDATE SET 
                service_group = $8::uuid,
                designation = EXCLUDED.designation,
                participated = EXCLUDED.participated,
                bible_courses = EXCLUDED.bible_courses,
                hours = EXCLUDED.hours,
                remarks = EXCLUDED.remarks,
                updated_by = $9::text,
                updated_at = CURRENT_TIMESTAMP
            RETURNING *, xmax;
        `;
        const result = await client.query(query, values);
        
        let inserted = 0;
        let updated = 0;
        result?.rows?.forEach(row => {
            if (row?.xmax === '0' || row?.xmax === 0) {
                inserted++;
            } else {
                updated++;
            }
            delete row.xmax; 
        });

        return {
            success: true,
            message: `Se han procesado ${result?.rowCount} informes correctamente (${inserted} nuevos, ${updated} actualizados).`,
            rows: result?.rows
        };      
    }

};

export default reports_model;