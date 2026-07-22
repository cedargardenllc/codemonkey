const test = require("node:test");
const assert = require("node:assert/strict");
const { answerMonkeyQuestion, parseMonkeyComment } = require("../../out/monkeyComment");

test("recognizes a regular monkey comment", () => {
    assert.deepEqual(parseMonkeyComment("// @monkey implement this"), { kind: "comment" });
});

test("extracts a clarification question", () => {
    assert.deepEqual(parseMonkeyComment("// @monkey-question: Which format?  "), {
        kind: "question",
        question: "Which format?"
    });
});

test("does not classify unrelated source", () => {
    assert.equal(parseMonkeyComment("const monkey = true;"), undefined);
});

test("an empty question remains a regular tag", () => {
    assert.deepEqual(parseMonkeyComment("// @monkey-question:"), { kind: "comment" });
});

test("answering a question restores the monkey tag and preserves comment syntax", () => {
    assert.equal(
        answerMonkeyQuestion(
            "    // @monkey-question: Which format should this use?",
            "  Use JSON.  "
        ),
        "    // @monkey Answer to clarification: Use JSON."
    );
});

test("answering is a no-op for blank answers or non-question lines", () => {
    assert.equal(answerMonkeyQuestion("// @monkey-question: Which format?", "   "), undefined);
    assert.equal(answerMonkeyQuestion("// @monkey implement this", "Use JSON"), undefined);
});
