const misc = {

    permissions: {
        verify: (required_permissions, permissions) => {
            if (!permissions || !permissions.length) return false;

            const req_perms = Array.isArray(required_permissions) 
                ? required_permissions 
                : [ required_permissions ];

            return req_perms?.some(req_perm => permissions?.includes(req_perm));
        },

        evaluate_context: (required_permissions, session, resource = {}) => {
            const granted = [];
            const policies = {
                'persons:update': (sess, res) => {
                    if (sess?.person_id === res?.id) return true;
                    if (sess?.service_group?.id === res?.service_group?.id && sess?.roles?.some(role => role?.name === 'ministerial_servant')) return true;
                    if (sess?.roles?.some(role => role?.name === 'elder')) return true;
                    return false;
                },
                'persons:update:spiritual': (sess, res) => {
                    if (sess?.roles?.some(role => role?.name === 'secretary')) return true;
                    return false;
                },
                'records:read': (sess, res) => {
                    if (sess?.person_id === res?.id) return true;
                    if (sess?.roles?.some(role => role?.name === 'elder')) return true;
                    return false;
                },
                'persons:read': (sess, res) => {
                    if (sess?.person_id === res?.id) return true;
                }
            };

            required_permissions.forEach(perm => {
                let hasAccess = misc.permissions.verify(perm, session?.permissions) || session?.roles?.some(role => role?.name === 'developer');
                
                if (!hasAccess && policies[perm]) {
                    hasAccess = policies[perm](session, resource);
                }
                
                if (hasAccess) {
                    granted.push(perm);
                }
            });

            return granted;
        }
    },

    roles: {
        verify: (required_role, roles) => {
            if (!roles || !roles?.length) return false;        

            const req_roles = Array.isArray(required_role)
                ? required_role
                : [ required_role ]
            ;

            return req_perms?.some(req_role => roles?.includes(req_role));
        }
    },

    payloads: {
        payload_helper: {
            split: (payload) => {
                const main_table_data = {};
                const relations_data = {};

                for (const [key, value] of Object.entries(payload)) {
                    if (value === undefined) continue;

                    if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
                        relations_data[key] = value; 
                    } else {
                        main_table_data[key] = value; 
                    }
                }

                return { main: main_table_data, relations: relations_data };
            },

            flatten_groups: (payload, groupsToFlatten = []) => {
                const flatPayload = { ...payload };
                
                groupsToFlatten.forEach(groupKey => {
                    if (flatPayload[groupKey] && typeof flatPayload[groupKey] === 'object') {
                        Object.assign(flatPayload, flatPayload[groupKey]);
                        delete flatPayload[groupKey];
                    }
                });
                
                return flatPayload;
            }
        }
    },

    dates: {
        get_report_month(query_date) {
            const today = (query_date) ? new Date(query_date) : new Date();
            const year = today.getFullYear();
            const month = today.getMonth();
            const date = today.getDate();
            
            const lastDayOfCurrentMonth = new Date(year, month + 1, 0).getDate();
            
            let targetYear = year;
            let targetMonth = month; 
            
            if (lastDayOfCurrentMonth - date <= 2) {
                targetMonth = month;
            } else {
                targetMonth = month - 1;
                if (targetMonth < 0) {
                    targetMonth = 11;
                    targetYear--;
                }
            }
            
            const formattedMonth = String(targetMonth + 1).padStart(2, '0');
            return `${targetYear}-${formattedMonth}-01`;
        }
    },

    databases: {
        build_unnest_data(data, schema) {
            /* ===========================
                Las claves (keys) del schema deberán ser las mismas que las del objeto original a parsear (data).
                El schema definirá tanto el orden como los valores por defecto de cada propiedad. El orden en que
                se definan las propiedades será el orden que necesita recibir el model.
            */
            const columns = Object.keys(schema);
    
            return columns.map(col => {
                const rule = schema[col];
                
                return data.map(row => {
                    let value = row[col];

                    if (typeof rule === 'function') {
                        return rule(value, row);
                    }
                    
                    if (value === undefined || value === null) {
                        return rule; 
                    }

                    return value;
                });
            });
        }
    }

};

export default misc;