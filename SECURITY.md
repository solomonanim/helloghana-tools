# Security Policy

## Reporting a Vulnerability

We take the security of **Hello Ghana Tools** seriously. If you discover a security vulnerability, exposed credential, or privacy issue, please **do not** open a public GitHub issue.

Instead, please report it privately to the repository maintainer (`@solomonanim`) via GitHub Private Vulnerability Reporting (Security Advisories) or direct contact.

When reporting, please include:
- A clear description of the vulnerability and its potential impact.
- Steps to reproduce or a proof-of-concept.
- Affected files, routes, or components.

## Contributor Security Rules

- **Never commit secrets**: Do not commit `.env`, `.env.local`, Firebase service account JSON files, API keys (such as `GEMINI_API_KEY`), private keys, or user data.
- **Validate inputs**: All API routes (`src/app/api/*`) and client tools must safely handle untrusted user input and avoid XSS, injection, or unsafe file handling.
- **Dependency hygiene**: Avoid adding unmaintained or unnecessary third-party dependencies.
