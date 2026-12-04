export const isReferenceTable = (table) => {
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

const isAssociationTable = (table) => {
    const attributes = table.attributes;

    if (!Array.isArray(attributes)) {
        return false;
    }

    const idAttribute = attributes[0];

    const isIdValid =
        idAttribute.attributeName?.toLowerCase() === 'id' &&
        idAttribute.attributeType?.toLowerCase() === 'integer';

    return !isIdValid;
};

export const classifyTables = (tables) => ({
    referenceTables: tables.filter((table) => isReferenceTable(table) || isAssociationTable(table)),
    regularTables: tables.filter(
        (table) => !isReferenceTable(table) && !isAssociationTable(table)
    ),
});