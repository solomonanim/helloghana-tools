# Hello Ghana Tools

**Hello Ghana Tools** (`Toolx — HelloGhana`) is an all-in-one productivity, studio, and campus web suite built with Next.js, React, TypeScript, Tailwind CSS, and Firebase.

## Features

- **Office Suite**: Word Editor (DOCX/TipTap), Slides Maker (PPTX), Spreadsheet Studio (XLSX/HyperFormula), Forms Studio, PDF Editor Studio, Invoice Maker.
- **PDF & Files**: PDF Toolkit, File Archive (ZIP), Media Trimmer.
- **Design & Media**: Graphics Studio, Graphix Studio, Image Processor, Document Scanner (OCR via Tesseract.js), Poster Studio, QR Code Studio, Videos Studio.
- **Writing & Academic**: Plagiarism Checker, Citation & Paraphraser.
- **Study & Teaching**: Flashcards & Quiz, Scientific Calculator, AI Script Marker, Exam Scheduler.
- **Campus & Career**: GPA Calculator, Timetable & Pomodoro, CV Builder, Lesson Notes.

## Tech Stack

- **Framework**: Next.js 15 (App Router), React 19, TypeScript
- **Styling**: Tailwind CSS 4, Lucide Icons
- **Auth & Persistence**: Firebase Authentication & Cloud Firestore, IndexedDB (`idb`)
- **Document & Media Processing**: TipTap, `pdf-lib`, `pdfjs-dist`, `docx`, `mammoth`, `pptxgenjs`, `xlsx`, `hyperformula`, `tesseract.js`, `jszip`, `qrcode`

## Prerequisites

- **Node.js** 20+ and **npm**
- A **Firebase** project (for Authentication and Firestore features)
- Optional: A **Gemini API key** (`GEMINI_API_KEY`) for `/api/mark-scripts`

## Installation & Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/solomonanim/helloghana-tools.git
   cd helloghana-tools
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env.local
   ```
   Update `.env.local` with your Firebase Web App credentials (and optional `GEMINI_API_KEY`).
   > **Security note:** Never commit `.env.local` or any service account credentials. `.env*` (except `.env.example`) is ignored by `.gitignore`.

4. **Run the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

## Available Scripts

- `npm run dev` — Start the Next.js development server
- `npm run build` — Build the production bundle
- `npm run start` — Start the production server
- `npm run lint` — Run ESLint checks
- `npx tsc --noEmit` — Run TypeScript type checking

## Contributing

Contributions are welcome! All external contributions must go through a **fork and Pull Request** workflow and require automated CI checks plus maintainer review before merging into `main`.

Please read [CONTRIBUTING.md](CONTRIBUTING.md), [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md), and [SECURITY.md](SECURITY.md) before submitting a pull request.

## License

This project is licensed under the [MIT License](LICENSE).

> Note: The standalone companion directory `poster/` is governed by its own license in [poster/LICENSE.md](poster/LICENSE.md).
