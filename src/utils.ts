import seedRandom from "seedrandom";
import { GameMode, ms } from "./enums";
import wordList from "./words_7";

/** The address added to shared results. The offline versions don't have one of their own. */
export const SITE = "johannpetrie.github.io/scramble";

/** The number of guesses the player gets */
export const GUESSES = 4;
/** The scramble takes up the first row */
export const ROWS = GUESSES + 1;
export const COLS = 7;

export const words = {
	...wordList,
	contains: (word: string) => {
		return wordList.words.includes(word) || wordList.valid.includes(word);
	},
};

class Tile {
	public value: string;
	public notSet: Set<string>;
	constructor() {
		this.notSet = new Set<string>();
	}
	not(char: string) {
		this.notSet.add(char);
	}
}

/**
 * Accumulates constraints from revealed board clues to filter candidate words.
 * Tracks per-position letter restrictions and global letter count requirements.
 */
class LetterClues {
	public letterCounts: Map<string, {count: number, exact: boolean}>;
	private notSet: Set<string>;
	public word: Tile[];
	constructor() {
		this.notSet = new Set<string>();
		this.letterCounts = new Map<string, {count: number, exact: boolean}>();
		this.word = [];
		for (let col = 0; col < COLS; ++col) {
			this.word.push(new Tile());
		}
	}
	/**
	 * Marks a letter's count as exact (whatever number it is currently set to is exactly how many times it appears).
	 * If the letter was never seen as yellow/green, excludes it globally.
	 */
	confirmCount(char: string) {
		let c = this.letterCounts.get(char);
		if (!c) {
			this.not(char);
		} else {
			c.exact = true;
		}
	}
	/** Returns whether a letter's count has been confirmed as exact. */
	countConfirmed(char: string) {
		const val = this.letterCounts.get(char);
		return val ? val.exact : false;
	}
	/** Sets or updates the known occurrence count for a letter. */
	setCount(char: string, count: number) {
		let c = this.letterCounts.get(char);
		if (!c) {
			this.letterCounts.set(char, {count, exact: false});
		} else {
			c.count = count;
		}
	}
	/** Adds a letter to the global exclusion list (not in the word at all). */
	not(char: string) {
		this.notSet.add(char);
	}
	/** Returns whether a letter is in the global exclusion list. */
	inGlobalNotList(char: string) {
		return this.notSet.has(char);
	}
	/** Returns the full set of letters excluded from a given position (global + position-specific). */
	lettersNotAt(pos: number) {
		return new Set([...this.notSet, ...this.word[pos].notSet]);
	}
}

export function getRowData(n: number, board: GameBoard) {
	const wd = new LetterClues();
	for (let row = 0; row < n; ++row) {
		const rowLetterCount = new Map<string, number>();
		const blackLetters = new Set<string>();
		for (let col = 0; col < COLS; ++col) {
			const state = board.state[row][col];
			const char = board.words[row][col];
			if (state === "⬛") {
				blackLetters.add(char);
				// if char isn't in the global not list add it to the not list for that position
				if (!wd.inGlobalNotList(char)) {
					wd.word[col].not(char);
				}
				continue;
			}
			rowLetterCount.set(char, (rowLetterCount.get(char) || 0) + 1);
			if (state === "🟩") {
				wd.word[col].value = char;
			}
			else {	// if (state === "🟨")
				wd.word[col].not(char);
			}
		}
		// Merge per-row counts, then confirm exact counts from black tiles
		for (const [char, count] of rowLetterCount) {
			wd.setCount(char, count);
		}
		for (const char of blackLetters) {
			wd.confirmCount(char);
		}
	}

	let exp = "";
	for (let pos = 0; pos < wd.word.length; ++pos) {
		exp += wd.word[pos].value ? wd.word[pos].value : `[^${[...wd.lettersNotAt(pos)].join("")}]`;
	}
	return (word: string) => {
		if (new RegExp(exp).test(word)) {
			const chars = word.split("");
			for (const letter of wd.letterCounts.keys()) {
				const occurrences = countOccurrences(chars, letter);
				const {count, exact} = wd.letterCounts.get(letter);
				if (!occurrences || (exact && occurrences !== count)) return false;
			}
			return true;
		}
		return false;
	};
}

