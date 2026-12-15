# Authored coverage

Run `node .github/coverage/report.cjs` with the coverage dependencies installed and the CI-pinned Playwright Chromium available. The runner serves the instrumented game over loopback HTTP. The measured source is `app.ts`; the separately checked-in `app.js` is generated from it and is not a second copy of the coverage denominator.

The suite includes full seeded games, then stages hands and wall boundaries to check rare scoring, claim priority, back-wall replacements, and stale callbacks through the existing game handlers. Remaining misses include guards for out-of-range or stale state, compatibility paths for alternate tile representations, and some combinations of competing computer claims. The report leaves those branches visible rather than excluding them.

One behavior gap is kept separate from the passing coverage cases: the current Siete Pares search can recognize seven pairs plus a triplet when the triplet's rank sorts first, but miss the same hand shape when a pair sorts first. This test-only change does not change the rules or assume that the rejection is correct.
