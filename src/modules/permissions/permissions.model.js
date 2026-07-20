import { query as dbQuery } from "../../core/database/postgres.js";

const permissionsModel = {

    get: {
        userPermissions: async(id) => {
            const query = `
                WITH direct_permissions AS (
                    SELECT p.slug
                    FROM users_permissions us
                    JOIN permissions p ON p.id = us.permission
                    WHERE us.user = $1
                ),
                
                group_permissions AS (
                    SELECT p.slug
                    FROM users_roles_groups urg
                    JOIN groups_permissions rgp ON rgp.roles_group = urg.roles_group
                    JOIN permissions p ON p.id = rgp.permission
                    WHERE urg.user = $1
                ),

                all_permissions AS (
                    SELECT slug FROM direct_permissions
                    UNION
                    SELECT slug FROM group_permissions
                ),

                users_roles AS (
                    SELECT rg.id, rg.name
                    FROM users_roles_groups urg
                    JOIN roles_groups rg ON rg.id = urg.roles_group
                    WHERE urg.user = $1
                )
                
                SELECT 
                    (SELECT COALESCE(json_agg(slug), '[]'::json) FROM all_permissions) as "permissions",
                    
                    (
                        SELECT COALESCE(
                            json_agg(json_build_object('id', id, 'name', name)), 
                            '[]'::json
                        ) 
                        FROM users_roles
                    ) as roles               
            `;
            const values = [id];

            const result = await dbQuery(query, values);
            return result.rows[0];
        },
    }

};

export default permissionsModel;