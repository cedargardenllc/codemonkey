import * as vscode from "vscode";

export class CodeMonkeyCodeLensProvider implements vscode.CodeLensProvider {
    
    provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {

        const lenses: vscode.CodeLens[] = [];

        for (let i = 0; i < document.lineCount; i++) {

            const line = document.lineAt(i);

            if (!line.text.includes("@monkey"))
                continue;

            lenses.push(
                new vscode.CodeLens(
                    line.range,
                    {
                        title: "Summon a Monkey 🍌",
                        command: "codemonkey.summon",
                        arguments: [
                            document.uri,
                            i + 1
                        ]
                    }
                )
            );
        }

        return lenses;
    }
}