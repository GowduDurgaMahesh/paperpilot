-- Local proposal only; separate approval required for production.
CREATE TABLE interview_daily_budget (
 day INTEGER NOT NULL,
 scope TEXT NOT NULL,
 used INTEGER NOT NULL CHECK(used>=0),
 PRIMARY KEY(day,scope)
);
CREATE TABLE interview_request_rate (
 owner_id TEXT NOT NULL,
 minute INTEGER NOT NULL,
 used INTEGER NOT NULL CHECK(used>0),
 PRIMARY KEY(owner_id,minute)
);
CREATE INDEX interview_request_rate_expiry ON interview_request_rate(minute);
