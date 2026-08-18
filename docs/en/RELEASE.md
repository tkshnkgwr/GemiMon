# Release Process Guide

## 1. Versioning Scheme
Follows Semantic Versioning (`MAJOR.MINOR.PATCH`).
- **MAJOR**: Breaking structural changes (e.g., Tauri/Rust migration).
- **MINOR**: Backward-compatible feature additions and UI updates.
- **PATCH**: Bug fixes and minor maintenance.

## 2. Release Steps
1. Update `"version"` in `package.json`.
2. Document updates in `docs/ja/CHANGELOG.md` and `docs/en/CHANGELOG.md`.
3. Verify compilation clean pass via `npm run compile`.
4. Create release tag and artifacts.
