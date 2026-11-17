# Quiz questions that need a human editor

Every question now has an `id`, `topic` and `source` in `src/config/quizConfig.json`.
The `source` links are general starting points (mostly Wikipedia) that I did not
open or check against each claim. Someone who knows the history should confirm
each fact and replace weak sources before this is shown as educational content.

## Wording that does not read as a question or is garbled

- `great-migration` — the question is hard to parse ("Wielki Ruch Z Północy",
  "po ewolucji rolnictwa"). The Great Migration was a move *from the South* to
  northern cities, not "from the North". The answer options also mix unrelated
  claims. Rewrite.
- `i-have-a-dream` — the opening quote includes invented lead-in text ("Znam
  dobrze ten trud...") presented as part of the speech. The options are very
  long and uneven. Use the real quotation only.
- `silk-vs-cotton` — "wytrzymałość w rozciągających się napięciach" is unclear,
  and the fact claims about silk and cotton need checking ("50% gąbczastszej
  struktury", water percentages). Typo in the fact: "maleήkie".
- `brown-v-board` — very long question and options. The fact says "zmieszać
  społeczeństwa", which overstates the ruling (it ended legal segregation in
  public schools).
- `denim` — the correct option contains a mangled mix of languages and a
  mistake ("Sarge de Nimes", "the Denim"). Also the fact mentions "gorączka
  złota" without support.
- `cotton-fiber` — typos ("po po rozkwitnięciu"), and "owoc ... włókna
  wyrastające na nasionach" should be checked for botanical accuracy.
- `harriet-tubman`, `mlk-nonviolence`, `rosa-parks` — long, flowery wording;
  claims like "ponad 70" and "uzbrojony szpieg" need a source check.

## Claims to verify

- `cotton-banknotes` — 75% cotton / 25% linen (US currency is 75% cotton,
  25% linen; confirm).
- `cotton-water` — "2700 litrów" per T-shirt and "3 lata picia wody".
- `cotton-gin` — "50 razy" faster.
- `cotton-production` — the question asks for the top *producer and
  consumer*; the fact says India overtook China in 2022 for production, which
  contradicts the marked answer (Chiny). Decide the year or reword.
- `carter-woodson` — Negro History Week 1926; confirm wording.
- `dred-scott` — the fact says he argued about three years in a free state;
  confirm details.
- `thurgood-marshall` — "ponad dwadzieścia lat" on the Court (about 24 years).
- `rosa-parks` — "pewnego czwartku" (it was Thursday 1 Dec 1955) and the
  381-day boycott.

## Other

- Only 20 questions. A 20-wave run uses all of them with no repeats; aim for
  60 or more.
- `correctIndex` is always one of the first three options in every question.
  The quiz shuffles choices, so this is fine, but check it is not accidentally
  always 1 or 2 in the file.
