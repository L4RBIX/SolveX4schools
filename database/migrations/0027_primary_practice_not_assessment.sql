-- 0027 — Primary ICT is practice, not the school's assessment
--
-- SolveX4Schools does not run official СОР or СОЧ: the school does, on its
-- own forms. What 0026 added for that — the teacher's points per СОР
-- descriptor — goes. Mock tests on the KTP's СОР/СОЧ rows are ordinary
-- practice: their attempts are rows in primary_attempts like any other.
--
-- primary_lesson_state stays: a teacher may still open or close a lesson for
-- a class; with no row, every lesson is open.

begin;

drop table if exists primary_sor_marks;

commit;
