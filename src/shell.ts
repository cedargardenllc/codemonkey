export function shellQuote(value: string, platform = process.platform): string {
    if (platform === "win32") {
        return `'${value.replaceAll("'", "''")}'`;
    }
    return `'${value.replaceAll("'", `'"'"'`)}'`;
}

