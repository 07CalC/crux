CREATE TABLE IF NOT EXISTS disciplines (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name NOT NULL,
    slug TEXT NOT NULL UNIQUE
);


CREATE INDEX IF NOT EXISTS idx_disciplines_slug ON disciplines(slug);

CREATE TABLE IF NOT EXISTS examinations (
    slug TEXT PRIMARY KEY UNIQUE,
    name TEXT NOT NULL UNIQUE,
    authority TEXT,
    website TEXT,
    description TEXT
);

CREATE TABLE IF NOT EXISTS counsellings (
    name TEXT PRIMARY KEY,
    website TEXT,
    authority TEXT,
    description TEXT,
    meta JSONB
);
