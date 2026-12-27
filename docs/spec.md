# Spec: a magical, ad-free dominoes game for under-sevens

This gathers every decision from the map,
[Wayfinder: a magical, ad-free dominoes game for under-sevens](https://github.com/teweldeH/dominoes-app/issues/35).
Each decision's full reasoning lives in the ticket it links. Words in **bold** are
defined in [`GLOSSARY.md`](../GLOSSARY.md). Build slices are listed at the end; each
is its own `ready-for-agent` issue.

## 1. Who and where

- Two sisters under seven who may not read. The child's view has **no words and no
  voice**: pictures, color, glow and sound carry every moment.
- Main device: a 14-inch touch laptop in landscape, touch plus trackpad/mouse.
  Tablets must work; phone layouts are out of scope.
- A static site on GitHub Pages. No server, no accounts, no ads, no purchases, no
  tracking, no new runtime dependencies. All art is hand-made SVG in the repo; all
  sound is made in code. Anything saved stays in this browser's local storage.
- The game replaces the current page entirely: the heading, intro line, tile grid,
  count of doubles and footer all go.

## 2. Rules

The **Draw game** with a double-six set (28 **tiles**), 7 tiles each, the rest in the
**boneyard** (the basket).

- The first player may play any tile. Against the **bot**, the child always goes
  first. In **pass-and-play**, the left seat goes first in the first game after the
  page opens, then the first move alternates each game (remembered only until the
  page closes).
- A tile is played by matching one of its ends to an **open end**.
- A player with no playable tile draws from the boneyard until one plays; if the
  boneyard is empty they pass. For a child this happens automatically.
- The first player to empty their **hand** wins. In a **blocked game**, whoever holds
  fewer tiles wins; equal counts mean both win. No points are shown or added up.

## 3. Screens and flow

**The meadow** (home) → tap a mode button → character pick → the table → result →
seed pick → back to the meadow.

### The meadow ([decision](https://github.com/teweldeH/dominoes-app/issues/41))

- One shared meadow for the whole device, growing sideways without end; the newest
  part is in view, older parts reachable by swipe or scroll.
- Two big picture buttons start a game: **Ezana's face** (against the bot) and **two
  character faces** (pass-and-play). The first tap anywhere also wakes sound.
- The sound button and the gear (see §8) sit in fixed corners.
- An unpicked seed from last time is offered again when the meadow opens.

### Character pick ([decision](https://github.com/teweldeH/dominoes-app/issues/39), [names](https://github.com/teweldeH/dominoes-app/issues/45))

- The four **characters**: Kokob the unicorn, Saba the princess, Lula the mermaid,
  Hawi the dragon. The bot is always Ezana the owl, wearing small round glasses when
  Clever. Names are never shown or spoken to the child; code uses the Latin spelling.
- One pick against Ezana, two in pass-and-play (left seat first). Each is
  pre-selected with last time's pick (saved), changeable with one tap. A character
  taken by the first pick is greyed out for the second.
- No gold in any character art: gold means "playable" only.

### The table ([decision](https://github.com/teweldeH/dominoes-app/issues/40))

- **Seats**: two fixed seats along the bottom, each character beside its hand; the
  first player left, the second right. Ezana takes the right seat with her hand face
  down. The seat whose turn it is is lit and its character shows _your-turn_. Seats
  never swap.
- **Line of play**: a full-width band in the middle. The first tile goes in the
  centre; the line grows both ways in one straight row that shrinks to fit, and past
  a floor (about 30 CSS px a half) wraps into rows. **Doubles** lie crosswise.
- **Boneyard**: a basket at the top centre showing how many tiles are left.
- **Hands**: face up, about 58 px wide, shrinking as a hand grows.
- **Pass-and-play cover** (a grown-up setting, off by default): when on, each turn
  starts with a full-screen card showing the next player's character, the other
  hand is face down, and a tap reveals the hand.
- **House button**: in the corner opposite the sound button. Hold it about 1 second
  while a ring fills to go back to the meadow; letting go early does nothing. A game
  left halfway earns nothing and loses nothing. Reloading mid-game also drops it;
  games in progress are never saved.

### Playing a turn

- Tap a tile, then tap the glowing open end. A tile that fits only one end places
  itself. A tile that fits nowhere gives a small shake.
- With **hints** on (default): playable tiles glow gold, and if a child does nothing
  for about 8 seconds the playable tiles pulse once, never again that turn.
- With hints off: no hand glow and no pulse. Open-end glow, self-placing, automatic
  draw and the shake all stay.
- Taps are ignored while a tile is moving.

### Results ([moods](https://github.com/teweldeH/dominoes-app/issues/39), [motion](https://github.com/teweldeH/dominoes-app/issues/47))

- A child who wins gets the big celebration. In a tie both cheer and every child in
  the game gets the celebration.
- A child who loses gets a gentle "Great game!" moment (no words shown: the child
  nods, no confetti) and their character shows _good-sport_.
- When Ezana wins she does a small, kind hop; the big celebration is only ever for a
  child.

### Seeds ([decision](https://github.com/teweldeH/dominoes-app/issues/41))

- Every finished game, win or lose, earns each child one **seed**. Ezana earns none
  but cheers the pick.
- Three things are shown face up, drawn at random (repeats allowed) from about 24
  SVG things: flowers in the pip colors, mushrooms, butterflies, bees, ladybirds, a
  pond and small character cameos. The child taps one; it plants itself in the next
  free spot and grows.
- Pick order in pass-and-play: the child who didn't win picks first; if both won,
  the child who went first picks first.
- Nothing wilts, expires or unlocks; no streaks, timers or daily anything.

## 4. Tiles ([decision](https://github.com/teweldeH/dominoes-app/issues/38))

Ivory tiles with the classic pip pattern; each number has its own symbol and color:

| Number | Symbol                       | Color        |
| ------ | ---------------------------- | ------------ |
| 0      | empty sparkle (outline only) | silver-lilac |
| 1      | heart                        | red          |
| 2      | star                         | orange       |
| 3      | moon                         | yellow       |
| 4      | leaf                         | green        |
| 5      | gem                          | blue         |
| 6      | flower                       | purple       |

Symbols stay upright when a tile lies sideways. Doubles have no marking. Gold is
reserved for the playable glow and the open-end glow. Symbol SVG paths:
`src/prototype-tiles.ts` on the
[`prototype/tile-look`](https://github.com/teweldeH/dominoes-app/tree/prototype/tile-look)
branch.

## 5. The bot

Ezana never sees the child's hand or the boneyard, never cheats and never plays
badly on purpose.

- **Easy** (default): plays any playable tile at random.
- **Clever**: plays heaviest tiles and doubles first, keeps a mix of numbers in hand,
  and where it can leaves an open end showing a number the child has had to draw on.
  It uses only what a person at the table could see.

## 6. Motion ([decision](https://github.com/teweldeH/dominoes-app/issues/47))

Quick glide: quiet, ease-out `cubic-bezier(0.16, 1, 0.3, 1)`, no bounce.

| Moment                               | Motion                                                                                                       | Time                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ------------------------- |
| Tile to open end                     | slides from the hand, turning and shrinking into place; a soft white ring fades where it lands               | 260 ms                    |
| Line makes room, hand closes the gap | other tiles slide at once                                                                                    | 220 ms                    |
| Draw from the basket                 | slides out into the hand, growing and fading in                                                              | 280 ms each, 110 ms apart |
| Ezana thinking                       | head tilts, three dots fade in turn                                                                          | 0.9 s, then she plays     |
| Tile that doesn't fit                | small side-to-side shake                                                                                     | 220 ms                    |
| Open end appears                     | ring grows in, then a slow pulse                                                                             | 180 ms                    |
| 8 s hint                             | each playable tile swells once                                                                               | 600 ms                    |
| Your turn                            | character breathes                                                                                           | 1.8 s loop                |
| Win                                  | card grows in; winner jumps twice; a burst of the six pip symbols; the rainbow of symbols pops in one by one | 1.4 s, then seeds         |
| "Great game!"                        | fades up beside the child, who nods                                                                          | 0.7 s, then seeds         |
| Ezana wins                           | small, kind hop, no burst                                                                                    |                           |
| Seed grows                           | plant grows up in its spot                                                                                   | 500 ms                    |

**Reduced motion** (the device setting): nothing travels and nothing loops. Tiles
and drawn tiles fade in where they land (160 ms) with a glow instead of the ring;
Ezana's dots only fade; the hint pulse and the shake become a glow or blink; the win
burst fades in (0.6 s), "Great game!" fades in (0.4 s), the plant fades in (300 ms).
Meaning is never carried by movement alone.

## 7. Sound ([decision](https://github.com/teweldeH/dominoes-app/issues/36), [no voice](https://github.com/teweldeH/dominoes-app/issues/46))

- Every sound is made with the Web Audio API; no audio files. Effects for tap, place,
  draw, no-fit, your-turn, a rising "ta-da" for a win, a soft falling "wah-wah" for
  "Great game!", and a seed planting. A gentle music-box loop on a five-note scale.
- Audio wakes on the first tap. The sound button (a speaker picture, same corner on
  the meadow and the table, reachable any time) mutes everything. Sound is on at the
  first visit; after that the saved mute state wins.

## 8. Grown-up settings ([decision](https://github.com/teweldeH/dominoes-app/issues/48))

- A small, quiet gear on the meadow only. **Grown-up gate**: hold it 3 seconds while
  a ring fills; letting go early does nothing.
- English labels, short and plain:

| Setting                    | Default                                |
| -------------------------- | -------------------------------------- |
| Hints                      | on                                     |
| Ezana plays: Easy / Clever | Easy                                   |
| Cover hands when passing   | off                                    |
| Music                      | on (effects stay on when music is off) |
| Start a new meadow         | (action)                               |

- **Start a new meadow** asks a fresh multiplication question (for example 7 × 8)
  answered with number buttons. Wrong closes it quietly. It clears only the meadow.
- Changes apply from the next game. The panel closes with a big close button or on
  its own after 60 seconds without a touch.

## 9. What's saved

In this browser's local storage only: the meadow, any pending seed pick, the
grown-up settings, the mute state and the last character picks. No names, no game
history, no export.

## 10. Build slices

Each slice is one factory run: it leaves the game playable, comes with tests, and
fits in the implementer's 60 turns. A slice of about four to six behaviours, or
two characters' worth of art, fits; the first tries at the whole characters slice
and the whole motion slice ran out of turns and were split. Each issue is blocked
by the one before it, and gets `ready-for-agent` only once that one is merged.

Slices marked _art_ merge only after the family's OK on the screenshots.

| #   | Slice                                                             | Issue                                                     |
| --- | ----------------------------------------------------------------- | --------------------------------------------------------- |
| 1   | A first playable game against Ezana                               | [#50](https://github.com/teweldeH/dominoes-app/issues/50) |
| 2   | Pass-and-play and the start screen                                | [#51](https://github.com/teweldeH/dominoes-app/issues/51) |
| 3   | The character module and Kokob (_art_)                            | [#52](https://github.com/teweldeH/dominoes-app/issues/52) |
| 4   | Saba and Lula (_art_)                                             | [#69](https://github.com/teweldeH/dominoes-app/issues/69) |
| 5   | Hawi and Ezana (_art_)                                            | [#70](https://github.com/teweldeH/dominoes-app/issues/70) |
| 6   | The character pick                                                | [#71](https://github.com/teweldeH/dominoes-app/issues/71) |
| 7   | The win celebration and "Great game!"                             | [#53](https://github.com/teweldeH/dominoes-app/issues/53) |
| 8   | Motion for placing a tile                                         | [#54](https://github.com/teweldeH/dominoes-app/issues/54) |
| 9   | Motion for drawing, the shake and open ends                       | [#77](https://github.com/teweldeH/dominoes-app/issues/77) |
| 10  | Motion during play: Ezana thinking, your turn and the hint pulse  | [#78](https://github.com/teweldeH/dominoes-app/issues/78) |
| 11  | Motion for the results                                            | [#79](https://github.com/teweldeH/dominoes-app/issues/79) |
| 12  | The sound engine, the sound button and the first effects          | [#55](https://github.com/teweldeH/dominoes-app/issues/55) |
| 13  | The rest of the sound effects and the music-box loop              | [#80](https://github.com/teweldeH/dominoes-app/issues/80) |
| 14  | The meadow as the home screen (_art_)                             | [#56](https://github.com/teweldeH/dominoes-app/issues/56) |
| 15  | Seeds after every game                                            | [#81](https://github.com/teweldeH/dominoes-app/issues/81) |
| 16  | Mushrooms, butterflies, bees and ladybirds for the meadow (_art_) | [#82](https://github.com/teweldeH/dominoes-app/issues/82) |
| 17  | The pond and character cameos for the meadow (_art_)              | [#83](https://github.com/teweldeH/dominoes-app/issues/83) |
| 18  | The house button                                                  | [#84](https://github.com/teweldeH/dominoes-app/issues/84) |
| 19  | Clever Ezana                                                      | [#57](https://github.com/teweldeH/dominoes-app/issues/57) |
| 20  | The grown-up gate and settings panel                              | [#58](https://github.com/teweldeH/dominoes-app/issues/58) |
| 21  | Start a new meadow                                                | [#85](https://github.com/teweldeH/dominoes-app/issues/85) |
