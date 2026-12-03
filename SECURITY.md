# Security Policy

## Project Status

Wallet Insights is currently a portfolio and development project demonstrating React, TypeScript, FastAPI, Solidity, and Ethereum wallet integration.

The application has been tested locally using Hardhat and MetaMask. It is **not production-ready** and has not undergone a comprehensive security assessment.

Do not use the project's local development accounts or publicly known Hardhat private keys to manage real funds.

## Known Dependency Vulnerabilities

As of December 2026, the dashboard has the following outstanding findings from:

```bash
cd dashboard
npm audit --omit=dev
```

| Severity | Findings |
| -------- | -------: |
| High     |       30 |
| Moderate |        6 |
| Total    |       36 |

The findings are primarily associated with transitive dependencies of wagmi, viem, WalletConnect, and MetaMask SDK.

Affected dependency families identified in the audit include:

- **ws:** WebSocket-related memory disclosure and denial-of-service vulnerabilities.
- **decode-uri-component:** Denial-of-service vulnerabilities involving malformed encoded input.
- **zod:** Potential memory exhaustion during validation.
- **uuid:** Buffer bounds-checking vulnerability.

These findings are reported by npm's dependency audit. Their exploitability within the application's actual execution paths has not been individually established.

## Remediation Status

Compatible dependency updates have been applied where possible.

Some remaining findings involve transitive dependency constraints, and npm currently proposes potentially breaking changes for certain remediation paths.

Automated forced dependency upgrades have intentionally been avoided to preserve application compatibility.

**The remaining vulnerabilities are unresolved.**

The project must not be described as security-audited, vulnerability-free, or production-ready.

## Requirements Before Production Deployment

Before deploying Wallet Insights for real users:

1. Re-run dependency audits and evaluate current security advisories.
2. Upgrade or replace affected dependencies while preserving wallet connectivity.
3. Review all high-severity findings and establish whether their vulnerable code paths are reachable.
4. Perform security testing of the frontend, API, authentication and authorization boundaries, and smart contracts.
5. Review RPC endpoints, API keys, secrets management, input validation, rate limiting, and CORS configuration.
6. Test wallet connection, signing, contract interactions, and transaction confirmation after dependency upgrades.
7. Configure production monitoring, error reporting, and appropriate operational safeguards.

A successful build or passing automated tests does not establish that the application is free from security vulnerabilities.

## Reporting Security Issues

Please report suspected security issues privately to the repository maintainer rather than publishing exploit details in a public issue.

This policy and the recorded audit findings should be reviewed again before any public production deployment.
