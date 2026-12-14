const SOCIAL_LINKS = [
  {
    id: "portfolio",
    label: "Portfolio",
    href: import.meta.env.VITE_PORTFOLIO_URL || "https://harikrishnang.vercel.app/",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    )
  },
  {
    id: "github",
    label: "GitHub",
    href: import.meta.env.VITE_GITHUB_URL || "https://github.com/Harikrishnang-cloud",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.02 11.02 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.69 5.39-5.26 5.68.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
      </svg>
    )
  },
  {
    id: "linkedin",
    label: "LinkedIn",
    href: import.meta.env.VITE_LINKEDIN_URL || "https://www.linkedin.com/in/harikrishnan-g-1315721b7/",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    )
  },
  {
    id: "instagram",
    label: "Instagram",
    href: import.meta.env.VITE_INSTAGRAM_URL || "https://www.instagram.com/_harikrishnan_01/",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
        <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
        <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
      </svg>
    )
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    href: import.meta.env.VITE_WHATSAPP_URL || "https://wa.me/+919745860278",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2zm5.79 14.07c-.24.68-1.42 1.3-1.96 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36h.57c.18 0 .43-.07.67.51.24.59.82 2.02.89 2.17.07.14.12.31.02.51-.1.2-.14.31-.29.48-.14.17-.3.38-.43.51-.14.14-.29.3-.12.59.17.29.75 1.24 1.61 2.01 1.11.99 2.04 1.3 2.33 1.44.29.14.46.12.63-.07.17-.2.73-.85.92-1.14.2-.29.39-.24.66-.14.27.1 1.71.81 2 .95.29.14.48.22.55.34.07.12.07.7-.17 1.38z" />
      </svg>
    )
  }
];

function Footer({ theme }) {
  const isDark = theme === "dark";
  const activeLinks = SOCIAL_LINKS.filter((item) => Boolean(item.href));

  return (
    <footer
      className="site-footer"
      style={{
        borderTop: isDark ? "1px solid #2b2b2b" : "1px solid #dddddd",
        color: isDark ? "#b5b5b5" : "#4b5563"
      }}
    >
      <div className="site-footer-grid">
        <div>
          <strong style={{ color: isDark ? "#ffffff" : "#111827", fontSize: "14px" }}>
            Code Runner
          </strong>
          <p style={{ margin: "4px 0 0", fontSize: "12px" }}>
            Free Online Compiler &amp; Code Editor · Developed by{" "}
            <strong style={{ color: isDark ? "#e5e7eb" : "#1f2937" }}>Harikrishnan G</strong>
          </p>
        </div>

        <nav aria-label="Footer navigation" className="site-footer-nav">
          <a href="#editor" className="site-footer-link">
            Code Editor
          </a>
          <a href="#faq" className="site-footer-link">
            FAQ
          </a>
          <a href="/sitemap.xml" className="site-footer-link">
            Sitemap
          </a>
        </nav>

        <nav aria-label="Social media and portfolio links" className="site-footer-socials">
          {activeLinks.map((item) => (
            <a
              key={item.id}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${item.label} — Harikrishnan G`}
              title={item.label}
              className="site-footer-social-btn"
              style={{
                border: isDark ? "1px solid #333333" : "1px solid #d1d5db",
                background: isDark ? "#1a1a1a" : "#ffffff",
                color: isDark ? "#e5e7eb" : "#1f2937"
              }}
            >
              {item.icon}
              <span>{item.label}</span>
            </a>
          ))}
        </nav>
      </div>
    </footer>
  );
}

export default Footer;
