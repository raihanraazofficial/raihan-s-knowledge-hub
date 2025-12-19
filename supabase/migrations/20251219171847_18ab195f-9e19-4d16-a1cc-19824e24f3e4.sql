-- Extend app_role enum with new roles
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'student';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'teacher';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'researcher';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'engineer';
ALTER TYPE app_role ADD VALUE IF NOT EXISTS 'blogger';