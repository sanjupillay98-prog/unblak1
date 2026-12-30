CREATE TABLE IF NOT EXISTS content_revisions (
 revision INTEGER PRIMARY KEY, draft TEXT NOT NULL, published TEXT NOT NULL,
 action TEXT NOT NULL CHECK(action IN ('baseline','draft','publish')),
 created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT OR IGNORE INTO content_revisions(revision,draft,published,action)
 SELECT revision,draft,published,'baseline' FROM site_content WHERE id=1;
CREATE TRIGGER IF NOT EXISTS cms_revision_insert AFTER INSERT ON site_content BEGIN
 INSERT INTO content_revisions(revision,draft,published,action) VALUES(NEW.revision,NEW.draft,NEW.published,NEW.last_action);
END;
CREATE TRIGGER IF NOT EXISTS cms_revision_update AFTER UPDATE OF revision ON site_content
WHEN OLD.revision <> NEW.revision BEGIN
 INSERT INTO content_revisions(revision,draft,published,action) VALUES(NEW.revision,NEW.draft,NEW.published,NEW.last_action);
END;
