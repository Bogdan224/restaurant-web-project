
import { useEffect, useState } from 'react';
import { api } from '../../services/api';
import './RowEditor.css';

const FIELD_FLAGS = {
    NOT_NULL: 'NOT_NULL',
    GENERATED: 'GENERATED',
    PRIMARY_KEY: 'PRIMARY_KEY',
};

const LOOKUP_PAGE_SIZE = 1000;

function hasFlag(column, flag) {
    return column.flags?.includes(flag) ?? false;
}

function getFieldLabel(column) {
    return column.displayName || column.attributeName;
}

function getEnumOptions(values = []) {
    return values.map((item) => {
        if (typeof item === 'object' && item !== null) {
            return {
                value: String(item.value),
                label: String(item.label ?? item.value),
            };
        }

        return {
            value: String(item),
            label: String(item),
        };
    });
}

function getInputType(column) {
    const type = column.attributeType?.toLowerCase() ?? '';

    if (type === 'boolean') {
        return 'BOOLEAN';
    }

    if (type.includes('date') || type.includes('timestamp')) {
        return 'DATE';
    }

    return column.editorType;
}

function createInitialData(columns, row) {
    const initialData = {};

    columns.forEach((column) => {
        initialData[column.attributeName] =
            row?.[column.attributeName] ?? '';
    });

    return initialData;
}

