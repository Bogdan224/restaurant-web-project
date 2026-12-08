import { useEffect, useState } from 'react';
import { api } from './services/api';
import Sidebar from './components/Sidebar/Sidebar';
import TablePage from './pages/TablePage/TablePage';
import LoginPage from './pages/LoginPage/LoginPage';
import ReportsPage from './pages/ReportsPage/ReportsPage';
import HelpPage from './pages/HelpPage/HelpPage';
import HomePage from './pages/HomePage/HomePage';
import './App.css';

function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(
        () => Boolean(api.getAccessToken())
    );

    const [tables, setTables] = useState([]);
    const [tablesLoading, setTablesLoading] = useState(false);
    const [tablesError, setTablesError] = useState('');

    const [selectedTable, setSelectedTable] = useState(null);

    const [currentPage, setCurrentPage] = useState({
        section: 'home',
        item: null,
    });

    const [recentTables, setRecentTables] = useState([]);

    useEffect(() => {
        api.setUnauthorizedHandler(() => {
            setIsAuthenticated(false);
            setTables([]);
            setSelectedTable(null);
        });

        return () => {
            api.setUnauthorizedHandler(null);
        };
    }, []);

    useEffect(() => {
        if (!isAuthenticated) {
            return;
        }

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
    }, [isAuthenticated]);

    const handleLogin = () => {
        setTables([]);
        setTablesError('');
        setSelectedTable(null);
        setCurrentPage({
            section: 'home',
            item: null,
        });
        setIsAuthenticated(true);
    };

    const handleLogout = () => {
        api.clearAccessToken();

        setIsAuthenticated(false);
        setTables([]);
        setTablesError('');
        setSelectedTable(null);
        setCurrentPage({
            section: 'home',
            item: null,
        });
    };

    const handleSelectTable = (table) => {
        setRecentTables(previous => [
            table,
            ...previous.filter(
                item => item.tableName !== table.tableName
            ),
        ].slice(0, 4));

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
                    Загрузка таблиц...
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
                    <HomePage
                        tables={tables}
                        recentTables={recentTables}
                        onSelectTable={handleSelectTable}
                        onNavigate={handleNavigate}
                    />
                );

            case 'analytics':
                return (
                    <div className="app-placeholder">
                        Раздел аналитики находится в разработке
                    </div>
                );

            case 'documents':
                return <ReportsPage />;

            case 'help':
                return <HelpPage documentId={currentPage.item} />;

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

    if (!isAuthenticated) {
        return <LoginPage onLogin={handleLogin} />;
    }

    return (
        <div className="app">
            <Sidebar
                tables={tables}
                selectedTable={selectedTable}
                onSelectTable={handleSelectTable}
                onNavigate={handleNavigate}
                onLogout={handleLogout}
            />

            <main className="app-main">
                {renderPage()}
            </main>
        </div>
    );
}

export default App;
