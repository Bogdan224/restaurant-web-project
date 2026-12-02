import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { classifyTables } from '../../utils/tableClassifier';
import './Sidebar.css';

function Sidebar({ selectedTable, onSelectTable }) {
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [referencesExpanded, setReferencesExpanded] = useState(true);
    const [tablesExpanded, setTablesExpanded] = useState(true);

    useEffect(() => {
        const loadTables = async () => {
            try {
                setLoading(true);
                setError('');

                const data = await api.getTables();
                setTables(data);
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        loadTables();
    }, []);

    const { referenceTables, regularTables } = classifyTables(tables);

    const renderTableList = (items) => (
        <ul className="sidebar-table-list">
            {items.map((table) => (
                <li key={table.tableId}>
                    <button
                        className={`sidebar-table-item ${
                            selectedTable?.tableName === table.tableName
                                ? 'active'
                                : ''
                        }`}
                        onClick={() => onSelectTable(table)}
                    >
                        {table.tableName}
                    </button>
                </li>
            ))}
        </ul>
    );

    const renderGroup = (
        title,
        items,
        expanded,
        setExpanded
    ) => (
        <section className="sidebar-group">
            <button
                className="sidebar-group-header"
                onClick={() => setExpanded(!expanded)}
            >
                <span>{title}</span>
                <span className={`sidebar-chevron ${expanded ? 'expanded' : ''}`}>
                    ›
                </span>
            </button>

            {expanded && renderTableList(items)}
        </section>
    );

    return (
        <aside className="sidebar">
            <div className="sidebar-logo">
                <span className="sidebar-logo-icon">R</span>
                <span>Restaurant</span>
            </div>

            <div className="sidebar-content">
                {loading && (
                    <p className="sidebar-message">Loading tables...</p>
                )}

                {error && (
                    <p className="sidebar-error">{error}</p>
                )}

                {!loading && !error && (
                    <>
                        {renderGroup(
                            'Справочники',
                            referenceTables,
                            referencesExpanded,
                            setReferencesExpanded
                        )}

                        {renderGroup(
                            'Таблицы',
                            regularTables,
                            tablesExpanded,
                            setTablesExpanded
                        )}
                    </>
                )}
            </div>
        </aside>
    );
}

export default Sidebar;
