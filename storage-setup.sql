-- نفّذ هذا في Supabase SQL Editor + أنشئ Bucket

-- 1. أنشئ Storage Bucket اسمه "references" واجعله Public
-- (من واجهة Supabase: Storage → New bucket → Name: references → Public)

-- 2. سياسات التخزين (اختياري)
insert into storage.buckets (id, name, public) values ('references', 'references', true) on conflict do nothing;
