<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Gift content lives as one JSON row (`gifts`, id "main") read/written only via server functions in `src/lib/gift.functions.ts` using the admin client; writes require a creator password hash. Why: no accounts needed, recipient reads on any device.
- All recipient text/settings come from `GiftConfig` (`src/lib/gift-config.ts`); add new copy there and expose it in the `/edit` SECTIONS list. Why: every recipient-facing message must be editable.
- Recipient stages live in `src/components/gift/` (Experience.tsx = flow + core stages, Extras.tsx = quiz/balloons/wheel, CatchGame.tsx, MiniGames.tsx = whack/memory/stacker sharing one game shell, fx.tsx = sound/typing/Movable); stage order is `STAGE_ORDER` in gift-config with a "Level X/Y" badge computed from visible stages, so titles carry no numbers, each optional stage gated by a `show*` flag. Why: one place to add or reorder stages.
- Editor drag positions are stored in `GiftConfig.layout[id]` as offsets in container-width units (cqw) and applied by `<Movable>`; new draggable objects must be listed in `MOVABLES`. Why: positions stay responsive on any screen.
- The prelude is a welcome-only first-visit overlay; remaining birthday surprises live in existing gift stages, with media configured there and uploaded through password-checked signed storage URLs. Why: preserve the main flow while keeping additions optional and media private.
