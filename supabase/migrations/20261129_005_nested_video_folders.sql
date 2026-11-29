-- ==============================================================================
-- TENALI POST: Nested Folders (Folder Inside Folder) for Video Lessons
-- 20261129_005_nested_video_folders.sql
-- ==============================================================================

ALTER TABLE public.video_folders
    ADD COLUMN IF NOT EXISTS parent_folder_id TEXT REFERENCES public.video_folders(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_video_folders_parent
    ON public.video_folders(exam_id, parent_folder_id, display_order);
