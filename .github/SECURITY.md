# Security Policy

## Important Note

This tool is a client-side WAF rule debugger. It runs entirely in the browser and does not transmit any data to external servers. Your CloudFormation templates and test payloads never leave your machine.

## Reporting a Vulnerability

If you discover a security vulnerability, please report it responsibly:

1. **Do not** open a public issue
2. Email the maintainers or use GitHub's private vulnerability reporting feature
3. Include a description of the vulnerability and steps to reproduce

We will acknowledge receipt within 48 hours and provide a timeline for a fix.

## Scope

Since this is a client-side browser application, the primary security concerns are:

- XSS vulnerabilities in template parsing or display
- Dependency vulnerabilities in npm packages
- Sensitive data leakage through localStorage

## Best Practices for Users

- Do not paste production CloudFormation templates containing secrets or sensitive IP addresses into any publicly accessible deployment
- When sharing templates for bug reports, sanitize all sensitive values first
- Review the source code if you have concerns about data handling
