<script lang="ts">
	import { COLS, GUESSES } from "../../utils";

	import { Tile } from "../board";
	export let visible: boolean;
</script>

<h3>how to play</h3>
<div>Unscramble the {COLS} letter word in {GUESSES} tries.</div>
<div>
	The first row is filled in for you with the letters of the word, mixed up. Watch out, some days
	1 or 2 of them are swapped for <strong>fake letters</strong>.
</div>
<div>
	Each guess must be a valid {COLS} letter word. It can use any letters. Hit the enter button to
	submit.
</div>
<div>
	The color of the tiles in the first row and in each of your guesses shows how close it is to the
	word.
</div>
<div class:complete={visible} class="examples">
	<div><strong>Examples</strong></div>
	<div class="row">
		<Tile value="w" state="🟩" />
		<Tile value="e" state="🔳" />
		<Tile value="a" state="🔳" />
		<Tile value="t" state="🔳" />
		<Tile value="h" state="🔳" />
		<Tile value="e" state="🔳" />
		<Tile value="r" state="🔳" />
	</div>
	<div>The letter <strong>W</strong> is in the word and in the correct spot.</div>
	<div class="row">
		<Tile value="p" state="🔳" />
		<Tile value="i" state="🟨" />
		<Tile value="c" state="🔳" />
		<Tile value="t" state="🔳" />
		<Tile value="u" state="🔳" />
		<Tile value="r" state="🔳" />
		<Tile value="e" state="🔳" />
	</div>
	<div>The letter <strong>I</strong> is in the word but in the wrong spot.</div>
	<div class="row">
		<Tile value="v" state="🔳" />
		<Tile value="a" state="🔳" />
		<Tile value="g" state="🔳" />
		<Tile value="u" state="⬛" />
		<Tile value="e" state="🔳" />
		<Tile value="l" state="🔳" />
		<Tile value="y" state="🔳" />
	</div>
	<div>The letter <strong>U</strong> is not in the word in any spot.</div>
</div>
<div>
	There is a new scramble every day.
	<br /><br />
	Open the settings menu to see some of the additional features.
</div>

<style lang="scss">
	div {
		margin: 14px 0;
	}
	.examples {
		border-top: 1px solid var(--border-primary);
		border-bottom: 1px solid var(--border-primary);
		:global(.row > *) {
			height: 100%;
			aspect-ratio: 1;
		}
		&:not(.complete) :global(.row .back) {
			transition-delay: 0.3s;
		}
	}
	.row {
		height: min(40px, 10vw);
		display: flex;
		gap: 4px;
	}
</style>
