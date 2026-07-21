import * as vscode from "vscode";
import { CodeMonkeyCodeLensProvider } from "./CodeMonkeyCodeLensProvider";
import { registerCommands } from "./commands";

export function activate(context: vscode.ExtensionContext) {

    context.subscriptions.push(
        vscode.languages.registerCodeLensProvider(
            { scheme: "file" },
            new CodeMonkeyCodeLensProvider()
        )
    );

    registerCommands(context);
}

export function deactivate() {}