import { query as dbQuery } from "../../core/database/postgres.js";

const congregations_model = {

    get: async(filters) => {
        let limit = null //Math.min(parseInt(filters?.limit) || 30, 100);
        const page = parseInt(filters?.page) || 1;        
        const offset = null //(page - 1) * limit;

        let conditions = [];
        let params = [];   
        let paramIndex = 1; 
        let specific_register = (filters?.id);

        // ====================================
        //              Filtros
        // ====================================
        if (filters?.id) {
            conditions.push(`id = $${paramIndex++}`);
            params.push(filters?.id);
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

        let sort = (specific_register) ? `` : ``;

        let query = `
            SELECT
                *
            FROM
                congregations c
            ${where_clause}
            ${sort}
            ${pagination_clause}
        `;
        let sql_count = `
            SELECT
                COUNT(c.id) as total
            FROM
                congregations c
            ${where_clause}
        `;
        const [result, count_result] = await Promise.all([
            dbQuery(query, query_params),
            dbQuery(sql_count, params)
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

};

export default congregations_model;