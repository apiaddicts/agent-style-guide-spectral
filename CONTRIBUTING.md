# Contributing to agent-style-guide-spectral

Thank you for your interest in contributing! This document provides guidelines for contributing to this project.

## How to Contribute

1. Fork the repository.
2. Create a feature branch from `develop`.
3. Add your changes with appropriate tests.
4. Ensure all tests pass: `npm test`.
5. Submit a pull request to the `develop` branch.

## Adding a New Rule

1. Add the rule definition in `a2a-spectral.yaml` with its `a2a:A2R{number}` id and an `A2R{number}: ` message prefix.
2. If the rule needs custom logic, create a function in `functions/a2a-{name}.js`. Keep each function self-contained (no `require` of other files): GateBull serves every function file on its own.
3. Create the test helper in `test/helpers/rules/a2r{number}-{name}.js`.
4. For each A2A version line (`v0.1`, `v0.2`, `v0.3`, `v1.0`), create the fixtures in `test/{version}/{category}/A2R{number}/` (`ok-*` and `fail-*`) and the test file `test/{version}/{category}/a2r{number}-{name}.test.js`.
5. Update `examples/valid.json` and `examples/invalid.json` so the rule has a passing and a failing case.
6. Add `documentationUrl` pointing to `docs/resources/A2R{number}.md`, document the rule there and add it to the README tables and the CHANGELOG.

## Code Style

- Use JSDoc comments for all custom functions.
- Follow the existing function signature pattern: `(given, options, context) => []`.
- Return an empty array for passing validations.
- Read every A2A version shape: `authentication` (v0.1), OpenAPI-like `securitySchemes` (v0.2, v0.3) and ProtoJSON (v1.0).

## Contributor License Agreement (CLA)

By contributing to this project, you agree to the Contributor License Agreement.
