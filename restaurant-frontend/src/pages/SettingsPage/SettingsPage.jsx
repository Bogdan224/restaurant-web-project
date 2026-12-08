
import { useState } from 'react';
import './SettingsPage.css';

const FONT_SIZES = [12, 14, 16, 18, 20];

const PATTERNS = [
    { value: 'none', label: 'Без узора' },
    { value: 'dots', label: 'Точки' },
    { value: 'grid', label: 'Сетка' },
    { value: 'diagonal', label: 'Диагональные линии' },
    { value: 'checkerboard', label: 'Шахматный узор' },
];

const DEFAULT_SETTINGS = {
    fontSize: 16,
    backgroundColor: '#f5f6fa',
    backgroundPattern: 'none',
};

function SettingsPage({ settings, onSettingsChange, onPasswordChange }) {
    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState('');
    const [isChangingPassword, setIsChangingPassword] = useState(false);

    const handleChange = (key, value) => {
        onSettingsChange(previous => ({
            ...previous,
            [key]: value,
        }));
    };

    const handleReset = () => {
        onSettingsChange({ ...DEFAULT_SETTINGS });
    };

    const handlePasswordChange = async event => {
        event.preventDefault();

        setPasswordError('');
        setPasswordSuccess('');

        if (!currentPassword || !newPassword || !confirmPassword) {
            setPasswordError('Заполните все поля.');
            return;
        }

        if (newPassword !== confirmPassword) {
            setPasswordError('Новые пароли не совпадают.');
            return;
        }

        if (currentPassword === newPassword) {
            setPasswordError('Новый пароль должен отличаться от текущего.');
            return;
        }

        if (!onPasswordChange) {
            setPasswordError('Функция смены пароля не подключена.');
            return;
        }

        try {
            setIsChangingPassword(true);

            await onPasswordChange(currentPassword, newPassword,);

            setCurrentPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setPasswordSuccess('Пароль успешно изменён.');
        } catch (error) {
            setPasswordError(
                error.message || 'Не удалось изменить пароль.'
            );
        } finally {
            setIsChangingPassword(false);
        }
    };

    return (
        <section className="settings-page">
            <h1>Настройки</h1>
            <p className="settings-page-description">
                Настройте внешний вид приложения.
            </p>

            <div className="settings-card">
                <div className="settings-field">
                    <div className="settings-field-info">
                        <label htmlFor="settings-font-size">
                            Размер шрифта
                        </label>
                        <span>
                            Изменяет размер текста во всём приложении
                        </span>
                    </div>

                    <select
                        id="settings-font-size"
                        value={settings.fontSize}
                        onChange={event =>
                            handleChange(
                                'fontSize',
                                Number(event.target.value)
                            )
                        }
                    >
                        {FONT_SIZES.map(size => (
                            <option key={size} value={size}>
                                {size} px
                            </option>
                        ))}
                    </select>
                </div>

                <div className="settings-field">
                    <div className="settings-field-info">
                        <label htmlFor="settings-background">
                            Цвет фона
                        </label>
                        <span>
                            Выберите основной цвет рабочей области
                        </span>
                    </div>

                    <div className="settings-color-control">
                        <input
                            id="settings-background"
                            type="color"
                            value={settings.backgroundColor}
                            onChange={event =>
                                handleChange(
                                    'backgroundColor',
                                    event.target.value
                                )
                            }
                        />

                        <span>
                            {settings.backgroundColor.toUpperCase()}
                        </span>
                    </div>
                </div>

                <div className="settings-field">
                    <div className="settings-field-info">
                        <label htmlFor="settings-background-pattern">
                            Узор фона
                        </label>
                        <span>
                            Выберите оформление рабочей области
                        </span>
                    </div>

                    <select
                        id="settings-background-pattern"
                        value={settings.backgroundPattern}
                        onChange={event =>
                            handleChange(
                                'backgroundPattern',
                                event.target.value
                            )
                        }
                    >
                        {PATTERNS.map(pattern => (
                            <option
                                key={pattern.value}
                                value={pattern.value}
                            >
                                {pattern.label}
                            </option>
                        ))}
                    </select>
                </div>

                <button
                    type="button"
                    className="settings-reset-button"
                    onClick={handleReset}
                >
                    По умолчанию
                </button>
            </div>

            <h2 className="settings-section-title">Смена пароля</h2>
            <p className="settings-page-description">
                Измените пароль, используемый для входа в систему.
            </p>

            <form
                className="settings-card settings-password-form"
                onSubmit={handlePasswordChange}
            >
                <div className="settings-password-field">
                    <label htmlFor="current-password">
                        Текущий пароль
                    </label>
                    <input
                        id="current-password"
                        type="password"
                        autoComplete="current-password"
                        value={currentPassword}
                        onChange={event =>
                            setCurrentPassword(event.target.value)
                        }
                        disabled={isChangingPassword}
                    />
                </div>

                <div className="settings-password-field">
                    <label htmlFor="new-password">
                        Новый пароль
                    </label>
                    <input
                        id="new-password"
                        type="password"
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={event =>
                            setNewPassword(event.target.value)
                        }
                        disabled={isChangingPassword}
                    />
                </div>

                <div className="settings-password-field">
                    <label htmlFor="confirm-password">
                        Повторите новый пароль
                    </label>
                    <input
                        id="confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={event =>
                            setConfirmPassword(event.target.value)
                        }
                        disabled={isChangingPassword}
                    />
                </div>

                {passwordError && (
                    <p className="settings-password-error">
                        {passwordError}
                    </p>
                )}

                {passwordSuccess && (
                    <p className="settings-password-success">
                        {passwordSuccess}
                    </p>
                )}

                <button
                    type="submit"
                    className="settings-password-button"
                    disabled={isChangingPassword}
                >
                    {isChangingPassword
                        ? 'Изменение...'
                        : 'Изменить пароль'}
                </button>
            </form>
        </section>
    );
}

export default SettingsPage;
