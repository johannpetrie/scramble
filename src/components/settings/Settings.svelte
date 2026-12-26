<script lang="ts">
	import { getContext, onMount } from "svelte";

	import { mode, settings } from "../../stores";
	import { GameState, STORAGE } from "../../utils";
	import type { Toaster } from "../widgets";
	import Setting from "./Setting.svelte";

	export let state: GameState;

	const toaster = getContext<Toaster>("toaster");

	let root: HTMLElement;
	onMount(() => {
		root = document.documentElement;
	});
	$: {
		if (root) {
			$settings.dark ? root.classList.remove("light") : root.classList.add("light");
			$settings.colorblind
				? root.classList.add("colorblind")
				: root.classList.remove("colorblind");
			localStorage.setItem(STORAGE.settings, $settings.toString());
		}
	}
</script>

<!-- not currently supported, see https://github.com/sveltejs/svelte/issues/3105 -->
<!-- <svelte:body class:light={!$settings.dark} class:colorblind={$settings.colorblind} /> -->
<div class="outer">
	<div class="settings-top">
		<h3>settings</h3>
		<!-- svelte-ignore a11y-click-events-have-key-events -->
		<div
			on:click={() => {
				if (!state.validHard) {
					toaster.pop("Game has already violated hard mode");
				}
			}}
		>
			<Setting bind:value={$settings.hard[$mode]} disabled={!state.validHard}>
				<svelte:fragment slot="title">Hard Mode</svelte:fragment>
				<svelte:fragment slot="desc">
					Any revealed hints must be used in subsequent guesses
				</svelte:fragment>
			</Setting>
		</div>
		<Setting bind:value={$settings.dark}>
			<svelte:fragment slot="title">Dark Theme</svelte:fragment>
		</Setting>
		<Setting bind:value={$settings.colorblind}>
			<svelte:fragment slot="title">Color Blind Mode</svelte:fragment>
			<svelte:fragment slot="desc">High contrast colors</svelte:fragment>
		</Setting>
	</div>
</div>

<style>
	.outer {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
	}
	:global(.settings-top > div) {
		padding: 16px 0;
		border-bottom: 1px solid var(--border-primary);
	}
</style>
