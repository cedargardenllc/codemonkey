const test = require("node:test");
const assert = require("node:assert/strict");
const { DEFAULT_SYSTEM_PROMPT } = require("../../out/prompt");

test("default prompt explicitly constrains scope and clarification behavior", () => {
    assert.match(DEFAULT_SYSTEM_PROMPT, /single comment block tagged with @monkey/i);
    assert.match(DEFAULT_SYSTEM_PROMPT, /Do not add related features/i);
    assert.match(DEFAULT_SYSTEM_PROMPT, /replace only the @monkey tag line/i);
    assert.match(DEFAULT_SYSTEM_PROMPT, /make no other edits/i);
});
