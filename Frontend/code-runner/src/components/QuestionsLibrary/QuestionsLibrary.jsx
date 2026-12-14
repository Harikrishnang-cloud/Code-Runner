import { useEffect, useState } from "react";

const QUESTIONS = {
  Easy: [
    "📗 Write a program to print numbers from 1 to 100.",
    "📗 Find the sum of all elements in an array.",
    "📗 Reverse an array without using built-in methods.",
    "📗 Check if a number is prime.",
    "📗 Count vowels in a given string."
  ],
  Medium: [
    "📙 Find the second largest number in an array.",
    "📙 Remove duplicates from an array without Set.",
    "📙 Implement a function to merge two sorted arrays.",
    "📙 Find the longest word in a sentence.",
    "📙 Rotate an array by K positions."
  ],
  Hard: [
    "📕 Implement binary search recursively.",
    "📕 Create a stack and queue using arrays.",
    "📕 Detect a cycle in a linked list (Floyd’s Algorithm).",
    "📕 Find the longest substring without repeating characters.",
    "📕 Binary search in a rotated sorted array."
  ]
};

const LEVEL_COLORS = {
  Easy: "#16a34a",
  Medium: "#d97706",
  Hard: "#dc2626"
};

function QuestionsLibrary() {
  const [level, setLevel] = useState("Easy");
  const [complete, setComplete] = useState(() => {
    const save = localStorage.getItem("completedQuestions");
    return save
      ? JSON.parse(save)
      : { Easy: {}, Medium: {}, Hard: {} };
  });

  useEffect(() => {
    localStorage.setItem("completedQuestions", JSON.stringify(complete));
  }, [complete]);

  const toggleComplete = (cat, i) => {
    setComplete((prev) => ({
      ...prev,
      [cat]: {
        ...prev[cat],
        [i]: !prev[cat][i]
      }
    }));
  };

  const solvedCount = Object.values(complete[level] || {}).filter(Boolean).length;

  return (
    <div style={{ paddingTop: "6px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "14px" }}>
        <div style={{ display: "flex", gap: "8px" }}>
          {Object.keys(QUESTIONS).map((lv) => (
            <button
              key={lv}
              onClick={() => setLevel(lv)}
              className="cr-btn"
              style={{
                background: level === lv ? LEVEL_COLORS[lv] : "var(--bg-elevated)",
                borderColor: level === lv ? LEVEL_COLORS[lv] : "var(--border-strong)",
                color: level === lv ? "#ffffff" : "var(--text-primary)",
                fontWeight: 600
              }}
            >
              {lv}
            </button>
          ))}
        </div>
        <span className="cr-pill">
          {solvedCount} / {QUESTIONS[level].length} solved
        </span>
      </div>

      <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "flex", flexDirection: "column", gap: "8px" }}>
        {QUESTIONS[level].map((q, i) => {
          const isDone = Boolean(complete[level]?.[i]);
          return (
            <li
              key={i}
              onClick={() => toggleComplete(level, i)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                background: "var(--bg-elevated)",
                cursor: "pointer"
              }}
            >
              <input
                type="checkbox"
                aria-label={`Mark "${q}" as completed`}
                checked={isDone}
                onChange={() => toggleComplete(level, i)}
                onClick={(e) => e.stopPropagation()}
              />
              <span
                style={{
                  fontSize: "14px",
                  textDecoration: isDone ? "line-through" : "none",
                  opacity: isDone ? 0.65 : 1
                }}
              >
                {q}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default QuestionsLibrary;
