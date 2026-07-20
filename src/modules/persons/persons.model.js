import { query as dbQuery } from "../../core/database/postgres.js";

const personsModel = {

    get: {
        all: async(filters) => {
            //console.log(`\n\n===============\n[Persons Model] ✅✅ Llamada al modelo de personas.`);

            let limit = null //Math.min(parseInt(filters?.limit) || 30, 100);
            const page = parseInt(filters?.page) || 1;        
            const offset = null //(page - 1) * limit;

            let conditions = [];
            let params = [];   
            let paramIndex = 1; 
            let specific_register = null;
            let group_by = `service_group`;
            let cte_select = `service_group AS group_data`;
            let final_json = `
                jsonb_build_object(
                    'total_members', COALESCE(SUM(group_total)::int, 0),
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
            const target_date = (filters?.target_date) ? `${filters?.target_date}::date` : `CURRENT_DATE`;

            // ==============================
            //          Filtros if
            // ==============================
            if(filters?.id) {
                specific_register = true;
                conditions.push(`p.id = $${paramIndex++}`);
                params.push(filters?.id);
            }
            if (filters?.has_service_group) {
                conditions.push(`p.service_group IS NOT NULL`);
            }
            if (filters?.gender) {
                conditions.push(`p.gender = $${paramIndex++}`);
                params.push(filters?.gender);
            }
            if (filters?.designation) {
                conditions.push(`
                    EXISTS (
                        SELECT 1 FROM designations ds_filter 
                        WHERE ds_filter.person = p.id 
                          AND ds_filter.type = $${paramIndex++}
                          AND (ds_filter.until IS NULL OR ds_filter.until >= CURRENT_DATE)
                    )
                `);
                params.push(filters?.designation);
            }
            if (filters?.spiritual_status) {
                const status = filters.spiritual_status;

                if (status == 'elder' || status == 'ministerial_servant') {
                    conditions.push(`
                        EXISTS (
                            SELECT 1 FROM designations ds_status 
                            WHERE ds_status.person = p.id 
                              AND ds_status.type = $${paramIndex++}
                              AND (ds_status.until IS NULL OR ds_status.until >= CURRENT_DATE)
                        )
                    `);
                    params.push(status);

                } else if (status == 'publisher') {
                    conditions.push(`p.spiritual_status = $${paramIndex++}`);
                    params.push('publisher');

                    conditions.push(`
                        NOT EXISTS (
                            SELECT 1 FROM designations ds_status 
                            WHERE ds_status.person = p.id 
                              AND ds_status.type IN ('elder', 'ministerial_servant')
                              AND (ds_status.until IS NULL OR ds_status.until >= CURRENT_DATE)
                        )
                    `);
                } else {
                    conditions.push(`p.spiritual_status = $${paramIndex++}`);
                    params.push(status);
                }
            }
            if (filters?.is_active) {
                conditions.push(`p.is_active = TRUE`);
            }
            if (filters?.service_group) {
                conditions.push(`p.service_group = $${paramIndex++}`);
                params.push(filters?.service_group);
            }
            if (filters?.group_by_designation) {
                group_by = `preaching_designation`;
                cte_select = `preaching_designation AS group_key`;
                final_json = `
                    jsonb_build_object('total_members', COALESCE(SUM(group_total)::int, 0)) 
                    || 
                    COALESCE(jsonb_object_agg(group_key, members), '{}'::jsonb)
                `;
            }
            if (filters?.congregation) {
                conditions.push(`p.congregation = $${paramIndex++}`);
                params.push(filters?.congregation);
            }

            // ====================================
            //          Filtro del buscador
            // ====================================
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

            const query = `
                WITH matched_persons AS (
                    SELECT 
                        ${
                            (specific_register)
                                ? `
                                    p.*,
                                    (to_char(p.birth_date, 'YYYY-MM-DD')) as birth_date,
                                    (to_char(p.baptism_date, 'YYYY-MM-DD')) as baptism_date,
                                    (
                                        SELECT COALESCE(
                                            json_agg(
                                                (to_jsonb(ds) || jsonb_build_object(
                                                    'active', (ds.until IS NULL OR ds.until >= CURRENT_DATE),
                                                    'since', to_char(ds.since, 'YYYY-MM-DD'),
                                                    'until', to_char(ds.until, 'YYYY-MM-DD')
                                                ))::json ORDER BY ds.since DESC NULLS LAST
                                            ), 
                                            '[]'::json
                                        )
                                        FROM designations ds
                                        WHERE ds.person = p.id
                                    ) AS designations,
                                    CASE 
                                        WHEN p.id = sg.overseer THEN 'overseer'
                                        WHEN p.id = sg.overseer_auxiliar THEN 'auxiliary'
                                        ELSE NULL 
                                    END AS group_role,                                    
                                    row_to_json(cg) AS congregation,
                                    row_to_json(sg) AS service_group
                                ` 
                                : `
                                    p.id,
                                    p.name,
                                    p.lastname,
                                    p.spiritual_status,
                                    p.display_name,
                                    COALESCE(pub_status.is_inactive, false) AS is_inactive,
                                    CASE 
                                        WHEN pub_status.is_inactive = true THEN 'inactives'
                                        ELSE COALESCE(
                                            (
                                                SELECT 
                                                    CASE 
                                                        WHEN bool_or(ds.type = 'special_pioneer') THEN 'special_pioneers'
                                                        WHEN bool_or(ds.type = 'regular_pioneer') THEN 'regular_pioneers'
                                                        WHEN bool_or(ds.type = 'auxiliary_pioneer') THEN 'auxiliary_pioneers'
                                                        ELSE 'publishers'
                                                    END
                                                FROM designations ds
                                                WHERE ds.person = p.id
                                                AND (ds.since IS NULL OR ds.since <= ${target_date})
                                                AND (ds.until IS NULL OR ds.until >= ${target_date})
                                            ), 'publishers'
                                        )
                                    END AS preaching_designation,
                                    (
                                        SELECT COALESCE(json_agg(ds.type), '[]'::json)
                                        FROM designations ds
                                        WHERE ds.person = p.id
                                          AND (ds.since IS NULL OR ds.since <= ${target_date})
                                          AND (ds.until IS NULL OR ds.until >= ${target_date})
                                    ) AS designations,
                                    CASE 
                                        WHEN p.id = sg.overseer THEN 'overseer'
                                        WHEN p.id = sg.overseer_auxiliar THEN 'auxiliar'
                                        ELSE NULL 
                                    END AS group_role,
                                    jsonb_build_object(
                                        'id', sg.id,
                                        'number', sg.group_number
                                    ) as service_group
                                `
                        }
                    FROM
                        persons p
                    LEFT JOIN 
                        service_groups sg ON p.service_group = sg.id
                    LEFT JOIN
                        congregations cg ON p.congregation = cg.id
                    LEFT JOIN 
                        publisher_status(${target_date}) pub_status ON p.id = pub_status.person_id
                    ${where_clause}
                    ${sort}
                    ${pagination_clause}
                )
                ${
                    (specific_register)
                        ? `
                            -- Si es 1 persona, solo la devolvemos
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
                                            'spiritual_status', spiritual_status,
                                            'designations', designations,
                                            'group_role', group_role,
                                            'is_inactive', is_inactive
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
                };                  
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

            const rows = result?.rows; 
            const total_rows = parseInt(count_result?.rows[0]?.total || 0);

            const formatted_rows = rows?.map(row => {
                return {
                    ...row?.final_result || row
                }
            });

            return {
                success: (formatted_rows?.length > 0),
                message: ``,
                rows: formatted_rows,
                metrics: {

                },
                pagination: {
                    page: page,
                    limit: limit,
                    total_registers: total_rows,
                    total_pages: Math.ceil(total_rows / limit)
                }
            }
        }
    },

    post: {
        register: async(data, client) => {
            //console.log(data);

            const payload = { ...data };
            const id = payload?.id;
            delete payload.id;

            Object.keys(payload).forEach(key => {
                if (payload[key] === undefined) {
                    delete payload[key];
                }
            });

            const columns = Object.keys(payload); 
            const values = Object.values(payload); //console.log(columns, values);

            if (columns?.length === 0 & id) {
                return { id };
            }

            let query = ``;
            
            if (id) {
                const setClause = columns?.map((col, index) => `${col} = $${index + 1}`)?.join(', ');
                values.push(id);                 
                query = `
                    UPDATE
                        persons
                    SET
                        ${setClause}
                    WHERE
                        id = $${values?.length}
                    RETURNING
                    id
                `;
            } else {
                const valuesClause = columns?.map((_, index) => `$${index + 1}`)?.join(', ');                
                query = `
                    INSERT INTO
                        persons
                            (${columns?.join(', ')})
                    VALUES
                        (${valuesClause})
                    RETURNING
                        id
                `;
            }

            const result = await client.query(query, values);
            return result?.rows?.[0];
        }
    }

};

export default personsModel;