function RowEditor({
                       columns,
                       row,
                       onSave,
                       onCancel,
                       saving,
                       error,
                   }) {
    const [formData, setFormData] = useState(
        () => createInitialData(columns, row)
    );

    const [lookupMaps, setLookupMaps] = useState({});
    const [lookupsLoading, setLookupsLoading] = useState(true);
    const [lookupError, setLookupError] = useState('');
    const [validationError, setValidationError] = useState('');

    const isEditing = row !== null;

    // Не отображаем генерируемые поля.
    // При редактировании также скрываем все столбцы первичного ключа.
    const visibleColumns = columns.filter((column) => {
        if (hasFlag(column, FIELD_FLAGS.GENERATED)) {
            return false;
        }

        return !(isEditing && hasFlag(column, FIELD_FLAGS.PRIMARY_KEY));
    });

    // Загрузка справочников для выпадающих списков.
    useEffect(() => {
        let cancelled = false;

        const loadLookups = async () => {
            try {
                setLookupsLoading(true);
                setLookupError('');

                const referenceAttributes = columns.filter(
                    (attribute) =>
                        attribute.editorType === 'REFERENCE' &&
                        attribute.referenceTable &&
                        attribute.referenceTable.displayColumnName
                );

                const results = await Promise.all(
                    referenceAttributes.map(async (attribute) => {
                        const reference = attribute.referenceTable;

                        const data = await api.getTableRows(
                            reference.tableName,
                            LOOKUP_PAGE_SIZE,
                            0
                        );

                        const lookup = new Map(
                            (data.rows ?? []).map((item) => [
                                String(item[reference.columnName]),
                                item[reference.displayColumnName],
                            ])
                        );

                        return {
                            attributeName: attribute.attributeName,
                            lookup,
                        };
                    })
                );

                if (!cancelled) {
                    const maps = {};

                    results.forEach(({ attributeName, lookup }) => {
                        maps[attributeName] = lookup;
                    });

                    setLookupMaps(maps);
                }
            } catch (err) {
                if (!cancelled) {
                    setLookupError(err.message);
                }
            } finally {
                if (!cancelled) {
                    setLookupsLoading(false);
                }
            }
        };

        loadLookups();

        return () => {
            cancelled = true;
        };
    }, [columns]);

    const handleChange = (attributeName, value) => {
        setFormData((previous) => ({
            ...previous,
            [attributeName]: value,
        }));
    };

    const renderField = (column) => {
        const name = column.attributeName;
        const value = formData[name] ?? '';
        const editorType = getInputType(column);
        const required = hasFlag(column, FIELD_FLAGS.NOT_NULL);

        if (editorType === 'REFERENCE') {
            const options = lookupMaps[name];
            const entries = options
                ? Array.from(options.entries())
                : [];

            return (
                <select
                    id={name}
                    value={value === null ? '' : String(value)}
                    required={required}
                    disabled={lookupsLoading}
                    onChange={(event) =>
                        handleChange(name, event.target.value)
                    }
                >
                    <option value="">
                        {lookupsLoading
                            ? 'Загрузка...'
                            : 'Выберите значение'}
                    </option>

                    {entries.map(([id, label]) => (
                        <option key={id} value={id}>
                            {label}
                        </option>
                    ))}
                </select>
            );
        }

        if (editorType === 'ENUM') {
            const options = getEnumOptions(column.enumValues);

            return (
                <select
                    id={name}
                    value={value}
                    required={required}
                    onChange={(event) =>
                        handleChange(name, event.target.value)
                    }
                >
                    <option value="">Выберите значение</option>

                    {options.map((option) => (
                        <option
                            key={option.value}
                            value={option.value}
                        >
                            {option.label}
                        </option>
                    ))}
                </select>
            );
        }

        if (editorType === 'BOOLEAN') {
            return (
                <input
                    id={name}
                    type="checkbox"
                    checked={value === true || value === 'true'}
                    onChange={(event) =>
                        handleChange(name, event.target.checked)
                    }
                />
            );
        }

        let inputType = 'text';

        if (editorType === 'NUMBER') {
            inputType = 'number';
        } else if (editorType === 'DATE') {
            inputType = 'date';
        }

        return (
            <input
                id={name}
                type={inputType}
                value={value}
                required={required}
                onChange={(event) =>
                    handleChange(name, event.target.value)
                }
            />
        );
    };

    const handleSubmit = (event) => {
        event.preventDefault();
        setValidationError('');

        if (lookupError) {
            setValidationError(
                'Не удалось загрузить значения справочников'
            );
            return;
        }

        if (lookupsLoading) {
            return;
        }

        const payload = {};

        for (const column of visibleColumns) {
            const name = column.attributeName;
            const value = formData[name];
            const required = hasFlag(column, FIELD_FLAGS.NOT_NULL);
            const editorType = getInputType(column);

            if (
                required &&
                (value === '' || value === null || value === undefined)
            ) {
                setValidationError(
                    `Поле «${getFieldLabel(column)}» обязательно для заполнения`
                );
                return;
            }

            // Не отправляем пустые необязательные поля при создании записи.
            if (!isEditing && (value === '' || value === undefined)) {
                continue;
            }

            if (value === '' || value === undefined) {
                payload[name] = null;
                continue;
            }

            if (editorType === 'NUMBER' || editorType === 'REFERENCE') {
                const parsedValue = Number(value);

                if (Number.isNaN(parsedValue)) {
                    setValidationError(
                        `Поле «${getFieldLabel(column)}» должно быть числом`
                    );
                    return;
                }

                payload[name] = parsedValue;
                continue;
            }

            if (editorType === 'BOOLEAN') {
                payload[name] = Boolean(value);
                continue;
            }

            payload[name] = value;
        }

        onSave(payload);
    };

    return (
        <div className="row-editor">
            <form onSubmit={handleSubmit}>
                <h2>
                    {isEditing ? 'Редактировать запись' : 'Добавить запись'}
                </h2>

                <div className="row-editor-fields">
                    {visibleColumns.map((column) => (
                        <div
                            className="row-editor-field"
                            key={column.attributeName}
                        >
                            <label htmlFor={column.attributeName}>
                                {getFieldLabel(column)}
                                {hasFlag(column, FIELD_FLAGS.NOT_NULL) && ' *'}
                            </label>

                            {renderField(column)}
                        </div>
                    ))}
                </div>

                {(validationError || lookupError || error) && (
                    <div className="row-editor-error">
                        {validationError || lookupError || error}
                    </div>
                )}

                <div className="row-editor-actions">
                    <button
                        type="button"
                        onClick={onCancel}
                        disabled={saving}
                    >
                        Отмена
                    </button>

                    <button
                        type="submit"
                        disabled={
                            saving ||
                            lookupsLoading ||
                            Boolean(lookupError)
                        }
                    >
                        {saving ? 'Сохранение...' : 'Сохранить'}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default RowEditor;
