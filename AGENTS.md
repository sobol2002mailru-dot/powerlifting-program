# ЖЕЛЕЗО

- `src/routes/index.tsx` renders the Russian-language program catalog, 1RM form, and weekly plan. `src/routes/__root.tsx` owns document and social metadata.
- `src/lib/programs.ts` owns static training cycles and pure calculation functions. Each exercise uses the matching lift's 1RM; percentages and rounding are independent of React. Keep input notation, displayed units and calculation tests in agreement.
- `src/styles.css` contains global styling and responsive layouts. `src/components/Icon.tsx` is the shared SVG icon set; hero assets live in `public/img/`.
- State is scoped to the current page lifecycle. Do not introduce persistence, authentication or server APIs unless required by a feature.
- Use TypeScript with explicit domain types, React function components, and localized Russian user-facing copy. Keep displayed weights in kilograms.
- TanStack Start generates the route tree; do not hand-edit it. Use Node.js 24 and pnpm. `pnpm dev` starts the app and `pnpm test` runs calculation tests.
