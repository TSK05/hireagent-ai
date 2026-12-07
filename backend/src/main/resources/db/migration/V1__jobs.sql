CREATE TABLE jobs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  title varchar(200) NOT NULL,
  company varchar(150) NOT NULL,
  location varchar(200) NOT NULL,
  url varchar(2000) NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  source varchar(50) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'REVIEW' CHECK (status IN ('REVIEW','READY','APPLIED','INTERVIEW','REJECTED','SKIPPED')),
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
  draft text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX jobs_status_idx ON jobs(status, created_at DESC);
