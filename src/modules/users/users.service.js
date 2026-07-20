import bcrypt from "bcryptjs";
import { getClient } from "../../core/database/postgres.js";
import personsServices from "../persons/persons.service.js";
import rolesServices from "../roles/roles.service.js";
import authServices from "../auth/auth.service.js";
import userModel from "./users.model.js";
import permissionsServices from "../permissions/permissions.service.js";
import congregations_services from "../congregations/congregations.service.js";

const usersServices = {

    register: async(data, username) => {
        const client = await getClient(); 

        try {

            await client.query('BEGIN');

            // ================================
            //      Inserción de persona
            // ================================
            const newPerson = await personsServices.insert(data, username, client);
            const personId = newPerson?.id;

            // ================================
            //      Inserción de usuario
            // ================================
            const salt = await bcrypt.genSalt(15);
            const newPassword = data?.password || await authServices.passwords.generate(8);
            const hashedPassword = await bcrypt.hash(newPassword, salt);
            const query = `
                INSERT INTO
                    "users"
                        (person, email, username, password, created_by)
                VALUES
                    ($1, $2, $3, $4, $5)
                RETURNING
                    id, email;
            `;
            const values = [
                personId,
                data?.email,
                data?.username || data?.email,
                hashedPassword,
                data?.username || username || 'System'
            ];
            const result = await client.query(query, values);
            const userId = result?.rows?.[0]?.id;

            // ================================
            //    Inserción de grupo de rol
            // ================================
            await rolesServices.assign({
                user_id: userId,
                role_group_id: data?.role,
                username: data?.username
            }, username, client);

            await client.query('COMMIT');

        } catch (error) {
            await client.query('ROLLBACK');
            console.error('\n\n\n\n======== ❗❗ [Users Services] Error al registrar usuario:\n', error);
            throw error;
        } finally {
            client.release();
        }
    },    

    get: {
        sessionData: async(userData, activeCongregationId = null) => {
            const personData = (await personsServices.get.all({id: userData?.person}))?.rows?.[0];
            const userPermissions = await permissionsServices.get.userPermissions(userData?.id);
            
            const homeCongregation = { 
                id: personData?.congregation?.id,
                name: personData?.congregation?.name,
                number: personData?.congregation?.number,
                location: personData?.congregation?.location
            };
            const home_service_group = {
                id: personData?.service_group?.id,
                number: personData?.service_group?.group_number
            };

            let currentCongregation = homeCongregation;
            const currentServiceGroup = (activeCongregationId && activeCongregationId !== homeCongregation?.id) 
                ? null 
                : home_service_group
            ;

            if (activeCongregationId && activeCongregationId !== homeCongregation?.id) {
                const targetCongregation = (await congregations_services.list({id: activeCongregationId}))?.rows?.[0];
                if (targetCongregation) {
                    currentCongregation = {
                        id: targetCongregation.id,
                        name: targetCongregation.name,
                        number: targetCongregation.number,
                        location: targetCongregation.location
                    };
                } else {
                    throw(`La congregación seleccionada no existe.`);
                }
            }
            
            return {
                id: userData?.id,
                person_id: personData?.id,
                username: userData?.username || personData?.email,
                name: personData?.display_name || `${personData?.name} ${personData?.lastname}`,
                service_group: currentServiceGroup,
                permissions: userPermissions?.permissions || [],
                roles: userPermissions?.roles || [],
                designations: personData?.designations,
                group_role: personData?.group_role,
                session_version: userData?.session_version || 1,
                active: userData?.active || true,
                home_congregation: homeCongregation, // Congregación de pertenencia
                current_congregation: currentCongregation // Congregación en visualización
            }
        },

        userData: async(data) => {
            try {
                
                const user = await userModel.find_by_username(data);
                return user;

            } catch (error) {
                console.error('\n\n\n\n======== ❗❗ [Users Services] Error al consultar el registro del usuario:\n', error);
                throw error;
            }
        },
    },

    password: {
        update: async(data, client) => {
            const query = `
                UPDATE
                    users
                SET
                    password = $1,
                    old_password = NULL
                WHERE
                    id = $2
                RETURNING (xmax = 0) AS inserted
            `;
            const values = [
                data?.password,
                data?.user_id
            ];
            const result = client.query(query, values);
            return result?.rows?.[0];
        }
    },

};

export default usersServices;