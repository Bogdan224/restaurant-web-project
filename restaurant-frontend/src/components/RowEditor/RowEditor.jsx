import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import './RowEditor.css';

const STANDARD_TYPES = new Set([
    'int2', 'int4', 'int8',
    'smallint', 'integer', 'bigint',
    'serial', 'bigserial', 'smallserial',
    'numeric', 'decimal',
    'real', 'float4', 'float8',
    'double precision',
    'boolean', 'bool',
    'varchar', 'character varying',
    'character', 'char', 'bpchar', 'text',
    'date', 'time', 'timetz',
    'timestamp', 'timestamptz',
    'uuid', 'json', 'jsonb', 'bytea',
]);

function normalizeTypeName(typeName) {
    return typeName
        .toLowerCase()
        .replace(/\([^)]*\)$/, '')
        .trim();
}

function getInputType(attributeType) {
    const type = attributeType.toLowerCase();

    if (type.includes('int') || type.includes('numeric') ||
        type.includes('decimal') || type.includes('real') ||
        type.includes('double')) {
        return 'number';
    }

    if (type.includes('date') && !type.includes('time')) {
        return 'date';
    }

    if (type.includes('timestamp')) {
        return 'datetime-local';
    }

    return 'text';
}

function convertValue(value, attributeType) {
    if (value === '') {
        return null;
    }

    const type = attributeType.toLowerCase();

    if (type.includes('int')) {
        return Number.parseInt(value, 10);
    }

    if (
        type.includes('numeric') ||
        type.includes('decimal') ||
        type.includes('real') ||
        type.includes('double')
    ) {
        return Number(value);
    }

    if (type === 'boolean' || type === 'bool') {
        return value === true || value === 'true';
    }

    return value;
}

function RowEditor({
                       columns,
                       row,
                       lookupMaps,
                       onSave,
                       onCancel,
                       saving,
                       error,
                   }) {
    const isEditing = Boolean(row);

    const [formData, setFormData] = useState({});
    const [enumTypes, setEnumTypes] = useState({});
    const [typesLoading, setTypesLoading] = useState(true);
    const [typesError, setTypesError] = useState('');

    useEffect(() => {
        const initialData = {};

        columns.forEach((column) => {
            const name = column.attributeName;

            if (name !== 'id') {
                initialData[name] = row?.[name] ?? '';
            }
        });

        setFormData(initialData);
    }, [columns, row]);

    useEffect(() => {
        let cancelled = false;

        async function loadEnumTypes() {
            setTypesLoading(true);
            setTypesError('');

            try {
                const customTypes = [
                    ...new Set(
                        columns
                            .filter((column) => column.attributeName !== 'id')
                            .map((column) => normalizeTypeName(column.attributeType))
                            .filter((type) => type && !STANDARD_TYPES.has(type))
                    ),
                ];

                const results = await Promise.all(
                    customTypes.map(async (typeName) => {
                        const typeInfo = await api.getDatabaseType(typeName);
                        return [typeName, typeInfo];
                    })
                );

                if (!cancelled) {
                    setEnumTypes(
                        Object.fromEntries(
                            results
                                .filter(([, typeInfo]) => typeInfo.isEnum)
                                .map(([typeName, typeInfo]) => [
                                    typeName,
                                    typeInfo.values,
                                ])
                        )
                    );
                }
            } catch (err) {
                if (!cancelled) {
                    setTypesError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setTypesLoading(false);
                }
            }
        }

        loadEnumTypes();

        return () => {
            cancelled = true;
        };
    }, [columns]);

    const handleChange = (name, value) => {
        setFormData((previous) => ({
            ...previous,
            [name]: value,
        }));
    };

    const handleSubmit = (event) => {
        event.preventDefault();

        const payload = {};

        columns.forEach((column) => {
            const name = column.attributeName;

            if (name === 'id') {
                return;
            }

            const value = formData[name] ?? '';

            if (!isEditing && value === '') {
                return;
            }

            payload[name] = convertValue(value, column.attributeType);
        });

        onSave(payload);
    };

    if (typesLoading) {
        return (
            <div className="row-editor-overlay">
                <div className="row-editor">
                    <p>Загрузка типов полей...</p>
                </div>
            </div>
        );
    }

    if (typesError) {
        return (
            <div className="row-editor-overlay" onMouseDown={onCancel}>
                <div
                    className="row-editor"
                    onMouseDown={(event) => event.stopPropagation()}
                >
                    <h2>Ошибка загрузки типов</h2>
                    <p className="row-editor-error">{typesError}</p>
                    <div className="row-editor-actions">
                        <button type="button" onClick={onCancel}>
                            Закрыть
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="row-editor-overlay" onMouseDown={onCancel}>
            <div
                className="row-editor"
                onMouseDown={(event) => event.stopPropagation()}
            >
                <h2>{isEditing ? 'Изменение записи' : 'Добавление записи'}</h2>

                <form onSubmit={handleSubmit}>
                    <div className="row-editor-fields">
                        {columns
                            .filter((column) => column.attributeName !== 'id')
                            .map((column) => {
                                const name = column.attributeName;
                                const type = column.attributeType;
                                const normalizedType = normalizeTypeName(type);
                                const lookup = lookupMaps?.[name];
                                const enumValues = enumTypes[normalizedType];

                                return (
                                    <label className="row-editor-field" key={name}>
                                        <span>{name}</span>

                                        {lookup ? (
                                            <select
                                                value={formData[name] ?? ''}
                                                onChange={(event) =>
                                                    handleChange(name, event.target.value)
                                                }
                                            >
                                                <option value="">Не выбрано</option>

                                                {[...lookup.entries()].map(([id, title]) => (
                                                    <option key={id} value={id}>
                                                        {title}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : enumValues ? (
                                            <select
                                                value={formData[name] ?? ''}
                                                onChange={(event) =>
                                                    handleChange(name, event.target.value)
                                                }
                                            >
                                                <option value="">Не выбрано</option>

                                                {enumValues.map((enumValue) => (
                                                    <option
                                                        key={enumValue}
                                                        value={enumValue}
                                                    >
                                                        {enumValue}
                                                    </option>
                                                ))}
                                            </select>
                                        ) : normalizedType === 'boolean' ||
                                        normalizedType === 'bool' ? (
                                            <select
                                                value={String(formData[name] ?? '')}
                                                onChange={(event) =>
                                                    handleChange(name, event.target.value)
                                                }
                                            >
                                                <option value="">Не выбрано</option>
                                                <option value="true">Да</option>
                                                <option value="false">Нет</option>
                                            </select>
                                        ) : (
                                            <input
                                                type={getInputType(type)}
                                                step={
                                                    normalizedType.includes('numeric') ||
                                                    normalizedType.includes('decimal')
                                                        ? '0.01'
                                                        : normalizedType.includes('int')
                                                            ? '1'
                                                            : 'any'
                                                }
                                                value={formData[name] ?? ''}
                                                onChange={(event) =>
                                                    handleChange(name, event.target.value)
                                                }
                                            />
                                        )}
                                    </label>
                                );
                            })}
                    </div>

                    {error && <p className="row-editor-error">{error}</p>}

                    <div className="row-editor-actions">
                        <button type="button" onClick={onCancel} disabled={saving}>
                            Отмена
                        </button>

                        <button type="submit" disabled={saving}>
                            {saving ? 'Сохранение...' : 'Сохранить'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default RowEditor;
