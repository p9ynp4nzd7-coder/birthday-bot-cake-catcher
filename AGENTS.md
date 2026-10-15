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
