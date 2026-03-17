# Contributing to AWS WAF Rule Debugger

Thanks for your interest in contributing! This guide will help you get started.

## Getting Started

1. Fork the repository
2. Clone your fork locally
3. Install dependencies: `npm install`
4. Create a feature branch: `git checkout -b feat/my-feature`
5. Make your changes
6. Run tests: `npm test`
7. Run linting: `npm run lint`
8. Commit your changes using [conventional commits](https://www.conventionalcommits.org/)
9. Push to your fork and open a Pull Request

## Development

```bash
npm install       # Install dependencies
npm run dev       # Start dev server
npm test          # Run tests
npm run lint      # Lint code
npm run format    # Format code with Prettier
npm run build     # Production build (single standalone HTML file)
```

## Commit Messages

Use conventional commit format:

```
feat(parser): add support for RegexPatternSet
fix(evaluator): handle empty body in ByteMatch
docs: update README with new examples
test: add integration tests for AND statements
```

## Pull Request Guidelines

- Keep PRs focused on a single change
- Include tests for new functionality
- Ensure all existing tests pass
- Update documentation if needed
- Reference any related issues

## Reporting Bugs

Open an issue with:
- Steps to reproduce
- Expected vs actual behavior
- Browser and OS information
- Sample CloudFormation template (sanitized of any sensitive data)

## Feature Requests

Open an issue describing:
- The use case
- Proposed solution
- Any alternatives considered

## Code Style

- TypeScript strict mode
- Prettier for formatting
- ESLint for linting
- Run `npm run format` and `npm run lint` before committing

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
