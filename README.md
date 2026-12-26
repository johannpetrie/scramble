# Scramble

A daily word unscrambling game.

- The first row is filled in with the letters of a 7 letter word, mixed up.
- Some days 1 or 2 of those letters are swapped for fakes, so you have to find the missing ones yourself.
- The first row is colored as if it was a guess: green is the right spot, yellow is the wrong spot, gray is not in the word.
- You get 4 guesses after that. Each guess must be a real word and can use any letters.
- There is one scramble per day, and it is the same for everyone. A new one starts at midnight, local time.

## Play offline on Windows

1. Download [Scramble.exe](https://github.com/johannpetrie/scramble/raw/main/Scramble.exe).
2. Double click it to play.

That one file is the whole game. There is nothing to install and it works without internet. You still get a new scramble every day, the same one as everyone else, and your stats are saved on your PC.

- Windows may say "Windows protected your PC" the first time, because the exe isn't signed. Click **More info**, then **Run anyway**.
- It needs 64-bit Windows 10 or 11.
- Only the word definitions need internet.

On Mac or Linux, download [Scramble.html](https://github.com/johannpetrie/scramble/raw/main/Scramble.html) (right click, save link as) and open it in a browser. It works offline too.

## Running it from the source

```
npm install
npm run dev
```

`npm run build` puts the finished site in `dist`. It can be hosted at any address.

`npm run build:offline` rebuilds `Scramble.html` and `Scramble.exe`. Run it after changing the game, because they don't update by themselves. The exe can only be built on Windows.

## Changing the rules

These are all in `src/utils.ts`:

- `GUESSES`: the number of guesses. If you change it, also update `PRAISE`, the `guesses` in `Stats` and the `Guesses` type in `src/types.d.ts`.
- `FAKE_COUNTS`: how many letters a day can have swapped for fakes. One entry is picked at random each day.
- `FAKE_LETTERS`: which letters can be used as fakes.
- `start` in `modeData`: the date of Scramble #1.

## License

GPL-3.0, see `LICENCE` and `NOTICE`. The word lists have their own licenses, see `WORDLIST_LICENSE.txt`.
