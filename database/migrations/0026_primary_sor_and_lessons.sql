-- 0026 — Primary ICT: more task kinds, СОР marks, lesson management
--
-- primary_attempts.kind   adds 'match' (join pairs) and 'learn' (the lesson's
--                         opening explanation, done when the child presses
--                         «Понятно»; never evidence for an objective).
-- primary_sor_marks       the teacher's points for СОР descriptors the
--                         platform cannot score: building a robot, presenting
--                         a project. One row per learner × descriptor; a
--                         re-mark replaces it, and who marked it is kept.
-- primary_lesson_state    a teacher opening or closing a lesson for a class.
--                         No row means the default: lessons open, a СОР
--                         closed until the teacher opens it on the day.

begin;

alter table primary_attempts drop constraint if exists primary_attempts_kind_check;
alter table primary_attempts add constraint primary_attempts_kind_check
  check (kind in ('scratch', 'choice', 'order', 'match', 'learn'));

create table if not exists primary_sor_marks (
  school_id     text not null,
  class_id      text not null,
  user_id       uuid not null references school_accounts(user_id) on delete cascade,
  lesson_id     text not null check (char_length(lesson_id) between 1 and 128),
  descriptor_id text not null check (char_length(descriptor_id) between 1 and 128),
  points        smallint not null check (points between 0 and 10),
  marked_by     uuid references school_accounts(user_id) on delete set null,
  marked_at     timestamptz not null default now(),
  primary key (user_id, lesson_id, descriptor_id)
);

create index if not exists primary_sor_marks_class_idx on primary_sor_marks (school_id, class_id, lesson_id);

create table if not exists primary_lesson_state (
  school_id  text not null,
  class_id   text not null,
  lesson_id  text not null check (char_length(lesson_id) between 1 and 128),
  open       boolean not null,
  changed_by uuid references school_accounts(user_id) on delete set null,
  changed_at timestamptz not null default now(),
  primary key (school_id, class_id, lesson_id),
  foreign key (school_id, class_id) references school_classes(school_id, class_id) on delete cascade
);

alter table primary_sor_marks    enable row level security;
alter table primary_lesson_state enable row level security;
revoke all on primary_sor_marks    from anon, authenticated;
revoke all on primary_lesson_state from anon, authenticated;

commit;
