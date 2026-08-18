# Test Report
 
**Execution Date**: August 18, 2026  
**Environment**: Windows 11 / Node.js 22 / Rust 1.80+ / Chrome 128

---

## Test Results Summary

| Verification Area              | Validation Scope & Command                 | Passed / Result | Notes                                                        |
| :----------------------------- | :----------------------------------------- | :-------------: | :----------------------------------------------------------- |
| **1. TypeScript Types**        | `npm run lint` (`tsc --noEmit`)            | **PASS**        | 0 type errors, 0 syntax errors                               |
| **2. TypeScript Unit Tests**   | `npm run test:ts` (quotaCalculator)       | **11 / 11**     | Usage percentage, token estimation, currency conversion      |
| **3. Rust Unit Tests**         | `cargo test --lib`                         | **14 / 14**     | 5h/1w rolling window, OLS regression, CSV export, WASM core  |
| **4. Rust Doc Tests**          | `cargo test --doc`                         | **3 / 3**       | Inline doc-test code block verification                      |
| **5. Rust Code Formatting**    | `cargo fmt --check`                        | **PASS**        | 0 style inconsistencies                                      |
| **6. Clippy Static Analysis**  | `cargo clippy --all-targets -- -D warnings`| **PASS**        | 0 unused variables, 0 compiler warnings                      |
| **7. Production Bundle**       | `npm run build` (Vite + esbuild)           | **PASS**        | Generated SPA static bundle and `server.cjs`                 |

