export function getErrorMessage(error) {
    const data = error.response?.data;

    if (!data) {
        return "Unable to connect to the server.";
    }

    if (typeof data === "string") {
        return data;
    }

    if (data.detail) {
        return String(data.detail);
    }

    return Object.entries(data)
        .map(([field, messages]) => {
            const message = Array.isArray(messages)
                ? messages.join(" ")
                : String(messages);

            return `${field}: ${message}`;
        })
        .join("\n");
}