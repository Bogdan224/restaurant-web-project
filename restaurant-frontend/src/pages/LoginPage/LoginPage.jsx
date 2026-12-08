import { useState } from 'react';
import { api } from '../../services/api';
import './LoginPage.css';

function LoginPage({ onLogin }) {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();

        setError('');
        setLoading(true);

        try {
            const response = await api.login(username, password);

            if (!response?.accessToken) {
                throw new Error('Invalid authentication response');
            }

            api.setAccessToken(
                response.accessToken,
                response.tokenType || 'Bearer'
            );

            onLogin();
        } catch (err) {
            setError(err.message || 'Authentication failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-page">
            <form className="login-form" onSubmit={handleSubmit}>
                <div className="login-logo">
                    <div className="login-logo-icon">
                        R
                    </div>

                    <span className="login-logo-name">
                        Система управления ресторанами
                    </span>
                </div>

                <div className="login-field">
                    <label htmlFor="username">Логин</label>
                    <input
                        id="username"
                        type="text"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        autoComplete="username"
                        required
                    />
                </div>

                <div className="login-field">
                    <label htmlFor="password">Пароль</label>
                    <input
                        id="password"
                        type="password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        autoComplete="current-password"
                        required
                    />
                </div>

                {error && (
                    <div className="login-error" role="alert">
                        {error}
                    </div>
                )}

                <button
                    className="login-button"
                    type="submit"
                    disabled={loading}
                >
                    {loading ? 'Вход...' : 'Войти'}
                </button>
            </form>
        </div>
    );
}

export default LoginPage;
