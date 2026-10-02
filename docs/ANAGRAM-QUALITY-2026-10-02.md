# Fairer Arabic anagram puzzles — 2026-10-02

The multiple-choice anagram game previously selected two unrelated random words. Different-length distractors made answers trivial and a while-loop could hang when Math.random was deterministic.

New pure puzzle logic:
- every choice has the same character length as the target;
- distractors preferentially share letters with the target;
- every target is actually scrambled;
- immediate target repeats are excluded;
- no random-retry/while loops, including deterministic mocks;
- multiple rapid taps during feedback only count once.

No scoring scheme changes or data migrations. Three focused regression tests added. Editorial note: a simple short vocabulary list remains familiar over long play and is not a clinical test.
