export const error_parser = (err) => {
    if (!err.code || typeof err.code !== 'string') return err;

    const PG_ERROR_DICTIONARY = {
        '23502': { status: 400, title: 'Restricción NOT NULL Violada', type: 'Dato_Faltante' },
        '23505': { status: 409, title: 'Registro Duplicado (Unique)', type: 'Duplicado' },
        '23503': { status: 400, title: 'Violación de Llave Foránea', type: 'Referencia_Invalida' },
        '22P02': { status: 400, title: 'Sintaxis de Entrada Inválida', type: 'Tipo_Dato_Invalido' },
        '23514': { status: 400, title: 'Violación de Restricción CHECK', type: 'Validacion_Check' },
        '22001': { status: 400, title: 'Valor Demasiado Largo para la Columna', type: 'Cadena_Excesiva' },
        '40001': { status: 409, title: 'Conflicto de Transacción (Deadlock)', type: 'Bloqueo_Concurrencia' },
        '42P02': { status: 500, title: 'Parámetro SQL Faltante', type: 'Error_Backend' },
        '42601': { status: 500, title: 'Error de Sintaxis SQL', type: 'Error_Backend' },
        '42P01': { status: 500, title: 'Tabla No Encontrada', type: 'Error_Backend' },
        '42703': { status: 500, title: 'Columna No Encontrada', type: 'Error_Backend' },
        '28P01': { status: 500, title: 'Fallo de Autenticación DB', type: 'Error_Infraestructura' },
        '08006': { status: 500, title: 'Pérdida de Conexión con la Base de Datos', type: 'Error_Infraestructura' },
        '57014': { status: 504, title: 'Tiempo de Espera de la Query Excedido (Timeout)', type: 'Timeout_Servidor' }
    };

    const mapped = PG_ERROR_DICTIONARY[err.code];

    if (mapped) {
        err.statusCode = mapped.status;

        const rawDbMessage = err.message || 'Sin mensaje de base de datos';
        let cleanDetail = err.detail ? err.detail.replace(/[()"]/g, '') : 'Sin detalles adicionales';

        if (err.code === '42P01' && !err.table && err.message) {
            const tableMatch = err.message.match(/relation "([^"]+)" does not exist/i);
            if (tableMatch) err.table = tableMatch[1];
        }

        if (err.code === '22P02' && err.message) {
            const syntaxMatch = err.message.match(/invalid input syntax for type ([\w\s]+): "([^"]+)"/i);
            if (syntaxMatch) {
                err.column = `(Esperaba tipo: ${syntaxMatch[1]})`;
                cleanDetail = `Valor introducido: "${syntaxMatch[2]}"`;
            }
        }

        let clickableLine = 'N/A';
        if (err.stack) {
            const stackLines = err.stack.split('\n');
            const projectLine = stackLines.find(line => line.includes('/src/') && !line.includes('node_modules'));

            if (projectLine) {
                const match = projectLine.match(/(file:\/\/\/.*:\d+:\d+|\/.*:\d+:\d+)/);
                if (match) clickableLine = match[0];
            }
        }

        err.pgConsoleFormat = `
======== 🛑 [${mapped.title}] ========
🔸 La BD dice:   ${rawDbMessage}
🔸 Código:    ${err.code}
🔸 Tabla:     ${err.table || 'N/A'}
🔸 Columna:   ${err.column || 'N/A'}
🔸 Detalle:   ${cleanDetail}
🔸 Origen:    ${clickableLine}
===========================================`;
        err.message = cleanDetail;
        err.isPgError = true;
    }

    return err;
};