import { getClient } from "../../core/database/postgres.js";
import { query as dbQuery } from "../../core/database/postgres.js";

const rolesServices = {

    assign: async(data, username, client) => {
        const query = `
            INSERT INTO
                user_role_groups
                    (user_id, role_group, assigned_by)
            VALUES
                ($1, $2, $3);
        `;

        const result = await client.query(query, [
            data?.user_id,
            data?.role_group_id,
            data?.username || username || 'System'
        ]);
        return result.rows[0];
    },

    get: async(filters) => {
        try {
            const query = `
                SELECT
                    *
                FROM
                    role_groups
            `;
            const result = await dbQuery(query);
            return result.rows;
        } catch (error) {
            throw error;
        }
    },

};

export default rolesServices;