# Testing Strategy
 
## 1. Quality Assurance Layers
This project enforces quality across 3 key tiers:
1. **Static Type & Syntax Validation**: TypeScript Compiler (`tsc --noEmit`), Rust Compiler (`cargo check`), and Clippy Linter (`cargo clippy`).
2. **Automated Unit Tests**:
   - **TypeScript**: Pure calculation functions (percentages, token estimation, currency conversion, alert levels) (11 tests).
   - **Rust (`crates/gemini_engine`)**: Rolling window calculation, OLS linear regression, streaming CSV export, WASM interface (17 tests).
3. **Comprehensive Bundle Verification**: Full production build testing with Vite & esbuild (`npm run build`).

---

## 2. Test Execution Commands

```bash
# 1. Run all unit tests (TypeScript + Rust)
npm test

# 2. TypeScript lint & type check
npm run lint

# 3. Run Rust unit tests & doc-tests individually
cargo test

# 4. Check Rust format and run Clippy
cargo fmt --check
cargo clippy --all-targets -- -D warnings
```
