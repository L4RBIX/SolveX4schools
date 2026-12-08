# Kazakh text: what a native reviewer must check

All Kazakh in the primary course was written by an AI, not by a native
speaker. It is complete, which a test enforces, but nobody has proofread it.
**Do not show it to the pilot classes until a Kazakh-speaking teacher has read
it.** This file says where the text lives and what to look for first.

## Where it is

| What | Where | Size |
| --- | --- | --- |
| Lesson text: titles, prompts, answers, hints, Scratch feedback | `schools/primary/content/lessons/*.ts`, the second argument of `t("ru", "kk")` | ~2050 strings in 53 lessons |
| Lesson player buttons and messages | `src/components/primary/lesson-player.tsx`, the `UI` table | ~35 |
| Lesson list page | `src/app/primary/page.tsx`, the `T` table | ~14 |
| "Scratch is opening" line | `src/components/primary/scratch-frame.tsx` | 1 |
| Picture captions and "show me" steps (stage G) | `g1-41` («Мысық», «Ит», «Көбелек»), `g1-47` («Жалаушаны бас», «Қара», «Тапсырмамен салыстыр»), hints of `g1-43-button` and `g2-41-menu` | ~8 |
| "Explain it another way" (stage H) | `UI.explain` / `UI.explaining` in the player; the mock provider's opener «Асықпай, тағы бір рет қарайық.» in `schools/primary/ai/provider.ts` | 3 |

Learning-objective wording (ЦО) comes from the KTP files and should match the
official Kazakh КТП where the school has it.

## Rules already applied

1. **Block names follow the Kazakh Scratch editor.** A child looks for the
   block in the palette by its name, so a hint must use the editor's exact
   words, even where they read oddly. The labels come from the editor's own kk
   locale (scratch-l10n):

   | Block | Editor label (kk) |
   | --- | --- |
   | move | «10 қадамға жылжу» |
   | repeat | «10 рет қайталау» |
   | forever | «әрқашан» |
   | repeat until | «… болғанға дейін қайталау» |
   | if / else | «егер …, онда» / «әйтпесе» |
   | touching | «[Стена]ге тиді ме?» |
   | change x / y | «x мәнін 10 ге өзгерту» / «y-ті 10 ге өзгерту» |
   | if on edge, bounce | «шетте болса, әрі итерілу» |
   | pen down | «қауырсынды түсіру» |
   | keys | «пробел», «нұсқары оңға / солға / жоғары / төмен» |
   | categories | «Қозғалыс», «Келбет», «Оқиғалар», «Басқару», «Сенсорлер», «Операторлар» |
   | start sound / play until done | «[Мяу] дыбысын баста» / «[Мяу] дыбысын ақталғанша ойна» |
   | change / set sound effect | «[лақтыру] әсерін 20ге өзерту» / «100ге [оң/сол қыздыру] әсерін беру» |
   | clear sound effects | «дыбыс эффектерін жою» |

   **The sound labels are broken in the editor itself.** Pitch is «лақтыру»
   ("throwing"), pan is «оң/сол қыздыру» ("heating left/right"), and "change"
   is misspelt «өзерту». Grade 5 lessons g5-39, g5-43-mock and g5-51 quote
   them as they are, because that is what the child sees in the palette.
   The real fix belongs in the editor locale; once it is fixed, update those
   three lessons in the same change.

   If the reviewer finds an editor label wrong, fix it upstream in
   scratch-l10n or in our editor fork. Don't change it only in the lessons, or
   the hint and the palette will disagree again.

2. **Sprite and variable names stay Russian** («Кот», «Робот», «Стена»,
   «скорость», «время») because the grader finds sprites by name. Where a child
   could reasonably rename a sprite into Kazakh, the task declares `aliases`.

3. **Phrases a child must make a sprite say are accepted in both languages**
   («Верно!» / «Дұрыс!», «Стена!» / «Қабырға!»). The one exception is where
   the starter project already contains the Russian block («Нашёл!» in g2-33):
   there the Kazakh text quotes the Russian words the child sees.

4. **Typed answers are numbers** («1 — иә, 2 — жоқ»), so a check never depends
   on how a child spells a Kazakh word.

## What to check first

1. **Grades 1–2: the youngest readers.** Short words, nothing a 6-year-old
   cannot sound out. The text is also read aloud by the "listen" button
   (browser speech synthesis), so check that it sounds right, not only that it
   reads right.
2. **Hints and Scratch feedback.** These are the sentences a child reads after
   a mistake. They must be kind, concrete and short.
3. **Mock-test titles:** «N-БЖБ-ға дайындық: …» and «Сынақ ТЖБ: N-тоқсан».
   Check that they match how the school names its СОР and СОЧ in Kazakh.
4. **Robotics terms** (датчик, жанасу датчигі, қашықтық датчигі, мотор,
   жылдамдық) against the school's robotics kit and textbook.
5. **What a real model writes in Kazakh.** With `PRIMARY_AI_PROVIDER` set to
   qwen or deepseek, the "explain it another way" text is model-written, live.
   It is checked for Kazakh letters, length and answer leaks, never for good
   Kazakh. Before turning a real provider on for kk classes, have the reviewer
   read about 30 real answers. The ops log keeps no text, so collect them on a
   test class.
6. **Suffixes after numbers and Latin letters** («x: -30-ға», «10-ға»). The
   AI's vowel harmony is often wrong here.

## How to fix and verify

Edit the kk string in place, then run:

```bash
npx vitest run tests/primary
```

The suite checks four things:
- every child-facing string has Kazakh (`has Kazakh for every text a child reads`);
- every wrong answer has a hint in both languages;
- every Scratch task's reference passes;
- every wrong program fails with its intended feedback.

It cannot check whether the Kazakh is good. Only the reviewer can.
