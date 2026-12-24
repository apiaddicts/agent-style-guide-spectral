# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).


## [1.0.0-beta.1] - 2026-12-22

### Added

- A2R007 - AgentVersion: The Agent Card must declare a numeric version (X, X.X or X.X.X).
- A2R008 - CapabilitiesDeclared: The Agent Card must state whether it supports streaming and push notifications.
- A2R009 - CardMetadata: The Agent Card must declare its name, description and default input and output modes.
- A2R010 - SkillsDeclared: The Agent Card must declare at least one skill.
- A2R011 - SkillNamePattern: Skill names must match the configured pattern.
- A2R012 - SkillDescription: Every skill must have a description that differs from its name.
- A2R013 - ForbiddenSkillNames: Skill names must not match the forbidden pattern (default: placeholder words such as test or todo).
- A2R014 - EndpointUrl: The Agent Card must declare the URL where the agent can be reached.
- A2R015 - UnknownFields: The Agent Card must only use fields defined by the A2A specification.
- A2R016 - MimeModes: Input and output modes must be valid MIME types.
- A2R017 - RequiredCapabilities: The Agent Card must enable the required capabilities (default: streaming and push notifications).
- A2R018 - RequiredSections: The Agent Card must declare the required sections, none of them empty (default: capabilities, authentication, input and output modes and skills).
- A2R019 - AuthenticationSchemeDefined: The Agent Card must declare its authentication, and every scheme must be complete.
- A2R020 - AllowedAuthenticationSchemes: Authentication schemes must be among the allowed ones (default: Bearer).
- A2R021 - SkillIdFormat: Skill ids must follow the configured naming convention (default: kebab-case).
- A2R022 - AgentNamePattern: The Agent Card name must match the configured pattern.
- A2R023 - SkillTagsFormat: Skill tags must follow the configured naming convention (default: kebab-case).
- A2R024 - SkillExamplesRequired: Every skill must provide at least one usage example.
