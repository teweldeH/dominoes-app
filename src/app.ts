import { chooseCleverMove, chooseEasyMove } from "./bot";
import { type CharacterId, drawCharacter, type Mood } from "./characters";
import { layoutLine } from "./layout";
import {
	clearMeadow,
	drawOffer,
	loadPending,
	pickOrder,
	pickSeed,
	renderMeadow,
	renderOffer,
	savePending,
	showNewest,
} from "./meadow";
import {
	cardGrow,
	celebrate,
	drawFrom,
	drawTotalMs,
	greatGame,
	HINT_AFTER_MS,
	hintPulse,
	hop,
	PLACE_MS,
	placeFrom,
	prefersReducedMotion,
	shake,
	slideFrom,
	THINK_MS,
} from "./motion";
import {
	BOT,
	CHILD,
	draw,
	type End,
	endsFor,
	type Game,
	legalMoves,
	newGame,
	openEnds,
	pass,
	play,
	type Rng,
	type Seat,
	type Tile,
} from "./rules";
import {
	type BotLevel,
	botLevel,
	coverHands,
	hintsOn,
	loadSettings,
	type Settings,
	saveSetting,
} from "./settings";
import { playEffect, startMusic, stopMusic } from "./sound";
import { renderTileFace, SYMBOLS, symbolColor } from "./tiles";

export interface AppOptions {
	rng?: Rng;
	/** Pause before Ezana plays, draws or passes. */
	botDelayMs?: number;
	/** Pause before a child with no move draws or passes. */
	childDelayMs?: number;
	/** Start from this game instead of a fresh deal. */
	initial?: Game;
	/** Skip the start screen and go straight to this mode. */
	mode?: Mode;
	/** The pass-and-play cover (a grown-up setting, off by default). */
	cover?: boolean;
	/** How Ezana plays this game (default: the grown-up setting). */
	level?: BotLevel;
}

export type Mode = "bot" | "pass";

const FALLBACK_WIDTH = 1200;
const HAND_MAX = 58;
const HAND_MIN = 30;
const HAND_GAP = 6;
const CHARACTER_SPACE = 120;
const NICE_MOVE_MS = 1200;

function el<K extends keyof HTMLElementTagNameMap>(
	tag: K,
	className?: string,
): HTMLElementTagNameMap[K] {
	const node = document.createElement(tag);
	if (className) node.className = className;
	return node;
}

function icon(svg: string): HTMLSpanElement {
	const span = el("span", "icon");
	span.innerHTML = svg;
	return span;
}

const BASKET_SVG =
	'<svg viewBox="0 0 64 48" aria-hidden="true"><path d="M8 18H56L50 44H14Z" fill="#c58a4a"/><path d="M12 28H52M13 36H51M24 18L22 44M32 18V44M40 18L42 44" stroke="#8d5d2b" stroke-width="2" fill="none"/><path d="M8 18C8 8 56 8 56 18" fill="none" stroke="#8d5d2b" stroke-width="3"/></svg>';
const AGAIN_SVG =
	'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M38 24A14 14 0 1 1 33.9 14.1" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><path d="M40 6V19H27Z" fill="currentColor"/></svg>';

const PICKABLE: readonly CharacterId[] = ["kokob", "saba", "lula", "hawi"];
const PICKS_KEY = "dominoes.picks";
const HOUSE_HOLD_MS = 1000;
const HOUSE_SVG =
	'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 24L24 8L42 24" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 24V40H36V24L24 13Z" fill="currentColor"/></svg>';
const RING_SVG =
	'<svg class="house-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" pathLength="1"/></svg>';
const GEAR_SVG =
	'<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="16" fill="none" stroke="currentColor" stroke-width="7" stroke-dasharray="6.3 6.3"/><circle cx="24" cy="24" r="12" fill="none" stroke="currentColor" stroke-width="6"/></svg>';
const GATE_HOLD_MS = 3000;
const PANEL_IDLE_MS = 60000;
const GO_SVG =
	'<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M14 6L42 24L14 42Z" fill="currentColor"/></svg>';

function isPickable(value: unknown): value is CharacterId {
	return PICKABLE.includes(value as CharacterId);
}

