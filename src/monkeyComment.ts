export type MonkeyComment =
    | { kind: "comment" }
    | { kind: "question"; question: string };

/** Parse a line containing a CodeMonkey tag. */
export function parseMonkeyComment(line: string): MonkeyComment | undefined {
    const question = line.match(/@monkey-question\s*:\s*(.+)$/);
    if (question) {
        return { kind: "question", question: question[1].trim() };
    }

    return line.includes("@monkey") ? { kind: "comment" } : undefined;
}

/** Replace a clarification question with the user's answer, preserving comment syntax. */
export function answerMonkeyQuestion(line: string, answer: string): string | undefined {
    const normalizedAnswer = answer.trim();
    if (!normalizedAnswer || parseMonkeyComment(line)?.kind !== "question") {
        return undefined;
    }

    return line.replace(
        /@monkey-question\s*:\s*.*$/,
        `@monkey Answer to clarification: ${normalizedAnswer}`
    );
}
