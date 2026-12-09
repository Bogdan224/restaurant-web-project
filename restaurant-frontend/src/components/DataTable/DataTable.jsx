import './DataTable.css';
import { getDisplayColumnName } from '../../utils/tableDisplayer.js';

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

function getRowKey(row, primaryKey, index) {
    const keys = Array.isArray(primaryKey)
        ? primaryKey
        : [primaryKey];

    const values = keys.map((key) => row[key]);

    if (values.some((value) => value === null || value === undefined)) {
        return index;
    }

    return JSON.stringify(values);
}

function getCellValue(row, column) {
    if (column.editorType === 'REFERENCE') {
        return row[`${column.attributeName}_display`]
            ?? row[column.attributeName];
    }

    return row[column.attributeName];
}

function DataTable({
                       columns = [],
                       rows = [],
                       rawRows = [],
                       primaryKey = ['id'],
                       sortConfig,
                       onSort,
                       onEdit,
                       onDelete,
                       highlightQuery = '',
                   }) {
    const hasEditableColumns = columns.some(
        (column) =>
            !column.flags?.includes('GENERATED') &&
            !column.flags?.includes('PRIMARY_KEY')
    );

    return (
        <div className="data-table-wrapper">
            <table className="data-table">
                <thead>
                <tr>
                    {columns.map((column) => {
                        const columnName = column.attributeName;
                        const isSorted =
                            sortConfig?.columnName === columnName;

                        const direction = isSorted
                            ? sortConfig.direction
                            : null;

                        return (
                            <th
                                key={columnName}
                                aria-sort={
                                    direction === 'ASC'
                                        ? 'ascending'
                                        : direction === 'DESC'
                                            ? 'descending'
                                            : 'none'
                                }
                            >
                                <button
                                    type="button"
                                    className={`data-table-sort-button ${isSorted ? 'active' : ''}`}
                                    onClick={() => onSort(columnName)}
                                    title="Сортировать по столбцу"
                                >
                                        <span>
                                            {column.displayName ||
                                                getDisplayColumnName(columnName)}
                                        </span>

                                    <span className="material-symbols-outlined data-table-sort-icon">
                                            {!isSorted
                                                ? 'unfold_more'
                                                : direction === 'ASC'
                                                    ? 'arrow_upward'
                                                    : 'arrow_downward'}
                                        </span>
                                </button>
                            </th>
                        );
                    })}
                    <th></th>
                </tr>
                </thead>

                <tbody>
                {rows.length === 0 ? (
                    <tr>
                        <td
                            colSpan={columns.length + 1}
                            className="data-table-empty"
                        >
                            {highlightQuery
                                ? 'Совпадений не найдено'
                                : 'Нет записей'}
                        </td>
                    </tr>
                ) : (
                    rows.map((row, index) => {
                        const originalRow = rawRows[index] ?? row;
                        const rowKey = getRowKey(
                            originalRow,
                            primaryKey,
                            index
                        );

                        return (
                            <tr
                                key={rowKey}
                                className={
                                    highlightQuery
                                        ? 'data-table-row-highlighted'
                                        : ''
                                }
                            >
                                {columns.map((column) => (
                                    <td key={column.attributeName}>
                                        {formatValue(
                                            getCellValue(row, column)
                                        )}
                                    </td>
                                ))}

                                <td className="data-table-actions">
                                    {hasEditableColumns && (
                                        <button
                                            type="button"
                                            className="data-table-icon-button"
                                            onClick={() => onEdit(originalRow)}
                                            title="Редактировать"
                                        >
                                                <span className="material-symbols-outlined">
                                                    edit
                                                </span>
                                        </button>
                                    )}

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
                    })
                )}
                </tbody>
            </table>
        </div>
    );
}

export default DataTable;
