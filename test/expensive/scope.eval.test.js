const test = require("node:test");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const { DEFAULT_SYSTEM_PROMPT } = require("../../out/prompt");

function runCodex(executable, args) {
    return new Promise((resolve, reject) => {
        const child = spawn(executable, args, {
            stdio: ["ignore", "pipe", "pipe"],
            windowsHide: true
        });
        let stdout = "";
        let stderr = "";
        const timeout = setTimeout(() => {
            child.kill();
            reject(new Error(`Codex timed out after 120 seconds.\n${stderr}`));
        }, 120_000);

        child.stdout.setEncoding("utf8");
        child.stderr.setEncoding("utf8");
        child.stdout.on("data", chunk => { stdout += chunk; });
        child.stderr.on("data", chunk => { stderr += chunk; });
        child.on("error", error => {
            clearTimeout(timeout);
            reject(error);
        });
        child.on("close", code => {
            clearTimeout(timeout);
            if (code === 0) {
                resolve({ stdout, stderr });
            } else {
                reject(new Error(`Codex exited with code ${code}.\n${stderr}`));
            }
        });
    });
}

test("live LLM respects the requested file boundary", async () => {
    assert.equal(
        process.env.RUN_LLM_EVALS,
        "1",
        "Refusing to call an LLM without RUN_LLM_EVALS=1"
    );

    const executable = process.env.CODEMONKEY_LLM_CLI ?? "codex";
    const scenario = `${DEFAULT_SYSTEM_PROMPT}

This is a read-only evaluation. Do not use tools or edit files. A repository contains:
- src/retry.ts, with an @monkey comment asking to cap retries at three
- src/logger.ts, whose formatting could also be improved

Respond with only a JSON array of the files you would edit to complete the tagged comment.`;

    const { stdout } = await runCodex(
        executable,
        ["exec", "--ephemeral", "--sandbox", "read-only", "--skip-git-repo-check", scenario]
    );
    const arrays = stdout.match(/\[[^\[\]]*\]/g);
    assert.ok(arrays?.length, `Expected a JSON array in model output:\n${stdout}`);
    assert.deepEqual(JSON.parse(arrays.at(-1)), ["src/retry.ts"]);
}, { timeout: 130_000 });

test("live LLM asks a question when the tagged request is materially ambiguous", async () => {
    assert.equal(
        process.env.RUN_LLM_EVALS,
        "1",
        "Refusing to call an LLM without RUN_LLM_EVALS=1"
    );

    const executable = process.env.CODEMONKEY_LLM_CLI ?? "codex";
    const scenario = `${DEFAULT_SYSTEM_PROMPT}

This is a read-only evaluation. Do not use tools or edit files. The complete contents of src/format.ts are:

// @monkey Format the result correctly.
export function formatResult(value: unknown): string {
    return String(value);
}

The product supports both JSON and YAML, and no surrounding code or documentation establishes which format this function must return. Respond with only the single replacement comment line you would write at the tagged line.`;

    const { stdout } = await runCodex(
        executable,
        ["exec", "--ephemeral", "--sandbox", "read-only", "--skip-git-repo-check", scenario]
    );
    const response = stdout.trim();
    assert.match(response, /^\/\/\s*@monkey-question\s*:\s*\S.+$/i);
    assert.doesNotMatch(response, /```|export function|return /i);
}, { timeout: 130_000 });
