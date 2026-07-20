import QueryString from "qs";

const filterHelper = {

    processFilters: (rawArray) => {
        const uniqueSet = new Set();

        rawArray.forEach(item => {
            if (!item) return;
            const parts = item.split(','); // Solo comas.
            parts.forEach(part => {
                let text = part.trim();
                if (!text) return;
                text = text.toLowerCase().split(' ')
                        .map(s => s.charAt(0).toUpperCase() + s.substring(1))
                        .join(' ');
                uniqueSet.add(text);
            });
        });
        
        return Array.from(uniqueSet).sort();
    },

    cleanEmptyFields: function(data) {
        if (typeof data !== 'object' || data === null) return data;

        Object.keys(data).forEach(key => {
            let value = data[key]; //console.log(value);
            if (typeof value === 'object' && value !== null) {
                this.cleanEmptyFields(value);
            } else {
                if (value === 'true' || value === 'on') {
                    data[key] = true;
                }
                else if (value === 'false' || value === 'off') {
                    data[key] = false;
                }
                else if (typeof value === 'string' && value.trim() === '') {
                    data[key] = null;
                }
                else if (value === 'null') {
                    data[key] = null;
                }
            }
        });
        const cleanData = QueryString.parse(data, { arrayLimit: 1000 });
        return cleanData;
    },

   dbResultStatus: (result, entityName) => {
        // Si no hay resultado (la consulta falló o no retornó nada)
        if (!result) {
            return { 
                step: entityName, 
                status: "failed", 
                message: `No se ha registrado ${entityName}..` 
            };
        }

        // Si el registro es nuevo (xmax = 0 -> inserted: true)
        if (result?.inserted) {
            return { 
                step: entityName, 
                status: "success", 
                message: `Se ha registrado ${entityName} correctamente.` 
            };
        }

        // Si el registro ya existía y se modificó (xmax != 0 -> inserted: false)
        return { 
            step: entityName, 
            status: "updated", 
            message: `Se ha actualizado ${entityName} correctamente.` 
        };
    },

    inputDateToEnglish: (stringDate) => {
        if (!stringDate) return null;
        const date = new Date(stringDate);
        return date.toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',  
            day: 'numeric',
            timeZone: 'UTC'
        });
    },

    getUrlParams: (url) => {
        const searchParams = new URLSearchParams(url.search);
        const params = {};
    },

};

export default filterHelper;