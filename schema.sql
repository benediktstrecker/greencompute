CREATE TABLE IF NOT EXISTS feedback (
 id TEXT PRIMARY KEY NOT NULL,
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
 perspective TEXT NOT NULL CHECK (perspective IN ('energie','ki')),
 level TEXT NOT NULL,
 stars INTEGER NOT NULL CHECK (stars BETWEEN 0 AND 5),
 barriers TEXT NOT NULL CHECK (json_valid(barriers)),
 model TEXT,
 comment TEXT CHECK (length(comment)<=1500),
 scenario TEXT NOT NULL CHECK (json_valid(scenario)),
 result TEXT NOT NULL CHECK (json_valid(result)),
 consent_version TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS feedback_date ON feedback(created_at);
CREATE VIEW IF NOT EXISTS auswertung AS
 SELECT perspective,level,COUNT(*) AS anzahl,ROUND(AVG(stars),2) AS sterne
 FROM feedback GROUP BY perspective,level;
