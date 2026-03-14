import tenants from "../../config/tenants.js";

const domainController = {
    congregations: async(req, res, next) => {
        try {
            const domainList = Object.keys(tenants).map(key => {
                return {
                    id: key,
                    label: tenants[key].name
                };
            });
            
            res.status(200).send({ success: true, data: domainList })
        } catch (error) {
            next(error);
        }
    },
}

export default domainController;