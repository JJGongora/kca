import usersServices from "../users/users.service.js";
import bcrypt from "bcryptjs";
import permissionsServices from "../permissions/permissions.service.js";
import personsServices from "../persons/persons.service.js";
import { getClient } from "../../core/database/postgres.js";

const authServices = {

    passwords: {

        generate: async(length) => {
            try {
                return Math.random().toString(36).slice(-(length));
            } catch (error) {
                throw error;
            }
        },

        compare: async(plainPassword, hashedPassword) => {
            try {
                return await bcrypt.compare(plainPassword, hashedPassword);
            } catch (error) {
                throw error;
            }
        },

        update: async() => {

        },

        hash: async(plain_password = null) => {
            const salt = await bcrypt.genSalt(15);
            const newPassword = plain_password || await authServices.passwords.generate(8);
            const hashedPassword = await bcrypt.hash(newPassword, salt);
            return hashedPassword;
        }

    },

    login: async(data, externalClient) => {
        const client = externalClient || await getClient();

        try {
            if(!externalClient) await client.query('BEGIN');

            if(!data?.password || !data?.username) throw ({statusCode: 400, message: `Por favor, ingrese su nombre de usuario o email y contraseña.`});

            const userData = await usersServices.get.userData(data);
            if (!userData) { 
                const error = new Error("errors:login.not-exists");
                error.statusCode = 401;
                throw error; 
            }

            const passwordVerify = await authServices.passwords.compare(data?.password, userData?.old_password || userData?.password);
            if (!passwordVerify) { 
                const error = new Error("errors:login.wrong-password");
                error.statusCode = 401;
                throw error; 
            }

            if (userData?.old_password) {
                const new_password = await authServices.passwords.hash(data?.password);
                await usersServices.password.update({password: new_password, user_id: userData?.id}, client);
            }

            const sessionData = await usersServices.get.sessionData(userData);

            if(!externalClient) await client.query('COMMIT');

            return sessionData;

        } catch (error) {
            if(!externalClient) { await client.query('ROLLBACK') };
            console.error('\n\n\n\n======== ❗❗ [Authentication Services] Error al iniciar sesión:\n', error);
            throw error;
        } finally {
            if(!externalClient) {
                client.release();
            }
        }
    }
    
}; 

export default authServices;