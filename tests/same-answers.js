// Checks that two builds search exactly alike: node tests/same-answers.js <one.js> <other.js>
// Every line both engines print must match, apart from the time a search took.
const path = require("path");
const POSITIONS = [
  "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
  "r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4", // mate in one
  "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", // castling both ways
  "rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3", // en passant
  "n1n5/PPPk4/8/8/8/8/4Kppp/5N1N b - - 0 1", // promotions
  "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1",
  "r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10",
  "8/8/4kpp1/3p1b2/p6P/2B5/6P1/6K1 b - - 0 47",
  "7k/5Q2/6K1/8/8/8/8/8 b - - 0 1", // stalemate
];
const SEARCHES = [["depth 1", 1], ["nodes 700", 1], ["nodes 2500", 2], ["nodes 20000", 2], ["depth 12", 3], ["nodes 120000", 1]];

async function answers(file) {
  const engine = require(path.resolve(file))();
  let lines = [], done;
  engine.listener = (message) => {
    // peck-engine sends the lines of one search together.
    const received = message.split("\n");
    lines.push(...received);
    if (/^(uciok|bestmove)/.test(received.at(-1))) done();
  };
  const until = (command) => new Promise((resolve) => { done = resolve; engine.processCommand(command); });
  await until("uci");
  engine.processCommand("setoption name Hash value 4");
  const all = [], start = performance.now();
  for (const fen of POSITIONS) {
    engine.processCommand("ucinewgame");
    // From here on the searches of a position share its hash, so a difference in one shows in the next too.
    for (const [search, multiPv] of SEARCHES) {
      engine.processCommand("setoption name MultiPV value " + multiPv);
      engine.processCommand("position fen " + fen);
      lines = [];
      await until("go " + search);
      all.push({ name: `${fen} | ${search}, ${multiPv} line(s)`, text: lines.join("\n").replace(/ (nps|time|hashfull) \d+/g, "") });
    }
  }
  return { all, ms: performance.now() - start };
}

(async () => {
  const [one, other] = [await answers(process.argv[2]), await answers(process.argv[3])];
  const different = one.all.filter(({ text }, i) => text !== other.all[i].text);
  for (const { name } of different) console.log("different:", name);
  console.log(`${one.all.length} searches, ${different.length} different. ${Math.round(one.ms)} ms against ${Math.round(other.ms)} ms.`);
  process.exit(different.length ? 1 : 0);
})();
