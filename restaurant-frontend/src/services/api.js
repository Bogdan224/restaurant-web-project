const BASE_URL = '/api';

const TOKEN_KEY = 'accessToken';
const TOKEN_TYPE_KEY = 'tokenType';

const typeInfoCache = new Map();

let unauthorizedHandler = null;

function getAccessToken() {
    return sessionStorage.getItem(TOKEN_KEY);
}

function setAccessToken(accessToken, tokenType = 'Bearer') {
    sessionStorage.setItem(TOKEN_KEY, accessToken);
    sessionStorage.setItem(TOKEN_TYPE_KEY, tokenType);
}

function clearAccessToken() {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_TYPE_KEY);
}

function setUnauthorizedHandler(handler) {
    unauthorizedHandler = handler;
}

async function request(url, options = {}) {
    const {
        skipAuth = false,
        ...fetchOptions
    } = options;

    const headers = {
        ...(fetchOptions.body ? { 'Content-Type': 'application/json' } : {}),
        ...fetchOptions.headers,
    };

    if (!skipAuth) {
        const accessToken = getAccessToken();
        const tokenType = sessionStorage.getItem(TOKEN_TYPE_KEY) || 'Bearer';

        if (accessToken) {
            headers.Authorization = `${tokenType} ${accessToken}`;
        }
    }

    const response = await fetch(`${BASE_URL}${url}`, {
        ...fetchOptions,
        headers,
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
        if (response.status === 401 && !skipAuth && getAccessToken()) {
            clearAccessToken();
            unauthorizedHandler?.();
        }

        const message =
            typeof data === 'string'
                ? data
                : data?.message || `Request failed with status ${response.status}`;

        throw new Error(message);
    }

    return data;
}

export const api = {
    getAccessToken,
    setAccessToken,
    clearAccessToken,
    setUnauthorizedHandler,

    login(username, password) {
        return request('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ username, password }),
            skipAuth: true,
        });
    },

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
