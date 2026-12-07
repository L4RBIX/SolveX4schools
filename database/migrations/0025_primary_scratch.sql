-- 0025 — Primary ICT: Scratch work and its grading, grades 1–5
--
-- ── Why these are new tables and not rows in the learning ledger ────────────
--
-- The grade-9 ledger (learning_events, lesson_completions, learner state) is
-- built around one programme, its block ids and its verdict model: a trusted
-- judge, attribution of failure classes, independence evidence. None of that
-- describes a nine-year-old dragging blocks in Scratch, and bending it to fit
-- would put primary attempts into the evidence the grade-9 progression reads.
-- So primary work lives beside it, keyed by the same accounts and classes and
-- nothing else.
--
-- ── What is stored ──────────────────────────────────────────────────────────
--
-- primary_class_grades   which grade a class is (school_classes has no grade)
-- primary_projects       the learner's current Scratch project per task —
--                        the autosave, so closing the tab loses nothing
-- primary_attempts       every check: what was submitted, what the grader
--                        said. Append-only. The teacher view reads this.
--
-- The project bytes are an .sb3 (a zip of project.json and the costumes the
-- child used). No name, no free text beyond what the child typed into Scratch.

begin;

create table if not exists primary_class_grades (
  school_id  text not null,
  class_id   text not null,
  grade      smallint not null check (grade between 1 and 5),
  primary key (school_id, class_id),
  foreign key (school_id, class_id) references school_classes(school_id, class_id) on delete cascade
);

comment on table primary_class_grades is
  'The grade of a primary class. A class without a row is not a primary class '
  'and sees no primary lessons.';

create table if not exists primary_projects (
  user_id    uuid not null references school_accounts(user_id) on delete cascade,
  task_id    text not null check (char_length(task_id) between 1 and 128),
  sb3        bytea not null check (octet_length(sb3) <= 10485760),
  updated_at timestamptz not null default now(),
  primary key (user_id, task_id)
);

comment on column primary_projects.sb3 is
  'Capped at 10 MB. A Scratch project from a lesson is tens of kilobytes; one '
  'that is not has had a video or a photo library dragged into it, and storing '
  'that is not the job of the autosave.';

create table if not exists primary_attempts (
  attempt_id  uuid primary key,
  user_id     uuid not null references school_accounts(user_id) on delete cascade,
  school_id   text not null,
  class_id    text,
  task_id     text not null check (char_length(task_id) between 1 and 128),
  lesson_id   text not null check (char_length(lesson_id) between 1 and 128),
  -- The learning objective code from the KTP, e.g. '4.4.3.1'.
  objective   text not null check (objective ~ '^[1-5](\.[0-9]+){3}$'),
  kind        text not null check (kind in ('scratch', 'choice', 'order')),
  passed      boolean not null,
  -- choice/order: the learner's answer. scratch: null (the project is in sb3).
  answer      jsonb,
  -- The grader's result: which checks passed, the feedback shown.
  result      jsonb not null,
  sb3         bytea check (sb3 is null or octet_length(sb3) <= 10485760),
  created_at  timestamptz not null default now()
);

create index if not exists primary_attempts_user_task_idx
  on primary_attempts (user_id, task_id, created_at);
create index if not exists primary_attempts_class_idx
  on primary_attempts (school_id, class_id, objective);

comment on table primary_attempts is
  'One row per press of Check. Append-only: a later pass does not erase the '
  'tries before it, because how many tries it took is what a teacher reads.';

-- Same posture as every other table: no policies, no grants. The server
-- connects as the owner; the Supabase API roles see nothing.
alter table primary_class_grades enable row level security;
alter table primary_projects     enable row level security;
alter table primary_attempts     enable row level security;

revoke all on primary_class_grades from anon, authenticated;
revoke all on primary_projects     from anon, authenticated;
revoke all on primary_attempts     from anon, authenticated;

commit;
