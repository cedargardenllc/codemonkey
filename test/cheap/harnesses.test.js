const test = require("node:test");
const assert = require("node:assert/strict");
const { buildHarnessLaunch, mcpConfig } = require("../../out/harnesses");

const request = {
    prompt: "Do the assignment",
    workspace: "/work/repo",
    mcp: { command: "/node", args: ["/server.js", "payload"] },
    configPath: "/tmp/mcp.json",
    platform: "linux"
};

test("Codex injects MCP config without a persistent file", () => {
    const launch = buildHarnessLaunch("codex", request);
    assert.match(launch.command, /--ephemeral/);
    assert.match(launch.command, /mcp_servers\.codemonkey\.command/);
    assert.match(launch.command, /mcp_servers\.codemonkey\.args/);
});

test("Claude uses strict one-run MCP configuration", () => {
    const launch = buildHarnessLaunch("claude", request);
    assert.match(launch.command, /--mcp-config/);
    assert.match(launch.command, /--strict-mcp-config/);
});

test("Copilot uses its session-only MCP flag", () => {
    assert.match(buildHarnessLaunch("copilot", request).command, /--additional-mcp-config/);
});

test("OpenCode receives runtime-only inline MCP configuration", () => {
    const launch = buildHarnessLaunch("opencode", request);
    assert.equal(JSON.parse(launch.environment.OPENCODE_CONFIG_CONTENT).mcp.codemonkey.type, "local");
});

test("Cursor fails instead of persisting project configuration", () => {
    assert.throws(() => buildHarnessLaunch("cursor", request), /safe prompt-scoped/);
});

test("MCP config uses the common mcpServers shape", () => {
    assert.deepEqual(mcpConfig(request.mcp), { mcpServers: { codemonkey: request.mcp } });
});
