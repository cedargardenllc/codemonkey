"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatHistoryTreeProvider = exports.ChatHistoryItem = exports.CHAT_SCHEME = void 0;
const path = require("path");
const vscode = require("vscode");
const chatHistory_1 = require("./chatHistory");
exports.CHAT_SCHEME = "codemonkey-chat";
class ChatHistoryItem extends vscode.TreeItem {
    source;
    constructor(source, label, description) {
        super(label, vscode.TreeItemCollapsibleState.None);
        this.source = source;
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
exports.ChatHistoryItem = ChatHistoryItem;
class ChatHistoryTreeProvider {
    changeEmitter = new vscode.EventEmitter();
    onDidChangeTreeData = this.changeEmitter.event;
    refresh() {
        this.changeEmitter.fire();
    }
    getTreeItem(element) {
        return element;
    }
    async getChildren() {
        const folders = vscode.workspace.workspaceFolders ?? [];
        const setting = vscode.workspace.getConfiguration("codemonkey").get("chatDirectory")?.trim()
            || ".monkey/chats";
        const directories = path.isAbsolute(setting)
            ? [vscode.Uri.file(setting)]
            : folders.map(folder => vscode.Uri.joinPath(folder.uri, setting));
        const chats = [];
        for (const directory of directories) {
            let entries;
            try {
                entries = await vscode.workspace.fs.readDirectory(directory);
            }
            catch {
                continue;
            }
            for (const [name, type] of entries) {
                if (type !== vscode.FileType.File || path.extname(name).toLowerCase() !== ".json")
                    continue;
                const source = vscode.Uri.joinPath(directory, name);
                try {
                    const [bytes, stat] = await Promise.all([
                        vscode.workspace.fs.readFile(source),
                        vscode.workspace.fs.stat(source)
                    ]);
                    const chat = JSON.parse(Buffer.from(bytes).toString("utf8"));
                    const started = chat.run?.startedAt;
                    const description = started ? new Date(started).toLocaleString() : undefined;
                    chats.push({
                        item: new ChatHistoryItem(source, (0, chatHistory_1.chatTitle)(chat, path.basename(name, ".json")), description),
                        modified: stat.mtime
                    });
                }
                catch {
                    // Ignore incomplete or malformed capture files.
                }
            }
        }
        return chats.sort((a, b) => b.modified - a.modified).map(chat => chat.item);
    }
}
exports.ChatHistoryTreeProvider = ChatHistoryTreeProvider;
//# sourceMappingURL=ChatHistoryTreeProvider.js.map