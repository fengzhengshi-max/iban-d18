[![make.fun · u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/fengzhengshi-max/iban-d18/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/fengzhengshi-max/iban-d18/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9?utm_source=github&utm_medium=readme&utm_campaign=u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

# Fastest Bulk IBAN Checksum Validator

One pass over the input bytes in `main.ts` (plain JavaScript, run as
`node main.ts` on Node 22). It reads the only file in `/input`
(`MAKEFUN_INPUT_DIR` when set) and writes one answer line per input
line to the matching file in `/output` (`MAKEFUN_OUTPUT_DIR` when set).

For each line it skips spaces, upper-cases `a-z` on the fly, and:

- answers `XX INVALID` when the first two non-space characters are not
  both ASCII letters (empty and spaces-only lines included), skipping
  the rest of the line with a native `Buffer.indexOf` scan;
- requires two check digits, then a body of digits and letters, total
  length 15 to 34 characters;
- accumulates the body as the expanded digit string modulo 97
  (digit: `rem*10+d`, letter: `rem*100+v` with `v` from a 256-entry
  lookup table), reducing only when the accumulator passes 10^7, so
  there is no `BigInt`, no regular expression and no per-line string
  allocation;
- folds the first four characters in at the end arithmetically: they
  expand to six digits `tail`, and the line is valid when
  `(rem*27 + tail) % 97 === 1` (since 10^6 mod 97 = 27).

Answers are written as bytes into a preallocated buffer, so the whole
run is a single read, a single scan and a single write.

Verified against the kit's three public examples (brief, edges and the
~95k-line practice test), byte-identical to the reference outputs.
