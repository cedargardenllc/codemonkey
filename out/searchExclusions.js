"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_EXCLUDED_FOLDERS = void 0;
exports.buildFolderExcludeGlob = buildFolderExcludeGlob;
exports.DEFAULT_EXCLUDED_FOLDERS = [
    ".monkey",
    "node_modules",
    ".git",
    "out",
    "dist",
    "build"
];
function buildFolderExcludeGlob(folders) {
    const normalized = [...new Set(folders
            .map(folder => folder.trim().replaceAll("\\", "/").replace(/^\/+|\/+$/g, ""))
            .filter(Boolean))];
    if (normalized.length === 0)
        return undefined;
    return `**/{${normalized.join(",")}}/**`;
}
//# sourceMappingURL=searchExclusions.js.map