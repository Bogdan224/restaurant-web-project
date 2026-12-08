
import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import DataTable from '../../components/DataTable/DataTable';
import RowEditor from '../../components/RowEditor/RowEditor';
import './TablePage.css';

const PAGE_SIZE = 10;

function TablePage({ table }) {
    const [tableInfo, setTableInfo] = useState(null);

    const [rows, setRows] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [page, setPage] = useState(0);

    const [sortConfig, setSortConfig] = useState({
        columnName: null,
        direction: 'ASC',
    });

    const [infoLoading, setInfoLoading] = useState(true);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingRow, setEditingRow] = useState(null);
    const [saving, setSaving] = useState(false);
    const [editorError, setEditorError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    // All primary key columns.
    const primaryKey = Array.isArray(tableInfo?.primaryKey)
        ? tableInfo.primaryKey
        : tableInfo?.primaryKey
            ? [tableInfo.primaryKey]
            : [];

    // Load detailed table information.
    useEffect(() => {
        let cancelled = false;

        const loadTableInfo = async () => {
            try {
                setInfoLoading(true);
                setError('');

                const data = await api.getTableInfo(table.tableName);

                if (!cancelled) {
                    setTableInfo(data);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setInfoLoading(false);
                }
            }
        };

        loadTableInfo();

        return () => {
            cancelled = true;
        };
    }, [table.tableName]);

    // Load rows using server-side sorting and pagination.
    useEffect(() => {
        let cancelled = false;

        const loadRows = async () => {
            try {
                setLoading(true);
                setError('');

                const data = await api.getTableRows(
                    table.tableName,
                    PAGE_SIZE,
                    page * PAGE_SIZE,
                    sortConfig.columnName,
                    sortConfig.direction
                );

                if (!cancelled) {
                    setRows(data.rows ?? []);
                    setTotalCount(data.totalCount ?? 0);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        loadRows();

        return () => {
            cancelled = true;
        };
    }, [
        table.tableName,
        page,
        refreshKey,
        sortConfig.columnName,
        sortConfig.direction,
    ]);

    // Build an object containing all primary key values.
    const getPrimaryKeyValues = (row) => {
        if (!primaryKey.length) {
            throw new Error('Table does not have a primary key');
        }

        return Object.fromEntries(
            primaryKey.map((columnName) => {
                const value = row[columnName];

                if (value === null || value === undefined) {
                    throw new Error(
                        `Primary key column "${columnName}" has no value`
                    );
                }

                return [columnName, value];
            })
        );
    };

    const handleSort = (columnName) => {
        setPage(0);

        setSortConfig((current) => ({
            columnName,
            direction:
                current.columnName === columnName &&
                current.direction === 'ASC'
                    ? 'DESC'
                    : 'ASC',
        }));
    };

    const openCreateEditor = () => {
        setEditingRow(null);
        setEditorError('');
        setIsEditorOpen(true);
    };

    const openEditEditor = (row) => {
        setEditingRow(row);
        setEditorError('');
        setIsEditorOpen(true);
    };

    const closeEditor = () => {
        if (saving) {
            return;
        }

        setIsEditorOpen(false);
        setEditingRow(null);
        setEditorError('');
    };

    const handleSave = async (rowData) => {
        setSaving(true);
        setEditorError('');

        try {
            if (editingRow) {
                const primaryKeyValues =
                    getPrimaryKeyValues(editingRow);

                // Primary key columns cannot be changed.
                const values = Object.fromEntries(
                    Object.entries(rowData).filter(
                        ([columnName]) =>
                            !primaryKey.includes(columnName)
                    )
                );

                await api.updateTableRow(
                    table.tableName,
                    {
                        primaryKey: primaryKeyValues,
                        values,
                    }
                );
            } else {
                await api.createTableRow(
                    table.tableName,
                    rowData
                );
            }

            setIsEditorOpen(false);
            setEditingRow(null);
            setRefreshKey((previous) => previous + 1);
        } catch (err) {
            setEditorError(err.message);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (row) => {
        const confirmed = window.confirm('Удалить запись?');

        if (!confirmed) {
            return;
        }

        try {
            const primaryKeyValues = getPrimaryKeyValues(row);

            await api.deleteTableRow(
                table.tableName,
                primaryKeyValues
            );

            setRefreshKey((previous) => previous + 1);
        } catch (err) {
            setError(err.message);
        }
    };

    const totalPages = Math.max(
        1,
        Math.ceil(totalCount / PAGE_SIZE)
    );

    const isPageLoading = infoLoading || loading;

    return (
        <div className="table-page">
            <div className="table-page-header">
                <div>
                    <h1>
                        {tableInfo?.displayName ||
                            table.displayName ||
                            table.tableName}
                    </h1>

                    <span className="table-page-count">
                        Всего записей: {totalCount}
                    </span>
                </div>

                <button
                    type="button"
                    className="table-add-button"
                    onClick={openCreateEditor}
                    title="Добавить запись"
                    aria-label="Добавить запись"
                    disabled={!tableInfo}
                >
                    <span className="material-symbols-outlined">
                        add
                    </span>
                </button>
            </div>

            <div className="table-pagination">
                <span>
                    Страница {page + 1} из {totalPages}
                </span>

                <div className="table-pagination-buttons">
                    <button
                        type="button"
                        disabled={page === 0}
                        onClick={() =>
                            setPage((current) => current - 1)
                        }
                        title="Предыдущая страница"
                        aria-label="Предыдущая страница"
                    >
                        <span className="material-symbols-outlined">
                            chevron_left
                        </span>
                    </button>

                    <button
                        type="button"
                        disabled={page >= totalPages - 1}
                        onClick={() =>
                            setPage((current) => current + 1)
                        }
                        title="Следующая страница"
                        aria-label="Следующая страница"
                    >
                        <span className="material-symbols-outlined">
                            chevron_right
                        </span>
                    </button>
                </div>
            </div>

            {isPageLoading ? (
                <div className="table-page-message">
                    Загрузка записей...
                </div>
            ) : error ? (
                <div className="table-page-error">
                    {error}
                </div>
            ) : (
                <DataTable
                    columns={tableInfo.attributes ?? []}
                    rows={rows}
                    rawRows={rows}
                    primaryKey={primaryKey}
                    sortConfig={sortConfig}
                    onSort={handleSort}
                    onEdit={openEditEditor}
                    onDelete={handleDelete}
                />
            )}

            {isEditorOpen && (
                <div
                    className="modal-overlay"
                    onClick={closeEditor}
                >
                    <div
                        className="modal-content"
                        onClick={(event) => event.stopPropagation()}
                    >
                        <RowEditor
                            columns={tableInfo.attributes ?? []}
                            row={editingRow}
                            onSave={handleSave}
                            onCancel={closeEditor}
                            saving={saving}
                            error={editorError}
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

export default TablePage;
