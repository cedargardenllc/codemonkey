const test = require("node:test");
const assert = require("node:assert/strict");
const {
    buildFolderExcludeGlob,
    DEFAULT_EXCLUDED_FOLDERS
} = require("../../out/searchExclusions");

test("default search exclusions include CodeMonkey's working directory", () => {
    assert.ok(DEFAULT_EXCLUDED_FOLDERS.includes(".monkey"));
    assert.match(buildFolderExcludeGlob(DEFAULT_EXCLUDED_FOLDERS), /\.monkey/);
});

test("folder exclusions are normalized and de-duplicated", () => {
    assert.equal(
        buildFolderExcludeGlob([" generated ", "docs\\drafts", "generated", ""]),
        "**/{generated,docs/drafts}/**"
    );
});

test("an empty exclusion list does not create an exclusion glob", () => {
    assert.equal(buildFolderExcludeGlob([]), undefined);
});
