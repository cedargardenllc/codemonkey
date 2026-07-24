import * as readline from "readline";
import * as fs from "fs";

interface Assignment {
    runId: string;
    workspace: string;
    file: string;
    line: number;
    instructions: string;
}

function reply(id: unknown, result: unknown): void {
    process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id, result })}\n`);
}

function textResult(value: unknown): object {
    return { content: [{ type: "text", text: JSON.stringify(value) }] };
}

function recordToolCall(name: string, args: unknown): void {
    const eventFile = process.env.CODEMONKEY_CHAT_EVENTS;
    if (!eventFile) return;
    const event = {
        timestamp: new Date().toISOString(),
        tool: `codemonkey.${name}`,
        arguments: args,
        calledFrom: {
            transport: "stdio",
            server: "codemonkey",
            serverProcessId: process.pid,
            workspace: assignment.workspace,
            assignmentFile: assignment.file,
            assignmentLine: assignment.line,
            runId: assignment.runId
        }
    };
    try { fs.appendFileSync(eventFile, `${JSON.stringify(event)}\n`, "utf8"); } catch { /* Capturing must not break the agent. */ }
}

const encoded = process.argv[2];
if (!encoded) throw new Error("Missing encoded CodeMonkey assignment.");
const assignment = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as Assignment;

function recordQuestion(question: string): void {
    const source = fs.readFileSync(assignment.file, "utf8");
    const newline = source.includes("\r\n") ? "\r\n" : "\n";
    const lines = source.split(/\r?\n/);
    const index = assignment.line - 1;
    if (index < 0 || index >= lines.length || !lines[index].includes("@monkey")) {
        throw new Error("The assigned @monkey tag line no longer exists.");
    }
    lines[index] = lines[index].replace(/@monkey(?:-question\s*:\s*.*)?/, `@monkey-question: ${question}`);
    fs.writeFileSync(assignment.file, lines.join(newline), "utf8");
}

const tools = [
    {
        name: "get_assignment",
        description: "Get the complete, narrowly scoped CodeMonkey assignment for this run. Call this before doing any work.",
        inputSchema: { type: "object", properties: {}, additionalProperties: false }
    },
    {
        name: "ask_question",
        description: "Report one material ambiguity that prevents a safe implementation, then stop work.",
        inputSchema: { type: "object", properties: { question: { type: "string" } }, required: ["question"], additionalProperties: false }
    },
    {
        name: "complete",
        description: "Report that the assignment is complete, including verification performed.",
        inputSchema: {
            type: "object",
            properties: { summary: { type: "string" }, verification: { type: "string" } },
            required: ["summary"],
            additionalProperties: false
        }
    },
    {
        name: "fail",
        description: "Report that the assignment could not be completed.",
        inputSchema: { type: "object", properties: { reason: { type: "string" } }, required: ["reason"], additionalProperties: false }
    }
];

readline.createInterface({ input: process.stdin }).on("line", line => {
    let message: any;
    try { message = JSON.parse(line); } catch { return; }
    if (message.id === undefined) return;

    switch (message.method) {
        case "initialize":
            reply(message.id, {
                protocolVersion: message.params?.protocolVersion ?? "2025-03-26",
                capabilities: { tools: {} },
                serverInfo: { name: "codemonkey", version: "0.1.0" }
            });
            break;
        case "ping":
            reply(message.id, {});
            break;
        case "tools/list":
            reply(message.id, { tools });
            break;
        case "tools/call": {
            const name = message.params?.name;
            const args = message.params?.arguments ?? {};
            recordToolCall(String(name), args);
            if (name === "get_assignment") reply(message.id, textResult(assignment));
            else if (name === "ask_question") {
                try {
                    recordQuestion(String(args.question));
                    reply(message.id, textResult({ status: "question", question: args.question }));
                } catch (error) {
                    reply(message.id, { content: [{ type: "text", text: error instanceof Error ? error.message : String(error) }], isError: true });
                }
            }
            else if (name === "complete") reply(message.id, textResult({ status: "complete", summary: args.summary, verification: args.verification }));
            else if (name === "fail") reply(message.id, textResult({ status: "failed", reason: args.reason }));
            else reply(message.id, { content: [{ type: "text", text: `Unknown tool: ${name}` }], isError: true });
            break;
        }
        default:
            reply(message.id, {});
    }
});
