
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

    const otherItems = [
        { id: 'settings', label: 'Настройки' },
        { id: 'change-password', label: 'Сменить пароль' },
    ];

    return (
        <header className="sidebar">
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">R</div>
                <span>Ресторан</span>
            </div>

            <nav className="sidebar-content" ref={dropdownRef}>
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

                <div className="sidebar-group">
                    {renderMenuButton('Разное', 'other')}

                    {expandedMenu === 'other' &&
                        renderDropdown('other', otherItems)}
                </div>

                <button
                    type="button"
                    className="sidebar-nav-button"
                    onClick={() => navigateTo('analytics')}
                >
                    Аналитика
                </button>
            </nav>

            <button
                type="button"
                className="sidebar-logout-button"
                onClick={onLogout}
                title="Выйти"
                aria-label="Выйти"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                    <polyline points="16 17 21 12 16 7" />
                    <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
            </button>
        </header>
    );
}

export default Sidebar;
