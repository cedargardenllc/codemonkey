"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatContentProvider = void 0;
const vscode = require("vscode");
const chatHistory_1 = require("./chatHistory");
const ChatHistoryTreeProvider_1 = require("./ChatHistoryTreeProvider");
class ChatContentProvider {
    sources = new Map();
    uriFor(source) {
        const id = Buffer.from(source.toString()).toString("base64url");
        this.sources.set(id, source);
        return vscode.Uri.from({ scheme: ChatHistoryTreeProvider_1.CHAT_SCHEME, path: `/${id}.txt` });
    }
    async provideTextDocumentContent(uri) {
        const id = uri.path.slice(1, -".txt".length);
        const source = this.sources.get(id);
        if (!source)
            return "This CodeMonkey conversation is no longer available.\n";
        try {
            const bytes = await vscode.workspace.fs.readFile(source);
            return (0, chatHistory_1.renderChat)(JSON.parse(Buffer.from(bytes).toString("utf8")));
        }
        catch (error) {
            return `Could not read this CodeMonkey conversation:\n\n${error instanceof Error ? error.message : String(error)}\n`;
        }
    }
}
exports.ChatContentProvider = ChatContentProvider;
//# sourceMappingURL=ChatContentProvider.js.map