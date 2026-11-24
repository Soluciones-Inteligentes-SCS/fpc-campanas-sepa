---
type: constitution
title: Campañas FPC & SEPA — Constitution
description: The non-negotiable principles every rsc-sdd phase obeys for Fundación Peruana de Cáncer (Campañas & SEPA).
tags: [sdd, constitution, fpc, sepa, mobile-sync]
timestamp: 2026-11-24T02:01:00Z
topic: sdd
version: v1.0.0
---

# Campañas FPC & SEPA — Constitution

> Version: v1.0.0 · Ratified: 2026-11-24 · Last amended: 2026-11-24
> The non-negotiable principles every rsc-sdd phase obeys. Stack mechanics and design tokens live in
> `design-system/fpc-campanas-sepa/MASTER.md` and `shared/mobile-dtos.ts`; this file ratifies the principles and links the detail.

## Known facts (from onboarding)

- Goal: Sistema web de gestion de campanas FPC, derivacion al Programa SEPA y API de sincronizacion con app movil Android (`pe.fpc.campanas`).
- Project kind: software · software scope: complex.
- How code changes land: branches closed with a pull request; the default branch is closed to direct work (`--workflow branches`).

## 1. Stack canon

1. Primary language and runtime: **TypeScript 5.x on Node.js 22**. Pinned across `backend/package.json` and `frontend/package.json`.
2. Fixed frameworks and persistence: **Next.js 14 App Router + React 18** (`frontend/`), **Express 4 REST API** (`backend/`), and **PostgreSQL 15+** (`database/schema.sql`) unified with the Android Room SQLite schema (`campanas.db` v1 in `pe.fpc.campanas`). Changing any of these is a MAJOR amendment.
3. Shared contract layer: **`shared/mobile-dtos.ts`** is the single source of truth for the 14 `kotlinx.serialization` DTOs extracted from `app-debug.apk` (`pe.fpc.campanas.core.data.remote`). Neither `backend/` nor `frontend/` may diverge from these field names or types.

## 2. Quality bar

4. Type checking is **strict** (`"strict": true` in both `backend/tsconfig.json` and `frontend/tsconfig.json`); `npm run build` in both packages must exit with code `0` and zero TypeScript errors before merge.
5. Every mobile sync endpoint (`/api/mobile/auth/login`, `/api/mobile/auth/verify-otp`, `/api/mobile/sync/pull`, `/api/mobile/workdays`, `/api/mobile/records`, `/api/mobile/records/:id/signature`, `/api/mobile/records/:id/audio`, `/api/mobile/records/:id/sepa-referral`) must be verified by automated contract smoke tests against `shared/mobile-dtos.ts`.

## 3. Conventions

6. Directory & module boundaries:
   - `database/schema.sql` — PostgreSQL DDL unifying web and mobile Room tables.
   - `shared/mobile-dtos.ts` — Shared TypeScript interfaces matching the Android `.apk`.
   - `backend/src/` — Express REST API separating `/api/mobile/*` (Android sync contract) and `/api/web/*` (portal management & SEPA referral).
   - `frontend/src/` — Next.js App Router UI consuming `/api/web/*` and `/api/mobile/*` simulator endpoints.
7. Mobile sync invariants:
   - Form codes remain strictly `'ADULT' | 'CHILD' | 'AWARENESS'`.
   - Insurance codes remain strictly `'SIS' | 'ESSALUD' | 'OTHER'`.
   - `SyncResponseDto` always returns `{ serverTime, campaigns, cancerTypes, surveys, consentTemplates, recordStatuses }` with Unix epoch milliseconds in `serverTime` and `updatedAt`.
8. Brand & UI conventions:
   - Official Fundación Peruana de Cáncer identity uses `logo-fundacion.png` (`frontend/public/logo-fundacion.png`), official crimson `#E1254B`, warm taupe `#AFA099`, and clinical teal/emerald accents defined in `design-system/fpc-campanas-sepa/MASTER.md`.
   - UI components follow `ui-ux-pro-max` guidelines: SVG icons instead of decorative emoji icons, `Atkinson Hyperlegible` + `Plus Jakarta Sans` typography, visible focus rings, and ≥4.5:1 text contrast.

## 4. Branching & shipping

9. Work happens on feature branches; merge via Pull Request (`--workflow branches`, enforced by `.rsc/.no-trunk-open`).
10. **Git authorship is the human's.** Commits and PRs are authored by the configured git user. No `Co-Authored-By` an AI, no "generated with" footer. Enforced at the `ship` phase.

## 5. Security & privacy floor

11. No secret or patient PHI credential is ever committed; environment secrets load from `.env` or `01-TOOLS/<provider>/.env` (gitignored).
12. Patient clinical records (`records`), informed consent PNG signatures (`signature_path`), and voice notes (`audio_path`) require authenticated session tokens and preserve audit timestamps (`created_at`, `synced_at`).

## 6. UX / accessibility floor

13. Minimum accessibility bar: **WCAG 2.2 AA** contrast (≥ 4.5:1), keyboard-navigable tabs/modals/drawers with visible `:focus-visible` ring, semantic table headers, `aria-live="polite"` status feedback, and `prefers-reduced-motion` support. Enforced via `design-system/fpc-campanas-sepa/MASTER.md`.

## 7. Performance budgets

14. `/api/mobile/sync/pull` delta payload responds in **p95 ≤ 250ms** on local/LAN evaluation; web tables and map views filter client-side without layout shift (`CLS < 0.1`).

## 8. Knowledge & decisions

15. Every significant architectural or contract decision is appended to `02-DOCS/wiki/harness/decisions.md` with date, options considered, and rationale. The constitution is the highest-order decision record.

## Definition of Done (the merge bar `verify` runs against)

A change ships only when ALL hold:

- [ ] `backend` and `frontend` pass `npm run build` with zero TypeScript errors (principle 4).
- [ ] Mobile sync endpoints preserve 100% compatibility with `shared/mobile-dtos.ts` and `pe.fpc.campanas` Room entities (principles 3, 5, 7).
- [ ] UI honors FPC brand identity (`logo-fundacion.png`, `#E1254B` / `#AFA099`), SVG icons, and `ui-ux-pro-max` accessibility checks (principles 8, 13).
- [ ] No secrets committed; patient signature/audio endpoints validate inputs (principles 11-12).
- [ ] Significant decisions logged in `02-DOCS/wiki/harness/decisions.md` (principle 15).

## Amendment log (append-only)

| Date | Version | Change | Why |
|------|---------|--------|-----|
| 2026-11-24 | draft | Draft generated by `rsc onboard`. | The SDD floor needs a constitution; ratification is the `constitution` phase's. |
| 2026-11-24 | v1.0.0 | Ratified initial constitution for Campañas FPC & SEPA + Android APK Sync + `ui-ux-pro-max` design system. | Establish non-negotiable mobile sync contracts and UI/UX quality bar. |
