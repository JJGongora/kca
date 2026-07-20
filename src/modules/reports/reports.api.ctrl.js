import filterHelper from "../../core/utils/filterHelper.js";
import reports_services from "./reports.service.js";

const reports_api_ctrl = {

    post: {
        group: async(req, res, next) => {
            try {                
                const data = await filterHelper.cleanEmptyFields(req?.body);
                data.username = res?.locals?.user_session?.name;
                const result = await reports_services.insert(data);
                return res.status(200).send(result);
            } catch (error) {
                next(error);
            }
        },
    }

};

export default reports_api_ctrl;