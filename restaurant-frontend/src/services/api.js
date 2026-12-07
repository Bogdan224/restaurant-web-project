const BASE_URL = '/api';

const typeInfoCache = new Map();

async function request(url, options = {}) {
    const response = await fetch(`${BASE_URL}${url}`, {
        ...options,
        headers: {
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers,
        },
    });

    const text = await response.text();

    let data = null;

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            data = text;
        }
    }

    if (!response.ok) {
        const message =
            typeof data === 'string'
                ? data
                : data?.message || `Request failed with status ${response.status}`;

        throw new Error(message);
    }

    return data;
}

export const api = {
    getTables() {
        return request('/tables');
    },

    getTableInfo(tableName) {
        return request(
            `/tables/${encodeURIComponent(tableName)}/info`
        );
    },

    getTableRows(
        tableName,
        limit = 20,
        offset = 0,
        columnName = null,
        direction = 'ASC'
    ) {
        const params = new URLSearchParams({
            limit: String(limit),
            offset: String(offset),
        });

        if (columnName) {
            params.set('columnName', columnName);
            params.set('direction', direction);
        }

        return request(
            `/tables/${encodeURIComponent(tableName)}/rows?${params}`
        );
    },

    createTableRow(tableName, row) {
        return request(`/tables/${encodeURIComponent(tableName)}/rows`, {
            method: 'POST',
            body: JSON.stringify(row),
        });
    },

    updateTableRow(tableName, id, row) {
        return request(
            `/tables/${encodeURIComponent(tableName)}/rows/${id}`,
            {
                method: 'PUT',
                body: JSON.stringify(row),
            }
        );
    },

    deleteTableRow(tableName, id) {
        return request(
            `/tables/${encodeURIComponent(tableName)}/rows/${id}`,
            {
                method: 'DELETE',
            }
        );
    },

    getDatabaseType(typeName) {
        if (typeInfoCache.has(typeName)) {
            return Promise.resolve(typeInfoCache.get(typeName));
        }

        return request(`/types/${encodeURIComponent(typeName)}`)
            .then((typeInfo) => {
                typeInfoCache.set(typeName, typeInfo);
                return typeInfo;
            });
    },
};
