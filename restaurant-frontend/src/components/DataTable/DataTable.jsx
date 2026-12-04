import './DataTable.css';

function DataTable({ columns, rows }) {
    if (columns.length === 0) {
        return (
            <div className="data-table-empty">
                No columns available
            </div>
        );
    }

    return (
        <div className="data-table-wrapper">
            <table className="data-table">
                <thead>
                <tr>
                    {columns.map((column) => (
                        <th key={column.attributeName}>
                            {column.attributeName}
                        </th>
                    ))}
                </tr>
                </thead>

                <tbody>
                {rows.length === 0 ? (
                    <tr>
                        <td
                            colSpan={columns.length}
                            className="data-table-empty"
                        >
                            No records found
                        </td>
                    </tr>
                ) : (
                    rows.map((row, index) => (
                        <tr key={row.id ?? index}>
                            {columns.map((column) => (
                                <td key={column.attributeName}>
                                    {formatValue(row[column.attributeName])}
                                </td>
                            ))}
                        </tr>
                    ))
                )}
                </tbody>
            </table>
        </div>
    );
}

function formatValue(value) {
    if (value === null || value === undefined) {
        return '—';
    }

    if (typeof value === 'object') {
        return JSON.stringify(value);
    }

    if (typeof value === 'boolean') {
        return value ? 'True' : 'False';
    }

    return String(value);
}

export default DataTable;
