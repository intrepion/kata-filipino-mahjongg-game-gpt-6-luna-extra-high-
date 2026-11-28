# Pinoy Mahjong

## Play online

[Play Pinoy Mahjong](https://intrepion.github.io/kata-filipino-mahjongg-game-gpt-6-luna-extra-high-/) — free, playable in your browser.

A small, browser-playable Filipino Mahjong game. You take one seat at a four-player table and play against three computer opponents.

## Play

Open index.html in a modern browser. No build step, account, or network connection is needed.

Select a tile in your hand, then choose **Discard**. When another player throws a tile you can use, choose the offered call or pass. On your own draw, declare **Bunot** if you complete a hand, or discard to continue. The rules panel in the game explains the calls and scoring.

The table header keeps the latest move in view, while the acting seat and discarded tile are highlighted. Called tiles stay marked in the discard river, and each called set names its source player.

## Rules profile

This game uses a clearly named Philippine 16-tile profile. Players keep 16 suited tiles between turns and win with five sets and a pair (17 tiles); a Siete Pares hand is also accepted. The 108 suited tiles make sets. Winds, Dragons, Flowers, and Seasons are Flores: expose them and replace them from the back of the wall. Chow is only available from the player immediately before you; Pung, Kang, and Todas may use any discard. Claim priority is Todas, Kang, Pung, then Chow. Mano passes clockwise after each hand.

Jokers, a pot, and house-specific payment rules are not included. Win payouts use a simple multiplier profile: Todas charges the discarder twice the hand multiplier and the other opponents once; Bunot charges every opponent twice. The multiplier can include Flush, Puro Pung, concealed hand, no Flores, Siete Pares, and Escalera bonuses. A Secret Kang transfers one point from each opponent to its caller. This is one playable profile, not a claim that every Filipino family or region uses identical rules.

## Rule references

- [Filipino Mahjong rules and table guide](https://www.mahjongwiki.com/filipino-mahjong/) summarizes the common 16-tile structure and notes regional and family variation.
- [FilipinoMahjong.org tutorial](https://filipinomahjong.org/tutorial) covers 16 tiles, replacement Flores, claim priority, and special hands.
- [tsumo Filipino Mahjong rules](https://tsumo.io/mahjong-rules/filipino) describes its named Philippine 16-tile profile, including flower replacements, Siete Pares, and multiplier scoring.

## Arcade metadata

See [docs/arcade-metadata.md](docs/arcade-metadata.md) for the game-owned manifest and screenshot provenance.

## TypeScript source

Run `npm ci`, `npm run typecheck` and `npm run build` before committing `app.ts` and its emitted `app.js`. Pages continues to serve `app.js` directly.
