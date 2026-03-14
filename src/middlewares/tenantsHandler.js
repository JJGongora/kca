import tenants from "../config/tenants.js";
import getTenantDb from "../config/db.js";
import appError from "../utils/appError.js";

const tenantHandler = async(req, res, next) => {
    
    const tenantId = req.headers.tenantid; //console.log(req.headers, tenantId)
    if (!tenantId) {
        throw new appError("No se ha seleccionado una congregación.", 400);
    }

    const tenantConfig = tenants[tenantId];
    if (!tenantConfig) {
        throw new appError("Esta congregación no está registrada en la aplicación.", 400);
    }

    try {
        req.db = await getTenantDb(tenantConfig.db);
        req.tenantName = tenantConfig.name;
        req.logo = tenantConfig?.domain || "KCA_logo";
        next();
    } catch (error) {
        throw error;
    }

};

export default tenantHandler;