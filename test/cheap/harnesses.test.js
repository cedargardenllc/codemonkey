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
    assert.equal(launch.executable, "codex");
    assert.deepEqual(launch.args.slice(0, 4), ["exec", "--json", "--ephemeral", "--skip-git-repo-check"]);
    assert.ok(launch.args.includes("mcp_servers.codemonkey.command='/node'"));
    assert.ok(launch.args.includes("mcp_servers.codemonkey.args=['/server.js','payload']"));
});

test("Codex bypasses PowerShell and preserves inline TOML values as process arguments", () => {
    const launch = buildHarnessLaunch("codex", {
        ...request,
        platform: "win32",
        mcp: {
            command: "C:\\Program Files\\Microsoft VS Code\\Code.exe",
            args: ["D:\\Dev\\codemonkey\\out\\mcpServer.js", "payload"],
            env: { ELECTRON_RUN_AS_NODE: "1" }
        }
    });

    assert.equal(launch.executable, "powershell.exe");
    assert.deepEqual(launch.args.slice(0, 4), ["-NoLogo", "-NoProfile", "-NoExit", "-EncodedCommand"]);

    const script = Buffer.from(launch.args[4], "base64").toString("utf16le");
    const encodedArgs = script.match(/FromBase64String\('([^']+)'\)/)[1];
    const processArgs = JSON.parse(Buffer.from(encodedArgs, "base64").toString("utf8"));
    assert.ok(processArgs.includes("mcp_servers.codemonkey.command='C:\\Program Files\\Microsoft VS Code\\Code.exe'"));
    assert.ok(processArgs.includes("mcp_servers.codemonkey.args=['D:\\Dev\\codemonkey\\out\\mcpServer.js','payload']"));
    assert.ok(processArgs.includes("mcp_servers.codemonkey.env.ELECTRON_RUN_AS_NODE='1'"));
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
