import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import DataTable from '../../components/DataTable/DataTable';
import './TablePage.css';
import {hasNameTable} from "../../utils/tableDisplayer.js";
import RowEditor from '../../components/RowEditor/RowEditor';

const PAGE_SIZE = 10;
const LOOKUP_PAGE_SIZE = 1000;

function TablePage({ table, tables }) {
    const [rows, setRows] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [page, setPage] = useState(0);

    const [lookupMaps, setLookupMaps] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [isEditorOpen, setIsEditorOpen] = useState(false);
    const [editingRow, setEditingRow] = useState(null);
    const [saving, setSaving] = useState(false);
    const [editorError, setEditorError] = useState('');
    const [refreshKey, setRefreshKey] = useState(0);

    // Load rows of the selected table
    useEffect(() => {
        let cancelled = false;

        const loadRows = async () => {
            try {
                setLoading(true);
                setError('');

                const data = await api.getTableRows(
                    table.tableName,
                    PAGE_SIZE,
                    page * PAGE_SIZE
                );

                if (!cancelled) {
                    setRows(data.rows);
                    setTotalCount(data.totalCount);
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
    }, [table.tableName, page, refreshKey]);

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
                await api.updateTableRow(
                    table.tableName,
                    editingRow.id,
                    rowData
                );
            } else {
                await api.createTableRow(table.tableName, rowData);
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
        const confirmed = window.confirm(
            `Удалить запись с ID ${row.id}?`
        );

        if (!confirmed) {
            return;
        }

        try {
            await api.deleteTableRow(table.tableName, row.id);
            setRefreshKey((previous) => previous + 1);
        } catch (err) {
            setError(err.message);
        }
    };

    // Load rows of referenced lookup tables
    useEffect(() => {
        let cancelled = false;

        const loadLookups = async () => {
            try {
                setLookupMaps({});

                const linkedTables = table.linkedTables ?? [];

                const referenceTables = linkedTables
                    .map((linkedTable) => {
                        const linkedTableInfo = tables.find(
                            (item) =>
                                item.tableName === linkedTable.tableName
                        );

                        if (
                            !linkedTableInfo ||
                            !hasNameTable(linkedTableInfo)
                        ) {
                            return null;
                        }

                        return {
                            ...linkedTable,
                            tableInfo: linkedTableInfo,
                        };
                    })
                    .filter(Boolean);

                const results = await Promise.all(
                    referenceTables.map(async (linkedTable) => {
                        const data = await api.getTableRows(
                            linkedTable.tableName,
                            LOOKUP_PAGE_SIZE,
                            0
                        );

                        const lookup = new Map(
                            data.rows.map((row) => [
                                row.id,
                                row.name,
                            ])
                        );

                        return {
                            columnName: linkedTable.foreignKeyColumn,
                            lookup,
                        };
                    })
                );

                if (!cancelled) {
                    const maps = {};

                    results.forEach(({ columnName, lookup }) => {
                        maps[columnName] = lookup;
                    });

                    setLookupMaps(maps);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.message);
                }
            }
        };

        loadLookups();

        return () => {
            cancelled = true;
        };
    }, [table.tableName, table.linkedTables, tables]);

    // Replace foreign key IDs with lookup names for display
    const displayRows = useMemo(() => {
        return rows.map((row) => {
            const displayRow = { ...row };

            Object.entries(lookupMaps).forEach(
                ([columnName, lookup]) => {
                    const value = row[columnName];

                    if (value !== null && value !== undefined) {
                        displayRow[columnName] =
                            lookup.get(value) ?? value;
                    }
                }
            );

            return displayRow;
        });
    }, [rows, lookupMaps]);

    const totalPages = Math.max(
        1,
        Math.ceil(totalCount / PAGE_SIZE)
    );

    return (
        <div className="table-page">
            <div className="table-page-header">
                <div>
                    <h1>{table.tableDescription || table.tableName}</h1>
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
                >
                    <span className="material-symbols-outlined">
                        add
                    </span>
                </button>

            </div>

            <div className="table-pagination">
                <span>
                    Page {page + 1} of {totalPages}
                </span>

                <div className="table-pagination-buttons">
                    <button
                        type="button"
                        disabled={page === 0}
                        onClick={() => setPage((current) => current - 1)}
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
                        onClick={() => setPage((current) => current + 1)}
                        title="Следующая страница"
                        aria-label="Следующая страница"
                    >
                        <span className="material-symbols-outlined">
                            chevron_right
                        </span>
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="table-page-message">
                    Loading records...
                </div>
            ) : error ? (
                <div className="table-page-error">
                    {error}
                </div>
            ) : (
                <>
                    <DataTable
                        columns={table.attributes}
                        rows={displayRows}
                        rawRows={rows}
                        onEdit={openEditEditor}
                        onDelete={handleDelete}
                    />


                </>
            )}
            {isEditorOpen && (
                <RowEditor
                    columns={table.attributes}
                    row={editingRow}
                    lookupMaps={lookupMaps}
                    onSave={handleSave}
                    onCancel={closeEditor}
                    saving={saving}
                    error={editorError}
                />
            )}
        </div>
    );
}

export default TablePage;
