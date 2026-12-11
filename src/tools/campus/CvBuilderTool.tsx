"use client";

import React, { useState } from "react";
import { Printer, Save, FileUser, Mail } from "lucide-react";
import type { ToolWorkspaceProps } from "../types";

export default function CvBuilderTool({ onSaveProject }: ToolWorkspaceProps) {
  const [tab, setTab] = useState<"cv" | "nss">("cv");
  const [name, setName] = useState("Akosua Boateng");
  const [contact, setContact] = useState("Accra, Ghana · akosua.boateng@edu.gh · +233 24 555 0192");
  const [degree, setDegree] = useState("BSc. Computer Science — University of Ghana, Legon (2023 – 2027)");
  const [gpa, setGpa] = useState("GPA: 3.74 / 4.00 (First Class Standing)");
  const [summary, setSummary] = useState(
    "Final-year Computer Science student passionate about accessible web software, data analytics, and community-driven fintech solutions in Ghana."
  );
  const [experience, setExperience] = useState(
    "Software Engineering Intern · Accra Digital Hub (Jun – Aug 2026)\n• Built responsive React & TypeScript dashboards reducing manual reporting time by 40%.\n• Collaborated with a 4-person agile team to ship offline-first PWA features."
  );
  const [skills, setSkills] = useState("TypeScript, React, Next.js, Python, SQL, Git, UI/UX Design, Data Analysis");

  // NSS Cover Letter fields
  const [nssOrg, setNssOrg] = useState("Bank of Ghana — IT & Digital Transformation Division");
  const [nssPin, setNssPin] = useState("NSSGHA202688412");

  const printDocument = () => {
    const win = window.open("", "_blank");
    if (!win) return;
    const html =
      tab === "cv"
        ? `<h1>${name}</h1><p style="color:#555">${contact}</p><hr/>
           <h3>Professional Summary</h3><p>${summary}</p>
           <h3>Education</h3><p><strong>${degree}</strong><br/>${gpa}</p>
           <h3>Experience</h3><pre style="font-family:inherit;white-space:pre-wrap">${experience}</pre>
           <h3>Technical Skills</h3><p>${skills}</p>`
        : `<p style="text-align:right"><strong>${name}</strong><br/>${contact}<br/>NSS Number: ${nssPin}</p>
           <p><strong>The Director of Human Resources</strong><br/>${nssOrg}<br/>Accra, Ghana</p>
           <p>Dear Sir/Madam,</p>
           <h3>REQUEST FOR NATIONAL SERVICE (NSS) POSTING — 2026/2027</h3>
           <p>I am writing to express my strong interest in completing my mandatory one-year Ghana National Service with ${nssOrg}. I am graduating with a ${degree} (${gpa}).</p>
           <p>${summary}</p>
           <p>My core skills include ${skills}. I am eager to contribute meaningfully to your team while developing practical industry experience.</p>
           <p>Yours faithfully,<br/><strong>${name}</strong></p>`;

    win.document.write(`<!doctype html><html><head><title>${name} - ${tab.toUpperCase()}</title>
      <style>body{font-family:system-ui,sans-serif;max-width:740px;margin:40px auto;line-height:1.6;color:#111}h1{margin-bottom:4px}h3{margin-top:20px;border-bottom:1px solid #e5e7eb;padding-bottom:4px}</style>
      </head><body>${html}</body></html>`);
    win.document.close();
    win.print();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-[#1e1f20] p-3.5 rounded-2xl border border-gray-200/80 dark:border-white/10">
        <div className="flex gap-1.5">
          <button
            onClick={() => setTab("cv")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium ${
              tab === "cv" ? "bg-emerald-600 text-white" : "bg-gray-100 dark:bg-white/10"
            }`}
          >
            <FileUser className="w-3.5 h-3.5" /> Academic / Internship CV
          </button>
          <button
            onClick={() => setTab("nss")}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium ${
              tab === "nss" ? "bg-emerald-600 text-white" : "bg-gray-100 dark:bg-white/10"
            }`}
          >
            <Mail className="w-3.5 h-3.5" /> NSS Cover Letter
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={printDocument}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-blue-600 text-white hover:bg-blue-700"
          >
            <Printer className="w-3.5 h-3.5" /> Export / Print PDF
          </button>
          <button
            onClick={() => onSaveProject?.(`${name} — ${tab === "cv" ? "CV" : "NSS Letter"}`, degree)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-emerald-600 text-white"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Form Inputs */}
        <div className="lg:col-span-5 bg-white dark:bg-[#1e1f20] rounded-2xl border border-gray-200/80 dark:border-white/10 p-5 space-y-3">
          <Input label="Full Name" value={name} onChange={setName} />
          <Input label="Contact Info" value={contact} onChange={setContact} />
          <Input label="University & Degree" value={degree} onChange={setDegree} />
          <Input label="GPA / CWA Highlight" value={gpa} onChange={setGpa} />
          {tab === "nss" && (
            <>
              <Input label="Target NSS Organization" value={nssOrg} onChange={setNssOrg} />
              <Input label="NSS PIN / Number" value={nssPin} onChange={setNssPin} />
            </>
          )}
          <div>
            <label className="text-[11px] font-medium text-gray-500">Professional Summary</label>
            <textarea value={summary} onChange={(e) => setSummary(e.target.value)} rows={3} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs" />
          </div>
          {tab === "cv" && (
            <div>
              <label className="text-[11px] font-medium text-gray-500">Experience / Projects</label>
              <textarea value={experience} onChange={(e) => setExperience(e.target.value)} rows={4} className="mt-1 w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs" />
            </div>
          )}
          <Input label="Core Skills" value={skills} onChange={setSkills} />
        </div>

        {/* Live A4 Preview */}
        <div className="lg:col-span-7 bg-white text-gray-900 rounded-2xl border border-gray-200 shadow-sm p-8 space-y-4">
          {tab === "cv" ? (
            <>
              <div className="border-b border-gray-200 pb-3">
                <h2 className="text-2xl font-bold">{name}</h2>
                <p className="text-xs text-gray-500 mt-1">{contact}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">Summary</h3>
                <p className="text-xs leading-relaxed text-gray-700">{summary}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">Education</h3>
                <p className="text-xs font-semibold">{degree}</p>
                <p className="text-xs text-gray-600">{gpa}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">Experience &amp; Projects</h3>
                <p className="text-xs leading-relaxed whitespace-pre-wrap text-gray-700">{experience}</p>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700 mb-1">Skills</h3>
                <p className="text-xs text-gray-700">{skills}</p>
              </div>
            </>
          ) : (
            <div className="space-y-4 text-xs leading-relaxed">
              <div className="text-right text-gray-600">
                <div className="font-bold text-gray-900">{name}</div>
                <div>{contact}</div>
                <div>NSS PIN: {nssPin}</div>
              </div>
              <div>
                <div className="font-bold">The Director of Human Resources</div>
                <div>{nssOrg}</div>
                <div>Accra, Ghana</div>
              </div>
              <p>Dear Sir/Madam,</p>
              <p className="font-bold underline">APPLICATION FOR NATIONAL SERVICE (NSS) PLACEMENT</p>
              <p>
                I respectfully write to apply for my one-year Ghana National Service placement with{" "}
                <strong>{nssOrg}</strong>. I am a graduate of <strong>{degree}</strong> ({gpa}).
              </p>
              <p>{summary}</p>
              <p>
                My technical competencies include {skills}. I would welcome the opportunity to contribute to your department.
              </p>
              <p>
                Yours faithfully,
                <br />
                <strong>{name}</strong>
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Input({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <div>
      <label className="text-[11px] font-medium text-gray-500">{label}</label>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full px-3 py-1.5 rounded-xl border border-gray-200 dark:border-white/10 bg-transparent text-xs"
      />
    </div>
  );
}
