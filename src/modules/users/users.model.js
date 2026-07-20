import { query as dbQuery } from "../../core/database/postgres.js";
 
const userModel = {
    
    find_by_username: async(data) => {
        const query = `
            SELECT
                u.*
            FROM
                users u
            LEFT JOIN
                persons p
                ON p.id = u.person
            WHERE
                TRIM(LOWER(u.username)) = $1
                OR TRIM(LOWER(p.email)) = $1                
        `;
        const result = await dbQuery(query, [data?.username]);
        return result?.rows?.[0];
    }

};

export default userModel;