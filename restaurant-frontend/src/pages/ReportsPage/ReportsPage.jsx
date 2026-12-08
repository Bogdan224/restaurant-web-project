import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import './ReportsPage.css';

function formatValue(value) {
    if (value === null || value === undefined || value === '') {
        return '—';
    }

    if (typeof value === 'number') {
        return new Intl.NumberFormat('ru-RU', {
            maximumFractionDigits: 2,
        }).format(value);
    }

    if (typeof value === 'object') {
        return JSON.stringify(value);
    }

    return String(value);
}

function ReportsPage() {
    const [queries, setQueries] = useState([]);
    const [selectedQuery, setSelectedQuery] = useState('');
    const [sql, setSql] = useState('');

    const [result, setResult] = useState(null);

    const [queriesLoading, setQueriesLoading] = useState(true);
    const [loading, setLoading] = useState(false);

    const [queriesError, setQueriesError] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const loadQueries = async () => {
            try {
                setQueriesLoading(true);
                setQueriesError('');

                const data = await api.getReportQueries();

                if (cancelled) {
                    return;
                }

                const reportQueries = Array.isArray(data) ? data : [];

                setQueries(reportQueries);

                if (reportQueries.length > 0) {
                    setSelectedQuery(reportQueries[0].name);
                    setSql(reportQueries[0].sql ?? '');
                }
            } catch (err) {
                if (!cancelled) {
                    setQueriesError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setQueriesLoading(false);
                }
            }
        };

        loadQueries();

        return () => {
            cancelled = true;
        };
    }, []);

    const handleQueryChange = (event) => {
        const queryName = event.target.value;

        setSelectedQuery(queryName);

        const query = queries.find(
            (item) => item.name === queryName
        );

        setSql(query?.sql ?? '');
        setError('');
    };

    const handleExecute = async (event) => {
        event.preventDefault();

        if (!sql.trim()) {
            setError('SQL запрос не должен быть пустым.');
            return;
        }

        try {
            setLoading(true);
            setError('');

            const data = await api.executeReportQuery(sql);

            setResult(data);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const currentQuery = queries.find(
        (query) => query.name === selectedQuery
    );

    const exportToCsv = () => {
        if (!result || !result.columns || !result.rows) {
            return;
        }

        const escapeCsvValue = value => {
            if (value === null || value === undefined) {
                return '';
            }

            const stringValue = String(value);
            return `"${stringValue.replace(/"/g, '""')}"`;
        };

        const csvContent = [
            result.columns.map(escapeCsvValue).join(';'),
            ...result.rows.map(row =>
                result.columns
                    .map(column => escapeCsvValue(row[column]))
                    .join(';')
            ),
        ].join('\r\n');

        const blob = new Blob(
            ['\uFEFF' + csvContent],
            { type: 'text/csv;charset=utf-8;' }
        );

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');

        link.href = url;
        link.download = 'report.csv';
        link.click();

        URL.revokeObjectURL(url);
    };

    return (
        <div className="reports-page">
            <div className="reports-page-header">
                <h1 className="reports-title">Документы</h1>
                <p className="reports-description">
                    Просмотр и выполнение SQL-запросов к базе данных
                </p>
            </div>

            <section className="reports-filters">
                {queriesLoading && (
                    <div className="reports-placeholder">
                        Загрузка списка запросов...
                    </div>
                )}

                {queriesError && (
                    <div className="reports-error">
                        {queriesError}
                    </div>
                )}

                {!queriesLoading && !queriesError && (
                    <form onSubmit={handleExecute}>
                        <div className="reports-field">
                            <label htmlFor="reportQuery">
                                <h2>Документ</h2>
                            </label>

                            <select
                                id="reportQuery"
                                value={selectedQuery}
                                onChange={handleQueryChange}
                                disabled={queries.length === 0 || loading}
                            >
                                {queries.length === 0 && (
                                    <option value="">
                                        Нет доступных запросов
                                    </option>
                                )}

                                {queries.map((query) => (
                                    <option
                                        key={query.name}
                                        value={query.name}
                                    >
                                        {query.displayName}
                                    </option>
                                ))}
                            </select>

                            {currentQuery?.description && (
                                <span className="reports-field-hint">
                                    {currentQuery.description}
                                </span>
                            )}
                        </div>

                        <div className="reports-field reports-sql-field">
                            <label htmlFor="sqlEditor">
                                <h2>SQL</h2>
                            </label>

                            <textarea
                                id="sqlEditor"
                                className="reports-sql-editor"
                                value={sql}
                                onChange={(event) => {
                                    setSql(event.target.value);
                                    setError('');
                                }}
                                placeholder="Введите SQL-запрос..."
                                spellCheck={false}
                                rows={12}
                                disabled={loading}
                            />
                        </div>

                        <button
                            className="reports-submit"
                            type="submit"
                            disabled={loading || queries.length === 0}
                        >
                            <span className="material-symbols-outlined">send</span>
                            Выполнить
                        </button>
                    </form>
                )}
            </section>

            {error && (
                <div className="reports-error">
                    {error}
                </div>
            )}

            <section className="reports-result">
                <div className="reports-result-header">
                    <h2>Результат выполнения</h2>

                    <button
                        type="button"
                        className="reports-submit"
                        onClick={exportToCsv}
                        disabled={!result || !result.rows?.length}
                    >
                        <span className="material-symbols-outlined">download</span>
                        Экспорт CSV
                    </button>
                </div>

                {loading && (
                    <div className="reports-placeholder">
                        Выполнение SQL-запроса...
                    </div>
                )}

                {result && (
                    <>
                        <div className="reports-count">
                            Найдено записей: {result.totalCount}
                        </div>

                        <div className="data-table-wrapper">
                            <table className="data-table">
                                <thead>
                                <tr>
                                    {result.columns.map(column => (
                                        <th key={column}>{column}</th>
                                    ))}
                                </tr>
                                </thead>

                                <tbody>
                                {result.rows?.map((row, index) => (
                                    <tr key={index}>
                                        {result.columns.map(column => (
                                            <td key={column}>
                                                {formatValue(row[column])}
                                            </td>
                                        ))}
                                    </tr>
                                ))}

                                {result.rows?.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan={result.columns.length || 1}
                                            className="data-table-empty"
                                        >
                                            Записи не найдены.
                                        </td>
                                    </tr>
                                )}
                                </tbody>
                            </table>
                        </div>
                    </>
                )}

                {!result && !loading && !error && (
                    <div className="reports-placeholder">
                        Выберите документ и выполните SQL-запрос.
                    </div>
                )}
            </section>
        </div>
    );
}

export default ReportsPage;
