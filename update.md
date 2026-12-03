# Update Log

All changes since the last commit. Maintained in reverse chronological order.

## 2026-12-03 — Session: wrap useSearchParams in Suspense + radar + README

### fix: wrap useSearchParams in Suspense boundary for static prerendering
- `src/app/forgot-password/page.tsx` — Added `import { Suspense } from 'react'` and wrapped return JSX in `<Suspense fallback={<div className="min-h-screen bg-[#05070B]"}>}`
- `src/app/reset-password/page.tsx` — Same Suspense wrapper addition
- `src/app/verify-email/page.tsx` — Same Suspense wrapper addition
- `src/app/lockout/page.tsx` — Same Suspense wrapper addition (also refactored conditional rendering into `content` const for valid JSX)
- **Verification:** `tsc --noEmit` passes with 0 errors ✅

### feat: increase radar visibility + update README banner to SVG
- `src/app/globals.css` — Increased `.bg-radar` conic-gradient opacity from `rgba(76, 135, 255, 0.11/0.05/0.015)` → `rgba(76, 135, 255, 0.25/0.12/0.03)` for better visibility against obsidian background
- `README.md` — Changed banner source from `banner.png` → `banner.svg` (resolution-independent, matches design system vector assets)

### git operations
- `git add --all && git commit -m "feat: increase radar visibility + update README banner to SVG"`
- `git push origin main` — successful, 2 new commits on `main`

---

## Previous commits (for context)

| Commit | SHA | Message |
|--------|-----|---------|
| `dc28d3c` | `dc28d3c` | feat: increase radar visibility + update README banner to SVG |
| `52e0e3e` | `52e0e3e` | fix: wrap useSearchParams in Suspense boundary for static prerendering |
| `55efb57` | `55efb57` | fix: resolve TypeScript errors - twoFactor plugin type mismatch, authClient methods, verifyPassword |
| `2d0b299` | `2d0b299` | feat(branding): apply Double-Rail Z logo + banner; clean up root repo |
| `6c0f3a3` | `6c0f3a3` | feat(branding): apply Double-Rail Z logo + banner; clean up root repo |