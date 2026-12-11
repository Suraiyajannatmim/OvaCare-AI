alter table public.profiles add column if not exists contact_phone text, add column if not exists gender_identity text;
alter table public.profiles add constraint profiles_contact_phone_format check (contact_phone is null or contact_phone ~ '^\+[1-9][0-9]{7,14}$'), add constraint profiles_gender_identity_allowed check (gender_identity is null or gender_identity in ('female','other','prefer_not_to_say'));
grant select (contact_phone, gender_identity), update (contact_phone, gender_identity) on public.profiles to authenticated;
revoke select (contact_phone, gender_identity), update (contact_phone, gender_identity) on public.profiles from anon;;
