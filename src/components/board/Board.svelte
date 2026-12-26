<script lang="ts">
	import { getRowData, words } from "../../utils";

	import Row from "./Row.svelte";
	import ContextMenu from "../widgets/ContextMenu.svelte";
	import { createEventDispatcher } from "svelte";
	import { scale } from "svelte/transition";

	export let value: string[];
	export let board: GameBoard;
	export let guesses: number;
	export let tutorial: boolean;
	export function shake(row: number) {
		rows[row].shake();
	}
	export function bounce(row: number) {
		rows[row].bounce();
	}
	export function hideCtx(e?: MouseEvent) {
		if (!e || !e.defaultPrevented) showCtx = false;
	}
	const dispatch = createEventDispatcher();

	let rows: Row[] = [];
	let showCtx = false;
	let possibleSolutions = 0; // The number of words that could be the final answer
	let validGuesses = 0; // possibleSolutions + the number of words that could be valid guesses but can't be the final answer
	let x = 0;
	let y = 0;
	let ctxWord = "";

	function context(cx: number, cy: number, num: number, val: string) {
		// The first row is the scramble, which isn't a real word
		if (num > 0 && guesses >= num) {
			x = cx;
			y = cy;
			showCtx = true;
			ctxWord = guesses > num ? val : "";

			const match = getRowData(num, board);
			possibleSolutions = words.words.filter((w) => match(w)).length;
			validGuesses = possibleSolutions + words.valid.filter((w) => match(w)).length;
		}
	}
</script>

{#if showCtx}
	<ContextMenu {possibleSolutions} {validGuesses} {x} {y} word={ctxWord} />
{/if}

<div class="board" on:touchmove|preventDefault>
	{#each value as _, i}
		<Row
			num={i}
			{guesses}
			bind:this={rows[i]}
			bind:value={value[i]}
			state={board.state[i]}
			on:ctx={(e) => context(e.detail.x, e.detail.y, i, value[i])}
		/>
	{/each}
	{#if tutorial}
		<div
			transition:scale
			class="tutorial"
			on:click={() => dispatch("closeTutPopUp")}
			on:keydown={() => dispatch("closeTutPopUp")}
		>
			double tap a row to see a word's definition, or how many words can be played there
			<span class="ok">OK</span>
		</div>
	{/if}
</div>

<style>
	.board {
		display: grid;
		grid-template-rows: repeat(var(--rows), 1fr);
		gap: 5.5px;
		/* The width follows from the height, so this also keeps the board from being wider than the game */
		max-height: min(420px, min(100vw, var(--game-width)) * var(--rows) / var(--cols));
		flex-grow: 1;
		aspect-ratio: var(--cols) / var(--rows);
		padding: 10px;
		position: relative;
	}
	.tutorial {
		top: calc(200 / var(--rows) * 1%);
	}
</style>
