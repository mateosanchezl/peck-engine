# peck-engine

A modified [Stockfish](https://github.com/official-stockfish/Stockfish) 19 for reading many chess games in the browser. [Peck](https://peckchess.com) uses it to find the tactics you missed in your own games.

**This is not an official Stockfish build.** It is based on [Stockfish.js 19.0.1](https://github.com/nmrugg/stockfish.js/tree/v19.0.1), the WebAssembly port by Nathan Rugg and Chess.com. Please don't report its problems to either project.

It finds the same moves and scores as the build it comes from, line for line. It only gets there sooner when a game needs a hundred small searches rather than one long one:

| 45 games, 3 engines, Apple M5 Pro | Stockfish.js 19.0.1 lite | peck-engine 1.1.0 |
| --- | --- | --- |
| Chromium 156 | 27.7 ms a game | 14.9 ms |
| WebKit 27.2 | 28.8 ms | 16.5 ms |
| Firefox 157 | 30.5 ms | 19.4 ms |

## Should you use it?

Only for searches with a limit, such as `go nodes 2500` or `go depth 12`.

- **`stop` does nothing during a search.** The engine answers once the search is over. To cancel one, terminate its worker. For an analysis board, use Stockfish.js.
- **A search's lines arrive as one message**, its `info depth` lines and `bestmove` separated by `\n`. Split each message into lines before reading it. Nothing arrives while a search runs.
- **It needs relaxed SIMD:** Chrome 114, Firefox 146, Safari 27.3 or later. Keep Stockfish.js for older browsers. This tells them apart:

```js
// One function that uses the instruction the engine needs
const relaxedSimd = WebAssembly.validate(new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 19, 1, 17, 0,
  65, 0, 253, 15, 65, 0, 253, 15, 65, 0, 253, 15, 253, 147, 2, 11,
]))
```

## What changed

All changes were made on 25 December 2026 and are in the commits after the first one, which is Stockfish.js 19.0.1 as it was published. Changed code is marked `peck-engine`.

1. **No Asyncify** (`src/emscripten/wasm-makefile.mk`, `src/emscripten/extern-post.js`, `src/search.cpp`). It lets a search pause to read `stop`, and slows down all the rest.
2. **Relaxed SIMD** (`src/emscripten/wasm-makefile.mk`). Stockfish already has a path for its dot product. Its inputs stay between 0 and 127, where the result is the same on every processor.
3. **Less to do before a search and a game** (`src/search.cpp`, `src/search.h`, `src/history.h`). Stockfish refreshes two history tables as each search begins, and most of their entries stand for no possible move. Those are now left alone. `ucinewgame` used to refill about 27 MB of tables, and now refills only the parts that were written to.
4. **No clock in searches limited by nodes** (`src/search.cpp`). A short one used to read it at every node.
5. **Cheaper output** (`src/main.cpp`, `src/uci.cpp`). A search's lines are put together in one string and handed over at once.
6. **No sorting of root moves that are in order** (`src/search.cpp`).
7. **A name of its own.** The engine and its file say that they are modified.

The network is unchanged: `nn-61e7af4bb97d.nnue` by Chris Bao (sscg13). It is in `src/`, so the source is complete.

Only the lite single-threaded build is used and tested here.

## Build it

With Node and [Emscripten 6.0.9](https://emscripten.org/docs/getting_started/downloads.html) on the path:

```bash
scripts/build-peck.sh
```

This writes `stockfish-19-peck-2.js` and `.wasm` to `dist/`. The `.wasm` should match the one in the [release](https://github.com/mateosanchezl/peck-engine/releases) byte for byte. The `.js` does too, unless `terser` is installed, which makes it smaller.

To check that two builds search alike:

```bash
node tests/same-answers.js path/to/stockfish-19-lite-single.js dist/stockfish-19-peck-2.js
```

The original readme is in [README-stockfish.js.md](README-stockfish.js.md).

## Licence

GPL v3, as Stockfish: see [Copying.txt](Copying.txt). The authors are in [AUTHORS](AUTHORS). If you pass this engine on, changed or not, you must pass on its source under the same licence too.