function countOccurrences<T>(arr: T[], val: T) {
	return arr.reduce((count, v) => v === val ? count + 1 : count, 0);
}

export function contractNum(n: number) {
	switch (n % 10) {
		case 1: return `${n}st`;
		case 2: return `${n}nd`;
		case 3: return `${n}rd`;
		default: return `${n}th`;
	}
}

export const keys = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

/**
 * Return a deterministic number based on the given mode and current time.
 * @param mode - The mode
 */
export function newSeed(mode: GameMode) {
	const now = Date.now();
	switch (mode) {
		case GameMode.daily:
			// Adds time zone offset to UTC time, calculates how many days that falls after 1/1/1970
			// and returns the unix time for the beginning of that day.
			return Date.UTC(1970, 0, 1 + Math.floor((now - (new Date().getTimezoneOffset() * ms.MINUTE)) / ms.DAY));
	}
}

export const modeData: ModeData = {
	default: GameMode.daily,
	modes: [
		{
			name: "Daily",
			unit: ms.DAY,
			start: Date.UTC(2026, 11, 26),	// Scramble #1
			seed: newSeed(GameMode.daily),
			streak: true,
			useTimeZone: true,
		},
	]
};
/**
 * Return the word number for the given mode at the time that that mode's seed was set.
 * @param mode - The game mode
 */
export function getWordNumber(mode: GameMode) {
	return Math.round((modeData.modes[mode].seed - modeData.modes[mode].start) / modeData.modes[mode].unit) + 1;
}

/** Shuffle an array in place using the given random number generator. */
function shuffle<T>(arr: T[], rng: () => number) {
	for (let i = arr.length - 1; i > 0; --i) {
		const j = Math.floor(rng() * (i + 1));
		[arr[i], arr[j]] = [arr[j], arr[i]];
	}
	return arr;
}

/** Letters that can be used as fakes. Rare letters are left out because they are too easy to spot. */
const FAKE_LETTERS = "abcdefghiklmnoprstuvwy";
/** One of these is picked at random each day to decide how many letters are swapped for fakes. */
const FAKE_COUNTS = [0, 1, 1, 2, 2];
const SHUFFLE_ATTEMPTS = 50;

/** The answers in a random order that is the same for everyone. */
const answers = shuffle([...words.words], seedRandom("scramble-answers"));

/**
 * Return the answer and its scrambled letters for the given day. No answer comes up twice until all
 * of them have been used.
 * @param seed - The unix time of the beginning of the day
 */
export function getPuzzle(seed: number): Puzzle {
	const day = Math.round(seed / ms.DAY);
	const word = answers[day % answers.length];
	return { word, scramble: scrambleWord(word, seed) };
}

/**
 * Mix up the letters of a word, with some of them swapped for fake letters. The result is always
 * the same for a given word and seed. Fake letters never appear in the word, so they are always gray.
 */
export function scrambleWord(word: string, seed: number) {
	const rng = seedRandom(`${seed}-scramble`);
	const randomInt = (max: number) => Math.floor(rng() * max);

	const letters = word.split("");
	const available = FAKE_LETTERS.split("").filter((char) => !word.includes(char));
	const fakes = FAKE_COUNTS[randomInt(FAKE_COUNTS.length)];
	for (let i = 0; i < fakes; ++i) {
		letters.splice(randomInt(letters.length - i), 1);
		letters.push(...available.splice(randomInt(available.length), 1));
	}

	// Shuffle until at most 1 letter is in the right spot and the result isn't a real word
	let best = "";
	let bestScore = Infinity;
	for (let attempt = 0; attempt < SHUFFLE_ATTEMPTS && bestScore > 1; ++attempt) {
		const scramble = shuffle(letters, rng).join("");
		const inPlace = letters.filter((char, i) => char === word[i]).length;
		const score = inPlace + (words.contains(scramble) ? COLS : 0);
		if (score < bestScore) {
			bestScore = score;
			best = scramble;
		}
	}
	return best;
}

/** localStorage keys. Prefixed so they can't clash with other games on the same domain. */
export const STORAGE = {
	settings: "scramble-settings",
	state: "scramble-state",
	stats: "scramble-stats",
};

