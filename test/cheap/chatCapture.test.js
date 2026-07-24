const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

test("chat capture stores transcript, parsed events, metadata, and MCP tool calls", () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), "codemonkey-chat-"));
    const destination = path.join(directory, "nested", "chat.json");
    const eventFile = path.join(directory, "tools.ndjson");
    fs.writeFileSync(eventFile, `${JSON.stringify({ tool: "codemonkey.complete", calledFrom: { server: "codemonkey" } })}\n`);

    const childScript = "process.stdout.write(JSON.stringify({type:'message',text:'done'})+'\\n');process.stderr.write('warning\\n')";
    const request = {
        destination,
        executable: process.execPath,
        args: ["-e", childScript],
        command: "node test-child",
        cwd: directory,
        metadata: { runId: "test-run", harness: "test" },
        mcpEventFile: eventFile
    };
    const encoded = Buffer.from(JSON.stringify(request)).toString("base64url");
    const result = spawnSync(process.execPath, [path.join(__dirname, "../../out/chatCapture.js"), encoded], { encoding: "utf8" });

    assert.equal(result.status, 0);
    const captured = JSON.parse(fs.readFileSync(destination, "utf8"));
    assert.equal(captured.schemaVersion, 1);
    assert.equal(captured.run.runId, "test-run");
    assert.equal(captured.run.exitCode, 0);
    assert.equal(captured.toolCalls[0].tool, "codemonkey.complete");
    assert.equal(captured.conversation[0].json.text, "done");
    assert.ok(captured.conversation.some(entry => entry.stream === "stderr" && entry.text === "warning"));
    assert.match(result.stdout, /CodeMonkey chat saved/);
});
