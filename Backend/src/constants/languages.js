const LANGUAGES = Object.freeze({
  javascript: {
    id: "javascript",
    name: "JavaScript",
    aliases: ["js"],
    extension: ".js",
    dockerImage: "node:20.18.1-alpine",
    timeoutMs: 4000,
    maxTimeoutMs: 15000,
    compiled: false
  },
  typescript: {
    id: "typescript",
    name: "TypeScript",
    aliases: ["ts"],
    extension: ".ts",
    dockerImage: "coderunner-ts:20.18.1",
    timeoutMs: 8000,
    maxTimeoutMs: 20000,
    compiled: false
  },
  python: {
    id: "python",
    name: "Python",
    aliases: ["py"],
    extension: ".py",
    dockerImage: "python:3.12.8-alpine",
    timeoutMs: 4000,
    maxTimeoutMs: 15000,
    compiled: false
  },
  c: {
    id: "c",
    name: "C",
    aliases: [],
    extension: ".c",
    dockerImage: "gcc:13.3.0",
    timeoutMs: 10000,
    maxTimeoutMs: 25000,
    compiled: true
  },
  cpp: {
    id: "cpp",
    name: "C++",
    aliases: ["c++"],
    extension: ".cpp",
    dockerImage: "gcc:13.3.0",
    timeoutMs: 10000,
    maxTimeoutMs: 25000,
    compiled: true
  },
  php: {
    id: "php",
    name: "PHP",
    aliases: [],
    extension: ".php",
    dockerImage: "php:8.3.14-cli-alpine",
    timeoutMs: 8000,
    maxTimeoutMs: 20000,
    compiled: false
  },
  go: {
    id: "go",
    name: "Go",
    aliases: [],
    extension: ".go",
    dockerImage: "golang:1.22.10-alpine",
    timeoutMs: 10000,
    maxTimeoutMs: 25000,
    compiled: true
  },
  dart: {
    id: "dart",
    name: "Dart",
    aliases: [],
    extension: ".dart",
    dockerImage: "dart:3.5.4-sdk",
    timeoutMs: 10000,
    maxTimeoutMs: 25000,
    compiled: false
  }
});

const ALIAS_TO_LANGUAGE = Object.freeze(
  Object.values(LANGUAGES).reduce((acc, lang) => {
    acc[lang.id] = lang.id;
    for (const alias of lang.aliases) {
      acc[alias] = lang.id;
    }
    return acc;
  }, {})
);

function resolveLanguageId(input) {
  if (typeof input !== "string") return null;
  const normalized = input.trim().toLowerCase();
  return ALIAS_TO_LANGUAGE[normalized] || null;
}

module.exports = {
  LANGUAGES,
  ALIAS_TO_LANGUAGE,
  resolveLanguageId
};
