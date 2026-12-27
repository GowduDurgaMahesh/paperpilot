CREATE TABLE account_registrations (
 issuer TEXT NOT NULL,
 subject TEXT NOT NULL,
 profile_id TEXT NOT NULL UNIQUE,
 PRIMARY KEY(issuer,subject),
 FOREIGN KEY(profile_id) REFERENCES profiles(id) ON DELETE CASCADE DEFERRABLE INITIALLY DEFERRED
);
CREATE TRIGGER register_verified_identity AFTER INSERT ON account_registrations
BEGIN
 INSERT INTO profiles(id,full_name) VALUES (NEW.profile_id,'New researcher');
 INSERT INTO identities(issuer,subject,profile_id) VALUES (NEW.issuer,NEW.subject,NEW.profile_id);
END;
