# Changelog

All notable changes to this project will be documented in this file.

## [1.4.0] - 2026-08-18
### Added
- **Full Rust WebAssembly Engine Integration**: High-performance quota calculation, OLS linear regression forecast, and zero-allocation streaming CSV export via `crates/gemini_engine`.
- **Cargo Workspace Architecture**: Full support for root-level `cargo check`, `cargo test`, and `cargo clippy`.
- **Unified Test Runner (`npm test`)**: 28 automated tests (11 TypeScript unit tests + 14 Rust unit tests + 3 Doc-tests).
- **GitHub Actions CI/Release Workflows**: Node 22 + Rust Stable automated quality checks and GitHub Releases zip asset distribution.
- **Comprehensive TSDoc & RustDoc**: Complete type definitions and inline doc-tests across all modules.

### Changed
- **Pre-Commit Quality Gate**: Established mandatory 5-step automated validation flow.
- **Documentation Overhaul**: Full CommonMark/GFM compliance, Mermaid diagrams, and vertically aligned tables across English & Japanese docs.

## [1.2.0] - 2026-08-13
### Added
- **Theme Mode Switcher**: Support for Dark Mode, Light Mode, and System OS sync.
- **Documentation**: 14 comprehensive technical and operational documents created in both `docs/ja/` and `docs/en/`.
- **TypeDoc/RustDoc Comments**: Exhaustive JSDoc/TypeDoc annotations across TypeScript source code.

### Changed
- **Layout Optimization**: Enforced a fixed 3-column grid (`grid-cols-3`) for dashboard quota cards.
- **Light Mode Contrast**: Fixed washed-out contrast issues with clear borders and deep text colors.
- **Low-Resource Defaults**: Updated default refresh cycle to 5 seconds and eliminated window transparency slider.

## [1.1.0] - 2026-08-12
### Added
- **5 Quota Category Cards**: Integrated WebChat, Agent, Claude, Claude Agent, and API limits.
- **Token Estimation Tooltips**: Added automatic token conversion tooltips on hover.

## [1.0.0] - 2026-08-01
### Initial Release
- Initial prototype built with React 18, Vite, and Tailwind CSS.
