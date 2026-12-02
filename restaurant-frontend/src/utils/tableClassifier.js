const isReferenceTable = (table) => {
    const attributes = table.attributes;

    if (!Array.isArray(attributes) || attributes.length !== 2) {
        return false;
    }

    const [idAttribute, nameAttribute] = attributes;

    const isIdValid =
        idAttribute.attributeName?.toLowerCase() === 'id' &&
        idAttribute.attributeType?.toLowerCase() === 'integer';

    const isNameValid =
        nameAttribute.attributeName?.toLowerCase() === 'name' &&
        /^(character varying|varchar|text)(\(\d+\))?$/i.test(
            nameAttribute.attributeType?.trim() ?? ''
        );

    return isIdValid && isNameValid;
};

export const classifyTables = (tables) => ({
    referenceTables: tables.filter(isReferenceTable),
    regularTables: tables.filter(
        (table) => !isReferenceTable(table)
    ),
});
