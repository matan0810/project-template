-- What an admin sets for the whole site (shared/admin.ts): the message to everyone, and signing in
-- being stopped. One row each; the message goes once `until` has passed.
CREATE TABLE site_state (
  key TEXT PRIMARY KEY CHECK (key IN ('message', 'pause')),
  -- As JSON, checked when written and when read.
  body TEXT NOT NULL,
  -- Null for what stays until an admin changes it.
  until INTEGER
) WITHOUT ROWID;

-- What admins did: the act and its time. Never by whom or to whom, nor the words of a message.
CREATE TABLE admin_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  act TEXT NOT NULL
);
