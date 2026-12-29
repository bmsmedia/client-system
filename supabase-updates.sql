-- أضف هذه الأعمدة إذا لم تكن موجودة (في Supabase SQL Editor)

alter table orders add column if not exists pickup_date date;
alter table orders add column if not exists progress integer default 0;
alter table orders add column if not exists job_type text;
alter table orders add column if not exists priority text default 'عادي';

-- لإنشاء bucket للصور (مرة واحدة)
-- اذهب إلى Storage في Supabase وأنشئ bucket اسمه "references" واجعله Public
