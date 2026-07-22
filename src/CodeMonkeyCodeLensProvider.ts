import * as vscode from "vscode";
import { parseMonkeyComment } from "./monkeyComment";

export class CodeMonkeyCodeLensProvider implements vscode.CodeLensProvider {
    
    provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {

        const lenses: vscode.CodeLens[] = [];

        for (let i = 0; i < document.lineCount; i++) {

            const line = document.lineAt(i);

            const comment = parseMonkeyComment(line.text);
            if (comment?.kind === "question") {
                const question = comment.question;
                lenses.push(
                    new vscode.CodeLens(line.range, {
                        title: `$(question) ${question}`,
                        command: "codemonkey.answerQuestion",
                        arguments: [document.uri, i + 1, question]
                    })
                );
                continue;
            }

            if (!comment)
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
