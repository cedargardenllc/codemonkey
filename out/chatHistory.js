"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.eventMessage = eventMessage;
exports.chatTitle = chatTitle;
exports.renderChat = renderChat;
function stringValue(value) {
    return typeof value === "string" && value.length > 0 ? value : undefined;
}
/** Extract the human-readable response from the common JSON event formats. */
function eventMessage(value) {
    if (!value || typeof value !== "object")
        return undefined;
    const event = value;
    const item = event.item && typeof event.item === "object"
        ? event.item
        : undefined;
    if (item?.type === "agent_message")
        return stringValue(item.text);
    if (event.type === "result")
        return stringValue(event.result);
    if (event.type === "assistant") {
        const message = event.message && typeof event.message === "object"
            ? event.message
            : undefined;
        const content = message?.content;
        if (Array.isArray(content)) {
            const parts = content.flatMap(part => {
                if (!part || typeof part !== "object")
                    return [];
                const text = stringValue(part.text);
                return text ? [text] : [];
            });
            if (parts.length)
                return parts.join("\n");
        }
    }
    return stringValue(event.text);
}
function chatTitle(chat, fallback) {
    const file = chat.run?.assignment?.file;
    const line = chat.run?.assignment?.line;
    if (file) {
        const name = file.replaceAll("\\", "/").split("/").pop() ?? file;
        return line ? `${name}:${line}` : name;
    }
    return chat.run?.runId ?? fallback;
}
function renderChat(chat) {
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
    ].filter((line) => line !== undefined);
    const conversation = Array.isArray(chat.conversation) ? chat.conversation : [];
    if (!conversation.length)
        lines.push("(No transcript was captured.)");
    for (const entry of conversation) {
        const message = eventMessage(entry.json) ?? entry.text ?? "";
        if (!message)
            continue;
        const speaker = entry.stream === "stderr" ? "Error" : "Monkey";
        const timestamp = entry.timestamp ? ` · ${entry.timestamp}` : "";
        lines.push("", `${speaker}${timestamp}`, message);
    }
    return `${lines.join("\n")}\n`;
}
//# sourceMappingURL=chatHistory.js.map