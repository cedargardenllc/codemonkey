export interface SavedChat {
    schemaVersion?: number;
    run?: {
        runId?: string;
        harness?: string;
        startedAt?: string;
        finishedAt?: string;
        exitCode?: number | null;
        assignment?: { file?: string; line?: number };
    };
    conversation?: Array<{
        timestamp?: string;
        stream?: "stdout" | "stderr";
        text?: string;
        json?: unknown;
    }>;
}

function stringValue(value: unknown): string | undefined {
    return typeof value === "string" && value.length > 0 ? value : undefined;
}

/** Extract the human-readable response from the common JSON event formats. */
export function eventMessage(value: unknown): string | undefined {
    if (!value || typeof value !== "object") return undefined;
    const event = value as Record<string, unknown>;
    const item = event.item && typeof event.item === "object"
        ? event.item as Record<string, unknown>
        : undefined;

    if (item?.type === "agent_message") return stringValue(item.text);
    if (event.type === "result") return stringValue(event.result);
    if (event.type === "assistant") {
        const message = event.message && typeof event.message === "object"
            ? event.message as Record<string, unknown>
            : undefined;
        const content = message?.content;
        if (Array.isArray(content)) {
            const parts = content.flatMap(part => {
                if (!part || typeof part !== "object") return [];
                const text = stringValue((part as Record<string, unknown>).text);
                return text ? [text] : [];
            });
            if (parts.length) return parts.join("\n");
        }
    }
    return stringValue(event.text);
}

export function chatTitle(chat: SavedChat, fallback: string): string {
    const file = chat.run?.assignment?.file;
    const line = chat.run?.assignment?.line;
    if (file) {
        const name = file.replaceAll("\\", "/").split("/").pop() ?? file;
        return line ? `${name}:${line}` : name;
    }
    return chat.run?.runId ?? fallback;
}

export function renderChat(chat: SavedChat): string {
    const run = chat.run ?? {};
    const lines = [
        `CodeMonkey conversation`,
        `${"=".repeat(23)}`,
        `Harness: ${run.harness ?? "unknown"}`,
        `Started: ${run.startedAt ?? "unknown"}`,
        `Finished: ${run.finishedAt ?? "unknown"}`,
        `Exit code: ${run.exitCode ?? "unknown"}`,
        run.assignment?.file
            ? `Assignment: ${run.assignment.file}${run.assignment.line ? `:${run.assignment.line}` : ""}`
            : undefined,
        "",
        "Transcript",
        "----------"
    ].filter((line): line is string => line !== undefined);

    const conversation = Array.isArray(chat.conversation) ? chat.conversation : [];
    if (!conversation.length) lines.push("(No transcript was captured.)");

    for (const entry of conversation) {
        const message = eventMessage(entry.json) ?? entry.text ?? "";
        if (!message) continue;
        const speaker = entry.stream === "stderr" ? "Error" : "Monkey";
        const timestamp = entry.timestamp ? ` · ${entry.timestamp}` : "";
        lines.push("", `${speaker}${timestamp}`, message);
    }
    return `${lines.join("\n")}\n`;
}
