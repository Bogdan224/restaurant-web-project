export const getDisplayColumnName = (attributeName) => {
    if (attributeName.startsWith("id_")) {
        attributeName = attributeName.substring(3);
    }

    while (attributeName.includes("_")) {
        attributeName = attributeName.replace("_", " ");
    }

    return attributeName;
};