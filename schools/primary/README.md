# Primary ICT, grades 1–5: Scratch inside the platform

The school's own KTP (state ICT programme, Russian stream) is the source of
truth. Every lesson names its KTP lesson numbers and date, and every task names
the one ЦО (learning objective) it produces evidence for.

## How it fits together

```
src/app/primary/                 learner home + lesson player (teachers: preview, nothing saved)
src/app/teacher/primary/         class view: tasks × learners, tries to pass, per-ЦО summary
src/app/api/primary/
  project/[taskId]               GET/PUT autosave (.sb3)
  check/[taskId]                 Check: .sb3 → grader worker; choice/order → server-side key
  class/[classId]                teacher: matrix (GET), class grade (PUT)
src/components/primary/          player, iframe bridge, scratchblocks renderer, teacher view
schools/primary/
  content/                       lessons (one file per KTP lesson), objectives (verbatim KTP)
  grader/                        headless scratch-vm grader: fake clock, headless renderer, checks
  store.ts, access.ts            SQL over migration 0025; who may see/record what
public/scratch/                  the editor (built from the fork, not committed)
vendor/scratch/                  grader VM bundle + worker (built, not committed)
```

The editor is the Scratch Foundation's `scratch-editor` (AGPL-3.0) from our fork
`~/solvex-scratch-editor`, branch `solvex`, served as static files in an iframe
and driven by `postMessage` (`src/playground/solvex.jsx` in the fork). The
platform never links its code. The AGPL still requires the fork's source to be
public for anyone who uses it; publish the fork before the pilot.

## Running locally

```bash
# once: build the editor and the grader VM in the fork
cd ~/solvex-scratch-editor/packages/scratch-gui && npm run build:solvex
cd ~/solvex-scratch-editor/packages/scratch-vm && ESBUILD=~/solvex4schools-scratch/node_modules/.bin/esbuild ./.solvex/build.sh

# once: mirror the Scratch asset library (1347 files, md5-verified)
node scripts/mirror-scratch-library.mjs

# copy them in (predev/prebuild do this when SCRATCH_EDITOR_DIR is set)
SCRATCH_EDITOR_DIR=~/solvex-scratch-editor npm run scratch:sync
npm run dev    # then /primary?grade=4 (anonymous in development = teacher preview)
```

A class becomes a primary class with `--grade` at provisioning, or from the
teacher's Scratch tab:

```bash
npx tsx scripts/provision-class.ts --school <SCHOOL_ID> --class 4a --class-name "4А" --grade 4 --teacher-name "…" --students 24
```

## Writing a task

A Scratch task is code (`grader/build-project.ts`): a starter, a reference that
must pass, and wrong programs that must fail **with the feedback written for
them**. `tests/primary/content.test.ts` grades all three for every task; a task
whose checks reject a correct child cannot ship. Feedback says where to look,
never the answer, and only the first failed check is shown.

## Known gaps

- Kazakh: every child-facing string has `kk` (a test enforces it), but all of
  it was written by an AI and waits for a native speaker — see
  `docs/primary/KAZAKH_REVIEW.md`. The teacher room is Russian only.
- `isTouchingColor` in the grader knows solid-colour costumes and backdrops
  (what the colour-sensor tasks use), not arbitrary bitmaps.
- Hosting, grader limits, isolation, load and E2E results:
  `docs/primary/PRODUCTION.md`. Serve `/scratch/` through a proxy with
  precompressed files before more than one or two classes start at once.
