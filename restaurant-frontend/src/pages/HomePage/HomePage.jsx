import './HomePage.css';

const preferredTables = [
    'dish',
    'product',
    'restaurant',
    'employee',
    'provider',
    'storage',
];

const tableIcons = {
    dish: '🍽️',
    product: '📦',
    restaurant: '🏢',
    employee: '👥',
    provider: '🚚',
    storage: '🏬',
};

function HomePage({
                      tables,
                      recentTables,
                      onSelectTable,
                      onNavigate,
                  }) {
    const popularTables = [
        ...preferredTables
            .map(name => tables.find(table => table.tableName === name))
            .filter(Boolean),
        ...tables.filter(
            table => !preferredTables.includes(table.tableName)
        ),
    ].slice(0, 6);

    return (
        <div className="home-page">
            <header className="home-header">
                <div>
                    <h1>Добро пожаловать!</h1>
                    <p>
                        Система управления рестораном
                    </p>
                </div>
            </header>

            <section className="home-section">
                <div className="home-section-header">
                    <div>
                        <h2>Быстрый доступ</h2>
                        <p>Часто используемые таблицы</p>
                    </div>
                </div>

                {popularTables.length > 0 ? (
                    <div className="home-cards">
                        {popularTables.map(table => (
                            <button
                                key={table.tableName}
                                type="button"
                                className="home-card"
                                onClick={() => onSelectTable(table)}
                            >
                                <span className="home-card-icon">
                                    {tableIcons[table.tableName] || '📋'}
                                </span>

                                <span className="home-card-title">
                                    {table.displayName || table.tableName}
                                </span>

                                <span className="home-card-description">
                                    {table.tableDescription || 'Открыть таблицу'}
                                </span>

                                <span className="home-card-arrow">
                                    →
                                </span>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="home-empty">
                        Таблицы не найдены
                    </div>
                )}
            </section>

            <section className="home-section">
                <div className="home-section-header">
                    <div>
                        <h2>Недавно открытые</h2>
                        <p>Последние просмотренные таблицы</p>
                    </div>
                </div>

                {recentTables.length > 0 ? (
                    <div className="home-recent-list">
                        {recentTables.map(table => (
                            <button
                                key={table.tableName}
                                type="button"
                                className="home-recent-item"
                                onClick={() => onSelectTable(table)}
                            >
                                <span className="home-recent-icon">
                                    📄
                                </span>

                                <span className="home-recent-name">
                                    {table.displayName || table.tableName}
                                </span>

                                <span className="home-card-arrow">
                                    →
                                </span>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="home-empty">
                        Здесь появятся недавно открытые таблицы
                    </div>
                )}
            </section>

            <section className="home-section">
                <div className="home-section-header">
                    <div>
                        <h2>Быстрые действия</h2>
                        <p>Другие возможности системы</p>
                    </div>
                </div>

                <div className="home-actions">
                    <button
                        type="button"
                        className="home-action"
                        onClick={() => onNavigate({
                            section: 'documents',
                        })}
                    >
                        <span className="home-action-icon">📊</span>
                        <span>
                            <strong>SQL-отчёты</strong>
                            <small>Просмотр и выполнение запросов</small>
                        </span>
                        <span className="home-card-arrow">→</span>
                    </button>
                </div>
            </section>
        </div>
    );
}

export default HomePage;
