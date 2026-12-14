.bail on
PRAGMA foreign_keys=ON;
BEGIN;
CREATE TABLE region(id TEXT PRIMARY KEY, label TEXT NOT NULL, search_terms TEXT NOT NULL, phase TEXT NOT NULL);
CREATE TABLE motion(id TEXT PRIMARY KEY,label TEXT NOT NULL,source_url TEXT NOT NULL,scope TEXT NOT NULL);
CREATE TABLE region_motion(region TEXT REFERENCES region, motion TEXT REFERENCES motion,role TEXT CHECK(role IN ('observe','example')),ordinal INTEGER NOT NULL,state TEXT CHECK(state='mock'),PRIMARY KEY(region,role,ordinal));
CREATE TABLE region_structure(region TEXT REFERENCES region,fma TEXT,mesh_id TEXT NOT NULL,structure_en TEXT NOT NULL,PRIMARY KEY(region,fma));
CREATE TABLE motion_structure(
  motion TEXT REFERENCES motion, region TEXT, group_id TEXT NOT NULL, fma TEXT,
  right_file TEXT NOT NULL, left_file TEXT NOT NULL, source_url TEXT NOT NULL,
  PRIMARY KEY(motion,region,fma), FOREIGN KEY(region,fma) REFERENCES region_structure(region,fma)
);
CREATE TABLE paper(pmid TEXT PRIMARY KEY,year INTEGER NOT NULL,title TEXT NOT NULL,url TEXT NOT NULL,study_group TEXT NOT NULL,design TEXT,scope TEXT,population TEXT NOT NULL,finding TEXT NOT NULL,boundary TEXT NOT NULL,review_state TEXT CHECK(review_state IN ('context','hold','superseded','companion')),checked_on TEXT NOT NULL);
CREATE TABLE paper_region(region TEXT REFERENCES region,pmid TEXT REFERENCES paper,PRIMARY KEY(region,pmid));
.mode tabs
.import --skip 1 regions.tsv region
.import --skip 1 motions.tsv motion
.import --skip 1 region_motions.tsv region_motion
.import --skip 1 structures.tsv region_structure
.import --skip 1 motion_structures.tsv motion_structure
.import --skip 1 papers.tsv paper
.import --skip 1 paper_regions.tsv paper_region
CREATE VIEW edges AS
SELECT 'region:'||region src,'near' relation,'structure:'||fma dst FROM region_structure
UNION ALL SELECT 'region:'||region,role,'motion:'||motion FROM region_motion
UNION ALL SELECT 'motion:'||motion,'illustrates','structure:'||fma FROM motion_structure
UNION ALL SELECT 'paper:'||pmid,'indexed_for','region:'||region FROM paper_region
UNION ALL SELECT 'paper:'||pmid,'reported_in_group','group:'||study_group FROM paper
UNION ALL SELECT 'motion:'||id,'illustration_reference',source_url FROM motion;
CREATE VIEW coverage AS
SELECT r.id,r.label,r.phase,
(SELECT count(*) FROM region_structure s WHERE s.region=r.id) structures,
(SELECT count(DISTINCT motion) FROM region_motion m WHERE m.region=r.id) motions,
(SELECT count(*) FROM paper_region pr WHERE pr.region=r.id) papers,
(SELECT count(DISTINCT p.study_group) FROM paper_region pr JOIN paper p USING(pmid) WHERE pr.region=r.id AND p.review_state='context') context_groups
FROM region r;
COMMIT;
PRAGMA foreign_key_check;
CREATE VIEW search_queue AS
WITH tracks(track,terms) AS (
  VALUES ('safety','("red flags" OR "serious pathology" OR referral) AND (guideline[pt] OR systematic[sb])'),
         ('observation','("self assessment" OR "patient reported" OR "telehealth" OR "pain drawing") AND (validity OR reliability OR agreement)'),
         ('program','(exercise OR stretching OR strengthening OR "self management") AND (systematic[sb] OR guideline[pt] OR randomized controlled trial[pt])'),
         ('chiropractic','(chiropractic OR "manual therapy") AND (exercise OR advice OR "self management")'))
SELECT id,phase,track,search_terms||' AND '||terms AS pubmed_query
FROM region CROSS JOIN tracks
WHERE (phase='common' AND track='observation') OR (phase='record_only' AND track='safety') OR phase IN ('A','B','C');
