# AWS WAF Rule Debugger

A browser-based tool for parsing, visualizing, and testing AWS WAF rules from CloudFormation templates. Upload your WAF configuration, inspect rules, and test payloads against them — all client-side, no server required.

## Features

- Parse CloudFormation templates (YAML/JSON) containing WAF resources
- Visualize rules with hierarchical statement trees
- Test HTTP payloads against rules and see which ones match
- View text transformations applied to each field
- WCU (Web ACL Capacity Unit) calculation with detailed breakdown
- Best practice analysis with actionable recommendations
- SQLi and XSS detection simulation
- Session persistence via localStorage
- Drag-and-drop template upload

## Quick Start

```bash
git clone https://github.com/<your-username>/aws-waf-rule-debugger.git
cd aws-waf-rule-debugger
npm install
npm run dev
```

Open http://localhost:5173 in your browser.

## Usage

1. Upload or paste a CloudFormation template containing `AWS::WAFv2::RuleGroup` or `AWS::WAFv2::WebACL` resources
2. Browse the extracted rules in the sidebar
3. Build a test payload (method, URI, headers, query params, body)
4. Click Evaluate to see which rules match and why
5. Review the Best Practices panel for improvement suggestions

## Supported Statement Types

- ByteMatchStatement
- SizeConstraintStatement
- SqliMatchStatement
- XssMatchStatement
- AND / OR / NOT logical operators

## Standalone Use (No Server Required)

The production build outputs a single self-contained `dist/index.html` file with all JS and CSS inlined. You can open it directly from your filesystem:

```bash
npm run build
open dist/index.html
```

No web server needed — just double-click the file or share it with anyone. Your templates and payloads never leave the browser.

## Development

```bash
npm install             # Install dependencies
npm run dev             # Start dev server at http://localhost:5173
npm run build           # Production build (single HTML file)
npm run lint            # Lint code
npm run format          # Format with Prettier
npm test                # Run all tests
npm run test:coverage   # Run with coverage report
```

## Example Template

See [`examples/example.yml`](examples/example.yml) for a sample WAF CloudFormation template you can use to try the tool.

## Known Limitations

- GeoMatchStatement, IPSetReferenceStatement, and RegexPatternSetReferenceStatement are not yet supported
- Rate-based rule evaluation is display-only (no actual rate tracking)
- Managed Rule Group evaluation shows metadata but cannot simulate AWS-managed logic
- Label matching is not yet implemented

## Tech Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS
- Jest for testing

## Contributing

See [CONTRIBUTING.md](.github/CONTRIBUTING.md) for guidelines.

## License

[MIT](LICENSE)
