"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CodeMonkeyCodeLensProvider = void 0;
const vscode = require("vscode");
class CodeMonkeyCodeLensProvider {
    provideCodeLenses(document) {
        const lenses = [];
        for (let i = 0; i < document.lineCount; i++) {
            const line = document.lineAt(i);
            if (!line.text.includes("@monkey"))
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