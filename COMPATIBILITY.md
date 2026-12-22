# A2A Version Compatibility Guide

## Overview

The rules lint the Agent Card of every published A2A version. The card changed shape between version lines, so each rule reads every shape instead of asking which version the card declares (`protocolVersion` only exists from 0.2.5, and v1.0 moves it into `supportedInterfaces`).

| Line | Releases | Test folder | Specification source |
|------|----------|-------------|----------------------|
| v0.1 | 0.1.0 | `test/v0.1` | `specification/json/a2a.json` |
| v0.2 | 0.2.0, 0.2.1, 0.2.2, 0.2.3, 0.2.4, 0.2.5, 0.2.6 | `test/v0.2` | `specification/json/a2a.json` |
| v0.3 | 0.3.0 | `test/v0.3` | `specification/json/a2a.json` |
| v1.0 | 1.0.0, 1.0.1, 1.1.0-rc | `test/v1.0` | `specification/a2a.proto` (ProtoJSON) |

Sources: the tags of [a2aproject/A2A](https://github.com/a2aproject/A2A). 1.0.0 and 1.0.1 define the same Agent Card; 1.1.0-rc only adds `capabilities.userArtifacts`.

---

## What changed in the Agent Card

| Field | v0.1 | v0.2 | v0.3 | v1.0 |
|-------|------|------|------|------|
| Endpoint | `url` | `url`; `preferredTransport`, `additionalInterfaces` from 0.2.4 | `url`, `preferredTransport`, `additionalInterfaces` | `supportedInterfaces[].url` |
| Protocol version | - | `protocolVersion` from 0.2.5 | `protocolVersion` | `supportedInterfaces[].protocolVersion` |
| Authentication | `authentication.schemes` (strings) | `securitySchemes` (OpenAPI-like `type`), `security` | same, plus `mutualTLS` | `securitySchemes` with one wrapper (`httpAuthSecurityScheme`...), `securityRequirements` |
| Capabilities | `streaming`, `pushNotifications`, `stateTransitionHistory` | plus `extensions` from 0.2.2 | same | `streaming`, `pushNotifications`, `extensions`, `extendedAgentCard` (`userArtifacts` in 1.1.0-rc) |
| Required card fields | `name`, `url`, `version`, `capabilities`, `skills` | plus `description`, `defaultInputModes`, `defaultOutputModes` | plus `protocolVersion` | `name`, `description`, `supportedInterfaces`, `version`, `capabilities`, `defaultInputModes`, `defaultOutputModes`, `skills` |
| Required skill fields | `id`, `name` | `id`, `name`, `description`, `tags` | same | same |
| Skill security | - | - | `security` | `securityRequirements` |
| Other | - | `supportsAuthenticatedExtendedCard` from 0.2.1, `iconUrl` from 0.2.2 | `signatures` | `signatures`, `iconUrl` |

---

## How the rules read each version

| Rule | v0.1 | v0.2 / v0.3 | v1.0 |
|------|------|-------------|------|
| A2R007 | `version` | `version` (not `protocolVersion`) | `version` (not `supportedInterfaces[].protocolVersion`) |
| A2R008 | `capabilities` | `capabilities` | `capabilities` (camelCase names only) |
| A2R009, A2R010 | root fields | root fields | root fields |
| A2R011, A2R012, A2R013 | `skills[*].name` / `description` | same | same |
| A2R014 | `url` | `url` (`additionalInterfaces` does not count) | `supportedInterfaces[].url` |
| A2R015 | v0.1 fields, `authentication` included | v0.2/v0.3 fields, skill `security` | v1.0 fields, skill `securityRequirements`, `userArtifacts` (1.1.0-rc) |
| A2R016 | card and skill modes | same | same |
| A2R017 | `capabilities` | `capabilities` | `capabilities`, also the proto names (`push_notifications`) |
| A2R018 | `authentication` counts as the authentication section | `securitySchemes` counts as `authentication`, `url` as `supportedInterfaces` | `securitySchemes` counts as `authentication`, `securityRequirements` as `security`, `supportedInterfaces` as `url` |
| A2R019 | `authentication.schemes` | `securitySchemes.*.type` and `scheme` | `securitySchemes.*.<wrapper>` and `scheme` |
| A2R020 | the strings of `authentication.schemes` | type, HTTP `scheme` and `bearerFormat` | wrapper type, `scheme` and `bearerFormat` |
| A2R021, A2R023, A2R024 | `skills[*]` | `skills[*]` | `skills[*]` |
| A2R022 | `name` | `name` | `name` |

A card that mixes shapes (for example a v1.0 card with an OpenAPI-like `type`) is read with every shape it contains.

---

## Known limitations

- The rules do not check that a field exists in the version the card declares: a v0.2 card with `mutualTLS` or a v0.1 card with `securitySchemes` is read as written.
- `security` and `securityRequirements` are not checked against the declared schemes.
- `$ref` is not part of A2A and is never resolved.
