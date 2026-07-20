import i18next from 'i18next';
import Backend from 'i18next-fs-backend';
import middleware from 'i18next-http-middleware';
import path from 'path';
import fs from 'fs';

const localesDir = path.join(process.cwd(), 'src/core/locales/es');
let autoNamespaces = ['common'];

if (fs.existsSync(localesDir)) {
    autoNamespaces = fs.readdirSync(localesDir)
        .filter(file => file.endsWith('.json'))
        .map(file => file.replace('.json', ''));
}

await i18next
    .use(Backend)
    .use(middleware.LanguageDetector)
    .init({
        initImmediate: false,        
        load: 'languageOnly',
        nonExplicitSupportedLngs: true,        
        supportedLngs: ['en', 'es'],

        fallbackLng: 'es',
        
        //debug: process.env.NODE_ENV !== 'production',
        
        preload: ['es'],
        ns: autoNamespaces,        
        defaultNS: 'common',

        backend: {
            loadPath: path.join(process.cwd(), 'src/core/locales/{{lng}}/{{ns}}.json')
        },
        
        detection: {
            order: ['querystring', 'cookie', 'header'],
            caches: ['cookie'],
            cookieMinutes: 10080
        }
    });

export default middleware.handle(i18next);