"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MonkeyCommentsTreeProvider = exports.MonkeyCommentItem = void 0;
const path = require("path");
const vscode = require("vscode");
const monkeyComment_1 = require("./monkeyComment");
const searchExclusions_1 = require("./searchExclusions");
class MonkeyCommentItem extends vscode.TreeItem {
    uri;
    line;
    constructor(uri, line, text) {
        super(text.trim(), vscode.TreeItemCollapsibleState.None);
        this.uri = uri;
        this.line = line;
        const workspace = vscode.workspace.getWorkspaceFolder(uri);
        this.description = workspace
            ? `${path.relative(workspace.uri.fsPath, uri.fsPath)}:${line}`
            : `${path.basename(uri.fsPath)}:${line}`;
        this.tooltip = new vscode.MarkdownString(`**${this.description}**\n\n${text.trim()}`);
        const comment = (0, monkeyComment_1.parseMonkeyComment)(text);
        this.contextValue = comment?.kind === "question" ? "monkeyQuestion" : "monkeyComment";
        this.iconPath = new vscode.ThemeIcon(comment?.kind === "question" ? "question" : "comment");
        this.command = comment?.kind === "question"
            ? {
                command: "codemonkey.answerQuestion",
                title: "Answer CodeMonkey Question",
                arguments: [uri, line, comment.question]
            }
            : {
                command: "codemonkey.openComment",
                title: "Open @monkey Comment",
                arguments: [uri, line]
            };
    }
}
exports.MonkeyCommentItem = MonkeyCommentItem;
class MonkeyCommentsTreeProvider {
    changeEmitter = new vscode.EventEmitter();
    watcher;
    configurationWatcher;
    onDidChangeTreeData = this.changeEmitter.event;
    constructor() {
        this.watcher = vscode.workspace.createFileSystemWatcher("**/*");
        this.watcher.onDidCreate(() => this.refresh());
        this.watcher.onDidChange(() => this.refresh());
        this.watcher.onDidDelete(() => this.refresh());
        this.configurationWatcher = vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration("codemonkey.excludeFolders"))
                this.refresh();
        });
    }
    refresh() { this.changeEmitter.fire(); }
    getTreeItem(element) { return element; }
    async getChildren() {
        if (!vscode.workspace.workspaceFolders)
            return [];
        const excludedFolders = vscode.workspace
            .getConfiguration("codemonkey")
            .get("excludeFolders", searchExclusions_1.DEFAULT_EXCLUDED_FOLDERS);
        const files = await vscode.workspace.findFiles("**/*", (0, searchExclusions_1.buildFolderExcludeGlob)(excludedFolders));
        const items = [];
        await Promise.all(files.map(async (uri) => {
            try {
                const document = await vscode.workspace.openTextDocument(uri);
                for (let index = 0; index < document.lineCount; index++) {
                    const text = document.lineAt(index).text;
                    if ((0, monkeyComment_1.parseMonkeyComment)(text))
                        items.push(new MonkeyCommentItem(uri, index + 1, text));
                }
            }
            catch {
                // Binary and unsupported files are not comment sources.
            }
        }));
        return items.sort((left, right) => left.uri.fsPath.localeCompare(right.uri.fsPath) || left.line - right.line);
    }
    dispose() {
        this.watcher.dispose();
        this.configurationWatcher.dispose();
        this.changeEmitter.dispose();
    }
}
exports.MonkeyCommentsTreeProvider = MonkeyCommentsTreeProvider;
//# sourceMappingURL=MonkeyCommentsTreeProvider.js.map