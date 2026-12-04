import { useEffect, useState } from "react";
import { api } from "../../services/api";
import { classifyTables } from "../../utils/tableClassifier";
import "./Sidebar.css";

function Sidebar({ selectedTable, onSelectTable, onNavigate }) {
    const [tables, setTables] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [expandedMenu, setExpandedMenu] = useState(null);

    useEffect(() => {
        const loadTables = async () => {
            try {
                setLoading(true);
                setError("");

                const data = await api.getTables();
                setTables(data);
            } catch (err) {
                setError(err.message || "Failed to load tables");
            } finally {
                setLoading(false);
            }
        };

        loadTables();
    }, []);

    const { referenceTables, regularTables } = classifyTables(tables);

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
                    <li key={table.tableId}>
                        <button
                            className={`sidebar-dropdown-item ${
                                selectedTable?.tableName === table.tableName
                                    ? "active"
                                    : ""
                            }`}
                            onClick={() => selectTable(table)}
                        >
                            {table.tableDescription || table.tableName}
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
            className={`sidebar-nav-button ${
                expandedMenu === menuName ? "active" : ""
            }`}
            onClick={() => toggleMenu(menuName)}
        >
            <span>{label}</span>
            <span
                className={`sidebar-chevron ${
                    expandedMenu === menuName ? "expanded" : ""
                }`}
            >
                ›
            </span>
        </button>
    );

    const helpItems = [
        { id: "user-manual", label: "Руководство пользователя" },
        { id: "about", label: "О программе" },
    ];

    const otherItems = [
        { id: "settings", label: "Настройки" },
        { id: "change-password", label: "Сменить пароль" },
    ];

    return (
        <header className="sidebar">
            <div className="sidebar-logo">
                <div className="sidebar-logo-icon">R</div>
                <span>Ресторан</span>
            </div>

            <nav className="sidebar-content">
                <button
                    className="sidebar-nav-button"
                    onClick={() => navigateTo("home")}
                >
                    Главная
                </button>

                <div className="sidebar-group">
                    {renderMenuButton("Справочники", "references")}

                    {expandedMenu === "references" && (
                        loading ? (
                            <div className="sidebar-dropdown-message">
                                Loading tables...
                            </div>
                        ) : error ? (
                            <div className="sidebar-dropdown-error">
                                {error}
                            </div>
                        ) : (
                            renderTableList(referenceTables)
                        )
                    )}
                </div>

                <div className="sidebar-group">
                    {renderMenuButton("Таблицы", "tables")}

                    {expandedMenu === "tables" && (
                        loading ? (
                            <div className="sidebar-dropdown-message">
                                Loading tables...
                            </div>
                        ) : error ? (
                            <div className="sidebar-dropdown-error">
                                {error}
                            </div>
                        ) : (
                            renderTableList(regularTables)
                        )
                    )}
                </div>

                <button
                    className="sidebar-nav-button"
                    onClick={() => navigateTo("documents")}>
                    Документы
                </button>

                <div className="sidebar-group">
                    {renderMenuButton("Справка", "help")}

                    {expandedMenu === "help" &&
                        renderDropdown("help", helpItems)}
                </div>

                <div className="sidebar-group">
                    {renderMenuButton("Разное", "other")}

                    {expandedMenu === "other" &&
                        renderDropdown("other", otherItems)}
                </div>

                <button
                    className="sidebar-nav-button"
                    onClick={() => navigateTo("analytics")}
                >
                    Аналитика
                </button>
            </nav>
        </header>
    );
}

export default Sidebar;
