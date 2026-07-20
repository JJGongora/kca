const turnstile_verify = {

    verify: async(req, res, next) => {
        
        const verificationUrl = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
        const clientIp = req.header('cf-connecting-ip') || req?.socket?.remoteAddress;
        const token = req?.body?.token;

        if(!token) {
            return res.status(400).json({
                success: false,
                error: {
                    message: res.locals.t("errors:turnstile.empty")
                }
            });
        }

        const formData = new URLSearchParams();
        const turnstileSecret = (req?.host == `192.168.1.11:${process?.env?.PORT}`)
            ? process?.env?.TURNSTILE_SECRET_TEST
            : process?.env?.TURNSTILE_SECRET;

        formData.append('secret', turnstileSecret);
        formData.append('response', token);
        formData.append('remoteip', clientIp);

        const result = await fetch(verificationUrl, {
            method: 'POST',
            body: formData,
        });

        const outcome = await result.json();
        return (outcome.success) 
            ? next()
            : res.status(403).json({
                success: false,
                error: {
                    message: res.locals.t("errors:turnstile.invalid")
                }
            });
        ;
    },

};

export default turnstile_verify;
