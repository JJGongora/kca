import {query as dbQuery} from "../../core/database/postgres.js";

const service_groups_model = {

    get: async(filters) => {
       const query = `
            SELECT
                sg.id,
                sg.group_number,
                sg.is_active,
                sg.congregation,
                
                CASE 
                    WHEN sg.overseer IS NOT NULL THEN 
                        jsonb_build_object(
                            'id', o.id, 
                            'name', o.display_name
                        )
                    ELSE NULL 
                END AS overseer,

                CASE 
                    WHEN sg.overseer_auxiliar IS NOT NULL THEN 
                        jsonb_build_object(
                            'id', a.id, 
                            'name', a.display_name
                        )
                    ELSE NULL 
                END AS overseer_auxiliar
                
            FROM
                service_groups sg
            LEFT JOIN
                persons o ON sg.overseer = o.id
            LEFT JOIN
                persons a ON sg.overseer_auxiliar = a.id
            WHERE
                sg.congregation = $1
            ORDER BY
                sg.group_number ASC
       `;
       const values = [
            filters?.congregation
       ];
        const result = await dbQuery(query, values);
        return result?.rows;
    }
};

export default service_groups_model;