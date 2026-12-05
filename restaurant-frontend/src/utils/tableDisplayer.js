export const hasNameTable = (table) => {
    const attributes = table.attributes;

    if (!Array.isArray(attributes)) {
        return false;
    }

    return attributes.some(attribute => attribute.attributeName === "name");
};

export const getDisplayColumnName = (attributeName) => {
    if (attributeName.startsWith("id_")) {
        attributeName = attributeName.substring(3);
    }

    while (attributeName.includes("_")) {
        attributeName = attributeName.replace("_", " ");
    }

    return attributeName;
};