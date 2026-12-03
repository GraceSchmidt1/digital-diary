-- Read-only public sharing (spec §7). The share token is the only key: no token, no data.
-- Returns null for an unknown or revoked token. Photo bytes stay private; the app's
-- /api/share route signs short-lived URLs for exactly the image paths returned here.

create function public.get_shared_diary(token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'diary', to_jsonb(d) - 'owner_id' - 'share_token',
    'pages', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.position)
      from public.pages p where p.diary_id = d.id), '[]'::jsonb),
    'items', coalesce((
      select jsonb_agg(to_jsonb(i) order by i.z)
      from public.page_items i join public.pages p on p.id = i.page_id
      where p.diary_id = d.id), '[]'::jsonb),
    'images', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', im.id, 'width', im.width, 'height', im.height, 'display_path', im.display_path))
      from public.images im
      where im.owner_id = d.owner_id and im.id in (
        select (i.props ->> 'imageId')::uuid
        from public.page_items i join public.pages p on p.id = i.page_id
        where p.diary_id = d.id and i.type = 'photo')), '[]'::jsonb)
  )
  from public.diaries d
  where d.share_token is not null and d.share_token = token;
$$;

revoke execute on function public.get_shared_diary(text) from public;
grant execute on function public.get_shared_diary(text) to anon, authenticated, service_role;
