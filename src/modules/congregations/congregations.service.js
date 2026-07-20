import congregations_model from "./congregations.model.js";

const congregations_services = {

    list: async(filters) => {
        try {
            const result = await congregations_model.get(filters);
            return result;
        } catch (error) {
            throw error;
        }
    }

};

export default congregations_services;