# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [1.0.0-beta.1] - 2026-12-22

### Added

- A2R017 - RequiredCapabilities: The capabilities in `required-capabilities` must be enabled (default `streaming,pushNotifications`).
- A2R018 - RequiredSections: The sections in `required-sections` must be declared and not empty (default `capabilities,authentication,defaultInputModes,defaultOutputModes,skills`).
- A2R019 - AuthenticationSchemeDefined: The authentication must define a scheme.
- A2R020 - AllowedAuthenticationSchemes: Every authentication scheme must be in `allowed-schemes` (default `Bearer`).
- A2R021 - SkillIdFormat: Every skill id must follow `naming-convention` (default `kebab-case`).
- A2R022 - AgentNamePattern: The Agent Card name must match `pattern` (default `^[A-Za-z][A-Za-z0-9 _-]*$`).
- A2R023 - SkillTagsFormat: Every skill tag must follow `naming-convention` (default `kebab-case`).
- A2R024 - SkillExamplesRequired: Every skill must provide at least one example.
