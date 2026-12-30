// Balanced brackets checker: one true/false verdict per input line.
//
// The whole input is scanned as raw bytes, so no character decoding can
// invent or hide a bracket: the six bracket characters are single bytes
// in UTF-8, and every byte of any other character (emoji, look-alike
// brackets, a byte-order mark, NUL, separators) is simply not one of
// those six values and is ignored. A line ends at LF (byte 10) and
// nowhere else, so vertical tabs, form feeds and Unicode separators stay
// inside their line. Empty lines and lines with no bracket are balanced.
//
// Open brackets are kept on an explicit stack of the closing byte each
// one expects, so nesting 10,800 deep (or far deeper) costs array slots,
// not call-stack frames. A closer that does not match the top of the
// stack, a closer with nothing open, or openers left over at the LF make
// the line false; once a line is false its remaining bytes cannot change
// the verdict, so they are skipped until the next LF.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

// The input directory holds exactly one file, <id>.in; the answer goes
// to <id>.out in the output directory. Sorting keeps the choice the
// same on both graded runs even if a stray file ever sits beside it.
const inputName = readdirSync(inputDir)
  .filter((name) => name.endsWith('.in'))
  .sort()[0];
if (!inputName) throw new Error('no .in file in the input directory');
const data = readFileSync(join(inputDir, inputName));

const LF = 10;
const stack: number[] = []; // expected closing byte for each open bracket
const verdicts: string[] = [];
let bad = false; // the current line is already known unbalanced
let pending = false; // bytes seen since the last LF (a final line)

for (let i = 0; i < data.length; i++) {
  const byte = data[i];
  if (byte === LF) {
    verdicts.push(!bad && stack.length === 0 ? 'true\n' : 'false\n');
    stack.length = 0;
    bad = false;
    pending = false;
    continue;
  }
  pending = true;
  if (bad) continue;
  if (byte === 40) stack.push(41); // ( expects )
  else if (byte === 91) stack.push(93); // [ expects ]
  else if (byte === 123) stack.push(125); // { expects }
  else if (byte === 41 || byte === 93 || byte === 125) {
    if (stack.pop() !== byte) bad = true;
  }
  // Every other byte is ignored entirely.
}

// The brief ends every line with an LF, so this only fires on a file
// whose last line lacks one; an empty file yields no verdict at all.
if (pending) {
  verdicts.push(!bad && stack.length === 0 ? 'true\n' : 'false\n');
}

mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, inputName.slice(0, -3) + '.out'), verdicts.join(''));
