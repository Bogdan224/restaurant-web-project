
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

function getErrorMessage(status, data) {
    if (typeof data === 'object' && data !== null) {
        if (data.message) {
            return data.message;
        }

        if (data.error) {
            return data.error;
        }
    }

    switch (status) {
        case 400:
            return 'Некорректный запрос.';
        case 401:
            return 'Неверный логин или пароль.';
        case 403:
            return 'Доступ запрещён.';
        case 404:
            return 'Запрашиваемый ресурс не найден.';
        case 500:
            return 'Внутренняя ошибка сервера.';
        case 502:
            return 'Ошибка при подключению к серверу.';
        case 503:
            return 'Сервис временно недоступен. Попробуйте позже.';
        case 504:
            return 'Сервер не успел обработать запрос. Попробуйте позже.';
        default:
            if (status >= 500) {
                return 'Ошибка сервера. Попробуйте позже.';
            }

            return `Ошибка запроса (${status}).`;
    }
}

async function request(url, options = {}) {
    const {
        skipAuth = false,
        ...fetchOptions
    } = options;

    const headers = {
        ...(fetchOptions.body
            ? { 'Content-Type': 'application/json' }
            : {}),
        ...fetchOptions.headers,
    };

    if (!skipAuth) {
        const accessToken = getAccessToken();
        const tokenType =
            sessionStorage.getItem(TOKEN_TYPE_KEY) || 'Bearer';

        if (accessToken) {
            headers.Authorization = `${tokenType} ${accessToken}`;
        }
    }

    let response;

    try {
        response = await fetch(`${BASE_URL}${url}`, {
            ...fetchOptions,
            headers,
        });
    } catch {
        throw new Error(
            'Не удалось подключиться к серверу. Проверьте подключение и попробуйте позже.'
        );
    }

    const text = await response.text();

    let data = null;

    if (text) {
        try {
            data = JSON.parse(text);
        } catch {
            // Non-JSON response, for example Nginx HTML error page.
            data = null;
        }
    }

    if (!response.ok) {
        if (
            response.status === 401 &&
            !skipAuth &&
            getAccessToken()
        ) {
            clearAccessToken();
            unauthorizedHandler?.();
        }

        throw new Error(getErrorMessage(response.status, data));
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
        return request(
            `/tables/${encodeURIComponent(tableName)}/rows`,
            {
                method: 'POST',
                body: JSON.stringify(row),
            }
        );
    },

    updateTableRow(tableName, updateRequest) {
        return request(
            `/tables/${encodeURIComponent(tableName)}/rows`,
            {
                method: 'PUT',
                body: JSON.stringify(updateRequest),
            }
        );
    },

    deleteTableRow(tableName, primaryKeyValues) {
        return request(
            `/tables/${encodeURIComponent(tableName)}/rows`,
            {
                method: 'DELETE',
                body: JSON.stringify(primaryKeyValues),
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
