-- 0028 — Primary: sign-in cards and picture codes, no shared passwords
--
-- A six-year-old cannot type a username and a password, and a class password
-- written on the board is everyone's password: whatever one child does is
-- recorded against another. So each primary learner gets two credentials of
-- their own, both issued and revoked by the teacher:
--
-- primary_login_cards    a personal card. Its QR code carries a 256-bit
--                        random token; only the token's sha256 is stored, so
--                        a database dump is not a stack of cards. Re-issuing
--                        replaces the hash, which is how a lost card stops
--                        working. The same row holds the child's picture
--                        code (three pictures of nine), scrypt-hashed, with a
--                        lockout: a picture code is short, so it is only ever
--                        accepted behind the class door below and after a few
--                        wrong tries it stops being accepted at all until the
--                        lock runs out or the teacher re-issues the card.
--
-- primary_class_doors    the class's sign-in page for picture codes, a random
--                        link the teacher shows on the board. Stored as is:
--                        the door shows first names and asks for a picture
--                        code, it does not sign anyone in by itself. The
--                        teacher can close it or change it.

begin;

create table if not exists primary_login_cards (
  user_id        uuid primary key references school_accounts(user_id) on delete cascade,
  token_hash     text not null unique check (char_length(token_hash) = 64),
  picture_hash   text not null,
  picture_salt   text not null,
  issued_at      timestamptz not null default now(),
  issued_by      uuid references school_accounts(user_id) on delete set null,
  failed_tries   smallint not null default 0,
  locked_until   timestamptz
);

comment on table primary_login_cards is
  'One card per primary learner. token_hash is sha256 of the QR token; the '
  'picture code is scrypt-hashed. Re-issuing replaces both.';

create table if not exists primary_class_doors (
  school_id   text not null,
  class_id    text not null,
  door        text not null unique check (door ~ '^[a-z0-9]{12,32}$'),
  created_at  timestamptz not null default now(),
  created_by  uuid references school_accounts(user_id) on delete set null,
  primary key (school_id, class_id),
  foreign key (school_id, class_id) references school_classes(school_id, class_id) on delete cascade
);

alter table primary_login_cards enable row level security;
alter table primary_class_doors enable row level security;
revoke all on primary_login_cards from anon, authenticated;
revoke all on primary_class_doors from anon, authenticated;

commit;
