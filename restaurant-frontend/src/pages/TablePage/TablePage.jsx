
import { useEffect, useMemo, useState } from 'react';
import { api } from '../../services/api';
import { isReferenceTable } from '../../utils/tableClassifier';
import DataTable from '../../components/DataTable/DataTable';
import './TablePage.css';

const PAGE_SIZE = 20;
const LOOKUP_PAGE_SIZE = 1000;

function TablePage({ table, tables }) {
    const [rows, setRows] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [page, setPage] = useState(0);

    const [lookupMaps, setLookupMaps] = useState({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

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
    }, [table.tableName, page]);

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
                            !isReferenceTable(linkedTableInfo)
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
                </div>

                <span className="table-page-count">
                    Total records: {totalCount}
                </span>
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
                    />

                    <div className="table-pagination">
                        <span>
                            Page {page + 1} of {totalPages}
                        </span>

                        <div className="table-pagination-buttons">
                            <button
                                disabled={page === 0}
                                onClick={() =>
                                    setPage((current) => current - 1)
                                }
                            >
                                Previous
                            </button>

                            <button
                                disabled={page >= totalPages - 1}
                                onClick={() =>
                                    setPage((current) => current + 1)
                                }
                            >
                                Next
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}

export default TablePage;
