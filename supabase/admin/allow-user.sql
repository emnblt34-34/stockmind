-- Güvenilir DB yöneticisiyle psql --set=admin_user_id=<gerçek Auth UUID> --file=...
-- Parola/e-posta almaz; hesabı Auth'un kendi yönetim arayüzünde oluşturun.
\set ON_ERROR_STOP on
\if :{?admin_user_id}
begin;
lock table public.allowed_users in exclusive mode;
insert into public.allowed_users (user_id, is_active)
values (:'admin_user_id'::uuid, true)
on conflict (user_id) do update set is_active = true;
commit;
\else
\echo 'admin_user_id gereklidir; hesap veya kimlik tahmin edilmez.'
\quit 1
\endif
