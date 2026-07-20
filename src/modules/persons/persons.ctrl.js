import personsModel from "../persons/persons.model.js";
import filterHelper from "../../core/utils/filterHelper.js";
import * as utilities from "../../core/utils/utilities.js";
import { getBrowser } from "../../core/services/puppeteer.js";
import ejs from "ejs";
import path from 'path'; 
import service_groups_services from "../service_groups/service_group.service.js";
import personsServices from "./persons.service.js";
import misc from "../../core/utils/misc.js";

const persons_ctrl = {

    web: {

        get_all: async (req, res, next) => {
            try {
                const filters = await filterHelper.cleanEmptyFields(req?.query);
                filters.has_service_group = true;
                filters.congregation = res?.locals?.user_session?.current_congregation?.id;
                const persons = (await personsModel.get.all(filters))?.rows?.[0];

                return res.render(`pages/public/persons`, {
                    title: `Personas | ${process.env.APP_NAME_PUBLIC}`,
                    persons, filters
                });
            } catch (error) {
                next(error);
            }
        },

        get_specific: async (req, res, next) => {
            try {
                const person = res.locals.fetchedResource;

                const service_groups = await service_groups_services.get({ 
                    congregation: res?.locals?.user_session?.current_congregation?.id 
                });

                const granted_permissions = misc.permissions.evaluate_context(
                    [
                        `persons:update`,
                        `persons:update:spiritual`,
                        `persons:remove`,
                        `records:read`
                    ], 
                    res?.locals?.user_session, 
                    person
                );

                return res.render(`pages/public/person`, {
                    title: `${utilities.to_title_case(person?.display_name)} | ${process.env.APP_NAME_PUBLIC}`,
                    person, service_groups, granted_permissions
                });
            } catch (error) {
                next(error);
            }
        }

    },

    api: {
        pdf: {
            get_all: async (req, res, next) => {
                try {
                    const filters = await filterHelper.cleanEmptyFields(req?.query);
                    filters.has_service_group = true;
                    filters.is_active = true;
                    filters.congregation = res?.locals?.user_session?.current_congregation?.id;
                    const persons = (await personsModel.get.all(filters))?.rows?.[0];

                    persons.congregation = res?.locals?.user_session?.current_congregation;
                    const htmlContent = await ejs.renderFile(path.resolve(`src/modules/persons/templates/list.ejs`), { 
                        persons, t: res?.locals?.t, utilities
                    });

                    if (req?.query?.preview == 'true') {
                        res.setHeader('Content-Type', 'text/html; charset=utf-8');
                        return res.send(htmlContent);
                    }

                    const browser = getBrowser();
                    const page = await browser.newPage();
                    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });
                    const pdfBuffer = await page.pdf({ 
                        format: 'letter',
                        printBackground: true
                    });
                    await page.close();
                    res.setHeader('Content-Type', 'application/pdf');
                    res.setHeader('Content-Disposition', 'inline; filename="directorio.pdf"');
                    res.end(pdfBuffer);

                } catch (error) {
                    next(error);
                }
            }
        },

        person: {
            post: async(req, res, next) => {
                try {
                    const data = await filterHelper.cleanEmptyFields(req?.body);

                    if (!res?.locals?.granted_permissions?.includes('persons:update:spiritual')) {
                        delete data.spiritual_status; 
                    }

                    const result = await personsServices.post.person(data);
                    return res.sendSuccess(result, `Datos actualizados con éxito.`);
                } catch (error) {
                    next(error);
                }
            }
        }
    }

};

export default persons_ctrl;