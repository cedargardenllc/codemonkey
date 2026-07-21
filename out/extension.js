"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
const CodeMonkeyCodeLensProvider_1 = require("./CodeMonkeyCodeLensProvider");
const commands_1 = require("./commands");
function activate(context) {
    context.subscriptions.push(vscode.languages.registerCodeLensProvider({ scheme: "file" }, new CodeMonkeyCodeLensProvider_1.CodeMonkeyCodeLensProvider()));
    (0, commands_1.registerCommands)(context);
}
function deactivate() { }
//# sourceMappingURL=extension.js.map