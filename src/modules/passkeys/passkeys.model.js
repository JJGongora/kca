import { query as dbQuery } from "../../core/database/postgres.js";

const passkeys_model = {

    get: async(filters) => {
        let limit = null //Math.min(parseInt(filters?.limit) || 30, 100);
        const page = parseInt(filters?.page) || 1;        
        const offset = null; //(page - 1) * limit;

        let conditions = [];
        let params = [];   
        let paramIndex = 1; 
        let specific_register = (filters?.id || filters?.user);


    }

};

export default passkeys_model;