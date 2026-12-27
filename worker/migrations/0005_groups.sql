-- Groups, their members and their log (SERVER.md, "Roles" and "Invites"). A project's own tables
-- refer to a member with ON DELETE CASCADE, or SET NULL for what must stay without them.
CREATE TABLE groups (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  -- The invitation's secret, twice: a keyed hash that a join is checked against, and the secret
  -- itself encrypted under the Worker's key, for the admins to share again.
  invite_hash TEXT NOT NULL,
  invite_sealed TEXT NOT NULL,
  -- Goes up with every change (worker/src/groups/change.ts).
  version INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);

CREATE TABLE members (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
  -- Null while the nickname waits for its person.
  user TEXT REFERENCES users (id),
  nickname TEXT NOT NULL COLLATE NOCASE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'member')),
  joined_at INTEGER NOT NULL,
  -- Out of the group and hidden since then: deleted for good once its time is up (cleanup.ts).
  removed_at INTEGER,
  CHECK (removed_at IS NULL OR (user IS NULL AND role = 'member')),
  UNIQUE (group_id, nickname),
  UNIQUE (group_id, user)
);
CREATE INDEX members_user ON members (user);
CREATE INDEX members_removed ON members (removed_at);
CREATE UNIQUE INDEX members_owner ON members (group_id) WHERE role = 'owner';

-- Who did what in a group, by members' ids: a deleted member's lines stay, with nobody in them.
CREATE TABLE audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  group_id TEXT NOT NULL REFERENCES groups (id) ON DELETE CASCADE,
  at INTEGER NOT NULL,
  action TEXT NOT NULL,
  actor TEXT REFERENCES members (id) ON DELETE SET NULL,
  subject TEXT REFERENCES members (id) ON DELETE SET NULL
);
CREATE INDEX audit_group ON audit (group_id, id);
CREATE INDEX audit_at ON audit (at);
CREATE INDEX audit_actor ON audit (actor);
CREATE INDEX audit_subject ON audit (subject);
