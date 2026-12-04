import { useEffect, useState } from 'react';
import { api } from './services/api';
import Sidebar from './components/Sidebar/Sidebar';
import TablePage from './pages/TablePage/TablePage';
import './App.css';

function App() {
    const [tables, setTables] = useState([]);
    const [tablesLoading, setTablesLoading] = useState(true);
    const [tablesError, setTablesError] = useState('');

    const [selectedTable, setSelectedTable] = useState(null);

    const [currentPage, setCurrentPage] = useState({
        section: 'home',
        item: null,
    });

    useEffect(() => {
        let cancelled = false;

        const loadTables = async () => {
            try {
                setTablesLoading(true);
                setTablesError('');

                const data = await api.getTables();

                if (!cancelled) {
                    setTables(data);
                }
            } catch (err) {
                if (!cancelled) {
                    setTablesError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setTablesLoading(false);
                }
            }
        };

        loadTables();

        return () => {
            cancelled = true;
        };
    }, []);

    const handleSelectTable = (table) => {
        setSelectedTable(table);
        setCurrentPage({
            section: 'table',
            item: null,
        });
    };

    const handleNavigate = ({ section, item = null }) => {
        setSelectedTable(null);
        setCurrentPage({ section, item });
    };

    const renderPage = () => {
        if (tablesLoading) {
            return (
                <div className="app-placeholder">
                    Loading tables...
                </div>
            );
        }

        if (tablesError) {
            return (
                <div className="app-placeholder">
                    {tablesError}
                </div>
            );
        }

        if (selectedTable) {
            return (
                <TablePage
                    key={selectedTable.tableName}
                    table={selectedTable}
                    tables={tables}
                />
            );
        }

        switch (currentPage.section) {
            case 'home':
                return (
                    <div className="app-placeholder">
                        Добро пожаловать в систему управления рестораном
                    </div>
                );

            case 'analytics':
                return (
                    <div className="app-placeholder">
                        Раздел аналитики находится в разработке
                    </div>
                );

            case 'documents':
                return (
                    <div className="app-placeholder">
                        Раздел «Документы»: {currentPage.item}
                    </div>
                );

            case 'help':
                return (
                    <div className="app-placeholder">
                        Раздел «Справка»: {currentPage.item}
                    </div>
                );

            case 'other':
                return (
                    <div className="app-placeholder">
                        Раздел «Разное»: {currentPage.item}
                    </div>
                );

            default:
                return (
                    <div className="app-placeholder">
                        Выберите раздел
                    </div>
                );
        }
    };

    return (
        <div className="app">
            <Sidebar
                tables={tables}
                selectedTable={selectedTable}
                onSelectTable={handleSelectTable}
                onNavigate={handleNavigate}
            />

            <main className="app-main">
                {renderPage()}
            </main>
        </div>
    );
}

export default App;