export const DELAY_INCREMENT = 200;

export const PRAISE = [
	"Genius",
	"Magnificent",
	"Impressive",
	"Phew",
];

abstract class Storable {
	toString() { return JSON.stringify(this); }
}

export class GameState extends Storable {
	public active: boolean;
	/** The number of rows filled in so far, including the scramble */
	public guesses: number;
	public validHard: boolean;
	public time: number;
	public wordNumber: number;
	public board: GameBoard;

	#valid = false;
	#mode: GameMode;

	constructor(mode: GameMode, puzzle: Puzzle, data?: string) {
		super();
		this.#mode = mode;
		if (data) {
			this.parse(data, puzzle);
		}
		if (!this.#valid) {
			this.active = true;
			this.guesses = 0;
			this.validHard = true;
			this.time = modeData.modes[mode].seed;
			this.wordNumber = getWordNumber(mode);
			this.board = {
				words: Array(ROWS).fill(""),
				state: Array.from({ length: ROWS }, () => (Array(COLS).fill("🔳"))),
			};
			// The scramble is played as if it was the first guess
			this.board.words[0] = puzzle.scramble;
			this.board.state[0] = this.guess(puzzle.word);
			this.guesses = 1;

			this.#valid = true;
		}
	}
	/** The number of guesses the player has made */
	get playerGuesses() {
		return this.guesses - 1;
	}
	get latestWord() {
		return this.board.words[this.guesses];
	}
	get lastState() {
		return this.board.state[this.guesses - 1];
	}
	get lastWord() {
		return this.board.words[this.guesses - 1];
	}
	/**
	* Returns an object containing the position of the character in the latest word that violates
	* hard mode, and what type of violation it is, if there is a violation.
	*/
	checkHardMode(): HardModeData {
		for (let i = 0; i < COLS; ++i) {
			if (this.board.state[this.guesses - 1][i] === "🟩" && this.board.words[this.guesses - 1][i] !== this.board.words[this.guesses][i]) {
				return { pos: i, char: this.board.words[this.guesses - 1][i], type: "🟩" };
			}
		}
		for (let i = 0; i < COLS; ++i) {
			if (this.board.state[this.guesses - 1][i] === "🟨" && !this.board.words[this.guesses].includes(this.board.words[this.guesses - 1][i])) {
				return { pos: i, char: this.board.words[this.guesses - 1][i], type: "🟨" };
			}
		}
		return { pos: -1, char: "", type: "⬛" };
	}
	guess(word: string) {
		const characters = word.split("");
		const result = Array<LetterState>(COLS).fill("⬛");
		for (let i = 0; i < COLS; ++i) {
			if (characters[i] === this.latestWord.charAt(i)) {
				result[i] = "🟩";
				characters[i] = "$";
			}
		}
		for (let i = 0; i < COLS; ++i) {
			const pos = characters.indexOf(this.latestWord[i]);
			if (result[i] !== "🟩" && pos >= 0) {
				characters[pos] = "$";
				result[i] = "🟨";
			}
		}
		return result;
	}
	private parse(str: string, puzzle: Puzzle) {
		const parsed = JSON.parse(str) as GameState;
		if (parsed.wordNumber !== getWordNumber(this.#mode)) return;
		if (parsed.board.words.length !== ROWS || parsed.board.words[0] !== puzzle.scramble) return;
		this.active = parsed.active;
		this.guesses = parsed.guesses;
		this.validHard = parsed.validHard;
		this.time = parsed.time;
		this.wordNumber = parsed.wordNumber;
		this.board = parsed.board;

		this.#valid = true;
	}
}

export class Settings extends Storable {
	public hard = new Array(modeData.modes.length).fill(false);
	public dark = true;
	public colorblind = false;
	/** 2: show the tutorial, 1: show the board tip, 0: done */
	public tutorial: 0 | 1 | 2 = 2;

	constructor(settings?: string) {
		super();
		if (settings) {
			const parsed = JSON.parse(settings) as Settings;
			this.hard = parsed.hard;
			this.dark = parsed.dark;
			this.colorblind = parsed.colorblind;
			this.tutorial = parsed.tutorial;
		}
	}
}

export class Stats extends Storable {
	public played = 0;
	public lastGame = 0;
	public guesses = {
		fail: 0,
		1: 0,
		2: 0,
		3: 0,
		4: 0,
	};
	public streak: number;
	public maxStreak: number;
	#hasStreak = false;

	constructor(param: string | GameMode) {
		super();
		if (typeof param === "string") {
			this.parse(param);
		} else if (modeData.modes[param].streak) {
			this.streak = 0;
			this.maxStreak = 0;
			this.#hasStreak = true;
		}
	}
	private parse(str: string) {
		const parsed = JSON.parse(str) as Stats;
		this.played = parsed.played;
		this.lastGame = parsed.lastGame;
		this.guesses = parsed.guesses;
		if (parsed.streak != undefined) {
			this.streak = parsed.streak;
			this.maxStreak = parsed.maxStreak;
			this.#hasStreak = true;
		}
	}
	/**
	 * IMPORTANT: When this method is called svelte will not register the update, so you need to set
	 * the variable that this object is assigned to equal to itself to force an update.
	 * Example: `states = states;`.
	 */
	addWin(guesses: number, mode: Mode) {
		++this.guesses[guesses];
		++this.played;
		if (this.#hasStreak) {
			this.streak = mode.seed - this.lastGame > mode.unit ? 1 : this.streak + 1;
			this.maxStreak = Math.max(this.streak, this.maxStreak);
		}
		this.lastGame = mode.seed;
	}
	/**
	 * IMPORTANT: When this method is called svelte will not register the update, so you need to set
	 * the variable that this object is assigned to equal to itself to force an update.
	 * Example: `states = states;`.
	 */
	addLoss(mode: Mode) {
		++this.guesses.fail;
		++this.played;
		if (this.#hasStreak) this.streak = 0;
		this.lastGame = mode.seed;
	}
	get hasStreak() { return this.#hasStreak; }
}

export class LetterStates {
	public a: LetterState = "🔳";
	public b: LetterState = "🔳";
	public c: LetterState = "🔳";
	public d: LetterState = "🔳";
	public e: LetterState = "🔳";
	public f: LetterState = "🔳";
	public g: LetterState = "🔳";
	public h: LetterState = "🔳";
	public i: LetterState = "🔳";
	public j: LetterState = "🔳";
	public k: LetterState = "🔳";
	public l: LetterState = "🔳";
	public m: LetterState = "🔳";
	public n: LetterState = "🔳";
	public o: LetterState = "🔳";
	public p: LetterState = "🔳";
	public q: LetterState = "🔳";
	public r: LetterState = "🔳";
	public s: LetterState = "🔳";
	public t: LetterState = "🔳";
	public u: LetterState = "🔳";
	public v: LetterState = "🔳";
	public w: LetterState = "🔳";
	public x: LetterState = "🔳";
	public y: LetterState = "🔳";
	public z: LetterState = "🔳";

	constructor(board?: GameBoard) {
		if (board) {
			for (let row = 0; row < ROWS; ++row) {
				for (let col = 0; col < board.words[row].length; ++col) {
					if (this[board.words[row][col]] === "🔳" || board.state[row][col] === "🟩") {
						this[board.words[row][col]] = board.state[row][col];
					}
				}
			}
		}
	};
	/**
	 * IMPORTANT: When this method is called svelte will not register the update, so you need to set
	 * the variable that this object is assigned to equal to itself to force an update.
	 * Example: `states = states;`.
	 */
	update(state: LetterState[], word: string) {
		state.forEach((e, i) => {
			const ls = this[word[i]];
			if (ls === "🔳" || e === "🟩") {
				this[word[i]] = e;
			}
		});

	}
}

export function timeRemaining(m: Mode) {
	if (m.useTimeZone) {
		return m.unit - (Date.now() - (m.seed + new Date().getTimezoneOffset() * ms.MINUTE));
	}
	return m.unit - (Date.now() - m.seed);
}

export function failed(s: GameState) {
	return !(s.active || (s.guesses > 0 && s.board.state[s.guesses - 1].join("") === "🟩".repeat(COLS)));
}