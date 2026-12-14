PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS release(id TEXT PRIMARY KEY, version INTEGER NOT NULL CHECK(version>0));
CREATE TABLE IF NOT EXISTS foods(
 id TEXT PRIMARY KEY, category TEXT NOT NULL, name TEXT NOT NULL UNIQUE,
 data TEXT NOT NULL CHECK(json_valid(data) AND json_extract(data,'$.serving')>0)
);
CREATE INDEX IF NOT EXISTS category_name ON foods(category, name);
CREATE TABLE IF NOT EXISTS nutrients(
 food TEXT REFERENCES foods(id) ON DELETE CASCADE,
 nutrient TEXT NOT NULL, amount REAL CHECK(amount>=0), PRIMARY KEY(food,nutrient)
);
CREATE TABLE IF NOT EXISTS exclusions(food TEXT REFERENCES foods(id) ON DELETE CASCADE,
 allergen TEXT NOT NULL, PRIMARY KEY(food,allergen));
PRAGMA user_version=1;
