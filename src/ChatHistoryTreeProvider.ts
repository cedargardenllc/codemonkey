import * as path from "path";
import * as vscode from "vscode";
import { chatTitle, SavedChat } from "./chatHistory";

export const CHAT_SCHEME = "codemonkey-chat";

export class ChatHistoryItem extends vscode.TreeItem {
    constructor(
        public readonly source: vscode.Uri,
        label: string,
        description: string | undefined
    ) {
        super(label, vscode.TreeItemCollapsibleState.None);
        this.description = description;
        this.contextValue = "monkeyChat";
        this.iconPath = new vscode.ThemeIcon("comment-discussion");
        this.tooltip = source.fsPath;
        this.command = {
            command: "codemonkey.openChat",
            title: "Open CodeMonkey Conversation",
            arguments: [source]
        };
    }
}

export class ChatHistoryTreeProvider implements vscode.TreeDataProvider<ChatHistoryItem> {
    private readonly changeEmitter = new vscode.EventEmitter<void>();
    readonly onDidChangeTreeData = this.changeEmitter.event;

    refresh(): void {
        this.changeEmitter.fire();
    }

    getTreeItem(element: ChatHistoryItem): vscode.TreeItem {
        return element;
    }

    async getChildren(): Promise<ChatHistoryItem[]> {
        const folders = vscode.workspace.workspaceFolders ?? [];
        const setting = vscode.workspace.getConfiguration("codemonkey").get<string>("chatDirectory")?.trim()
            || ".monkey/chats";
        const directories = path.isAbsolute(setting)
            ? [vscode.Uri.file(setting)]
            : folders.map(folder => vscode.Uri.joinPath(folder.uri, setting));
        const chats: Array<{ item: ChatHistoryItem; modified: number }> = [];

        for (const directory of directories) {
            let entries: [string, vscode.FileType][];
            try {
                entries = await vscode.workspace.fs.readDirectory(directory);
            } catch {
                continue;
            }
            for (const [name, type] of entries) {
                if (type !== vscode.FileType.File || path.extname(name).toLowerCase() !== ".json") continue;
                const source = vscode.Uri.joinPath(directory, name);
                try {
                    const [bytes, stat] = await Promise.all([
                        vscode.workspace.fs.readFile(source),
                        vscode.workspace.fs.stat(source)
                    ]);
                    const chat = JSON.parse(Buffer.from(bytes).toString("utf8")) as SavedChat;
                    const started = chat.run?.startedAt;
                    const description = started ? new Date(started).toLocaleString() : undefined;
                    chats.push({
                        item: new ChatHistoryItem(source, chatTitle(chat, path.basename(name, ".json")), description),
                        modified: stat.mtime
                    });
                } catch {
                    // Ignore incomplete or malformed capture files.
                }
            }
        }
        return chats.sort((a, b) => b.modified - a.modified).map(chat => chat.item);
    }
}
