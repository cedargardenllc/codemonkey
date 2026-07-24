import * as vscode from "vscode";
import { renderChat, SavedChat } from "./chatHistory";
import { CHAT_SCHEME } from "./ChatHistoryTreeProvider";

export class ChatContentProvider implements vscode.TextDocumentContentProvider {
    private readonly sources = new Map<string, vscode.Uri>();

    uriFor(source: vscode.Uri): vscode.Uri {
        const id = Buffer.from(source.toString()).toString("base64url");
        this.sources.set(id, source);
        return vscode.Uri.from({ scheme: CHAT_SCHEME, path: `/${id}.txt` });
    }

    async provideTextDocumentContent(uri: vscode.Uri): Promise<string> {
        const id = uri.path.slice(1, -".txt".length);
        const source = this.sources.get(id);
        if (!source) return "This CodeMonkey conversation is no longer available.\n";
        try {
            const bytes = await vscode.workspace.fs.readFile(source);
            return renderChat(JSON.parse(Buffer.from(bytes).toString("utf8")) as SavedChat);
        } catch (error) {
            return `Could not read this CodeMonkey conversation:\n\n${error instanceof Error ? error.message : String(error)}\n`;
        }
    }
}
