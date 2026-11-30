<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Catalogue reads go through `catalogQueryOptions` (`src/lib/catalog-query.ts`): network first, IndexedDB copy as fallback. Why: every public screen must work offline.
- Pricing and section rules (offers, new arrivals, search) live in `src/lib/catalog.ts`, tested in `catalog.test.ts`. Why: one source for what the app charges and shows.
- Sections and books open as layers from root search params, not routes: `?panel=<id>` (`components/shop/SectionPanel`) and `?book=<id>` (`BookLayer`); the old section routes only redirect. Why: the home screen stays short and keeps its state underneath.
- Screens scroll inside `#stage-scroll` (`components/shop/Shell`), never the window. Why: the stage scales behind drawers and layers.
- Owner writes use the browser client under RLS (`components/admin/admin-data.ts`); `has_role` decides access. Why: no privileged server path to guard.
- Storage buckets are private (public buckets are blocked): covers are served by `/api/covers/$`, book files are never served publicly.
- The service worker is registered only in `src/lib/pwa-register.ts`, never in previews or dev.
- Persist hydrated public catalogue data and all public cover blobs to IndexedDB; private book files and authenticated HTML are not cached. Why: offline browsing must include unseen covers without exposing owner or paid content.
- Colours are tokens in `src/styles.css` drawn from the user's reference images; do not add new hues.
- Sign-in is email and password only, for the owner; non-owner accounts are sent to the library. Why: the user removed social sign-in.

- Owner desk filters and counts live in `src/lib/admin-desk.ts`, with URL state on the admin route; book and category management use separate components. Why: keep management screens focused and filter behaviour testable.
- Home-to-shelves scroll intent is handled by `useHomeScroll` on the stage, never window scroll. Why: user scrolling opens Categories without reopening layers on scroll restoration.
