import { cards } from "./lesson-cards.js";
import { questions } from "./quiz-bank.js";

const STAGES = { weave: "织布", dye: "染布", yard: "晒场", pattern: "纹样搭配" };
const TYPES = { choice: "单项选择", fill: "填空", judge: "判断" };
const FILL_ALIASES = {
  板蓝: ["板蓝等植物"],
  还原: ["还原反应"],
  氧化: ["氧化反应"],
  蓝白: ["蓝白色"],
};

export function drawQuiz(random = Math.random) {
  return Object.keys(STAGES).flatMap(stage => {
    const used = new Set();
    return Object.keys(TYPES).map(type => {
      const pool = questions.filter(q => q.stage === stage && q.type === type && !used.has(q.cardId));
      const selected = pool[Math.floor(random() * pool.length)];
      used.add(selected.cardId);
      return selected;
    });
  });
}

export function isCorrect(question, value) {
  if (question.type !== "fill") return String(question.answer) === value;
  const normalized = value.normalize("NFKC").replace(/[\s\p{P}]/gu, "");
  return [question.answer, ...(FILL_ALIASES[question.answer] ?? [])].includes(normalized);
}

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function answerLabel(question, value) {
  return question.type === "choice" ? question.options[Number(value)] : value;
}

export function createLearningDialogs(dialog) {
  const query = selector => dialog.querySelector(selector);
  const lesson = query("#learning-lesson");
  const quiz = query("#quiz-form");
  const results = query("#quiz-results");
  const title = query("#learning-title");
  const lessonTitle = query("#lesson-title");
  const back = query("#lesson-back");
  const next = query("#lesson-next");
  const prompt = query("#quiz-question");
  const answers = query("#quiz-answers");
  let lessonCards = [];
  let lessonIndex = 0;
  let quizQuestions = [];
  let responses = [];
  let continueWork;

  function show(view, focus) {
    for (const panel of [lesson, quiz, results]) panel.hidden = panel !== view;
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    focus.focus({ preventScroll: true });
  }

  function showLessonCard() {
    const card = lessonCards[lessonIndex];
    query("#lesson-progress").textContent = `${lessonIndex + 1} / ${lessonCards.length} · 知识点 ${card.id}`;
    lessonTitle.textContent = card.title;
    query("#lesson-body").replaceChildren(...card.body.map(text => element("p", text)));
    back.disabled = lessonIndex === 0;
    next.textContent = lessonIndex + 1 === lessonCards.length ? "读完，继续" : "下一条";
    show(lesson, lessonTitle);
  }

  function showQuestion() {
    const question = quizQuestions[responses.length];
    query("#quiz-progress").textContent = `第 ${responses.length + 1} / ${quizQuestions.length} 题 · ${STAGES[question.stage]} · ${TYPES[question.type]}`;
    prompt.textContent = question.prompt;
    answers.replaceChildren();
    if (question.type === "fill") {
      const input = document.createElement("input");
      input.name = "answer";
      input.required = true;
      input.autocomplete = "off";
      input.maxLength = 80;
      input.setAttribute("aria-label", "填写答案");
      input.addEventListener("input", () => input.setCustomValidity(""));
      answers.append(input);
    } else {
      const items = question.options ?? ["正确", "错误"];
      items.forEach((text, index) => {
        const input = document.createElement("input");
        input.type = "radio";
        input.name = "answer";
        input.value = question.type === "choice" ? index : text;
        input.required = true;
        const label = document.createElement("label");
        label.append(input, text);
        answers.append(label);
      });
    }
    query("#quiz-next").textContent = responses.length === quizQuestions.length - 1 ? "交卷看结果" : "下一题";
    show(quiz, prompt);
  }

  function showResults() {
    title.textContent = "测验结果";
    const score = query("#quiz-score");
    score.textContent = `答对 ${responses.filter(response => response.correct).length} / ${quizQuestions.length} 题`;
    query("#quiz-breakdown").replaceChildren(...Object.entries(STAGES).map(([stage, label]) => {
      const hits = responses.filter(response => response.correct && response.question.stage === stage).length;
      return element("li", `${label} ${hits} / 3`);
    }));
    const missed = responses.filter(response => !response.correct);
    const review = query("#quiz-review");
    review.replaceChildren();
    if (missed.length) {
      review.append(element("h4", "错题回顾"));
      for (const { question, value } of missed) {
        const card = cards.find(item => item.id === question.cardId);
        const item = document.createElement("article");
        item.append(
          element("h5", question.prompt),
          element("p", `你的答案：${answerLabel(question, value)}`),
          element("p", `参考答案：${answerLabel(question, question.answer)}`),
          element("p", question.explanation ?? card.body[0]),
        );
        review.append(item);
      }
    }
    show(results, score);
  }

  function startQuiz() {
    continueWork = undefined;
    quizQuestions = drawQuiz();
    responses = [];
    title.textContent = "蓝布学徒测验";
    showQuestion();
  }

  quiz.addEventListener("submit", event => {
    event.preventDefault();
    const value = (new FormData(quiz).get("answer") ?? "").trim();
    if (!value) {
      const input = quiz.querySelector("input");
      input.setCustomValidity("请填写答案。");
      input.reportValidity();
      return;
    }
    const question = quizQuestions[responses.length];
    responses.push({ question, value, correct: isCorrect(question, value) });
    if (responses.length === quizQuestions.length) showResults();
    else showQuestion();
  });
  back.addEventListener("click", () => {
    lessonIndex--;
    showLessonCard();
  });
  next.addEventListener("click", () => {
    if (lessonIndex + 1 === lessonCards.length) dialog.close();
    else {
      lessonIndex++;
      showLessonCard();
    }
  });
  query("#quiz-retry").addEventListener("click", startQuiz);
  dialog.addEventListener("close", () => {
    const resume = continueWork;
    continueWork = undefined;
    resume?.();
  });

  return {
    startQuiz,
    showLesson(stage, resume) {
      continueWork = resume;
      lessonCards = cards.filter(card => card.stage === stage);
      lessonIndex = 0;
      title.textContent = `${STAGES[stage]}知识点`;
      showLessonCard();
    },
  };
}
