import './DataTable.css';
import {getDisplayColumnName} from '../../utils/tableDisplayer.js';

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

function DataTable({columns, rows, rawRows, onEdit, onDelete}) {
    if (!rows.length) {
        return (
            <div className="data-table-wrapper">
                <p className="data-table-empty">Нет записей</p>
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
                            {getDisplayColumnName(column.attributeName)}
                        </th>
                    ))}
                    <th></th>
                </tr>
                </thead>

                <tbody>
                {rows.map((row, index) => {
                    const originalRow = rawRows?.[index] ?? row;

                    return (
                        <tr key={row.id ?? index}>
                            {columns.map((column) => (
                                <td key={column.attributeName}>
                                    {formatValue(row[column.attributeName])}
                                </td>
                            ))}

                            <td className="data-table-actions">
                                <button
                                    type="button"
                                    className="data-table-icon-button"
                                    onClick={() => onEdit(originalRow)}
                                    title="Изменить"
                                    aria-label="Изменить"
                                >
                                    <span className="material-symbols-outlined">
                                        edit
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    className="data-table-icon-button"
                                    onClick={() => onDelete(originalRow)}
                                    title="Удалить"
                                    aria-label="Удалить"
                                >
                                    <span className="material-symbols-outlined">
                                        delete_outline
                                    </span>
                                </button>
                            </td>
                        </tr>
                    );
                })}
                </tbody>
            </table>
        </div>
    );
}

export default DataTable;
