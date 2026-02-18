
-- Create storage bucket for certificates
INSERT INTO storage.buckets (id, name, public) VALUES ('certificates', 'certificates', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to read certificates
CREATE POLICY "Certificates are publicly accessible"
ON storage.objects FOR SELECT
USING (bucket_id = 'certificates');

-- Allow authenticated and anon to upload certificates (edge function uses service role anyway)
CREATE POLICY "Anyone can upload certificates"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'certificates');

-- Allow updates
CREATE POLICY "Anyone can update certificates"
ON storage.objects FOR UPDATE
USING (bucket_id = 'certificates');
