"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerCommands = registerCommands;
const vscode = require("vscode");
const path = require("path");
function registerCommands(context) {
    context.subscriptions.push(vscode.commands.registerCommand("codemonkey.summon", async (uri, line) => {
        const config = vscode.workspace.getConfiguration("codemonkey");
        let command = config.get("command") ?? "";
        const workspace = vscode.workspace.getWorkspaceFolder(uri);
        command = command
            .replaceAll("$FILE", uri.fsPath)
            .replaceAll("$LINE", String(line))
            .replaceAll("$FILENAME", path.basename(uri.fsPath))
            .replaceAll("$RELATIVE_FILE", workspace
            ? path.relative(workspace.uri.fsPath, uri.fsPath)
            : uri.fsPath)
            .replaceAll("$WORKSPACE", workspace?.uri.fsPath ?? "");
        const terminal = vscode.window.createTerminal("CodeMonkey");
        terminal.show();
        terminal.sendText(command);
    }));
}
//# sourceMappingURL=commands.js.map