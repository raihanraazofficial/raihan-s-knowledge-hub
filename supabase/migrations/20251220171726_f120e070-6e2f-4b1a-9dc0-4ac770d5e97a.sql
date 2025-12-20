-- Remove the check constraint on reaction types to allow any value
ALTER TABLE public.post_reactions DROP CONSTRAINT IF EXISTS post_reactions_reaction_type_check;
ALTER TABLE public.project_reactions DROP CONSTRAINT IF EXISTS project_reactions_reaction_type_check;
ALTER TABLE public.publication_reactions DROP CONSTRAINT IF EXISTS publication_reactions_reaction_type_check;