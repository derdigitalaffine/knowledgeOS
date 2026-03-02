# Changelog

All notable changes to this project are documented in this file.

The format is inspired by Keep a Changelog and follows semantic versioning style tags.

## [0.1.0] - 2026-03-02

### Added

- Initial KnowledgeOS architecture with:
  - Express orchestrator API
  - BullMQ worker pipeline
  - MongoDB + Redis data stack
  - Next.js frontend
- Skill framework with registry and base skill contract
- Implemented ingest and processing path for:
  - `file` skill
  - `rss` skill
- Entity, provider, routing, monitor and ingest API routes
- Prompt engine, model router and extraction flow
- Baseline documentation suite:
  - architecture
  - API
  - data model
  - operations
  - frontend
  - GitHub branch protection guide
- CI workflow for frontend and orchestrator builds
- Repository automation script for creating a public GitHub repo and protecting `main`

### Changed

- `docker-compose.yml` now fails fast when critical env vars are missing:
  - `MONGO_PASSWORD`
  - `ENCRYPTION_KEY`
- Redis memory policy changed to `noeviction` for BullMQ compatibility

### Security

- Provider keys encrypted with AES-256-GCM
- Added `SECURITY.md` policy and hardening roadmap

[0.1.0]: https://github.com/derdigitalaffine/knowledgeOS/releases/tag/v0.1.0
