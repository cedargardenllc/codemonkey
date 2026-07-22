# CodeMonkey

CodeMonkey is a VS Code extension for turning an architected code outline into an implementation with the CLI coding agent you already use.

Write the outline yourself, add `@monkey` to the comment above it, and summon a monkey to write it. CodeMonkey adds a CodeLens to that comment and sends the file and line number to your configured CLI agent.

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

### Bring your own CLI agent

CodeMonkey is an orchestration layer, not an LLM provider. It does not lock you into a model, proxy your prompts through a separate service, or require a metered API key just to use an external model.

Configure it to run the CLI you already trust. For example, you can connect:

- Codex with a ChatGPT Plus subscription
- Claude Code with a Claude Premium subscription
- Any other coding agent that can be invoked from your terminal

This is different from many AI coding extensions that require an API key when you want to use an external LLM, even if you already pay for access through that provider's subscription.

## Requirements

- VS Code 1.90 or newer
- A command-line coding agent available in your terminal

The default command uses the Codex CLI:

```text
codex exec --json --skip-git-repo-check
```

Make sure your chosen CLI is installed and authenticated through its normal setup. CodeMonkey does not manage provider accounts or API keys. If you use a different agent, configure CodeMonkey to run its command instead.

## Configuration

Set `codemonkey.command` in VS Code settings. The command can use these placeholders:

| Placeholder | Replaced with |
| --- | --- |
| `$FILE` | Absolute path to the tagged file |
| `$LINE` | 1-based line number containing `@monkey` |
| `$FILENAME` | File name only |
| `$RELATIVE_FILE` | File path relative to the workspace |
| `$WORKSPACE` | Workspace root path |
| `$PROMPT` | Shell-quoted full system prompt plus the target file and line |

The default command uses `$PROMPT`. You can customize the permanent instructions with
`codemonkey.systemPrompt` while keeping the selected `@monkey` comment as the monkey's
only implementation scope.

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
