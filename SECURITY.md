# Security Policy

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| 1.x.x   | ✅ Yes             |
| < 1.0   | ❌ No              |

Only the latest stable release receives security patches.

---

## Reporting a Vulnerability

**Please do NOT open a public issue for security vulnerabilities.**

### How to Report

1. **Email**: security@briefready.app (preferred)
2. **GitHub Security Advisories**: [Create a private advisory](https://github.com/briefready/briefready2/security/advisories/new)
3. **Encrypted**: Use our [PGP key](https://briefready.app/.well-known/pgp-key.asc) for sensitive details

### What to Include

- Description of the vulnerability
- Steps to reproduce (minimal PoC)
- Impact assessment (what an attacker can achieve)
- Affected versions/components
- Any suggested fixes

### Response Timeline

| Severity | Acknowledgment | Initial Assessment | Fix Target |
| -------- | -------------- | ------------------ | ---------- |
| Critical | 24 hours       | 72 hours           | 7 days     |
| High     | 48 hours       | 1 week             | 14 days    |
| Medium   | 72 hours       | 2 weeks            | 30 days    |
| Low      | 1 week         | 30 days            | Next release |

We will:
1. Acknowledge receipt within the timeline above
2. Validate and reproduce the issue
3. Develop and test a fix
4. Coordinate disclosure timeline with you
5. Credit you in the advisory (if desired)

---

## Security Architecture

### Defense in Depth

| Layer | Controls |
| ----- | -------- |
| **Network** | Cloudflare WAF, DDoS protection, TLS 1.3 only |
| **Application** | CSP, HSTS, COOP, CORP, Permissions-Policy, X-Frame-Options |
| **Authentication** | Base44 platform auth, JWT validation, MFA support |
| **Authorization** | RLS policies on all entities, role-based access (admin/user) |
| **Input Validation** | Zod schemas on all server functions, prompt injection sanitization |
| **Rate Limiting** | Per-user, per-endpoint (10-30 req/min) |
| **Audit Logging** | Structured JSON logs for all sensitive operations |
| **Data Protection** | AES-GCM encryption at rest, TLS in transit, secrets in Base44 vault |
| **Client-Side** | Anti-tampering, integrity monitoring, anti-reverse engineering |

### Key Security Controls

- **No secrets in code**: All API keys in Base44 secrets vault
- **Server-side validation**: Every server function uses `requireUser` middleware
- **Prompt injection protection**: 30+ patterns detected and neutralized
- **Encrypted localStorage**: AES-GCM + SHA-256 integrity for offline data
- **Security headers**: Applied at Cloudflare edge + meta tag fallback
- **Admin panel**: Hashed password gate, attempt limiting, lockout, audit trail

---

## Threat Model

### Primary Assets

1. **Client brief data** (project requirements, risk assessments, deliverables)
2. **User accounts** (email, role, authentication tokens)
3. **AI credit balance** (OpenAI/Gemini API usage)
4. **Application integrity** (code, dependencies, deployment)

### Threat Actors

| Actor | Motivation | Capability |
| ----- | ---------- | ---------- |
| Automated scanners | Credential harvesting, vulnerability discovery | High volume, low sophistication |
| Bug bounty hunters | Bounty rewards | Medium-high sophistication |
| Targeted attackers | Data theft, service disruption | High sophistication |
| Insider threats | Data exfiltration, sabotage | Legitimate access |

### Mitigated Attack Vectors

| Vector | Mitigation |
| ------ | ---------- |
| SQL/NoSQL injection | Parameterized queries, Zod validation, no raw queries |
| XSS | CSP, input sanitization, React auto-escaping |
| CSRF | SameSite cookies, double-submit pattern ready |
| SSRF | No user-controlled fetch URLs, Base44 gateway egress control |
| Prompt injection | Sanitization layer, audit logging, rate limiting |
| IDOR | Base44 RLS enforces ownership on all entities |
| Auth bypass | Platform JWT validation on every request |
| Rate abuse | Per-user limits on all AI endpoints |
| Data exfiltration | Encrypted storage, audit logs, CSP connect-src restriction |
| Supply chain | npm audit, CodeQL, Semgrep, Dependabot, license scanning |

---

## Secure Development Practices

### Code Review Requirements

- All PRs require review by at least 1 maintainer
- Security-relevant changes require 2 approvals
- `SECURITY.md` must be updated for architecture changes

### Dependency Management

- `npm audit --audit-level=high` on every PR
- Dependabot auto-updates for security patches
- Major version updates require manual review
- Prohibited licenses: GPL, AGPL, LGPL, MPL, CC-BY-SA, CC-BY-NC

### Testing

- SAST: CodeQL + Semgrep on every PR
- Secret scanning: TruffleHog + GitLeaks on every push
- Build verification: Lint + build must pass
- Security headers verification: Automated checks

### Deployment

- Only `main` branch deploys to production
- Build artifacts verified before deploy
- Rollback capability within 5 minutes
- Post-deploy smoke tests

---

## Incident Response

### Phases

1. **Detection**: Audit logs, monitoring alerts, user reports
2. **Analysis**: Scope, impact, root cause
3. **Containment**: Revoke tokens, disable endpoints, WAF rules
4. **Eradication**: Patch vulnerability, rotate secrets
5. **Recovery**: Verify fix, restore service, monitor
6. **Post-Incident**: Blameless postmortem, update runbooks

### Communication

- Internal: Security team → Engineering → Leadership
- External: Affected users within 72h (GDPR), public advisory after fix
- Regulatory: As required by jurisdiction

---

## Compliance

- **GDPR**: Data minimization, right to deletion, DPA with subprocessors
- **SOC 2 Type II**: Annual audit (Base44 platform)
- **OWASP ASVS Level 2**: Target compliance

---

## Acknowledgments

We thank the following researchers for responsible disclosure:

<!-- Add names here as reports are received -->
- *None yet — be the first!*

---

## Contact

- **Security Email**: security@briefready.app
- **PGP Key**: https://briefready.app/.well-known/pgp-key.asc
- **Security Advisories**: https://github.com/briefready/briefready2/security/advisories

*Last updated: 2026-12-12*
*Version: 1.0*