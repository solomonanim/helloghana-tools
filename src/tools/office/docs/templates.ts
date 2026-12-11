export interface DocsTemplate {
  id: string;
  label: string;
  subtitle?: string;
  accent?: string;
  variant: "blank" | "swiss" | "playful" | "serif" | "coral" | "spearmint" | "tropic" | "proposal";
  imageUrl: string;
  initialContent: string;
}

export const DOCS_TEMPLATES: DocsTemplate[] = [
  {
    id: "blank",
    label: "Blank document",
    variant: "blank",
    imageUrl: "/docs/blank-document.svg",
    initialContent: "<p></p>",
  },
  {
    id: "resume-swiss",
    label: "Resume",
    subtitle: "Swiss",
    accent: "#EA4335",
    variant: "swiss",
    imageUrl: "/docs/resume.svg",
    initialContent: `
      <h1>Your Name</h1>
      <p style="color: #ea4335;"><strong>Student Developer &amp; Researcher</strong></p>
      <p>KNUST Campus, Kumasi · +233 24 000 0000 · ama.mensah@edu.gh</p>
      <h2>Skills</h2>
      <p>TypeScript, React, Next.js, Python, SQL, Technical Writing, UI Design</p>
      <h2>Experience</h2>
      <h3>Software Engineering Intern — Accra Tech Lab</h3>
      <p>June 2026 – August 2026 · Built offline-first student web tools and REST APIs.</p>
      <h2>Education</h2>
      <h3>BSc. Computer Science — KNUST, Kumasi</h3>
      <p>2023 – 2027 · Second Class Upper / GPA 3.74</p>
      <h2>Awards</h2>
      <ul>
        <li>Dean's List Honor Roll (2025)</li>
        <li>Campus Innovation Hackathon Finalist</li>
      </ul>
    `,
  },
  {
    id: "report-playful",
    label: "Report",
    subtitle: "Playful",
    accent: "#EA4335",
    variant: "playful",
    imageUrl: "/docs/project-proposal.svg",
    initialContent: `
      <h1 style="color: #ea4335;">Science Lab Report</h1>
      <p><strong>BIO 102 — Cellular Biology &amp; Osmosis Investigation</strong></p>
      <p>Prepared by: Ama Serwaa Boateng · 4 December 2026</p>
      <h2>Objective</h2>
      <p>To measure the rate of osmosis across semi-permeable membranes at varying sucrose concentrations.</p>
      <h2>Observations &amp; Data</h2>
      <table>
        <tr><th>Concentration</th><th>Initial Mass (g)</th><th>Final Mass (g)</th><th>Change (%)</th></tr>
        <tr><td>0.0 M (Distilled)</td><td>4.20</td><td>4.85</td><td>+15.5%</td></tr>
        <tr><td>0.4 M Sucrose</td><td>4.15</td><td>4.02</td><td>-3.1%</td></tr>
        <tr><td>0.8 M Sucrose</td><td>4.30</td><td>3.68</td><td>-14.4%</td></tr>
      </table>
      <h2>Conclusion</h2>
      <p>Net water movement followed the water potential gradient into hypertonic regions as predicted.</p>
    `,
  },
  {
    id: "resume-serif",
    label: "Resume",
    subtitle: "Serif",
    accent: "#1A73E8",
    variant: "serif",
    imageUrl: "/docs/resume.svg",
    initialContent: `
      <h1>Your Name</h1>
      <p>Accra, Ghana · (+233) 20 555 0199 · hello@student.edu.gh</p>
      <h2>EXPERIENCE</h2>
      <h3>Teaching Assistant — University of Ghana</h3>
      <p><em>Sep 2025 – Present</em></p>
      <ul>
        <li>Facilitated weekly tutorial labs for 80+ undergraduate students.</li>
        <li>Graded coursework and mentored first-year research teams.</li>
      </ul>
      <h2>EDUCATION</h2>
      <h3>BSc. Information Technology — University of Ghana, Legon</h3>
      <p>Coursework: Algorithms, Database Systems, Human-Computer Interaction</p>
      <h2>PROJECTS</h2>
      <p>Offline-First Study Workspace · Designed zero-install document and PDF tools.</p>
    `,
  },
  {
    id: "resume-coral",
    label: "Resume",
    subtitle: "Coral",
    accent: "#E06666",
    variant: "coral",
    imageUrl: "/docs/resume.svg",
    initialContent: `
      <p style="color: #e06666;"><strong>HELLO</strong></p>
      <h1>I'm Kofi Boateng</h1>
      <p>Final-Year Biomedical Engineering Student · Cape Coast, Ghana</p>
      <h2 style="color: #e06666;">SKILLS</h2>
      <p>CAD Modeling, Embedded Systems, Python, Data Visualization, Lab Documentation</p>
      <h2 style="color: #e06666;">EXPERIENCE</h2>
      <h3>Lab Research Assistant — UCC Innovation Hub</h3>
      <p>Jan 2026 – Present · Calibrated instrumentation and documented clinical prototypes.</p>
      <h2 style="color: #e06666;">EDUCATION</h2>
      <h3>BSc. Biomedical Engineering</h3>
      <p>Expected Graduation: July 2027</p>
    `,
  },
  {
    id: "letter-spearmint",
    label: "Letter",
    subtitle: "Spearmint",
    accent: "#0F9D58",
    variant: "spearmint",
    imageUrl: "/docs/letter.svg",
    initialContent: `
      <h1 style="color: #0f9d58;">Kwame Mensah</h1>
      <p>P.O. Box UP 422, KNUST, Kumasi · +233 24 000 0000</p>
      <p>4 December 2026</p>
      <p><strong>The Hiring Manager</strong><br/>Ghana Tech Innovations Ltd.<br/>Airport Residential Area, Accra</p>
      <p>Dear Hiring Manager,</p>
      <p>I am writing to express my strong interest in the Student Software Engineering Internship. Through my coursework and practical engineering projects, I have gained solid experience building responsive, reliable web applications.</p>
      <p>I would welcome the opportunity to discuss how my skills align with your engineering team's goals.</p>
      <p>Sincerely,<br/><strong>Kwame Mensah</strong></p>
    `,
  },
  {
    id: "project-proposal-tropic",
    label: "Project proposal",
    subtitle: "Tropic",
    accent: "#0D9488",
    variant: "tropic",
    imageUrl: "/docs/project-proposal.svg",
    initialContent: `
      <h1 style="color: #0f766e;">Project Name: Campus Digital Hub</h1>
      <p><em>Prepared for the Faculty Innovation Review Board · 4 December 2026</em></p>
      <h2>Overview</h2>
      <p>A unified, offline-capable document, spreadsheet, presentation, and PDF suite tailored for Ghanaian university students.</p>
      <h2>Goals &amp; Deliverables</h2>
      <ul>
        <li>Zero-install browser workspace with local IndexedDB persistence.</li>
        <li>Word, Slides, Sheets, Forms, and Everything PDF support offline.</li>
        <li>Instant .docx, .pptx, .xlsx, and .pdf export without formatting loss.</li>
      </ul>
      <h2>Timeline</h2>
      <p>Phase 1: Core Tools · Phase 2: Campus Pilot · Phase 3: Full Rollout</p>
    `,
  },
  {
    id: "software-proposal",
    label: "Software Proposal",
    subtitle: "Technical",
    accent: "#2563EB",
    variant: "proposal",
    imageUrl: "/docs/software-proposal.svg",
    initialContent: `
      <h1>Software Development Proposal</h1>
      <h2>Project Overview</h2>
      <p>Brief description of the software project goes here.</p>
      <h2>Objectives</h2>
      <ul>
        <li>Build an offline-capable student workspace</li>
        <li>Deliver zero-install document and PDF utilities</li>
        <li>Optimize performance for mobile and low-bandwidth networks</li>
      </ul>
      <h2>Timeline</h2>
      <table>
        <tr><th>Phase</th><th>Duration</th></tr>
        <tr><td>Planning</td><td>2 weeks</td></tr>
        <tr><td>Development</td><td>8 weeks</td></tr>
        <tr><td>Testing</td><td>2 weeks</td></tr>
      </table>
      <h2>Budget</h2>
      <p>Proposed budget details go here.</p>
    `,
  },
];
