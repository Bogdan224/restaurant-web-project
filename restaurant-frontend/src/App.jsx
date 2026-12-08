import { useEffect, useState } from 'react';
import { api } from './services/api';
import Sidebar from './components/Sidebar/Sidebar';
import TablePage from './pages/TablePage/TablePage';
import LoginPage from './pages/LoginPage/LoginPage';
import ReportsPage from './pages/ReportsPage/ReportsPage';
import HelpPage from './pages/HelpPage/HelpPage';
import HomePage from './pages/HomePage/HomePage';
import SettingsPage from './pages/SettingsPage/SettingsPage';
import './App.css';

const DEFAULT_SETTINGS = {
    fontSize: 16,
    backgroundColor: '#f5f6fa',
    backgroundPattern: 'none',
};

const FONT_SIZES = [12, 14, 16, 18, 20];

const BACKGROUND_PATTERNS = [
    'none',
    'dots',
    'grid',
    'diagonal',
    'checkerboard',
];

function loadSettings() {
    try {
        const saved = JSON.parse(localStorage.getItem('appSettings'));

        if (!saved || typeof saved !== 'object') {
            return { ...DEFAULT_SETTINGS };
        }

        return {
            fontSize: FONT_SIZES.includes(Number(saved.fontSize))
                ? Number(saved.fontSize)
                : DEFAULT_SETTINGS.fontSize,

            backgroundColor:
                typeof saved.backgroundColor === 'string' &&
                /^#[0-9a-fA-F]{6}$/.test(saved.backgroundColor)
                    ? saved.backgroundColor
                    : DEFAULT_SETTINGS.backgroundColor,

            backgroundPattern: BACKGROUND_PATTERNS.includes(
                saved.backgroundPattern
            )
                ? saved.backgroundPattern
                : DEFAULT_SETTINGS.backgroundPattern,
        };
    } catch {
        return { ...DEFAULT_SETTINGS };
    }
}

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

    const [settings, setSettings] = useState(loadSettings);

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

    useEffect(() => {
        try {
            localStorage.setItem('appSettings', JSON.stringify(settings));
        } catch {
            // Settings remain available for the current session.
        }
    }, [settings]);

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
        const confirmed = window.confirm("Вы действительно хотите выйти из аккаунта?");

        if (!confirmed) {
            return;
        }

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

    const handlePasswordChange = async (currentPassword, newPassword) => {
        await api.changePassword(currentPassword, newPassword);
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

            case 'settings':
                return (
                    <SettingsPage
                        settings={settings}
                        onSettingsChange={setSettings}
                        onPasswordChange={handlePasswordChange}
                    />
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
        <div
            className="app"
            style={{
                '--app-font-size': `${settings.fontSize}px`,
                '--workspace-background': settings.backgroundColor,
            }}
        >
            <Sidebar
                tables={tables}
                selectedTable={selectedTable}
                onSelectTable={handleSelectTable}
                onNavigate={handleNavigate}
                onLogout={handleLogout}
            />

            <main
                className="app-main"
                data-background-pattern={settings.backgroundPattern}
            >
                {renderPage()}
            </main>
        </div>
    );
}

export default App;
