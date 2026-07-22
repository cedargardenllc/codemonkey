"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeMonkeyCodeLensProvider = void 0;
const vscode = require("vscode");
const monkeyComment_1 = require("./monkeyComment");
class CodeMonkeyCodeLensProvider {
    provideCodeLenses(document) {
        const lenses = [];
        for (let i = 0; i < document.lineCount; i++) {
            const line = document.lineAt(i);
            const comment = (0, monkeyComment_1.parseMonkeyComment)(line.text);
            if (comment?.kind === "question") {
                const question = comment.question;
                lenses.push(new vscode.CodeLens(line.range, {
                    title: `$(question) ${question}`,
                    command: "codemonkey.answerQuestion",
                    arguments: [document.uri, i + 1, question]
                }));
                continue;
            }
            if (!comment)
                continue;
            lenses.push(new vscode.CodeLens(line.range, {
                title: "Summon a Monkey 🍌",
                command: "codemonkey.summon",
                arguments: [
                    document.uri,
                    i + 1
                ]
            }));
        }
        return lenses;
    }
}
exports.CodeMonkeyCodeLensProvider = CodeMonkeyCodeLensProvider;
//# sourceMappingURL=CodeMonkeyCodeLensProvider.js.map