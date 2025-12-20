-- Add download_url column to digital_resources for storing downloadable file links
ALTER TABLE public.digital_resources 
ADD COLUMN IF NOT EXISTS download_url TEXT;

-- Add a comment to describe the column
COMMENT ON COLUMN public.digital_resources.download_url IS 'URL for digital product download (only for digital/non-physical products)';