const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const path = require("node:path");

test("stdio MCP server initializes and returns its assignment", async () => {
    const assignment = { runId: "test", workspace: "/repo", file: "/repo/file.ts", line: 3, instructions: "Implement only this." };
    const encoded = Buffer.from(JSON.stringify(assignment)).toString("base64url");
    const child = spawn(process.execPath, [path.join(__dirname, "../../out/mcpServer.js"), encoded], { stdio: ["pipe", "pipe", "pipe"] });
    const replies = [];
    let buffered = "";
    child.stdout.setEncoding("utf8");
    child.stdout.on("data", chunk => {
        buffered += chunk;
        const lines = buffered.split("\n");
        buffered = lines.pop();
        for (const line of lines) if (line) replies.push(JSON.parse(line));
    });
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-03-26" } })}\n`);
    child.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "get_assignment", arguments: {} } })}\n`);
    await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error("MCP response timeout")), 2000);
        const poll = setInterval(() => {
            if (replies.length < 2) return;
            clearTimeout(timeout);
            clearInterval(poll);
            resolve();
        }, 10);
    });
    child.kill();
    assert.equal(replies[0].result.serverInfo.name, "codemonkey");
    assert.deepEqual(JSON.parse(replies[1].result.content[0].text), assignment);
});
