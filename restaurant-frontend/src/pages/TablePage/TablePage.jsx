import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import DataTable from '../../components/DataTable/DataTable';
import './TablePage.css';

const PAGE_SIZE = 20;

function TablePage({ table }) {
    const [rows, setRows] = useState([]);
    const [totalCount, setTotalCount] = useState(0);
    const [page, setPage] = useState(0);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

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

    const totalPages = Math.max(
        1,
        Math.ceil(totalCount / PAGE_SIZE)
    );

    return (
        <div className="table-page">
            <div className="table-page-header">
                <div>
                    <h1>{table.tableName}</h1>
                    <p>
                        {table.tableDescription || 'Table data'}
                    </p>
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
                        rows={rows}
                    />

                    <div className="table-pagination">
                        <span>
                            Page {page + 1} of {totalPages}
                        </span>

                        <div className="table-pagination-buttons">
                            <button
                                disabled={page === 0}
                                onClick={() => setPage((current) => current - 1)}
                            >
                                Previous
                            </button>

                            <button
                                disabled={page >= totalPages - 1}
                                onClick={() => setPage((current) => current + 1)}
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
