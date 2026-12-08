import { useEffect, useRef, useState } from 'react';
import './Sidebar.css';

function Sidebar({
                     tables = [],
                     selectedTable,
                     onSelectTable,
                     onNavigate,
                     onLogout,
                 }) {
    const [expandedMenu, setExpandedMenu] = useState(null);

    const dropdownRef = useRef(null);

    const referenceTables = tables.filter(
        (table) => table.tableType === 'DIRECTORY'
    );

    const regularTables = tables.filter(
        (table) => table.tableType === 'TABLE'
    );

    useEffect(() => {
        function handleClickOutside(event) {
            if (
                dropdownRef.current &&
                !dropdownRef.current.contains(event.target)
            ) {
                setExpandedMenu(null);
            }
        }

        document.addEventListener('mousedown', handleClickOutside);

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    const toggleMenu = (menuName) => {
        setExpandedMenu((current) =>
            current === menuName ? null : menuName
        );
    };

    const navigateTo = (section, item = null) => {
        setExpandedMenu(null);
        onNavigate?.({ section, item });
    };

    const selectTable = (table) => {
        setExpandedMenu(null);
        onSelectTable(table);
    };

    const renderTableList = (tableList) => {
        if (tableList.length === 0) {
            return (
                <div className="sidebar-empty">
                    No tables available
                </div>
            );
        }

        return (
            <ul className="sidebar-dropdown-list">
                {tableList.map((table) => (
                    <li key={table.tableName}>
                        <button
                            type="button"
                            className={`sidebar-dropdown-item ${
                                selectedTable?.tableName === table.tableName
                                    ? 'active'
                                    : ''
                            }`}
                            onClick={() => selectTable(table)}
                        >
                            {table.displayName || table.tableName}
                        </button>
                    </li>
                ))}
            </ul>
        );
    };

    const renderDropdown = (menuName, items) => (
        <ul className="sidebar-dropdown-list">
            {items.map((item) => (
                <li key={item.id}>
                    <button
                        type="button"
                        className="sidebar-dropdown-item"
                        onClick={() => navigateTo(menuName, item.id)}
                    >
                        {item.label}
                    </button>
                </li>
            ))}
        </ul>
    );

    const renderMenuButton = (label, menuName) => (
        <button
            type="button"
            className={`sidebar-nav-button ${
                expandedMenu === menuName ? 'active' : ''
            }`}
            onClick={() => toggleMenu(menuName)}
        >
            <span>{label}</span>
            <span
                className={`sidebar-chevron ${
                    expandedMenu === menuName ? 'expanded' : ''
                }`}
            >
                ›
            </span>
        </button>
    );

    const helpItems = [
        { id: 'user-manual', label: 'Руководство пользователя' },
        { id: 'about', label: 'О программе' },
    ];

    const settingsItems = [
        { id: 'settings', label: 'Настройки' },
        { id: 'change-password', label: 'Сменить пароль' },
    ];

    return (
        <header className="sidebar" ref={dropdownRef}>
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">R</div>
                <span></span>
            </div>

            <nav className="sidebar-content">
                <button
                    type="button"
                    className="sidebar-nav-button"
                    onClick={() => navigateTo('home')}
                >
                    Главная
                </button>

                <div className="sidebar-group">
                    {renderMenuButton('Справочники', 'references')}

                    {expandedMenu === 'references' &&
                        renderTableList(referenceTables)}
                </div>

                <div className="sidebar-group">
                    {renderMenuButton('Таблицы', 'tables')}

                    {expandedMenu === 'tables' &&
                        renderTableList(regularTables)}
                </div>

                <button
                    type="button"
                    className="sidebar-nav-button"
                    onClick={() => navigateTo('documents')}
                >
                    Документы
                </button>

                <div className="sidebar-group">
                    {renderMenuButton('Справка', 'help')}

                    {expandedMenu === 'help' &&
                        renderDropdown('help', helpItems)}
                </div>

                <button
                    type="button"
                    className="sidebar-nav-button"
                    onClick={() => navigateTo('analytics')}
                >
                    Аналитика
                </button>
            </nav>

            <div className="sidebar-actions">
                <div className="sidebar-settings-container">
                    {expandedMenu === 'settings' && (
                        <div className="sidebar-settings-dropdown">
                            {renderDropdown('other', settingsItems)}
                        </div>
                    )}

                    <button
                        type="button"
                        className={`sidebar-icon-button ${
                            expandedMenu === 'settings' ? 'active' : ''
                        }`}
                        onClick={() => toggleMenu('settings')}
                        title="Разное"
                        aria-label="Разное"
                        aria-expanded={expandedMenu === 'settings'}
                    >
                        <span className="material-symbols-outlined">settings</span>
                    </button>
                </div>

                <button
                    type="button"
                    className="sidebar-logout-button"
                    onClick={onLogout}
                    title="Выйти"
                    aria-label="Выйти"
                >
                    <span className="material-symbols-outlined">logout</span>
                </button>
            </div>
        </header>
    );
}

export default Sidebar;
