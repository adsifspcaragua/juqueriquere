# Project instructions

## Stack and architecture

- This is a React 19 + TypeScript + Vite PWA. It uses `vite-plugin-pages` to generate routes from `src/pages`.
- Use file-system routing: pages are components in `src/pages`; dynamic segments use bracketed names such as `[id].tsx`.
- Supabase provides authentication, database access, and the `imagens` storage bucket.
- Dexie provides the local IndexedDB cache in `src/lib/dexie.ts`. Public/offline pages should prefer cached data, while administrative operations use Supabase directly.
- PWA and Workbox configuration is in `vite.config.ts`; service-worker registration happens in `src/main.tsx`.
- Keep UI text in Portuguese (pt-BR), matching the existing application.

## Commands

- Install dependencies: `npm install`
- Start development server: `npm run dev`
- Build and type-check: `npm run build`
- Run ESLint: `npm run lint`
- Preview production build: `npm run preview`
- There is currently no configured test runner or test script. Do not invent a test command; add or update focused tests only if a test framework is introduced by the task.

## Development conventions

- Preserve existing TypeScript and React patterns. Pages use default-exported components and commonly manage loading and data state with hooks.
- Put shared reusable React UI in `src/components`, hooks in `src/lib/hooks`, Supabase/Dexie integrations in `src/lib`, and route-local code in `src/pages`.
- Use the existing absolute-import conventions only where they already exist; nearby files may use relative imports.
- Follow existing formatting and naming. Keep user-facing labels, logs, database fields, and route names consistent with Portuguese or the current Supabase schema.
- Reuse existing components and styles before creating new ones. Shared page styles live in `src/components/styles` and `src/pages/_styles`.
- Preserve the application’s responsive and PWA behavior; changes must work in both normal browser and installed/standalone modes.

## Data access

- The shared Supabase client is `src/lib/supabase.ts`. Read required environment variables from `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; never add real credentials or secrets to source files.
- Use `src/lib/services/crud.ts` for generic Supabase table operations. Do not replace it with ad hoc table logic unless the operation requires specialized behavior.
- Keep Supabase response types explicit. Avoid `any` and unsafe type assertions; introduce or update interfaces alongside the code that uses them.
- Dexie models and tables are defined in `src/lib/dexie.ts`. Keep remote records and cached models compatible, and bump the Dexie database version only when the local schema itself changes.
- Preserve offline-first behavior:
  - Read public data from Dexie when available.
  - Sync from Supabase only when `navigator.onLine` is true.
  - Catch and log synchronization failures without breaking the rest of the UI.
  - Do not assume network access or remote images are available.
- Use `src/lib/services/sync.ts` for trail, point, and image synchronization. Use `src/lib/services/storage.ts` or `src/lib/services/images.ts` for Supabase Storage operations; do not duplicate upload/delete URL logic.
- When an entity relationship requires multiple database/storage writes, preserve cleanup and error handling for partially completed operations.

## Authentication and administration

- Authentication helpers are in `src/lib/auth.ts`; the authenticated Supabase session and the `usuarios` profile are separate concerns.
- Protect administrative routes with `src/components/Protected.tsx` or existing route wrappers.
- Do not expose privileged operations as normal public UI behavior. Preserve role checks (`MASTER`/`ADMIN`) and existing auth constraints.
- Handle missing sessions, loading states, and authorization failures without rendering sensitive administrative data.

## Implementation and validation

- Make the smallest complete change that preserves existing behavior. Do not refactor unrelated code or change broad architecture in a bug-fix task.
- For UI changes, update the relevant component and page styles only; keep route structure and navigation stable unless requested.
- For data changes, update the TypeScript interfaces, affected CRUD/sync/storage code, and every directly affected page.
- When changing file-system routes or PWA configuration, verify navigation, direct-route fallback, and production build behavior.
- Run `npm run lint` and `npm run build` for code changes. Inspect build output and report any failures clearly; do not describe a change as verified if validation was not run.
