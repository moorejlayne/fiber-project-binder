-- A shared demo login, for showing the app to others. An account is a demo when its app_metadata, which its
-- user cannot change, has is_demo set to true.
--
-- Visitors know the password and can send any request a browser can, so what they must not do is refused here
-- and not only in the app.

create function is_demo(account_id text) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select from auth.users where id::text = account_id and (raw_app_meta_data ->> 'is_demo')::boolean
  );
$$;

-- Any signed-in user can ask the login service for a new password or email, which would lock out everyone
-- else. The user metadata is copied into every access token, so a large value would break signing in as well.
-- Runs as the caller: only the login service is refused, so the owner can still make changes with SQL.
create function keep_demo_login() returns trigger language plpgsql set search_path = '' as $$
begin
  if current_user = 'supabase_auth_admin' and (
    new.encrypted_password, new.email, new.email_change, new.phone, new.phone_change, new.raw_user_meta_data
  ) is distinct from (
    old.encrypted_password, old.email, old.email_change, old.phone, old.phone_change, old.raw_user_meta_data
  ) then
    raise exception 'The demo login cannot be changed.';
  end if;
  return new;
end $$;
create trigger keep_demo_login before update on auth.users
  for each row when ((old.raw_app_meta_data ->> 'is_demo')::boolean) execute function keep_demo_login();

-- The whole demo account holds one WIF file and two images at a time.
create function limit_demo_files() returns trigger language plpgsql security definer set search_path = '' as $$
declare
  account_id text;
  image_count int;
begin
  if tg_table_schema = 'storage' then
    account_id := (storage.foldername(new.name))[1];
  else
    account_id := new.owner_id::text;
  end if;
  if not public.is_demo(account_id) then return new; end if;

  -- One at a time, so that two uploads at the same moment cannot both take the last place.
  perform pg_advisory_xact_lock(hashtext('limit_demo_files'));
  if tg_table_name = 'wifs' then
    if exists (select from public.wifs where owner_id::text = account_id) then
      raise exception 'The demo has room for one WIF file.';
    end if;
    return new;
  end if;

  select count(*) into image_count from public.photos where owner_id::text = account_id;
  -- An image is two files, the photo and its thumbnail. There is room for twice as many, because the files of a
  -- deleted image are removed a moment later, and those of an interrupted upload after a day.
  if image_count >= 2 or (tg_table_schema = 'storage' and 8 <= (
    select count(*) from storage.objects
    where bucket_id = 'photos' and (storage.foldername(name))[1] = account_id
  )) then
    raise exception 'The demo has room for two images.';
  end if;
  return new;
end $$;
create trigger limit_demo_files before insert on photos for each row execute function limit_demo_files();
create trigger limit_demo_files before insert on wifs for each row execute function limit_demo_files();
-- Files can also be uploaded without adding a photo.
create trigger limit_demo_files before insert on storage.objects
  for each row when (new.bucket_id = 'photos') execute function limit_demo_files();

revoke execute on function is_demo, keep_demo_login, limit_demo_files from public, anon, authenticated;
