import puppeteer from 'puppeteer';

let browser = null;

export const initBrowser = async () => {
    if (!browser) {
        browser = await puppeteer.launch({
            executablePath: '/usr/bin/chromium',
            args: [
                '--no-sandbox',
                '--disable-setuid-sandbox',
                '--disable-dev-shm-usage'
            ]
        });
        console.log('\n===============\n[Puppeteer] ✅✅ Motor Chromium inicializado globalmente.');
    }
    return browser;
};

export const getBrowser = () => {
    if (!browser) {
        throw new Error('\n===============\n[Puppeteer] ❗❗ El motor Chromium no se ha inicializado.');
    }
    return browser;
};

export const closeBrowser = async () => {
    if (browser) {
        await browser.close();
        browser = null;
        console.log('\n===============\n[Puppeteer] 🔌🔌 Motor Chromium cerrado limpiamente.');
    }
};