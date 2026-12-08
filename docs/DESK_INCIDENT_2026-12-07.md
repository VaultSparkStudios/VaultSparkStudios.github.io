# The Desk delivery incident — 2026-12-07

S419 public technical evidence. Investigation and repair are in progress.

- Repository editions exist for December 3, 4 and 5. The December 5 day artifact is non-simulated and contains the Genesis Mission story. Generation and public delivery are separate outcomes.
- Content-release workflow run 47684343974, December 6, refused during staging planning with: `Desk baseline HTTP 404: assets/ambient-core.shell-bc969274be.js`. No staging installation occurred in that run. The planner requires served baseline assets to match their committed bytes.
- Scheduled authoring run 47708716923, December 6, reported: `inference http-error: HTTP 404: route not found`. Its final same-day check failed because no December 6 edition existed.
- A fresh December 7 probe returned `HTTP 404: route not found` for both declared authoring models, with no servable model, while returning `ok:true`. Source currently defines summary success only as no model classified unservable. Route failures are classified unmeasured, which must not be presented as positive availability.

Sources: [content release run](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/47684343974), [scheduled authoring run](https://github.com/VaultSparkStudios/VaultSparkStudios.github.io/actions/runs/47708716923), committed day artifacts, and the local model-servability probe. Full operational logs remain outside public documentation.

Acceptance remains pending: consistent staging assets, staging-first publication and production readback; actual advisory author completion through the owned service; explicit unavailable/unknown probe reporting with regression coverage.

Additional S419 diagnosis: the shared staging cleanup can delete shell assets absent from the new source while retaining the earlier executable manifest. The retained manifest therefore needs to govern which baseline assets survive cleanup. The stored inference base uses `/api/v1`; the current provider quickstart documents `/v1` with consumption-priced token activation. A path migration is not authorized free-service recovery and must not silently introduce spending. Source: [official provider quickstart](https://docs.hetzner.com/ai/inference-api/getting-started/quickstart/).

## Source sufficiency discovered during local author recovery

A real included-Max author run completed three advisory proposals for the prepared Apple agent-store draft. All three were refused: the draft contains one publisher-feed-summary fact, while the unchanged newsroom standard requires at least two sourced facts. The author cannot add facts. Reachable source selection therefore admitted a draft whose evidence could never meet the existing publication bar. In current source, `selectDraftableTopic` returns on `reachable.length`; `buildDraft` copies at most three fact candidates per source, and `blankFields` requires at least two facts.

The bounded repair must count usable distinct sourced facts actually copied under that per-source cap, continue through the ranked queue when a topic is too thin, and preserve the same host for other candidate articles rather than treating fact insufficiency as a host outage. An explicitly requested topic must fail early without silently substituting another. Fact thresholds, source attribution and the author’s fact immutability stay unchanged. Existing four-slot local scheduled execution is reused; a new scheduler or new spending is not required. Acceptance remains pending until source eligibility, an actual authored edition and original staging/publication verification pass.

## All-time headline alias discovered after source eligibility repair

The next actual default selection prepared the December 4 revenue topic with three source-bound facts. Included-Max authoring succeeded on its first attempt with `claude-max-cli` provenance. Promotion correctly refused it as already covered by the October 8 story “OpenAI Revenue Clarification: $50B Annualized”. The shared editorial `similarHeadline` already matches the raw queued title to that older published headline. Preparation checks the recent seven-day novelty window and all-time exact slug, so this older headline alias escaped pre-authoring selection.

The bounded selection repair must reuse that shared editorial comparison across all-time history before authoring. A unique matched prior with an actually readable fresh cited source uses the existing dated follow-up route; no-new-source aliases skip without spending a source attempt; ambiguous matched priors skip without choosing arbitrarily. Existing source sufficiency, author fact immutability, duplicate refusal and dated follow-up verification remain unchanged. A proposal or prepared follow-up is not publication proof.

## S419 implementation and local evidence

All 69 assets referenced by the retained staging shell manifest now match their committed hashes; eleven missing files were restored without changing the manifest or executable baseline. The content overlay now protects retained references from cleanup and refuses conflicting overwrites. Regression coverage includes the actual retained manifest.

The source selector now checks usable distinct copied facts before authoring, retains attributed corroboration, and checks all-time headline aliases through the unchanged editorial comparator. Failure logs preserve bounded sanitized diagnostics. The unavailable hosted route reports zero of two models available and exits nonzero; a dependency-free result module keeps isolated doctor diagnostics independent of provider execution.

A new December 7 Meta edition was authored through the existing included-subscription CLI route and passed the unchanged editorial/source checks. Its three facts cite the primary engineering report. This demonstrates authoring, not publication or an unattended scheduled run. Artwork remains explicitly pending. The reused local scheduled worker requires its host awake and online; it is not an always-on cloud replacement. No new API spending was enabled.

Desktop and mobile opening viewports were reviewed in all seven themes. The mobile runtime audit passed 215 of 215 cases. Focused tall-element screenshots introduced header obstructions; separate unchanged normal viewport captures were taken to review the actual lead story, reading link, artwork fallback and source/argument sections. Release and full-suite acceptance remain pending until their actual checks and readbacks finish.

## Pending-art metric contradiction

The new story correctly declares a procedural illustration pending, while its story metric calls the editorial caption a panel drawn. Keep the existing caption count and actual-art behavior; change only the pending-story metric wording and verify its rendered state. Aggregate/profile counts remain counts of editorial panel lines and are not changed by this bounded correction.

## Prior content overlay retention

Before dispatch, the Desk-only archive was found to start from executable baseline69b and overlay only Desk rows. Current production retains793 verified prior content leaves from0219, including213 non-Desk paths. The served projects page hash05291d8f990069768cf68c3f595fc9c0251b030a30cb42e806b1cd0e7c7250ee differs from the69b source, so that composition would roll back the existing catalog. All793 prior receipt leaves match their original0219 Git blobs by size and hash; the projects page also matches actual HTTP bytes. Preserve exact prior non-Desk content with a cumulative receipt chain while retaining69b executables. No production dispatch occurred. Current homepage content outside the Desk block differs from0219 only by the expected launch-age counter. Source: [served release receipt](https://vaultsparkstudios-website.pages.dev/api/content-deploy-receipt.json).

## Hosted Free authoring qualification

The founder confirmed Workers Free while retaining zero new spending. One bounded native JSON request succeeded with the currently catalog/schema-verified Llama3.3 model:69tokens and3.98neurons, no retries or paid fallback. This is endpoint/JSON evidence, not a qualified newsroom edition or GitHub credential proof. Qualify existing repository credentials on the same account before wiring the hosted publisher; do not export the local Studio token. Keep all source/editor/novelty and staging/publication gates. Workers Free enforces the daily10,000-neuron stop; no upgrade was authorized. Sources: [Free allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/), [current model](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/).

## Existing hosted credentials refused

Manual hosted probe47795958533 on bfb0cfd006 tested the two distinct existing GitHub Cloudflare credentials. Both returned403 at the model catalog; the third alias duplicates the worker token. No model completion occurred. Read-only token administration discovery succeeded and exposes Workers AI Read plus token administration. A concrete one-account, read-only,365-day token proposal is pending Founder-Twin approval. No credential has been created or exported; no billing change is selected. This supersedes the earlier expectation that an existing repository token would suffice.

## Approved scoped cloud credential verified

The founder approved the bounded Workers AI Read credential. Exact account scope and365-day expiry were verified before encrypted GitHub installation; no billing changed or broad administrator credential was exported. Cloudflare refused fractional seconds in the initial expiry format; complete inventory reconciliation confirmed no token existed before the corrected request. Hosted probe47804553386 then passed with only the dedicated Desk credential:68tokens and3.95neurons. This proves hosted model access, not full-story editorial acceptance or publication.

## Qualification date repair

Candidate9c5334697e passed E2E and accessibility, but compliance stopped at82 because a generated startup age was negative for a same-day timestamp. The UTC calendar-day resolver now normalizes explicit timezone timestamps before comparing activity and closeout dates; future calendar dates remain unknown and other elapsed clocks are unchanged. Independent13-case tests and all60 startup smoke checks passed. The failed source result is preserved; fresh exact-source qualification is required.

## Actual hosted preparation and staging capacity

Publisher47816911292 made no model call: four thin/unreadable topics exhausted the topic cap before a viable fifth CNBC article. Actual unchanged extraction and history admission found five article facts on that fifth source. Keep all editorial standards and replace the topic-only stop with explicit16-call/60-second resources and bounded lookahead. This is still not a qualified cloud story. Its automatically triggered release47817576049 then stopped before staging installation because657 files exceed the512 schema2 cap. Exact measurement found345084 manifest bytes and42698084 total bytes, both within their existing bounds; raise only the typed file cap to1024, preserving every byte/path/authority guard. No new production or staging installation is claimed.

## Exact-source visual qualification

Candidate66d1215920 passed565 build checks, including108 owning tests, accessibility, and local/staging Lighthouse. Its initial E2E run and one unchanged-source retry failed only Games light mobile paragraph raster comparisons. Exact artifact16061199996 and the original artifact are retained; the visible copy, wrapping and boxes agree, while raw background pixels vary by at most two channel levels. Independent review and the installed native comparator support two fixed, hash-pinned reviewed alternate images at zero perceptually different pixels using the existing colour threshold0.2. Original primary baselines, their1.5% allowance, all other scenes, and product code stay unchanged. This narrowly admitted qualification repair does not itself prove hosted story publication. The staging receiver capacity upgrade separately passed installed self-test, exact hash readback and unchanged authority/configuration guards; no new content deployment is claimed.

## Hosted inference succeeded; prose acceptance withheld

Actual hosted run47832420313 selected the fifth source-sufficient topic and produced a Workers AI article on attempt2. It passed the automated editor but independent review found unsupported reported community reaction, cost magnitude and industry-development assertions, including visual wording. Repository commit1e62afd654 reached main before cancellation; cancellation did not undo it. The article returned404 at both public apex and Pages origin, and no content deployment was claimed. Ordinary local revert73ef0bd9cc restores the preceding tree and is included in the corrective publication history.

Scoped steering v11 admitted a limited guard for the observed assertion families on new Workers AI proposals, shared with editor/promotion through fixed route provenance, plus clearer reported-fact/judgment/unknown prompt boundaries. This does not claim general semantic verification or reinterpret every historical story. Source facts, provider/token/attempt bounds and persona voices remain in scope. Independent review found an adjacent-conjunction qualification gap; focused correction retains supported coordination and explicit speculation. A new actual hosted article still needs prose review and final live readback.

Source3c27070 passed565/108, accessibility and local/staging Lighthouse but failed a separately observed Games dark Pixel5 glyph comparison. Exact artifact16066471026 supports only that third reviewed scene; its fixed alternate uses zero perceptual mismatches at unchanged native threshold0.2. Earlier light-scene handling, primary baselines and other scenes remain separately attributed. No blind retry supersedes the failed run.

## Explicit prediction dates and the fixed ledger

The next hosted artifact16068752750 passed independent prose and actual-placeholder-image factual review. Its two predictions nevertheless named2028/2029 while fixed ledger resolution dates were2027-01-21/2027-04-06. The page explicitly labels these dates resolves by, and an actual standards replay returned no blocks. Successful publication64477bb6ef was followed by ordinary local revertb56777f984 while website promotion stayed held. This is a date-contract defect, distinct from the earlier unsupported observed-event prose.

Scoped steering v12 exposes fixed prediction IDs and dates as trusted read-only author context, preserving the response schema and immutable metadata. A limited Workers-route guard compares explicit ISO/year targets with the fixed ledger date; year-only targets conservatively include the whole year, and relative-language parsing is outside its scope. The exact two conflicts fail author/editor checks, equal or earlier dates pass, and ordinary quantities remain quantities. Falsifiability, horizon spread and existing facts remain unchanged. New actual hosted output and live readback are still required.
