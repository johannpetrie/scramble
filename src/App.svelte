<script context="module" lang="ts">
	import {
		modeData,
		getPuzzle,
		Stats,
		GameState,
		Settings,
		LetterStates,
		STORAGE,
	} from "./utils";
	import Game from "./components/Game.svelte";
	import { letterStates, settings, mode } from "./stores";
	import { Toaster } from "./components/widgets";
	import { setContext } from "svelte";

	document.title = "Scramble | A daily word unscrambling game";
</script>

<script lang="ts">
	export let version: string;
	setContext("version", version);
	let toaster: Toaster;

	settings.set(new Settings(localStorage.getItem(STORAGE.settings)));
	settings.subscribe((s) => localStorage.setItem(STORAGE.settings, JSON.stringify(s)));

	mode.set(modeData.default);
	let puzzle = getPuzzle(modeData.modes[$mode].seed);
	let stats = new Stats(localStorage.getItem(STORAGE.stats) || $mode);
	let state = new GameState($mode, puzzle, localStorage.getItem(STORAGE.state));
	letterStates.set(new LetterStates(state.board));

	$: localStorage.setItem(STORAGE.state, state.toString());
</script>

<Toaster bind:this={toaster} />
{#if toaster}
	<Game bind:stats bind:puzzle {toaster} bind:game={state} />
{/if}
