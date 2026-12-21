-- Bảng lưu ván (CN-10). Chạy mỗi lần bật máy chủ; chỉ tạo khi chưa có.
create table if not exists games (
  id text primary key,
  save_version int not null,
  state_version int not null,
  phase text not null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists commands (
  game_id text not null references games(id),
  command_id text not null,
  state_version int not null,
  result jsonb not null,
  created_at timestamptz not null default now(),
  primary key (game_id, command_id)
);
