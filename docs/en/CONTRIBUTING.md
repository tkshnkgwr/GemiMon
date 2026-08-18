# Contributing Guidelines

Thank you for contributing to this project.

## Development Principles
1. **Low-Resource First**: Prioritize minimal CPU and memory usage.
2. **Rust / Tauri Ready**: Keep state management strictly decoupled from UI presentation.
3. **No Destructive Changes**:
   - Annotate code edits with `// UPDATE [Date]: [Reason]`.
   - Do not alter working baseline features, typography, or fixed coordinates without explicit requirement.

## Pull Request Process
1. Create a feature branch (`feature/xxx` or `fix/yyy`).
2. Add JSDoc/TypeDoc annotations for code changes.
3. Verify that all test and compile checks pass cleanly.
4. Document the "Why" behind changes in your PR description.
