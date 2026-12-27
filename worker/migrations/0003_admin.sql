-- What an admin sets for the whole site (shared/admin.ts): the message to everyone, and signing in
-- being stopped. One row each; the message goes once `until` has passed.
CREATE TABLE site_state (
  key TEXT PRIMARY KEY CHECK (key IN ('message', 'pause')),
  -- As JSON, checked when written and when read.
  body TEXT NOT NULL,
  -- Null for what stays until an admin changes it.
  until INTEGER
) WITHOUT ROWID;

-- What admins did: what, when, and the code of the account that did it, which goes with the
-- account. Never the words of a message, nor anything of anybody else.
CREATE TABLE admin_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  by_code TEXT,
  act TEXT NOT NULL
);
CREATE INDEX admin_log_by ON admin_log (by_code);
