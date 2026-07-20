import service_groups_model from "./service_group.model.js";

const service_groups_services = {

    get: async(filters) => {
        try {
            const result = await service_groups_model?.get(filters);
            return result;
        } catch (error) {
            console.error('\n\n\n\n======== ❗❗ [Service Groups Services] Error al obtener los datos de los grupos de servicio:\n', error);
            throw error;
        }
    }

};

export default service_groups_services;