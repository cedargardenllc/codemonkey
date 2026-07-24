const test = require("node:test");
const assert = require("node:assert/strict");
const { chatTitle, eventMessage, renderChat } = require("../../out/chatHistory");

test("extracts assistant text from supported JSON event shapes", () => {
    assert.equal(eventMessage({ type: "item.completed", item: { type: "agent_message", text: "Codex answer" } }), "Codex answer");
    assert.equal(eventMessage({ type: "assistant", message: { content: [{ type: "text", text: "Claude answer" }] } }), "Claude answer");
    assert.equal(eventMessage({ type: "result", result: "Result text" }), "Result text");
});

test("renders captured conversation as readable text without losing plain output", () => {
    const chat = {
        run: {
            runId: "123",
            harness: "codex",
            startedAt: "2026-07-24T12:00:00.000Z",
            exitCode: 0,
            assignment: { file: "D:\\repo\\src\\thing.ts", line: 42 }
        },
        conversation: [
            {
                timestamp: "2026-07-24T12:00:01.000Z",
                stream: "stdout",
                text: "{\"type\":\"item.completed\"}",
                json: { type: "item.completed", item: { type: "agent_message", text: "Implemented exactly this." } }
            },
            { stream: "stderr", text: "A warning" }
        ]
    };
    assert.equal(chatTitle(chat, "fallback"), "thing.ts:42");
    const rendered = renderChat(chat);
    assert.match(rendered, /Monkey.*\nImplemented exactly this\./);
    assert.match(rendered, /Error\nA warning/);
    assert.doesNotMatch(rendered, /item\.completed/);
});
