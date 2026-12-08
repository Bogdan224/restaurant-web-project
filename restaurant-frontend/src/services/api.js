const BASE_URL = '/api';

const TOKEN_KEY = 'accessToken';
const TOKEN_TYPE_KEY = 'tokenType';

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
    switch (status) {
        case 400:
            return data?.error || data?.message || 'Некорректный запрос.';

        case 401:
            return data?.error || data?.message || 'Неверный логин или пароль.';

        case 403:
            return data?.error || data?.message || 'Доступ запрещён.';

        case 404:
            return data?.error || data?.message || 'Запрашиваемый ресурс не найден.';

        case 409:
            return data?.error || data?.message || 'Операция не может быть выполнена из-за связанных записей.';

        case 500:
            return 'Внутренняя ошибка сервера.';

        case 502:
            return 'Сервер недоступен. Попробуйте позже.';

        case 503:
            return 'Сервис временно недоступен. Попробуйте позже.';

        case 504:
            return 'Сервер не успел обработать запрос. Попробуйте позже.';

        default:
            if (data?.error || data?.message || data?.detail) {
                return data.error || data.message || data.detail;
            }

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
        const tokenType = sessionStorage.getItem(TOKEN_TYPE_KEY) || 'Bearer';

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
            // The response may contain HTML, for example an Nginx error page.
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

    getReportQueries() {
        return request('/reports/queries');
    },

    executeReportQuery(sql) {
        return request('/reports/execute', {
            method: 'POST',
            body: JSON.stringify({ sql }),
        });
    },

    changePassword(currentPassword, newPassword) {
        return request('/auth/password', {
            method: 'PUT',
            body: JSON.stringify({
                currentPassword,
                newPassword,
            }),
        });
    },
};
