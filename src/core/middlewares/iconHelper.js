import fs from 'fs';
import path from 'path';


const iconCache = {};

const IconHelper = {
    render: (name, customClass) => {
        if (!iconCache[name]) {
            try {
                const iconPath = path.join(process.cwd(), 'node_modules', 'lucide-static', 'icons', `${name}.svg`); //console.log(iconPath);
                iconCache[name] = fs.readFileSync(iconPath, 'utf8');
            } catch (error) {
                console.error(`\n===============\n[IconHelper] ❗❗ Error cargando ícono: ${name}`);
                return ``;
            }
        }

        let svg = iconCache[name];
        if (customClass) {
            svg = svg.replace('class="', `class="${customClass} `);
        }
        return svg;
    },

    inject: (req, res, next) => {
        res.locals.icon = IconHelper.render;
        next();
    }
};

export default IconHelper;