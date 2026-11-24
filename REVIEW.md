# REVIEW.md — Campañas FPC & Derivación SEPA

> Read first by `review` and human reviewers. Ratified with `02-DOCS/wiki/sdd/constitution.md` v1.0.0.

## What failure looks like here

1. **Breaking the Android `.apk` (`pe.fpc.campanas`) sync contract**: renaming or changing the type of any field in `SyncResponseDto`, `CampaignDto`, `CancerTypeDto`, `ExamDto`, `SurveyDto`, `QuestionDto`, `ConsentTemplateDto`, `CostCenterDto`, `RecordStatusDto`, `WorkdayDto`, or `RecordDto` (`shared/mobile-dtos.ts`).
2. **Invalid enum codes sent to mobile**: returning a `form` value outside `'ADULT' | 'CHILD' | 'AWARENESS'` or an `insurance` value outside `'SIS' | 'ESSALUD' | 'OTHER'`.
3. **Broken SEPA referral traceability**: allowing a beneficiary referral (`sepaReferral`) without recording `sepaSpecialty`, `sepaObservation`, or updating the corresponding `RecordStatusDto`.
4. **UI/UX regressions against `ui-ux-pro-max`**: removing the official FPC logo (`logo-fundacion.png`), using raw emoji characters instead of SVG icons in navigation/KPIs, removing `:focus-visible` outlines, or breaking responsive table scroll wrappers.

## Paths to skip in review

- `node_modules/`, `.next/`, `dist/`, `.rsc/`, `.agents/`, `.antigravity/rsc/`
- `app-debug.apk` (binary reference artifact)

## Nit cap

- Maximum **3 nits** per review pass; drop lower-priority stylistic nits so contract and clinical workflow bugs stay front and center.

## Always-human paths

- `database/schema.sql` (schema migrations affecting clinical records or informed consent storage)
- `shared/mobile-dtos.ts` (any change to mobile sync DTO signatures)

## Summary format

- Start every review summary with the exact count line: `<N> findings: <B> blockers, <M> majors, <K> nits`.