/** Last time's picks for the left and right seat, from local storage. */
function loadPicks(): [CharacterId, CharacterId] {
	let saved: unknown;
	try {
		saved = JSON.parse(localStorage.getItem(PICKS_KEY) ?? "null");
	} catch {
		saved = null;
	}
	const [first, second] = Array.isArray(saved) ? saved : [];
	const left = isPickable(first) ? first : "kokob";
	const fallback = left === "saba" ? "kokob" : "saba";
	const right = isPickable(second) && second !== left ? second : fallback;
	return [left, right];
}

function savePicks(picks: readonly CharacterId[]): void {
	try {
		localStorage.setItem(PICKS_KEY, JSON.stringify(picks));
	} catch {
		// Storage may be full or blocked; the game still plays.
	}
}

/** A seat's character, drawn in a mood (idle when none is given). */
function character(
	who: CharacterId,
	seat: Seat,
	mode: Mode | null = "bot",
	mood: Mood = "idle",
	glasses = false,
): HTMLElement {
	const kind = seat === CHILD ? "child" : mode === "pass" ? "child two" : "bot";
	const node = el("div", `character art ${kind}`);
	node.dataset.character = who;
	node.innerHTML = drawCharacter(who, mood, { glasses });
	node.setAttribute("aria-hidden", "true");
	return node;
}

function handTileWidth(count: number, available: number): number {
	const fit = Math.floor(available / Math.max(count, 1)) - HAND_GAP;
	return Math.max(HAND_MIN, Math.min(HAND_MAX, fit));
}

/** A multiplication question and the number buttons to answer it. */
interface Quiz {
	a: number;
	b: number;
	choices: number[];
}

/** A fresh question from 2 × 2 to 9 × 9, with the right answer among four. */
function newQuiz(rng: () => number): Quiz {
	const factor = () => 2 + Math.floor(rng() * 8);
	const a = factor();
	const b = factor();
	const right = a * b;
	const choices = new Set([right]);
	for (const wrong of [right + a, right - a, right + b, right - b, right + 1]) {
		if (choices.size < 4 && wrong > 0) choices.add(wrong);
	}
	for (let n = right + 2; choices.size < 4; n++) choices.add(n);
	return { a, b, choices: [...choices].sort((x, y) => x - y) };
}

/** Where the tiles of the line and of one hand were, for the glide. */
interface Snapshot {
	line: Map<string, DOMRect>;
	hand: DOMRect[];
}

