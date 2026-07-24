"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
const CodeMonkeyCodeLensProvider_1 = require("./CodeMonkeyCodeLensProvider");
const commands_1 = require("./commands");
const MonkeyCommentsTreeProvider_1 = require("./MonkeyCommentsTreeProvider");
const ChatHistoryTreeProvider_1 = require("./ChatHistoryTreeProvider");
const ChatContentProvider_1 = require("./ChatContentProvider");
function activate(context) {
    const commentsProvider = new MonkeyCommentsTreeProvider_1.MonkeyCommentsTreeProvider();
    const chatsProvider = new ChatHistoryTreeProvider_1.ChatHistoryTreeProvider();
    const chatContentProvider = new ChatContentProvider_1.ChatContentProvider();
    context.subscriptions.push(commentsProvider, vscode.window.registerTreeDataProvider("codemonkey.comments", commentsProvider), vscode.window.registerTreeDataProvider("codemonkey.chats", chatsProvider), vscode.workspace.registerTextDocumentContentProvider(ChatHistoryTreeProvider_1.CHAT_SCHEME, chatContentProvider));
    context.subscriptions.push(vscode.languages.registerCodeLensProvider({ scheme: "file" }, new CodeMonkeyCodeLensProvider_1.CodeMonkeyCodeLensProvider()));
    (0, commands_1.registerCommands)(context, commentsProvider, chatsProvider, chatContentProvider);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map