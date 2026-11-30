CREATE TABLE IF NOT EXISTS visits (id TEXT PRIMARY KEY, start INTEGER, last INTEGER, country TEXT);
CREATE INDEX IF NOT EXISTS visits_start ON visits(start);
