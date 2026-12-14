const FAQS = [
  {
    q: "What is an online compiler?",
    a: "An online compiler is a web-based tool that lets you write source code in an online code editor and compile or execute it on a remote server without installing local compilers, SDKs, or language runtimes."
  },
  {
    q: "How can I run code online with Code Runner?",
    a: "Select your programming language in Code Runner, write or paste your code into the Monaco Editor, and click Run or press Ctrl+Enter (Cmd+Enter on macOS) to run code online and view stdout or error details immediately."
  },
  {
    q: "Which programming languages does Code Runner support?",
    a: "Code Runner supports eight programming languages: JavaScript, TypeScript, Python, C, C++, PHP, Go, and Dart."
  },
  {
    q: "Where can I practise coding for technical interviews?",
    a: "You can do coding interview practice directly in Code Runner using the built-in Practice Problem Library (categorized into Easy, Medium, and Hard problems) alongside the countdown Task Timer to simulate timed coding assessments."
  },
  {
    q: "How can college students practise programming without installing a compiler?",
    a: "B.Tech, BCA, and MCA students can open this free online compiler in any modern web browser, choose a language such as C, C++, Python, or JavaScript, and test college assignments or algorithm solutions without local setup."
  },
  {
    q: "What is an online coding environment?",
    a: "An online coding environment combines an online code editor (such as Monaco Editor with syntax highlighting and autocomplete) with backend execution and an output console so developers can write, run, and debug programs in one place."
  }
];

function AboutSection({ theme }) {
  const isDark = theme === "dark";
  const cardBg = isDark ? "#1a1a1a" : "#ffffff";
  const border = isDark ? "1px solid #2e2e2e" : "1px solid #dddddd";
  const muted = isDark ? "#b5b5b5" : "#4b5563";
  const linkColor = isDark ? "#60a5fa" : "#1d4ed8";

  return (
    <section
      aria-label="About Code Runner and Frequently Asked Questions"
      style={{
        marginTop: "28px",
        padding: "20px",
        borderRadius: "8px",
        background: cardBg,
        border,
        lineHeight: 1.6
      }}
    >
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "8px" }}>
        <h2 style={{ margin: 0, fontSize: "20px" }}>
          About Code Runner : Free Online Compiler &amp; Online Code Editor
        </h2>
        <a href="#editor" style={{ color: linkColor, fontSize: "13px", fontWeight: 600, textDecoration: "none" }}>
          Jump to Online Code Editor ↑
        </a>
      </div>

      <p style={{ color: muted, marginTop: "8px" }}>
        <strong>Code Runner</strong> (<code>https://coderunner.online</code>) is a free online compiler and
        online code editor built for <strong>B.Tech, BCA, and MCA students</strong>,{" "}
        <strong>coding interview practice</strong>, and developers who want to run code online without
        installing local compilers.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "16px", marginTop: "16px" }}>
        <div>
          <h3 style={{ fontSize: "16px", marginBottom: "6px" }}>Supported Programming Languages</h3>
          <p style={{ color: muted, margin: 0, fontSize: "14px" }}>
            JavaScript, TypeScript, Python, C, C++, PHP, Go, and Dart.
          </p>
        </div>
        <div>
          <h3 style={{ fontSize: "16px", marginBottom: "6px" }}>Coding Interview Practice &amp; Learning Tools</h3>
          <p style={{ color: muted, margin: 0, fontSize: "14px" }}>
            Monaco Editor with syntax highlighting and toggleable suggestions, a Practice Problem Library
            (Easy, Medium, Hard), and a countdown Task Timer for timed coding assessments.
          </p>
        </div>
      </div>

      <h2 id="faq" style={{ marginTop: "24px", marginBottom: "12px", fontSize: "19px" }}>
        Frequently Asked Questions
      </h2>
      <div style={{ display: "grid", gap: "12px" }}>
        {FAQS.map((item) => (
          <article key={item.q} style={{ borderTop: border, paddingTop: "10px" }}>
            <h3 style={{ fontSize: "15px", margin: "0 0 4px" }}>{item.q}</h3>
            <p style={{ color: muted, margin: 0, fontSize: "14px" }}>{item.a}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export default AboutSection;
