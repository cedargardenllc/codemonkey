"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.shellQuote = shellQuote;
function shellQuote(value, platform = process.platform) {
    if (platform === "win32") {
        return `'${value.replaceAll("'", "''")}'`;
    }
    return `'${value.replaceAll("'", `'"'"'`)}'`;
}
//# sourceMappingURL=shell.js.map