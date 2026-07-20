export const response_formatter = (req, res, next) => {
    res.sendSuccess = (result = null, messageKey = 'success_default', meta = null) => {
        const translatedMessage = null; //req.t ? req.t(messageKey) : messageKey;
        const responseBody = {
            success: true,
            message: translatedMessage || messageKey,
            result: result
        };

        if (meta) {
            responseBody.meta = meta;
        }

        return res.status(200).json(responseBody);
    };

    next();
}