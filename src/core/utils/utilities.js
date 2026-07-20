export function date_to_input(date) {
    try {
        if (!date) return null;
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');

        const formattedDate = `${year}-${month}-${day}`;
        return formattedDate;
    } catch (error) {
        throw error;
    }
}

export function to_title_case(phrase, customExceptions = []) {
    if (!phrase) return null;

    const defaultExceptions = [
        'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'if', 
        'in', 'nor', 'of', 'on', 'or', 'so', 'the', 'to', 'up', 'yet', 'with',
        'cultured', 'cultivated', 'de', 'del', 'la', 'las', 'les', 'van', 'von',
        'con', 'y'
    ];
    const exceptions = [...defaultExceptions, ...customExceptions];

    return phrase.toLowerCase().split(' ').map((word, index) => {
        if (index === 0 || !exceptions.includes(word)) {
            return word.charAt(0).toUpperCase() + word.slice(1);
        }
        return word;
    }).join(' ');
}

export function to_currency(number) {
    try {
        if (!number) return null;
        return `$${(Math.trunc(parseFloat(number))).toLocaleString("es-MX")}`;
    } catch (error) {
        throw error;
    }
}

export function capitalize(value) {
    try {
        if (!value) { return null; }
        const lowercased = value.toLowerCase();
        return lowercased.replace(/(^|[.|!?\-]+\s*)(\p{L})/gu, (match, prefix, letter) => {
            return prefix + letter.toUpperCase();
        });
    } catch (error) {
        throw error;
    }
}

export function to_sentence_case(value) {
    try {
        if (!value) { return null; }
        const lowercased = value.toLowerCase();
        return lowercased.replace(/(^|[.|!?\-]+\s*)(\p{L})/gu, (match, prefix, letter) => {
            return prefix + letter.toUpperCase();
        });
    } catch (error) {
        throw error;
    }
}

export function db_date_to_short(SQLDate) {
    if (!SQLDate) return null; 
    const date = new Date(SQLDate); 
    const formattedDate = new Intl.DateTimeFormat('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC'
    }).format(date);
    return formattedDate;
}