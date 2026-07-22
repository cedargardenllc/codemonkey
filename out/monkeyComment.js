"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseMonkeyComment = parseMonkeyComment;
exports.answerMonkeyQuestion = answerMonkeyQuestion;
/** Parse a line containing a CodeMonkey tag. */
function parseMonkeyComment(line) {
    const question = line.match(/@monkey-question\s*:\s*(.+)$/);
    if (question) {
        return { kind: "question", question: question[1].trim() };
    }
    return line.includes("@monkey") ? { kind: "comment" } : undefined;
}
/** Replace a clarification question with the user's answer, preserving comment syntax. */
function answerMonkeyQuestion(line, answer) {
    const normalizedAnswer = answer.trim();
    if (!normalizedAnswer || parseMonkeyComment(line)?.kind !== "question") {
        return undefined;
    }
    return line.replace(/@monkey-question\s*:\s*.*$/, `@monkey Answer to clarification: ${normalizedAnswer}`);
}
//# sourceMappingURL=monkeyComment.js.map