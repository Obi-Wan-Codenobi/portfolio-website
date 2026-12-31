export const MIGRATIONS = [
  `
  create table link_projects (
    id bigint generated always as identity primary key,
    name text not null,
    created_at timestamptz not null default now()
  );

  create table links (
    id bigint generated always as identity primary key,
    project_id bigint not null references link_projects on delete cascade,
    slug text not null,
    label text not null,
    destination text not null,
    active boolean not null default true,
    created_at timestamptz not null default now()
  );
  create unique index links_slug on links (lower(slug));
  create index links_project on links (project_id);

  create table link_clicks (
    id bigint generated always as identity primary key,
    link_id bigint not null references links on delete cascade,
    clicked_at timestamptz not null default now(),
    network text not null,
    bot boolean not null,
    referrer text,
    country text,
    device text not null,
    browser text not null
  );
  create index link_clicks_link_time on link_clicks (link_id, clicked_at);
  `,
  `
  create table page_views (
    id uuid primary key,
    session uuid not null,
    visitor text not null,
    network text not null,
    path text not null,
    started_at timestamptz not null,
    engaged_ms int not null,
    scroll_depth int not null,
    interacted boolean not null,
    bot_reasons text[] not null,
    referrer text,
    country text,
    device text not null,
    browser text not null
  );
  create index page_views_started on page_views (started_at);
  create index page_views_session on page_views (session, started_at);
  `,
  `
  create table video_shares (
    id bigint generated always as identity primary key,
    video text not null,
    token_hash text not null unique,
    expires_at timestamptz,
    revoked_at timestamptz,
    created_at timestamptz not null default now()
  );
  create index video_shares_video on video_shares (video);

  create table video_likes (
    video text not null,
    liker text not null check (liker = 'owner' or liker ~ '^guest:[0-9a-f]{32}$'),
    via text not null check (via in ('studio', 'share')),
    share_id bigint references video_shares on delete set null,
    network text,
    created_at timestamptz not null default now(),
    primary key (video, liker)
  );
  create index video_likes_share on video_likes (share_id, created_at) where share_id is not null;
  create index video_likes_network on video_likes (video, network) where network is not null;

  create table video_comments (
    id bigint generated always as identity primary key,
    video text not null,
    author text not null check (char_length(author) between 1 and 40),
    by_owner boolean not null,
    body text not null check (char_length(body) between 1 and 500),
    at_seconds double precision check (at_seconds between 0 and 86400),
    via text not null check (via in ('studio', 'share')),
    share_id bigint references video_shares on delete set null,
    network text,
    created_at timestamptz not null default now(),
    check (via = 'studio' and share_id is null or via = 'share')
  );
  create index video_comments_video_time on video_comments (video, created_at desc);
  create index video_comments_share on video_comments (share_id, created_at) where share_id is not null;
  `,
];
