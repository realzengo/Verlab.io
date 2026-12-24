-- Users could write their own rows in the three generation tables straight
-- through the API with their session: set credits_quoted to 0 and get a free
-- video, or point a storage path at someone else's file. The server now does
-- every insert and update on these tables with the service role, so signed-in
-- users only need to read and delete their own rows.
--
-- APPLY ONLY AFTER the code that writes with the service role is live;
-- before that, this would stop every generation from starting.

drop policy if exists "Users can create own video generations" on public.video_generations;
drop policy if exists "Users can update own video generations" on public.video_generations;
drop policy if exists "Users can create own voiceover generations" on public.voiceover_generations;
drop policy if exists "Users can update own voiceover generations" on public.voiceover_generations;
drop policy if exists "Users can create own image generations" on public.image_generations;
drop policy if exists "Users can update own image generations" on public.image_generations;

revoke insert, update on public.video_generations, public.voiceover_generations, public.image_generations from anon, authenticated;
