# APIAddicts A2A Style Guide - Spectral Ruleset

[![Node.js CI](https://github.com/apiaddicts/agent-style-guide-spectral/actions/workflows/node.js.yml/badge.svg)](https://github.com/apiaddicts/agent-style-guide-spectral/actions/workflows/node.js.yml) ![Coverage](./coverage/badges.svg)
[![License: Apache-2.0](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

Spectral rules for **A2A (Agent2Agent) Agent Cards** of every published version (v0.1, v0.2, v0.3 and v1.0), managed by GateBull and provided to the [APIAddicts](https://apiaddicts.org) community.

The rules lint the Agent Card JSON an agent publishes at `/.well-known/agent-card.json` (`/.well-known/agent.json` before v0.3), following the same conventions as [apiaddicts-style-guide-spectral](https://github.com/apiaddicts/apiaddicts-style-guide-spectral) (OpenAPI) and [spectral-rules-asyncapi](https://github.com/apiaddicts/spectral-rules-asyncapi) (AsyncAPI).

---

## Quick Start

### Prerequisites

- Node.js 20.17+ (LTS recommended)
- Spectral CLI: `npm install -g @stoplight/spectral-cli` (Spectral CLI 6.17 needs Node.js 22+)

### Installation

```bash
# Clone the repository
git clone https://github.com/apiaddicts/agent-style-guide-spectral.git
cd agent-style-guide-spectral
npm install
```

### Usage

#### Command Line

```bash
# Lint a local Agent Card
spectral lint -r a2a-spectral.yaml agent-card.json

# Lint using remote ruleset
spectral lint -r https://raw.githubusercontent.com/apiaddicts/agent-style-guide-spectral/main/a2a-spectral.yaml agent-card.json

# Try the bundled examples
spectral lint -r a2a-spectral.yaml examples/valid.json    # no problems
spectral lint -r a2a-spectral.yaml examples/invalid.json  # triggers every rule but A2R010
```

#### Spectral Config File

Create a `.spectral.yaml` in your project root:

```yaml
extends:
  - https://raw.githubusercontent.com/apiaddicts/agent-style-guide-spectral/main/a2a-spectral.yaml
```

Then run:

```bash
spectral lint agent-card.json
```

To turn off or change the severity of a rule, override it in the same file:

```yaml
extends:
  - https://raw.githubusercontent.com/apiaddicts/agent-style-guide-spectral/main/a2a-spectral.yaml
rules:
  a2a:A2R024: warn
  a2a:A2R022: off
```

#### VSCode Extension

1. Install the [Spectral VSCode extension](https://marketplace.visualstudio.com/items?itemName=stoplight.spectral).
2. Create a `.spectral.yaml` file as shown above.
3. Open any Agent Card JSON file for real-time linting.

---

## Rules Reference

Each rule is documented, with its parameters and noncompliant and compliant examples, in [`docs/resources`](docs/resources) (`docs/resources/A2RNNN.md`). Each rule has a code (`A2R007`...), its Spectral id is `a2a:<code>` and every message starts with the code. A2R001 to A2R006 were retired before this repository existed.

### Core Rules

| Rule | Severity | Description |
|------|----------|-------------|
| **A2R007** | `error` | The Agent Card must declare a numeric version (X, X.X or X.X.X). |
| **A2R008** | `error` | The Agent Card must state whether it supports streaming and push notifications. |
| **A2R009** | `error` | The Agent Card must declare its name, description and default input and output modes. |
| **A2R014** | `error` | The Agent Card must declare the URL where the agent can be reached. |
| **A2R015** | `warn` | The Agent Card must only use fields defined by the A2A specification. |
| **A2R017** | `error` | The Agent Card must enable the required capabilities (default: streaming and push notifications). |
| **A2R018** | `error` | The Agent Card must declare the required sections, none of them empty (default: capabilities, authentication, input and output modes and skills). |

### Security Rules

| Rule | Severity | Description |
|------|----------|-------------|
| **A2R019** | `error` | The Agent Card must declare its authentication, and every scheme must be complete. |
| **A2R020** | `error` | Authentication schemes must be among the allowed ones (default: Bearer). |

### Skills Rules

| Rule | Severity | Description |
|------|----------|-------------|
| **A2R010** | `error` | The Agent Card must declare at least one skill. |
| **A2R012** | `error` | Every skill must have a description that differs from its name. |
| **A2R024** | `error` | Every skill must provide at least one usage example. |

### Format Rules

| Rule | Severity | Description |
|------|----------|-------------|
| **A2R011** | `error` | Skill names must match the configured pattern. |
| **A2R013** | `error` | Skill names must not match the forbidden pattern (default: placeholder words such as test or todo). |
| **A2R016** | `warn` | Input and output modes must be valid MIME types. |
| **A2R021** | `error` | Skill ids must follow the configured naming convention (default: kebab-case). |
| **A2R022** | `error` | The Agent Card name must match the configured pattern. |
| **A2R023** | `error` | Skill tags must follow the configured naming convention (default: kebab-case). |

---

## A2A Version Support

Every rule reads the Agent Card of every published A2A version, without asking which version the card declares:

- **v0.1**: `url` endpoint and `authentication` with plain scheme names.
- **v0.2** (0.2.0 to 0.2.6) and **v0.3**: `url` endpoint and OpenAPI-like `securitySchemes`.
- **v1.0** (1.0.0, 1.0.1 and the 1.1.0 release candidate): ProtoJSON card with `supportedInterfaces`. A2R017 to A2R024 also read the original proto field names (`push_notifications`, `security_schemes`, `http_auth_security_scheme`), while A2R015 reports them because cards are published in camelCase.

Every rule reads the card as written (`resolved: false`): `$ref` is not part of the A2A specification and is not followed. See [COMPATIBILITY.md](COMPATIBILITY.md) for how each rule reads each version.

---

## Custom Functions

The ruleset includes 8 custom Spectral functions; A2R007 to A2R016 use Spectral's own functions (`defined`, `pattern`, `schema`, `falsy`):

| Function | Used by | Purpose |
|----------|---------|---------|
| `a2a-required-capabilities` | A2R017 | Checks that the configured capabilities are enabled |
| `a2a-required-sections` | A2R018 | Checks that the configured sections are declared and not empty |
| `a2a-authentication-scheme-defined` | A2R019 | Checks that the authentication defines a complete scheme |
| `a2a-authentication-schemes-allowed` | A2R020 | Validates authentication schemes against the allowed ones |
| `a2a-skill-id-format` | A2R021 | Checks the casing of skill ids |
| `a2a-agent-name-pattern` | A2R022 | Validates the Agent Card name against the configured pattern |
| `a2a-skill-tags-format` | A2R023 | Checks the casing of skill tags |
| `a2a-skill-examples-required` | A2R024 | Checks that every skill provides an example |

---

## Project Structure

```
agent-style-guide-spectral/
├── .github/workflows/       # CI/CD configuration
├── docs/resources/          # Full reference of each rule (A2RNNN.md)
├── examples/
│   ├── valid.json           # Passes every rule
│   └── invalid.json         # Breaks every rule but A2R010
├── functions/               # Custom Spectral rule functions (a2a-<name>.js)
├── test/
│   ├── helpers/
│   │   ├── utils.js         # Ruleset loader and shared helpers
│   │   ├── agent-card.js    # Agent Card builders for every version
│   │   ├── casing.js        # Casing fixtures shared by A2R021 and A2R023
│   │   ├── describe-rule.js # Shared test runner of A2R007 to A2R016
│   │   └── rules/           # One fixture module per rule (a2rNNN-<name>.js)
│   ├── v0.1/                # A2A v0.1 tests (core, security, skills, format)
│   ├── v0.2/                # A2A v0.2 tests
│   ├── v0.3/                # A2A v0.3 tests
│   └── v1.0/                # A2A v1.0 tests
├── a2a-spectral.yaml        # Main Spectral ruleset
├── COMPATIBILITY.md
├── CONTRIBUTING.md
├── package.json
└── README.md
```

---

## Running Tests

```bash
# Run all tests with coverage
npm test

# Run a specific test file
npx jest test/v1.0/format/a2r021-skill-id-format.test.js
```

---

## Mapping to GateBull Rules

GateBull registers every rule of this ruleset in its A2A style guides, where the severity of each rule can be changed per style guide:

| Rule | Spectral Rule | Former GateBull id | Type | Severity |
|------|---------------|--------------------|------|----------|
| A2R007 | `a2a:A2R007` | `a2a-header-version` | CODE_SMELL | MAJOR |
| A2R008 | `a2a:A2R008` | `a2a-capabilities` | CODE_SMELL | MAJOR |
| A2R009 | `a2a:A2R009` | `a2a-metadata` | CODE_SMELL | MAJOR |
| A2R010 | `a2a:A2R010` | `a2a-skills-exists` | CODE_SMELL | MAJOR |
| A2R011 | `a2a:A2R011` | `a2a-skills-name` | CODE_SMELL | MAJOR |
| A2R012 | `a2a:A2R012` | `a2a-skill-description` | CODE_SMELL | MAJOR |
| A2R013 | `a2a:A2R013` | `a2a-skills-name-pattern` | CODE_SMELL | MAJOR |
| A2R014 | `a2a:A2R014` | `a2a-endpoint-url` | CODE_SMELL | MAJOR |
| A2R015 | `a2a:A2R015` | `a2a-unknown-fields` | CODE_SMELL | MINOR |
| A2R016 | `a2a:A2R016` | `a2a-modes-mime-valid` | CODE_SMELL | MINOR |
| A2R017 | `a2a:A2R017` | - | CODE_SMELL | BLOCKER |
| A2R018 | `a2a:A2R018` | - | CODE_SMELL | BLOCKER |
| A2R019 | `a2a:A2R019` | - | VULNERABILITY | BLOCKER |
| A2R020 | `a2a:A2R020` | - | VULNERABILITY | BLOCKER |
| A2R021 | `a2a:A2R021` | - | CODE_SMELL | BLOCKER |
| A2R022 | `a2a:A2R022` | - | CODE_SMELL | BLOCKER |
| A2R023 | `a2a:A2R023` | - | CODE_SMELL | MAJOR |
| A2R024 | `a2a:A2R024` | - | CODE_SMELL | MAJOR |

---

## License

This project is licensed under the [Apache License 2.0](LICENSE).

---

## Contributors

Managed by GateBull for the [APIAddicts](https://apiaddicts.org) community.

Contributions are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.
