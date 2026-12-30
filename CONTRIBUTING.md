# Contributing to Hello Ghana Tools

Thank you for your interest in contributing to **Hello Ghana Tools**! We welcome bug fixes, new tools, performance improvements, accessibility enhancements, and documentation updates from the community.

To maintain high code quality and security, all contributions follow a strict fork-and-pull-request workflow. Direct pushes to `main` are disabled, and all pull requests require automated checks and maintainer approval before merging.

## Contribution Workflow

1. **Fork the repository** on GitHub.
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/<your-username>/helloghana-tools.git
   cd helloghana-tools
   ```
3. **Create a descriptive feature branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   # or: fix/short-bug-description
   ```
4. **Install dependencies and configure environment variables**:
   ```bash
   npm install
   cp .env.example .env.local
   ```
   Fill in your own Firebase project credentials in `.env.local` (never commit `.env.local`).
5. **Make your changes** following our coding standards below.
6. **Test and verify locally** before pushing:
   ```bash
   npx tsc --noEmit
   npm run build
   ```
7. **Commit and push** to your fork:
   ```bash
   git add .
   git commit -m "feat: add concise description of your change"
   git push origin feat/your-feature-name
   ```
8. **Open a Pull Request** against `solomonanim/helloghana-tools:main` and complete the PR template.

## Review & Merge Policy

- Every Pull Request must pass automated CI checks (`typecheck`, `build`).
- Every Pull Request requires review and approval from a repository maintainer (`@solomonanim`).
- Maintainers will test proposed changes in an isolated environment before approving and merging.
- Do not include unrelated changes, formatting churn, or unrequested dependency upgrades in your PR.

## Coding Standards

- **TypeScript & React**: Write strict, type-safe TypeScript. Avoid `any` where possible.
- **Next.js App Router**: Follow existing patterns in `src/app/` and `src/tools/`.
- **Security**: Never commit `.env*` files, Firebase service accounts, API keys, or secrets.
- **Existing Behavior**: Do not introduce breaking changes to existing tools, storage keys, or user workflows without prior discussion in an Issue.

## Reporting Bugs or Requesting Features

Please use the GitHub Issue templates when filing a bug report or feature request so we have the details needed to reproduce and prioritize it.
