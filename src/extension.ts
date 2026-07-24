import * as vscode from "vscode";
import { CodeMonkeyCodeLensProvider } from "./CodeMonkeyCodeLensProvider";
import { registerCommands } from "./commands";
import { MonkeyCommentsTreeProvider } from "./MonkeyCommentsTreeProvider";
import { CHAT_SCHEME, ChatHistoryTreeProvider } from "./ChatHistoryTreeProvider";
import { ChatContentProvider } from "./ChatContentProvider";

export function activate(context: vscode.ExtensionContext) {

    const commentsProvider = new MonkeyCommentsTreeProvider();
    const chatsProvider = new ChatHistoryTreeProvider();
    const chatContentProvider = new ChatContentProvider();
    context.subscriptions.push(
        commentsProvider,
        vscode.window.registerTreeDataProvider("codemonkey.comments", commentsProvider),
        vscode.window.registerTreeDataProvider("codemonkey.chats", chatsProvider),
        vscode.workspace.registerTextDocumentContentProvider(CHAT_SCHEME, chatContentProvider)
    );

    context.subscriptions.push(
        vscode.languages.registerCodeLensProvider(
            { scheme: "file" },
            new CodeMonkeyCodeLensProvider()
        )
    );

    registerCommands(context, commentsProvider, chatsProvider, chatContentProvider);
}

export function deactivate() {}
