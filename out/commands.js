"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerCommands = registerCommands;
const vscode = require("vscode");
const path = require("path");
const MonkeyCommentsTreeProvider_1 = require("./MonkeyCommentsTreeProvider");
const prompt_1 = require("./prompt");
const monkeyComment_1 = require("./monkeyComment");
function shellQuote(value) {
    if (process.platform === "win32") {
        return `'${value.replaceAll("'", "''")}'`;
    }
    return `'${value.replaceAll("'", `'"'"'`)}'`;
}
function registerCommands(context, commentsProvider) {
    context.subscriptions.push(vscode.commands.registerCommand("codemonkey.summon", async (itemOrUri, requestedLine) => {
        const uri = itemOrUri instanceof MonkeyCommentsTreeProvider_1.MonkeyCommentItem ? itemOrUri.uri : itemOrUri;
        const line = itemOrUri instanceof MonkeyCommentsTreeProvider_1.MonkeyCommentItem ? itemOrUri.line : requestedLine;
        if (!uri || line === undefined)
            return;
        const config = vscode.workspace.getConfiguration("codemonkey");
        let command = config.get("command") ?? "";
        const systemPrompt = config.get("systemPrompt") ?? prompt_1.DEFAULT_SYSTEM_PROMPT;
        const prompt = `${systemPrompt}\n\nImplement the @monkey comment in ${uri.fsPath} at line ${line}.`;
        const workspace = vscode.workspace.getWorkspaceFolder(uri);
        command = command
            .replaceAll("$FILE", uri.fsPath)
            .replaceAll("$LINE", String(line))
            .replaceAll("$FILENAME", path.basename(uri.fsPath))
            .replaceAll("$PROMPT", shellQuote(prompt))
            .replaceAll("$RELATIVE_FILE", workspace
            ? path.relative(workspace.uri.fsPath, uri.fsPath)
            : uri.fsPath)
            .replaceAll("$WORKSPACE", workspace?.uri.fsPath ?? "");
        const terminal = vscode.window.createTerminal("CodeMonkey");
        terminal.show();
        terminal.sendText(command);
    }), vscode.commands.registerCommand("codemonkey.answerQuestion", async (uri, requestedLine, question) => {
        const answer = await vscode.window.showInputBox({
            title: "Answer CodeMonkey",
            prompt: question,
            placeHolder: "Type the clarification the implementation should follow",
            ignoreFocusOut: true
        });
        if (answer === undefined || answer.trim() === "")
            return;
        const document = await vscode.workspace.openTextDocument(uri);
        const lineNumber = requestedLine - 1;
        const source = document.lineAt(lineNumber).text;
        const replacement = (0, monkeyComment_1.answerMonkeyQuestion)(source, answer);
        if (replacement === undefined)
            return;
        const edit = new vscode.WorkspaceEdit();
        edit.replace(uri, document.lineAt(lineNumber).range, replacement);
        await vscode.workspace.applyEdit(edit);
        await document.save();
        commentsProvider.refresh();
    }), vscode.commands.registerCommand("codemonkey.openComment", async (uri, line) => {
        const document = await vscode.workspace.openTextDocument(uri);
        const editor = await vscode.window.showTextDocument(document);
        const position = new vscode.Position(Math.max(0, line - 1), 0);
        editor.selection = new vscode.Selection(position, position);
        editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
    }), vscode.commands.registerCommand("codemonkey.refreshComments", () => commentsProvider.refresh()));
}
//# sourceMappingURL=commands.js.map