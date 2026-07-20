import reports_services from "./reports.service.js";
import misc from "../../core/utils/misc.js";
import service_groups_services from "../service_groups/service_group.service.js";

const reports_web_ctrl = {

    group_report: async(req, res, next) => {
        try {      
                 
            let service_group_id = res?.locals?.user_session?.service_group?.id;
            let service_groups = null;
            if (res?.locals?.granted_permissions?.includes(`reports:group:all`)) {
                service_groups = await service_groups_services.get({congregation: res?.locals?.user_session?.current_congregation?.id});
                if (req?.query?.sg) {
                    service_group_id = req?.query?.sg;
                }
            }            

            const target_date = misc.dates.get_report_month();
            const service_group = (await reports_services.get(
                {
                    service_group: service_group_id,
                    group_by_designation: true,
                    target_date
                }
            ))?.rows;
            
            return res.render(`pages/public/group_report`, {
                title: `Informe grupal | ${process.env.APP_NAME_PUBLIC}`, service_group,
                person_index: 0, target_date, service_groups
            });
        } catch (error) {
            next(error);
        }
    }

};

export default reports_web_ctrl;