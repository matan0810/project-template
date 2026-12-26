-- What the daily check reads (.github/workflows/daily.yml), and nothing of anybody in either.

-- The server's own failures: which address, as the code writes it (`/admin/errors/:id`), and the
-- class of the error. No id, no query, no message and nothing of whoever met it.
CREATE TABLE server_errors (
  path TEXT NOT NULL,
  kind TEXT NOT NULL,
  count INTEGER NOT NULL,
  first_at INTEGER NOT NULL,
  last_at INTEGER NOT NULL,
  PRIMARY KEY (path, kind)
) WITHOUT ROWID;

-- How many requests were refused in a day for passing a limit.
CREATE TABLE refusals (
  day TEXT PRIMARY KEY,
  count INTEGER NOT NULL
) WITHOUT ROWID;
