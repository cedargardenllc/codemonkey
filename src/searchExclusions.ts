export const DEFAULT_EXCLUDED_FOLDERS = [
    ".monkey",
    "node_modules",
    ".git",
    "out",
    "dist",
    "build"
];

export function buildFolderExcludeGlob(folders: readonly string[]): string | undefined {
    const normalized = [...new Set(
        folders
            .map(folder => folder.trim().replaceAll("\\", "/").replace(/^\/+|\/+$/g, ""))
            .filter(Boolean)
    )];

    if (normalized.length === 0) return undefined;
    return `**/{${normalized.join(",")}}/**`;
}
