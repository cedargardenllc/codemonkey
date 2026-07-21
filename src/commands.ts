import * as vscode from "vscode";
import * as path from "path";

export function registerCommands(context: vscode.ExtensionContext) {

    context.subscriptions.push(

        vscode.commands.registerCommand(
            "codemonkey.summon",
            async (
                uri: vscode.Uri,
                line: number
            ) => {

                const config =
                    vscode.workspace.getConfiguration("codemonkey");

                let command =
                    config.get<string>("command") ?? "";

                const workspace =
                    vscode.workspace.getWorkspaceFolder(uri);

                command = command
                    .replaceAll("$FILE", uri.fsPath)
                    .replaceAll("$LINE", String(line))
                    .replaceAll("$FILENAME", path.basename(uri.fsPath))
                    .replaceAll(
                        "$RELATIVE_FILE",
                        workspace
                            ? path.relative(
                                workspace.uri.fsPath,
                                uri.fsPath
                            )
                            : uri.fsPath
                    )
                    .replaceAll(
                        "$WORKSPACE",
                        workspace?.uri.fsPath ?? ""
                    );

                const terminal =
                    vscode.window.createTerminal("CodeMonkey");

                terminal.show();
                terminal.sendText(command);
            }
        )
    );
}