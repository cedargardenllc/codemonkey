# CodeMonkey

CodeMonkey is a VS Code extension for turning an architected code outline into an implementation with the coding agent you already use.

Write the outline yourself, add `@monkey` to the comment above it, and summon a monkey to write it. CodeMonkey adds a CodeLens to that comment and gives the selected agent a prompt-scoped MCP server containing the assignment.

You don't need to put in an API key either. If you use Codex with ChatGPT Plus, Claude Code with Claude Premium, or any other agent with monthly subscriptions as opposed to per-token APIs, CodeMonkey can call that local CLI and use the access you already have. Or if you do have a per-token api you can simply hook it up THROUGH claude code, codex, or even your own batch file. 

## What it does

CodeMonkey keeps the boundary between design and implementation explicit:

1. You decide the architecture and write a focused implementation outline in a comment.
2. You tag the outline with `@monkey`.
3. You click **Summon a Monkey 🍌** above the comment.
4. Your configured command receives the target file and line, then implements the request.

For example:

```ts
// @monkey
// Add retry handling to the API client. Preserve the existing error types,
// use exponential backoff, and add tests for exhausted retries.
```

The monkey is there to execute the plan—not to redesign the surrounding codebase.

## Why

Standard LLM agents can behave like **Gorillas 🦍**. They gallivant around the repository, make broad architectural choices, and sometimes break half the codebase while implementing a small feature.

If you are a vibe coder, and trust the vibes of the gorillas, godspeed to you and your gorilla(s). But if you need firm control over fundamental architectural decisions, you need monkeys 🐒, not gorillas 🦍.

With monkeys, you remain the architect; the agent (monkey) just writes the implementation for whatever you ask it to. That makes the intended scope visible in the code and gives you a deliberate checkpoint before work begins.

### Bring your own coding harness

CodeMonkey is an orchestration layer, not an LLM provider. It does not lock you into a model, proxy your prompts through a separate service, or require a metered API key just to use an external model.

Select the harness you already trust. CodeMonkey injects a one-run MCP server without adding a persistent server to project or user configuration. Supported harnesses are:

- Codex CLI
- Claude Code
- GitHub Copilot CLI
- OpenCode
- Gemini CLI
- Cline CLI
- A custom CLI command

Cursor Agent is listed as an experimental target but is intentionally blocked until Cursor exposes safe prompt-scoped MCP configuration. CodeMonkey will not overwrite `.cursor/mcp.json`.

This is different from many AI coding extensions that require an API key when you want to use an external LLM, even if you already pay for access through that provider's subscription.

## Requirements

- VS Code 1.90 or newer
- One of the supported coding harnesses, installed and authenticated normally

The default harness is Codex CLI. Choose another with `codemonkey.harness`:

```text
codex | claude | copilot | opencode | gemini | cline | cursor | custom
```

Make sure your chosen CLI is installed and authenticated through its normal setup. CodeMonkey does not manage provider accounts or API keys. If you use a different agent, configure CodeMonkey to run its command instead.

## Configuration

For a custom harness, set `codemonkey.harness` to `custom` and configure `codemonkey.command` with these placeholders:

| Placeholder | Replaced with |
| --- | --- |
| `$PROMPT` | Shell-quoted bootstrap prompt |
| `$MCP_COMMAND` | Shell-quoted CodeMonkey MCP executable |
| `$MCP_ARGS` | Shell-quoted arguments for the MCP executable |
| `$FILE`, `$LINE`, `$FILENAME` | Tagged source location |
| `$RELATIVE_FILE`, `$WORKSPACE` | Workspace-relative file and workspace root |

The assignment is returned by the temporary MCP server rather than embedded in the command line. You can customize the permanent instructions with
`codemonkey.systemPrompt` while keeping the selected `@monkey` comment as the monkey's
only implementation scope.

Each completed run is captured as JSON under `.monkey/chats` in the workspace. The
file contains launch metadata, the full stdout/stderr conversation (including parsed
JSON events when available), and CodeMonkey MCP tool-call metadata. Set
`codemonkey.chatDirectory` to a workspace-relative or absolute directory to store
these files elsewhere.

The `@monkey` comments view skips `.monkey`, `node_modules`, `.git`, `out`, `dist`,
and `build` by default. Customize the folders searched by editing
`codemonkey.excludeFolders`, an array of folder names or workspace-relative paths.

The server exposes `get_assignment`, `ask_question`, `complete`, and `fail`. Its process belongs to the harness invocation. Temporary configuration files live in VS Code extension storage and are removed when the associated terminal closes.

## Clarifying questions

If the monkey cannot safely implement the comment without clarification, the default
prompt tells it to replace the tag line with `@monkey-question: ...` and stop without
making implementation changes. CodeMonkey displays the question as a CodeLens beside
the target code. Click it, enter an answer, and the extension restores the `@monkey`
tag with your clarification so you can summon the monkey again.

CodeMonkey opens a dedicated terminal and runs the resulting command there, so you can inspect the agent's work as it happens.

## Development

```bash
npm install
npm run compile
```

Use `npm run watch` while developing the extension.

### Tests

The default test command runs only deterministic tests that do not use external
services or incur model costs:

```bash
npm test
```

Live LLM evaluations are kept in `test/expensive` and require both an explicit
script and an opt-in environment variable. The extra guard prevents a broad test
command or test-runner discovery from accidentally spending tokens:

```powershell
$env:RUN_LLM_EVALS = "1"
npm run test:expensive
```

The live evaluation uses the `codex` executable by default. Set
`CODEMONKEY_LLM_CLI` to another Codex-compatible executable if needed. Keep fast,
deterministic tests under `test/cheap`; reserve `test/expensive` for tests that
make real model or paid external-service calls.