/** Show a game of Draw dominoes against Easy Ezana in `root`. Returns a stop function. */
export function renderApp(
	root: HTMLElement,
	options: AppOptions = {},
): () => void {
	const rng = options.rng ?? Math.random;
	const botDelay = options.botDelayMs ?? THINK_MS;
	const childDelay = options.childDelayMs ?? 500;
	// Grown-up settings are read again for each new game.
	let cover = options.cover ?? coverHands();
	let hints = hintsOn();
	let mode: Mode | null = options.mode ?? null;
	// How Ezana plays this game; read again for each new game.
	let level: BotLevel = options.level ?? botLevel();
	// Numbers showing at an open end when the child had to draw.
	let childDrewOn: number[] = [];
	// Who opens the next pass-and-play game. In memory only, never saved.
	let opening: Seat = CHILD;
	// A supplied game is the first one dealt, once a mode is chosen.
	let firstGame = mode === null ? options.initial : undefined;
	let game: Game = options.initial ?? newGame(rng);
	// The characters picked for the left and right seat (right: pass-and-play).
	const picks = loadPicks();
	// While choosing characters: 0 for the left seat, 1 for the right.
	let resultShown = false;
	let pickStep: 0 | 1 | null = null;
	let covered = cover && mode === "pass";
	let selected: number | null = null;
	// The seed pick is showing (after a result, or left over from last time).
	let seeding = loadPending().length > 0;
	// Who went first in this game, for the seed pick order.
	let opener: Seat = game.turn;
	let timer: ReturnType<typeof setTimeout> | undefined;
	// The seat that just placed a tile, for a moment.
	let justPlayed: Seat | null = null;
	let moodTimer: ReturnType<typeof setTimeout> | undefined;
	// A placed tile is on its way; taps wait until it lands.
	let moving = false;
	let movingTimer: ReturnType<typeof setTimeout> | undefined;
	// The 8-second hint: one pulse per turn.
	let hintTimer: ReturnType<typeof setTimeout> | undefined;
	let hinted = false;
	// The house button is being held: when it started, and the leave timer.
	let holdStart: number | null = null;
	let holdTimer: ReturnType<typeof setTimeout> | undefined;
	// The grown-up gear is being held: when it started, and the open timer.
	let gateStart: number | null = null;
	let gateTimer: ReturnType<typeof setTimeout> | undefined;
	// The grown-up panel is open; it closes itself after a quiet minute.
	let panelOpen = false;
	let panelTimer: ReturnType<typeof setTimeout> | undefined;
	// The "Start a new meadow" question, while it is showing.
	let quiz: Quiz | null = null;

	/** Who sits in a seat: Ezana against the bot, else the seat's pick. */
	function who(seat: Seat, forMode: Mode | null = mode): CharacterId {
		return seat === BOT && forMode !== "pass" ? "ezana" : picks[seat];
	}

	function figure(
		seat: Seat,
		forMode: Mode | null = mode,
		mood?: Mood,
	): HTMLElement {
		const id = who(seat, forMode);
		const glasses = id === "ezana" && level === "clever";
		return character(id, seat, forMode, mood, glasses);
	}

	function isHuman(seat: Seat): boolean {
		return seat === CHILD || mode === "pass";
	}

	/** The tile in the hand of the player on turn. */
	function childEnds(handIndex: number): End[] {
		const tile = game.hands[game.turn][handIndex];
		return tile ? endsFor(game.line, tile) : [];
	}

	function childCanTap(): boolean {
		return isHuman(game.turn) && !game.outcome && !covered && !moving;
	}

	function commit(next: Game): void {
		if (cover && mode === "pass" && !next.outcome && next.turn !== game.turn) {
			covered = true;
		}
		const placed = next.line.length > game.line.length;
		const placer = game.turn;
		const before = placed ? snapshotTiles(placer) : null;
		const gone = game.hands[placer].findIndex(
			(t) => !next.hands[placer].some((n) => n[0] === t[0] && n[1] === t[1]),
		);
		const handBefore = game.hands[placer].length;
		if (
			game.turn === CHILD &&
			next.hands[CHILD].length > game.hands[CHILD].length
		) {
			const ends = openEnds(game.line);
			if (ends) childDrewOn = [...childDrewOn, ...ends];
		}
		game = next;
		selected = null;
		hinted = false;
		clearTimeout(moodTimer);
		justPlayed = placed ? placer : null;
		if (placed) {
			moodTimer = setTimeout(() => {
				justPlayed = null;
				render();
			}, NICE_MOVE_MS);
		}
		render();
		if (before) {
			playEffect("place");
			glide(placer, before, gone);
		} else if (next.hands[placer].length > handBefore) {
			playEffect("draw");
			flyIn(placer, handBefore);
		}
		step();
	}

	function snapshotTiles(seat: Seat): Snapshot {
		const line = new Map<string, DOMRect>();
		for (const node of root.querySelectorAll<HTMLElement>(".line-tile")) {
			line.set(node.dataset.tile ?? "", node.getBoundingClientRect());
		}
		const hand = [
			...root.querySelectorAll<HTMLElement>(
				`[data-seat="${seat}"] .hand > .tile`,
			),
		].map((node) => node.getBoundingClientRect());
		return { line, hand };
	}

	/** Move the placed tile into the line while the others make room. */
	function glide(seat: Seat, before: Snapshot, gone: number): void {
		const reduced = prefersReducedMotion();
		const placed = game.line.find((t) => !before.line.has(`${t[0]}-${t[1]}`));
		for (const node of root.querySelectorAll<HTMLElement>(".line-tile")) {
			const from = before.line.get(node.dataset.tile ?? "");
			if (from) {
				if (!reduced) slideFrom(node, from);
			} else if (node.dataset.tile === `${placed?.[0]}-${placed?.[1]}`) {
				const start = before.hand[gone];
				if (start) placeFrom(node, start, reduced);
			}
		}
		if (!reduced) {
			const hand = root.querySelectorAll<HTMLElement>(
				`[data-seat="${seat}"] .hand > .tile`,
			);
			hand.forEach((node, j) => {
				const old = before.hand[j < gone ? j : j + 1];
				if (old) slideFrom(node, old);
			});
		}
		holdTaps(PLACE_MS);
	}

	/** Slide the tiles drawn into a hand out of the basket, one after another. */
	function flyIn(seat: Seat, had: number): void {
		const reduced = prefersReducedMotion();
		const basket = root.querySelector<HTMLElement>(".basket");
		const tiles = [
			...root.querySelectorAll<HTMLElement>(
				`[data-seat="${seat}"] .hand > .tile`,
			),
		].slice(had);
		if (!basket || tiles.length === 0) return;
		const from = basket.getBoundingClientRect();
		tiles.forEach((node, order) => {
			drawFrom(node, from, order, reduced);
		});
		holdTaps(drawTotalMs(tiles.length, reduced));
	}

	/** Ignore taps until a moving tile has landed. */
	function holdTaps(ms: number): void {
		moving = true;
		clearTimeout(movingTimer);
		movingTimer = setTimeout(() => {
			moving = false;
			render();
		}, ms);
	}

	function seatMood(seat: Seat): Mood {
		if (game.outcome) return "idle";
		if (justPlayed === seat) return "nice-move";
		if (game.turn !== seat) return "idle";
		return seat === BOT && mode === "bot" ? "thinking" : "your-turn";
	}

	function startGame(): void {
		clearTimeout(moodTimer);
		clearTimeout(movingTimer);
		moving = false;
		justPlayed = null;
		hinted = false;
		level = options.level ?? botLevel();
		cover = options.cover ?? coverHands();
		hints = hintsOn();
		childDrewOn = [];
		game = firstGame ?? newGame(rng, mode === "pass" ? opening : CHILD);
		firstGame = undefined;
		opener = game.turn;
		covered = cover && mode === "pass";
		selected = null;
		render();
		step();
	}

	/** Take the next automatic action, if the player on turn has one. */
	function step(): void {
		clearTimeout(timer);
		if (game.outcome || covered || mode === null || pickStep !== null) return;
		const seat = game.turn;
		const moves = legalMoves(game);
		if (moves.length > 0 && isHuman(seat)) return; // the child's choice
		timer = setTimeout(
			() => {
				if (moves.length > 0) {
					const view = { line: game.line, hand: game.hands[BOT], childDrewOn };
					const choose = level === "clever" ? chooseCleverMove : chooseEasyMove;
					const move = choose(view, rng);
					if (move) return commit(play(game, move));
				}
				commit(game.boneyard.length > 0 ? draw(game) : pass(game));
			},
			isHuman(seat) ? childDelay : botDelay,
		);
	}

	/** After about 8 quiet seconds, each playable tile swells once this turn. */
	function armHint(): void {
		clearTimeout(hintTimer);
		if (!hints || hinted || !childCanTap()) return;
		hintTimer = setTimeout(() => {
			if (!childCanTap()) return;
			const tiles = root.querySelectorAll<HTMLElement>(".hand-tile.playable");
			if (tiles.length === 0) return;
			hinted = true;
			const reduced = prefersReducedMotion();
			for (const node of tiles) hintPulse(node, reduced);
		}, HINT_AFTER_MS);
	}

	function renderHand(seat: Seat, width: number): HTMLElement {
		const hand = el("div", "hand");
		const hidden =
			mode === "pass"
				? cover && !game.outcome && (covered || seat !== game.turn)
				: seat === BOT;
		const w = handTileWidth(game.hands[seat].length, width);
		hand.style.setProperty("--w", `${w}px`);
		game.hands[seat].forEach((tile, i) => {
			if (hidden) {
				const back = el("div", "tile hand-tile back");
				back.append(el("span", "back-mark"));
				hand.append(back);
				return;
			}
			const button = el("button", "tile hand-tile");
			button.type = "button";
			button.dataset.handIndex = String(i);
			button.dataset.tile = `${tile[0]}-${tile[1]}`;
			button.setAttribute("aria-label", `${tile[0]}-${tile[1]}`);
			const playable = childCanTap() && childEnds(i).length > 0;
			// With hints off the tile still plays; it just does not glow.
			if (playable && hints) button.classList.add("playable");
			if (selected === i) button.classList.add("selected");
			button.append(renderTileFace(tile[0], tile[1]));
			hand.append(button);
		});
		return hand;
	}

	function renderSeat(seat: Seat, width: number): HTMLElement {
		const node = el("div", `seat ${seat === CHILD ? "left" : "right"}`);
		node.dataset.seat = String(seat);
		if (game.turn === seat && !game.outcome) node.classList.add("lit");
		node.append(figure(seat, mode, seatMood(seat)), renderHand(seat, width));
		return node;
	}

	function renderLine(band: HTMLElement): void {
		band.replaceChildren();
		if (game.line.length === 0) return;
		const open = selected === null ? [] : childEnds(selected);
		const choosing = open.length > 1;
		type Item = { length: number; node: HTMLElement };
		const endButton = (end: End): Item => {
			const button = el("button", "end");
			button.type = "button";
			button.dataset.end = end;
			button.setAttribute("aria-label", end);
			const lit = choosing && open.includes(end);
			button.classList.toggle("open", lit);
			button.disabled = !lit;
			return { length: 1, node: button };
		};
		const tiles = game.line.map((tile: Tile): Item => {
			const isDouble = tile[0] === tile[1];
			const node = el(
				"div",
				isDouble ? "tile line-tile double" : "tile line-tile",
			);
			node.dataset.tile = `${tile[0]}-${tile[1]}`;
			node.append(renderTileFace(tile[0], tile[1]));
			return { length: isDouble ? 1 : 2, node };
		});
		const items = [endButton("left"), ...tiles, endButton("right")];
		const width = (band.clientWidth || FALLBACK_WIDTH) - 32;
		const layout = layoutLine(
			items.map((item) => item.length),
			width,
		);
		band.style.setProperty("--half", `${layout.half}px`);
		for (const indexes of layout.rows) {
			const row = el("div", "row");
			row.append(...indexes.map((i) => (items[i] as Item).node));
			band.append(row);
		}
	}

	function renderResult(): HTMLElement | null {
		const outcome = game.outcome;
		if (!outcome) return null;
		const card = el("div", "result");
		card.setAttribute("role", "dialog");
		const winners = el("div", "winners");
		for (const seat of outcome.winners) {
			// The big celebration is only ever for a child; Ezana cheers small.
			const big = isHuman(seat);
			const winner = el("div", big ? "winner celebration" : "winner kind");
			winner.dataset.winner = String(seat);
			if (big) {
				// The six pip symbols ring the winner.
				for (let n = 1; n <= 6; n++) {
					const mark = el("span", "pip-symbol");
					mark.dataset.symbol = String(n);
					mark.style.setProperty("--i", String(n - 1));
					mark.style.color = symbolColor(n);
					mark.innerHTML = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${SYMBOLS[n]?.markup ?? ""}</svg>`;
					winner.append(mark);
				}
			}
			winner.append(figure(seat, mode, "cheer"));
			winners.append(winner);
		}
		for (const seat of [CHILD, BOT]) {
			if (outcome.winners.includes(seat) || !isHuman(seat)) continue;
			const loser = el("div", "loser");
			loser.dataset.loser = String(seat);
			loser.append(figure(seat, mode, "good-sport"));
			winners.append(loser);
		}
		const again = el("button", "again");
		again.type = "button";
		again.dataset.action = "seeds";
		again.setAttribute("aria-label", "Pick a seed");
		again.append(icon(AGAIN_SVG));
		card.append(winners, again);
		return card;
	}

	/** Offer a seed to each child, in pick order, and keep them until picked. */
	function offerSeeds(): void {
		const outcome = game.outcome;
		if (!outcome) return;
		const order = pickOrder(mode === "pass", outcome.winners, opener);
		savePending([...loadPending(), ...order.map(() => drawOffer(rng))]);
	}

	function renderSeeds(): HTMLElement {
		const screen = el("div", "seeds");
		const [offer] = loadPending();
		if (offer) {
			if (mode === "bot") {
				const cheer = el("div", "seed-cheer");
				cheer.append(figure(BOT, mode, "cheer"));
				screen.append(cheer);
			}
			screen.append(renderOffer(offer));
		}
		return screen;
	}

	function renderStart(): HTMLElement {
		const screen = el("div", "start");
		const buttons = el("div", "mode-buttons");
		const choices: [Mode, Seat[]][] = [
			["bot", [BOT]],
			["pass", [CHILD, BOT]],
		];
		for (const [choice, faces] of choices) {
			const button = el("button", `mode-button ${choice}`);
			button.type = "button";
			button.dataset.mode = choice;
			button.setAttribute("aria-label", choice);
			for (const face of faces) button.append(figure(face, choice));
			buttons.append(button);
		}
		screen.append(renderMeadow(), buttons, renderGear());
		if (panelOpen) screen.append(renderPanel());
		return screen;
	}

	function renderGear(): HTMLElement {
		const button = el("button", "gear-button");
		button.type = "button";
		button.dataset.action = "gear";
		button.setAttribute("aria-label", "Grown-ups");
		button.innerHTML = RING_SVG.replace("house-ring", "gear-ring") + GEAR_SVG;
		if (gateStart !== null) {
			button.classList.add("holding");
			button
				.querySelector<SVGElement>("circle")
				?.style.setProperty("animation-delay", `-${Date.now() - gateStart}ms`);
		}
		return button;
	}

	function endGate(): void {
		clearTimeout(gateTimer);
		gateTimer = undefined;
		if (gateStart === null) return;
		gateStart = null;
		root.querySelector(".gear-button")?.classList.remove("holding");
	}

	function closePanel(): void {
		clearTimeout(panelTimer);
		panelOpen = false;
		quiz = null;
		if (mode === null) render();
	}

	/** Any touch restarts the quiet minute. */
	function touchPanel(): void {
		clearTimeout(panelTimer);
		if (panelOpen) panelTimer = setTimeout(closePanel, PANEL_IDLE_MS);
	}

	function renderQuiz(current: Quiz): HTMLElement {
		const panel = el("div", "panel");
		panel.setAttribute("role", "dialog");
		panel.setAttribute("aria-label", "Start a new meadow");
		const question = el("div", "quiz-question");
		question.textContent = `${current.a} × ${current.b}`;
		const answers = el("div", "quiz-answers");
		for (const n of current.choices) {
			const button = el("button", "quiz-answer");
			button.type = "button";
			button.dataset.answer = String(n);
			button.textContent = String(n);
			answers.append(button);
		}
		panel.append(question, answers);
		return panel;
	}

	function renderPanel(): HTMLElement {
		if (quiz) return renderQuiz(quiz);
		const settings = loadSettings();
		const panel = el("div", "panel");
		panel.setAttribute("role", "dialog");
		panel.setAttribute("aria-label", "Grown-up settings");
		const onOff: [string, boolean][] = [
			["On", true],
			["Off", false],
		];
		const rows: [keyof Settings, string, [string, string | boolean][]][] = [
			["hints", "Hints", onOff],
			[
				"level",
				"Ezana plays",
				[
					["Easy", "easy"],
					["Clever", "clever"],
				],
			],
			["cover", "Cover hands when passing", onOff],
			["music", "Music", onOff],
		];
		for (const [key, text, choices] of rows) {
			const line = el("div", "setting");
			line.dataset.setting = key;
			const label = el("span", "setting-label");
			label.textContent = text;
			line.append(label);
			for (const [name, value] of choices) {
				const choice = el("button", "setting-choice");
				choice.type = "button";
				choice.dataset.value = String(value);
				choice.textContent = name;
				const on = settings[key] === value;
				choice.classList.toggle("on", on);
				choice.setAttribute("aria-pressed", String(on));
				line.append(choice);
			}
			panel.append(line);
		}
		const fresh = el("button", "panel-fresh");
		fresh.type = "button";
		fresh.dataset.action = "new-meadow";
		fresh.textContent = "Start a new meadow";
		panel.append(fresh);
		const close = el("button", "panel-close");
		close.type = "button";
		close.dataset.action = "close-panel";
		close.textContent = "Close";
		panel.append(close);
		return panel;
	}

	function onGateDown(event: Event): void {
		const target = event.target;
		if (!(target instanceof Element) || !target.closest(".gear-button")) return;
		if (gateStart !== null) return;
		gateStart = Date.now();
		root.querySelector(".gear-button")?.classList.add("holding");
		gateTimer = setTimeout(() => {
			endGate();
			panelOpen = true;
			touchPanel();
			render();
		}, GATE_HOLD_MS);
	}

	function renderPick(step: 0 | 1): HTMLElement {
		const screen = el("div", "pick");
		const taken = step === 1 ? picks[CHILD] : null;
		const row = el("div", "choices");
		for (const id of PICKABLE) {
			const button = el("button", "choice");
			button.type = "button";
			button.dataset.pick = id;
			button.setAttribute("aria-label", id);
			button.disabled = id === taken;
			button.classList.toggle("selected", picks[step] === id);
			button.append(character(id, step === 0 ? CHILD : BOT, "pass"));
			row.append(button);
		}
		const go = el("button", "go");
		go.type = "button";
		go.dataset.action = "go";
		go.setAttribute("aria-label", "Play");
		go.append(icon(GO_SVG));
		screen.append(row, go);
		return screen;
	}

	function renderHouse(): HTMLElement {
		const button = el("button", "house-button");
		button.type = "button";
		button.dataset.action = "house";
		button.setAttribute("aria-label", "Home");
		button.innerHTML = RING_SVG + HOUSE_SVG;
		if (holdStart !== null) {
			// A redraw mid-hold: the ring carries on from where it was.
			button.classList.add("holding");
			const ring = button.querySelector<SVGElement>("circle");
			ring?.style.setProperty(
				"animation-delay",
				`-${Date.now() - holdStart}ms`,
			);
		}
		return button;
	}

	function endHold(): void {
		clearTimeout(holdTimer);
		holdTimer = undefined;
		if (holdStart === null) return;
		holdStart = null;
		root.querySelector(".house-button")?.classList.remove("holding");
	}

	/** Leave the game for the meadow: no seed, nothing saved. */
	function leaveGame(): void {
		endHold();
		clearTimeout(timer);
		clearTimeout(moodTimer);
		clearTimeout(movingTimer);
		clearTimeout(hintTimer);
		moving = false;
		justPlayed = null;
		selected = null;
		mode = null;
		render();
	}

	function onPointerDown(event: Event): void {
		const target = event.target;
		if (!(target instanceof Element) || !target.closest(".house-button")) {
			return;
		}
		if (holdStart !== null) return;
		holdStart = Date.now();
		root.querySelector(".house-button")?.classList.add("holding");
		holdTimer = setTimeout(leaveGame, HOUSE_HOLD_MS);
	}

	function renderCover(): HTMLElement {
		const card = el("button", "cover");
		card.type = "button";
		card.dataset.action = "reveal";
		card.setAttribute("aria-label", "Show hand");
		card.append(figure(game.turn, mode));
		return card;
	}

	function render(): void {
		if (seeding) {
			if (loadPending().length === 0) {
				seeding = false;
				mode = null;
			} else {
				stopMusic();
				root.replaceChildren(renderSeeds());
				return;
			}
		}
		if (mode === null) {
			stopMusic();
			root.replaceChildren(renderStart());
			const meadow = root.querySelector<HTMLElement>(".meadow");
			if (meadow) showNewest(meadow);
			return;
		}
		if (pickStep !== null) {
			stopMusic();
			root.replaceChildren(renderPick(pickStep));
			return;
		}
		if (game.outcome) stopMusic();
		else startMusic();
		const table = el("div", "table");
		const basket = el("div", "basket");
		basket.setAttribute("aria-label", String(game.boneyard.length));
		const count = el("span", "count");
		count.textContent = String(game.boneyard.length);
		basket.append(icon(BASKET_SVG), count);
		const band = el("div", "line");
		const seats = el("div", "seats");
		const seatWidth =
			(root.clientWidth || FALLBACK_WIDTH) / 2 - CHARACTER_SPACE;
		seats.append(renderSeat(CHILD, seatWidth), renderSeat(BOT, seatWidth));
		table.append(basket, band, seats);
		const result = renderResult();
		if (result) table.append(result);
		if (covered && !game.outcome) table.append(renderCover());
		if (!game.outcome) table.append(renderHouse());
		root.replaceChildren(table);
		renderLine(band);
		armHint();
		if (!game.outcome) resultShown = false;
		else if (result && !resultShown) {
			resultShown = true;
			offerSeeds();
			playResult(result);
		}
	}

	/** The result's motion, once per game, when its card first appears. */
	function playResult(card: HTMLElement): void {
		const reduced = prefersReducedMotion();
		cardGrow(card, reduced);
		for (const node of card.querySelectorAll<HTMLElement>(".winner")) {
			if (node.classList.contains("celebration")) celebrate(node, reduced);
			else hop(node, reduced);
		}
		for (const node of card.querySelectorAll<HTMLElement>(".loser")) {
			greatGame(node, reduced);
		}
	}

	function onClick(event: Event): void {
		const target = event.target;
		if (!(target instanceof Element)) return;
		if (
			target.closest("[data-mode],[data-pick]:not(:disabled),[data-action]")
		) {
			playEffect("tap");
		}
		if (panelOpen) {
			touchPanel();
			if (target.closest("[data-action=close-panel]")) {
				closePanel();
				return;
			}
			if (quiz) {
				const answer = target.closest<HTMLElement>("[data-answer]");
				if (!answer) return;
				if (Number(answer.dataset.answer) === quiz.a * quiz.b) {
					clearMeadow();
					seeding = false;
				}
				closePanel();
				render();
				return;
			}
			if (target.closest("[data-action=new-meadow]")) {
				quiz = newQuiz(rng);
				render();
				return;
			}
			const choice = target.closest<HTMLElement>(".setting-choice");
			const key = choice?.parentElement?.dataset.setting;
			const raw = choice?.dataset.value;
			if (key === "level") {
				saveSetting("level", raw === "clever" ? "clever" : "easy");
			} else if (key === "hints" || key === "cover" || key === "music") {
				saveSetting(key, raw === "true");
			}
			if (key) render();
			return;
		}
		const pick = target.closest<HTMLElement>("[data-mode]");
		if (pick && mode === null) {
			mode = pick.dataset.mode === "pass" ? "pass" : "bot";
			pickStep = 0;
			render();
			return;
		}
		if (seeding) {
			const seed = target.closest<HTMLElement>("[data-seed]")?.dataset.seed;
			if (seed) {
				pickSeed(seed);
				playEffect("plant");
				render();
			}
			return;
		}
		if (mode === null) return;
		if (pickStep !== null) {
			const choice = target.closest<HTMLButtonElement>("[data-pick]");
			const id = choice?.dataset.pick;
			if (choice && !choice.disabled && isPickable(id)) {
				picks[pickStep] = id;
				savePicks(picks);
				render();
			} else if (target.closest("[data-action=go]")) {
				if (mode === "pass" && pickStep === 0) {
					pickStep = 1;
					if (picks[1] === picks[0]) {
						picks[1] = PICKABLE.find((p) => p !== picks[0]) ?? picks[1];
					}
					render();
				} else {
					pickStep = null;
					startGame();
				}
			}
			return;
		}
		if (target.closest("[data-action=reveal]")) {
			covered = false;
			render();
			step();
			return;
		}
		if (target.closest("[data-action=seeds]")) {
			if (mode === "pass") opening = opening === CHILD ? BOT : CHILD;
			seeding = true;
			render();
			return;
		}
		if (!childCanTap()) return;
		const handButton = target.closest<HTMLElement>("[data-hand-index]");
		if (handButton) {
			// Only the player on turn plays from their own hand.
			const seat = handButton.closest<HTMLElement>("[data-seat]");
			if (seat?.dataset.seat !== String(game.turn)) return;
			const handIndex = Number(handButton.dataset.handIndex);
			const ends = childEnds(handIndex);
			if (ends.length === 0) {
				// Fits nowhere: a small shake, nothing else.
				shake(handButton, prefersReducedMotion());
				playEffect("nofit");
				return;
			}
			const [only, ...more] = ends;
			if (only && more.length === 0) {
				commit(play(game, { handIndex, end: only }));
				return;
			}
			selected = selected === handIndex ? null : handIndex;
			playEffect("tap");
			render();
			return;
		}
		const endButton = target.closest<HTMLElement>("[data-end]");
		if (endButton && selected !== null) {
			const end = endButton.dataset.end as End;
			if (childEnds(selected).includes(end)) {
				commit(play(game, { handIndex: selected, end }));
			}
		}
	}

	const onResize = () => render();
	root.addEventListener("click", onClick);
	root.addEventListener("pointerdown", onPointerDown);
	root.addEventListener("pointerdown", onGateDown);
	root.addEventListener("pointerdown", touchPanel);
	window.addEventListener("pointerup", endHold);
	window.addEventListener("pointercancel", endHold);
	window.addEventListener("pointerup", endGate);
	window.addEventListener("pointercancel", endGate);
	window.addEventListener("resize", onResize);
	render();
	step();

	return () => {
		clearTimeout(timer);
		clearTimeout(moodTimer);
		clearTimeout(movingTimer);
		clearTimeout(hintTimer);
		clearTimeout(holdTimer);
		clearTimeout(gateTimer);
		clearTimeout(panelTimer);
		stopMusic();
		root.removeEventListener("click", onClick);
		root.removeEventListener("pointerdown", onPointerDown);
		root.removeEventListener("pointerdown", onGateDown);
		root.removeEventListener("pointerdown", touchPanel);
		window.removeEventListener("pointerup", endHold);
		window.removeEventListener("pointercancel", endHold);
		window.removeEventListener("pointerup", endGate);
		window.removeEventListener("pointercancel", endGate);
		window.removeEventListener("resize", onResize);
	};
}
