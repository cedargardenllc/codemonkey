import * as vscode from "vscode";
import { CodeMonkeyCodeLensProvider } from "./CodeMonkeyCodeLensProvider";
import { registerCommands } from "./commands";
import { MonkeyCommentsTreeProvider } from "./MonkeyCommentsTreeProvider";

export function activate(context: vscode.ExtensionContext) {

    const commentsProvider = new MonkeyCommentsTreeProvider();
    context.subscriptions.push(
        commentsProvider,
        vscode.window.registerTreeDataProvider("codemonkey.comments", commentsProvider)
    );

    context.subscriptions.push(
        vscode.languages.registerCodeLensProvider(
            { scheme: "file" },
            new CodeMonkeyCodeLensProvider()
        )
    );

    registerCommands(context, commentsProvider);
}

export function deactivate() {}
