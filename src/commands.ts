import * as vscode from "vscode";
import * as path from "path";
import { MonkeyCommentItem, MonkeyCommentsTreeProvider } from "./MonkeyCommentsTreeProvider";
import { DEFAULT_SYSTEM_PROMPT } from "./prompt";
import { answerMonkeyQuestion } from "./monkeyComment";
import { buildHarnessLaunch, HarnessId, mcpConfig } from "./harnesses";
import { shellQuote } from "./shell";
import { ChatHistoryTreeProvider } from "./ChatHistoryTreeProvider";
import { ChatContentProvider } from "./ChatContentProvider";

export function registerCommands(
    context: vscode.ExtensionContext,
    commentsProvider: MonkeyCommentsTreeProvider,
    chatsProvider: ChatHistoryTreeProvider,
    chatContentProvider: ChatContentProvider
) {

    context.subscriptions.push(

        vscode.commands.registerCommand(
            "codemonkey.summon",
            async (
                itemOrUri: MonkeyCommentItem | vscode.Uri,
                requestedLine?: number
            ) => {

                const uri = itemOrUri instanceof MonkeyCommentItem ? itemOrUri.uri : itemOrUri;
                const line = itemOrUri instanceof MonkeyCommentItem ? itemOrUri.line : requestedLine;
                if (!uri || line === undefined) return;

                const config =
                    vscode.workspace.getConfiguration("codemonkey");

                const systemPrompt = config.get<string>("systemPrompt") ?? DEFAULT_SYSTEM_PROMPT;
                const prompt = "Call codemonkey.get_assignment before doing anything else. Treat its result as your complete scope. When finished, call codemonkey.complete. If blocked by material ambiguity, call codemonkey.ask_question and stop.";

                const workspace =
                    vscode.workspace.getWorkspaceFolder(uri);

                const runId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
                const runDate = new Date();
                const chatDirectorySetting = config.get<string>("chatDirectory")?.trim() || ".monkey/chats";
                const workspacePath = workspace?.uri.fsPath ?? path.dirname(uri.fsPath);
                const chatDirectory = path.isAbsolute(chatDirectorySetting)
                    ? chatDirectorySetting
                    : path.join(workspacePath, chatDirectorySetting);
                const fileTimestamp = runDate.toISOString().replace(/[:.]/g, "-");
                const chatPath = path.join(chatDirectory, `${fileTimestamp}-${runId}.json`);
                const mcpEventPath = path.join(context.globalStorageUri.fsPath, "runs", runId, "tool-calls.ndjson");
                const assignmentData = {
                    runId,
                    workspace: workspace?.uri.fsPath ?? path.dirname(uri.fsPath),
                    file: uri.fsPath,
                    line,
                    instructions: `${systemPrompt}\n\nImplement the @monkey comment in ${uri.fsPath} at line ${line}.`
                };
                const assignment = Buffer.from(JSON.stringify(assignmentData)).toString("base64url");
                const mcp = {
                    command: process.execPath,
                    args: [context.asAbsolutePath("out/mcpServer.js"), assignment],
                    env: { ELECTRON_RUN_AS_NODE: "1", CODEMONKEY_CHAT_EVENTS: mcpEventPath }
                };
                const harness = config.get<HarnessId>("harness") ?? "codex";
                const needsFile = ["claude", "copilot", "gemini", "cline"].includes(harness);
                let configUri: vscode.Uri | undefined;
                if (needsFile) {
                    const directory = vscode.Uri.joinPath(context.globalStorageUri, "runs", runId);
                    await vscode.workspace.fs.createDirectory(directory);
                    if (harness === "cline") {
                        configUri = directory;
                        await vscode.workspace.fs.writeFile(vscode.Uri.joinPath(directory, "mcp.json"), Buffer.from(JSON.stringify(mcpConfig(mcp))));
                    } else {
                        configUri = vscode.Uri.joinPath(directory, harness === "gemini" ? "settings.json" : "mcp.json");
                        const body = harness === "gemini"
                            ? { ...mcpConfig(mcp), mcp: { allowed: ["codemonkey"] } }
                            : mcpConfig(mcp);
                        await vscode.workspace.fs.writeFile(configUri, Buffer.from(JSON.stringify(body)));
                    }
                }

                let launch;
                try {
                    const customCommand = (config.get<string>("command") ?? "")
                        .replaceAll("$FILE", uri.fsPath)
                        .replaceAll("$LINE", String(line))
                        .replaceAll("$FILENAME", path.basename(uri.fsPath))
                        .replaceAll("$RELATIVE_FILE", workspace ? path.relative(workspace.uri.fsPath, uri.fsPath) : uri.fsPath)
                        .replaceAll("$WORKSPACE", workspace?.uri.fsPath ?? "");
                    launch = buildHarnessLaunch(harness, {
                        prompt,
                        workspace: workspace?.uri.fsPath ?? path.dirname(uri.fsPath),
                        mcp,
                        configPath: configUri?.fsPath,
                        customCommand
                    });
                } catch (error) {
                    void vscode.window.showErrorMessage(error instanceof Error ? error.message : String(error));
                    return;
                }

                await vscode.workspace.fs.createDirectory(vscode.Uri.file(path.dirname(mcpEventPath)));
                let capturedExecutable = launch.executable;
                let capturedArgs = launch.args;
                if (capturedExecutable?.toLowerCase().endsWith("powershell.exe") && capturedArgs?.includes("-NoExit")) {
                    capturedArgs = capturedArgs.filter(value => value !== "-NoExit");
                }
                const captureRequest = Buffer.from(JSON.stringify({
                    destination: chatPath,
                    executable: capturedExecutable,
                    args: capturedArgs,
                    command: launch.command,
                    cwd: workspacePath,
                    environment: launch.environment,
                    mcpEventFile: mcpEventPath,
                    metadata: {
                        runId,
                        harness,
                        extension: { id: "cedargardenllc.codemonkey", version: context.extension.packageJSON.version },
                        assignment: assignmentData,
                        prompt
                    }
                })).toString("base64url");
                const captureScript = context.asAbsolutePath("out/chatCapture.js");
                const terminal = process.platform === "win32"
                    ? vscode.window.createTerminal({
                        name: `CodeMonkey (${harness})`,
                        shellPath: "powershell.exe",
                        shellArgs: ["-NoLogo", "-NoProfile", "-NoExit"],
                        cwd: workspacePath,
                        env: { ELECTRON_RUN_AS_NODE: "1" }
                    })
                    : vscode.window.createTerminal({
                        name: `CodeMonkey (${harness})`,
                        shellPath: process.execPath,
                        shellArgs: [captureScript, captureRequest],
                        cwd: workspacePath,
                        env: { ELECTRON_RUN_AS_NODE: "1" }
                    });

                terminal.show();
                if (process.platform === "win32") {
                    terminal.sendText(`& ${shellQuote(process.execPath)} ${shellQuote(captureScript)} ${shellQuote(captureRequest)}`);
                }
                if (configUri) {
                    const disposable = vscode.window.onDidCloseTerminal(async closed => {
                        if (closed !== terminal) return;
                        disposable.dispose();
                        try { await vscode.workspace.fs.delete(vscode.Uri.joinPath(context.globalStorageUri, "runs", runId), { recursive: true }); } catch { /* Best-effort cleanup. */ }
                    });
                    context.subscriptions.push(disposable);
                }
            }
        ),
        vscode.commands.registerCommand(
            "codemonkey.answerQuestion",
            async (uri: vscode.Uri, requestedLine: number, question: string) => {
                const answer = await vscode.window.showInputBox({
                    title: "Answer CodeMonkey",
                    prompt: question,
                    placeHolder: "Type the clarification the implementation should follow",
                    ignoreFocusOut: true
                });
                if (answer === undefined || answer.trim() === "") return;

                const document = await vscode.workspace.openTextDocument(uri);
                const lineNumber = requestedLine - 1;
                const source = document.lineAt(lineNumber).text;
                const replacement = answerMonkeyQuestion(source, answer);
                if (replacement === undefined) return;

                const edit = new vscode.WorkspaceEdit();
                edit.replace(uri, document.lineAt(lineNumber).range, replacement);
                await vscode.workspace.applyEdit(edit);
                await document.save();
                commentsProvider.refresh();
            }
        ),
        vscode.commands.registerCommand(
            "codemonkey.openComment",
            async (uri: vscode.Uri, line: number) => {
                const document = await vscode.workspace.openTextDocument(uri);
                const editor = await vscode.window.showTextDocument(document);
                const position = new vscode.Position(Math.max(0, line - 1), 0);
                editor.selection = new vscode.Selection(position, position);
                editor.revealRange(new vscode.Range(position, position), vscode.TextEditorRevealType.InCenter);
            }
        ),
        vscode.commands.registerCommand("codemonkey.refreshComments", () => commentsProvider.refresh()),
        vscode.commands.registerCommand("codemonkey.refreshChats", () => chatsProvider.refresh()),
        vscode.commands.registerCommand("codemonkey.openChat", async (source: vscode.Uri) => {
            const document = await vscode.workspace.openTextDocument(chatContentProvider.uriFor(source));
            await vscode.window.showTextDocument(document, { preview: true });
        })
    );
}
