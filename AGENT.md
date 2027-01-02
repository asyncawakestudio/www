# Instructions

1. Before you do anything, the docs are the source of truth:
   - `README.md` — what the site is, its routes and top-level pointers.
   - `AGENT.md` — these conventions.
   - `.claude/skills/` — the assessment workflows we hold the site to (SPARC).
     If anything in your logic differs from these files, stop and ask.
1. **Stack:** React + TypeScript + Vite, Material UI (MUI), `react-router`
   (hash routing), `vitest` + `jsdom` for tests. Built and deployed to GitHub
   Pages via `npm run build` / `npm run deploy`. No server — application state
   that needs sharing is encoded into the URL.
1. Update the relevant file based on the code changes in every pull request.
1. **Code comments (mandatory):** every module, component and exported function
   gets a JSDoc block explaining why it exists, with `@param`/`@returns` where
   it takes or returns values. Non-obvious logic gets a `/* */` comment above it
   explaining why it's needed; in Shell-related environments use `#`. Never use
   `//`. Comments explain *why*, not *what*, and stay to 1–3 lines. If you can't
   write a real reason for a piece of code, delete it.
1. **Checks (must pass before a PR merges):** `npm run lint`, `npm run build`
   and `npm run test`, plus `npm audit --omit=dev`. Keep the build green — type
   errors fail `npm run build` (`tsc`), not just runtime.
1. **Tests:** colocate `*.test.tsx` beside the component. Prefer `data-testid`
   and role/text queries over implementation details. Cover new logic
   (especially URL encode/decode and state round-trips).
1. If you encounter something which is not included in `AGENT.md` or
   `README.md`, stop and ask first. Once you have received approval, update the
   `AGENT.md` and `README.md` accordingly.
1. **Commit messages** follow [Semantic Versioning 2.0](https://semver.org/)
   conventions. Only use these prefixes:
   - `fix(scope): message` — a bug fix (patch version bump)
   - `feat(scope): message` — a new feature (minor version bump)
   - `chore(scope): message` — maintenance, refactoring, docs, CI, dependencies
     (no version bump)
1. **PR titles** follow the same prefix/scope convention as commits.
1. **Small diffs:** Keep every PR's diff as small as the change allows. Change
   only what the task needs; reuse existing code instead of moving, sharing or
   refactoring it; don't renumber, reformat or rename what you don't have to;
   and don't touch unrelated files, tests or fixtures. If a smaller diff costs
   something, such as a few duplicated lines, prefer the smaller diff.
