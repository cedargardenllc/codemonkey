import * as path from "path";
import * as vscode from "vscode";
import { parseMonkeyComment } from "./monkeyComment";
import { buildFolderExcludeGlob, DEFAULT_EXCLUDED_FOLDERS } from "./searchExclusions";

export class MonkeyCommentItem extends vscode.TreeItem {
    constructor(
        public readonly uri: vscode.Uri,
        public readonly line: number,
        text: string
    ) {
        super(text.trim(), vscode.TreeItemCollapsibleState.None);
        const workspace = vscode.workspace.getWorkspaceFolder(uri);
        this.description = workspace
            ? `${path.relative(workspace.uri.fsPath, uri.fsPath)}:${line}`
            : `${path.basename(uri.fsPath)}:${line}`;
        this.tooltip = new vscode.MarkdownString(`**${this.description}**\n\n${text.trim()}`);
        const comment = parseMonkeyComment(text);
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

export class MonkeyCommentsTreeProvider
    implements vscode.TreeDataProvider<MonkeyCommentItem>, vscode.Disposable {
    private readonly changeEmitter = new vscode.EventEmitter<MonkeyCommentItem | undefined | void>();
    private readonly watcher: vscode.FileSystemWatcher;
    private readonly configurationWatcher: vscode.Disposable;
    readonly onDidChangeTreeData = this.changeEmitter.event;

    constructor() {
        this.watcher = vscode.workspace.createFileSystemWatcher("**/*");
        this.watcher.onDidCreate(() => this.refresh());
        this.watcher.onDidChange(() => this.refresh());
        this.watcher.onDidDelete(() => this.refresh());
        this.configurationWatcher = vscode.workspace.onDidChangeConfiguration(event => {
            if (event.affectsConfiguration("codemonkey.excludeFolders")) this.refresh();
        });
    }

    refresh(): void { this.changeEmitter.fire(); }
    getTreeItem(element: MonkeyCommentItem): vscode.TreeItem { return element; }

    async getChildren(): Promise<MonkeyCommentItem[]> {
        if (!vscode.workspace.workspaceFolders) return [];
        const excludedFolders = vscode.workspace
            .getConfiguration("codemonkey")
            .get<string[]>("excludeFolders", DEFAULT_EXCLUDED_FOLDERS);
        const files = await vscode.workspace.findFiles(
            "**/*",
            buildFolderExcludeGlob(excludedFolders)
        );
        const items: MonkeyCommentItem[] = [];
        await Promise.all(files.map(async uri => {
            try {
                const document = await vscode.workspace.openTextDocument(uri);
                for (let index = 0; index < document.lineCount; index++) {
                    const text = document.lineAt(index).text;
                    if (parseMonkeyComment(text)) items.push(new MonkeyCommentItem(uri, index + 1, text));
                }
            } catch {
                // Binary and unsupported files are not comment sources.
            }
        }));
        return items.sort((left, right) =>
            left.uri.fsPath.localeCompare(right.uri.fsPath) || left.line - right.line
        );
    }

    dispose(): void {
        this.watcher.dispose();
        this.configurationWatcher.dispose();
        this.changeEmitter.dispose();
    }
}
