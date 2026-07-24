"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const child_process_1 = require("child_process");
const fs = require("fs");
const path = require("path");
const encoded = process.argv[2];
if (!encoded)
    throw new Error("Missing encoded chat capture request.");
const request = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
const startedAt = new Date().toISOString();
const transcript = [];
function record(stream, line) {
    const entry = { timestamp: new Date().toISOString(), stream, text: line };
    try {
        entry.json = JSON.parse(line);
    }
    catch { /* Not every harness emits JSON. */ }
    transcript.push(entry);
}
const child = request.executable
    ? (0, child_process_1.spawn)(request.executable, request.args ?? [], {
        cwd: request.cwd,
        env: { ...process.env, ...request.environment },
        stdio: ["inherit", "pipe", "pipe"],
        windowsHide: false
    })
    : (0, child_process_1.spawn)(request.command, {
        cwd: request.cwd,
        env: { ...process.env, ...request.environment },
        shell: true,
        stdio: ["inherit", "pipe", "pipe"],
        windowsHide: false
    });
function mirror(stream) {
    const input = child[stream];
    if (!input)
        return;
    let pending = "";
    input.setEncoding("utf8");
    input.on("data", chunk => {
        // Write explicitly instead of piping. In a VS Code pseudoterminal, nested
        // PowerShell processes do not always flush a pipe attached with pipe().
        process[stream].write(chunk);
        pending += chunk;
        const lines = pending.split(/\r?\n/);
        pending = lines.pop() ?? "";
        for (const line of lines)
            record(stream, line);
    });
    input.on("end", () => {
        if (pending)
            record(stream, pending);
    });
}
mirror("stdout");
mirror("stderr");
child.on("error", error => record("stderr", error.message));
child.on("close", (exitCode, signal) => {
    let toolCalls = [];
    try {
        toolCalls = fs.readFileSync(request.mcpEventFile, "utf8")
            .split(/\r?\n/)
            .filter(Boolean)
            .map(line => JSON.parse(line));
    }
    catch { /* A harness may fail before starting the MCP server. */ }
    const document = {
        schemaVersion: 1,
        run: {
            ...request.metadata,
            startedAt,
            finishedAt: new Date().toISOString(),
            exitCode,
            signal,
            command: request.command,
            executable: request.executable,
            args: request.args,
            cwd: request.cwd
        },
        toolCalls,
        conversation: transcript
    };
    fs.mkdirSync(path.dirname(request.destination), { recursive: true });
    fs.writeFileSync(request.destination, `${JSON.stringify(document, null, 2)}\n`, "utf8");
    try {
        fs.unlinkSync(request.mcpEventFile);
    }
    catch { /* Best-effort cleanup. */ }
    process.stdout.write(`\nCodeMonkey chat saved to ${request.destination}\n`);
    process.exitCode = exitCode ?? (signal ? 1 : 0);
});
//# sourceMappingURL=chatCapture.js.map