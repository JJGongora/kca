import reports_model from "./reports.model.js";
import { getClient } from "../../core/database/postgres.js";

const reports_services = {

    get: async(filters) => {
        try {
            const result = await reports_model.get.all(filters);
            return result;
        } catch (error) {
            console.error('\n\n\n\n======== ❗❗ [Reports Services] Error al consultar los informes:\n', error);
            throw error;
        }
    },

    insert: async(data, external_client) => {
        const client = external_client || await getClient();

        try {
            if (!external_client) await client.query('BEGIN');
            
            const result = await reports_model.insert(data, client);
            
            if (!external_client) await client.query('COMMIT');

            return result;
        } catch (error) {
            if (!external_client) { await client.query('ROLLBACK') };
            throw error;
        } finally {
            if (!external_client) {
                client.release();
            }
        }
    }

};

export default reports_services;