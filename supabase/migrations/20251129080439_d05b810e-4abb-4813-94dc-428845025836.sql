-- Add image_url column to messages table
ALTER TABLE public.messages 
ADD COLUMN image_url TEXT;

-- Create reactions table
CREATE TABLE public.message_reactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  message_id UUID NOT NULL REFERENCES public.messages(id) ON DELETE CASCADE,
  ip_address TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(message_id, ip_address)
);

-- Enable Row Level Security on reactions
ALTER TABLE public.message_reactions ENABLE ROW LEVEL SECURITY;

-- Allow anyone to view reactions
CREATE POLICY "Anyone can view reactions" 
ON public.message_reactions 
FOR SELECT 
USING (true);

-- Allow anyone to add reactions (using IP to prevent spam)
CREATE POLICY "Anyone can add reactions" 
ON public.message_reactions 
FOR INSERT 
WITH CHECK (true);

-- Allow anyone to remove their reactions
CREATE POLICY "Anyone can delete their reactions" 
ON public.message_reactions 
FOR DELETE 
USING (true);

-- Create index for faster reaction queries
CREATE INDEX idx_message_reactions_message_id ON public.message_reactions(message_id);

-- Create storage bucket for message images
INSERT INTO storage.buckets (id, name, public)
VALUES ('message-images', 'message-images', true);

-- Storage policies for message images
CREATE POLICY "Anyone can view message images" 
ON storage.objects 
FOR SELECT 
USING (bucket_id = 'message-images');

CREATE POLICY "Authenticated users can upload message images" 
ON storage.objects 
FOR INSERT 
WITH CHECK (
  bucket_id = 'message-images' 
  AND auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can update their message images" 
ON storage.objects 
FOR UPDATE 
USING (bucket_id = 'message-images' AND auth.role() = 'authenticated');

CREATE POLICY "Authenticated users can delete message images" 
ON storage.objects 
FOR DELETE 
USING (bucket_id = 'message-images' AND auth.role() = 'authenticated');