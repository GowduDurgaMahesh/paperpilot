-- Local proposal only; separate approval required for production.
CREATE TABLE interview_daily_budget (
 day INTEGER NOT NULL,
 scope TEXT NOT NULL,
 used INTEGER NOT NULL CHECK(used>=0),
 PRIMARY KEY(day,scope)
);
