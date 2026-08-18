# Footprints & Architecture Decision Records (ADR)

This document logs significant architectural decisions and progress footprints made during development.

## ADR 001: Optimization for Low-Resource Environments
- **Date**: 2026-08-01
- **Context**: Application must run continuously on low-spec Windows machines.
- **Decision**: Avoid heavy JS animation frameworks, implement configurable refresh cycles (default 5s), and use lightweight Web Audio API synthesis.

## ADR 002: Fixed 3-Column Dashboard Layout
- **Date**: 2026-08-13
- **Context**: Wide screens stretched quota cards into a single wide row, impairing scannability.
- **Decision**: Standardized on a 3-column grid (`grid-cols-1 md:grid-cols-2 lg:grid-cols-3`).

## ADR 003: High-Contrast Light Mode Redesign
- **Date**: 2026-08-13
- **Context**: Light mode suffered from low contrast and washed-out text.
- **Decision**: Applied an off-white canvas (`bg-slate-100`) with high-contrast text and crisp card borders (`border-slate-200`).
