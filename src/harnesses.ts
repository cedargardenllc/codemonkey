import { shellQuote } from "./shell";

export type HarnessId = "codex" | "claude" | "copilot" | "opencode" | "gemini" | "cline" | "cursor" | "custom";

export interface McpLaunchDefinition {
    command: string;
    args: string[];
    env?: Record<string, string>;
}

export interface HarnessLaunchRequest {
    prompt: string;
    workspace: string;
    mcp: McpLaunchDefinition;
    configPath?: string;
    customCommand?: string;
    platform?: NodeJS.Platform;
}

export interface HarnessLaunch {
    command: string;
    executable?: string;
    args?: string[];
    environment?: Record<string, string>;
}

const quote = (values: string[], platform?: NodeJS.Platform) => values.map(value => shellQuote(value, platform)).join(" ");

function tomlLiteral(value: string): string {
    if (!value.includes("'")) return `'${value}'`;
    if (!value.includes("'''")) return `'''${value}'''`;
    throw new Error("CodeMonkey cannot encode an MCP argument containing three consecutive apostrophes.");
}

function tomlStringArray(values: string[]): string {
    return `[${values.map(tomlLiteral).join(",")}]`;
}

function keepOpenPowerShell(executable: string, args: string[]): Pick<HarnessLaunch, "executable" | "args"> {
    const encodedArgs = Buffer.from(JSON.stringify(args), "utf8").toString("base64");
    const script = `$codemonkeyJson = [Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encodedArgs}')); $codemonkeyArguments = @($codemonkeyJson | ConvertFrom-Json); & '${executable}' @codemonkeyArguments`;
    return {
        executable: "powershell.exe",
        args: ["-NoLogo", "-NoProfile", "-NoExit", "-EncodedCommand", Buffer.from(script, "utf16le").toString("base64")]
    };
}

export function mcpConfig(mcp: McpLaunchDefinition): object {
    return { mcpServers: { codemonkey: mcp } };
}

export function buildHarnessLaunch(id: HarnessId, request: HarnessLaunchRequest): HarnessLaunch {
    const platform = request.platform ?? process.platform;
    const prompt = shellQuote(request.prompt, platform);
    const serverCommand = shellQuote(request.mcp.command, platform);

    switch (id) {
        case "codex":
            const codexArgs = [
                "exec",
                "--json",
                "--ephemeral",
                "--skip-git-repo-check",
                "--config",
                `mcp_servers.codemonkey.command=${tomlLiteral(request.mcp.command)}`,
                "--config",
                `mcp_servers.codemonkey.args=${tomlStringArray(request.mcp.args)}`,
            ];
            for (const [name, value] of Object.entries(request.mcp.env ?? {})) {
                codexArgs.push("--config", `mcp_servers.codemonkey.env.${name}=${tomlLiteral(value)}`);
            }
            codexArgs.push(request.prompt);
            return {
                command: `codex exec --json --ephemeral --skip-git-repo-check ${prompt}`,
                ...(platform === "win32"
                    ? keepOpenPowerShell("codex", codexArgs)
                    : { executable: "codex", args: codexArgs })
            };
        case "claude":
            if (!request.configPath) throw new Error("Claude requires a temporary MCP config path.");
            return { command: `claude -p --output-format stream-json --mcp-config ${shellQuote(request.configPath, platform)} --strict-mcp-config ${prompt}` };
        case "copilot":
            if (!request.configPath) throw new Error("Copilot requires a temporary MCP config path.");
            return { command: `copilot --additional-mcp-config ${shellQuote(`@${request.configPath}`, platform)} -p ${prompt}` };
        case "opencode":
            return {
                command: `opencode run ${prompt}`,
                environment: {
                    OPENCODE_CONFIG_CONTENT: JSON.stringify({
                        mcp: { codemonkey: { type: "local", command: [request.mcp.command, ...request.mcp.args] } }
                    })
                }
            };
        case "gemini":
            if (!request.configPath) throw new Error("Gemini requires a temporary settings path.");
            return {
                command: `gemini -p ${prompt} --output-format stream-json`,
                environment: { GEMINI_CLI_SYSTEM_SETTINGS_PATH: request.configPath }
            };
        case "cline":
            if (!request.configPath) throw new Error("Cline requires a temporary config directory.");
            return { command: `cline --json --cwd ${shellQuote(request.workspace, platform)} --config ${shellQuote(request.configPath, platform)} ${prompt}` };
        case "cursor":
            throw new Error("Cursor does not currently provide safe prompt-scoped MCP injection.");
        case "custom": {
            const custom = request.customCommand ?? "";
            return { command: custom.replaceAll("$PROMPT", prompt).replaceAll("$MCP_COMMAND", serverCommand).replaceAll("$MCP_ARGS", quote(request.mcp.args, platform)) };
        }
    }
}
