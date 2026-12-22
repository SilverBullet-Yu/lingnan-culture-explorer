import assert from "node:assert/strict";
import { test } from "node:test";
import { cards as culture } from "../../../public/workshop/knowledge-cards.js";
import { cards } from "../../../public/workshop/lesson-cards.js";
import { questions } from "../../../public/workshop/quiz-bank.js";
import { drawQuiz, isCorrect } from "../../../public/workshop/learning.js";

const stages = { weave: 5, dye: 8, yard: 4, pattern: 4 };
const types = ["choice", "fill", "judge"];

test("lesson-cards / quiz-bank", () => {
  assert.equal(culture.length, 24);
  assert.equal(cards.length, 21);
  assert.equal(questions.length, 63);
  assert.equal(new Set(questions.map(q => q.id)).size, 63);
  assert.equal(new Set(cards.map(card => card.id)).size, 21);
  for (const [stage, count] of Object.entries(stages)) {
    assert.equal(cards.filter(card => card.stage === stage).length, count);
  }
  for (const card of cards) {
    const linked = questions.filter(q => q.cardId === card.id && q.stage === card.stage);
    assert.deepEqual(linked.map(q => q.type).sort(), types);
  }
});

test("drawQuiz", () => {
  for (const value of [0, 0.5, 0.99999]) {
    const items = drawQuiz(() => value);
    assert.equal(new Set(items.map(q => q.cardId)).size, 12);
    for (const stage of Object.keys(stages)) {
      assert.deepEqual(items.filter(q => q.stage === stage).map(q => q.type).sort(), types);
    }
  }
});

test("isCorrect", () => {
  for (const q of questions) {
    if (q.type === "choice") assert.ok(q.options[q.answer]);
    assert.ok(isCorrect(q, String(q.answer)), q.id);
    assert.ok(!isCorrect(q, ""), q.id);
  }
});