import { getClient } from "../../core/database/postgres.js";
import permissionsModel from "./permissions.model.js";

const permissionsServices = {    

    get: {
        userPermissions: async(id) => {
            try {
                
                const userPermissions = await permissionsModel.get.userPermissions(id);
                return userPermissions;

            } catch (error) {
                console.error('\n\n\n\n======== ❗❗ [Permissions Services] Error al consultar los permisos del usuario:\n', error);
                throw error;
            }
        },
    },

};

export default permissionsServices;