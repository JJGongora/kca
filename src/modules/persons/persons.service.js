import personsModel from "./persons.model.js";
import { getClient } from "../../core/database/postgres.js";
import { watchFile } from "fs";
import misc from "../../core/utils/misc.js";

const personsServices = {

    insert: async (data, username, client) => {

        const query = `
            INSERT INTO
                persons
                    (first_name, last_name, phone, created_at, created_by)
            VALUES
                ($1, $2, $3, NOW(), $4)
            RETURNING id;
        `;

        const result = await client.query(query, [
            data?.firstName,
            data?.lastName,
            data?.phone,
            data?.username || username || 'System'
        ]);
        return result.rows[0];
    },

    get: {
        register: async (person_id) => {
            try {

                const personData = await personsModel.get.register(person_id);
                return personData;

            } catch (error) {
                throw error;
            }
        },

        all: async (filters) => {
            try {
                
                const result = await personsModel.get.all(filters);
                return result;

            } catch (error) {
                throw error;
            }
        }
    },

    post: {
        person: async (data, external_client) => {
            const client = external_client || await getClient();

            try {
                if (!external_client) await client.query('BEGIN');
                
                const flat_data = misc.payloads.payload_helper.flatten_groups(data, ['spiritual_status']);
                const { main, relations } = misc.payloads.payload_helper.split(flat_data);
                //console.log(main, relations);

                const person_result = await personsModel.post.register(main, client);
                const person_id = person_result?.id || main?.id;
                
                /*if (relations?.contact) {
                    await contactsModel.post.register(person_id, relations.contact, client);
                }
                
                if (relations?.designations) {
                    await designationsModel.post.sync(person_id, relations.designations, client);
                }*/

                if (!external_client) await client.query('COMMIT');
                return person_result;
            } catch (error) {
                if (!external_client) { await client.query('ROLLBACK') };
                throw error;
            } finally {
                if (!external_client) {
                    client.release();
                }
            }
        }
    }

};

export default personsServices;