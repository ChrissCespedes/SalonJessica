-- Norma’s Style · estructura de la base de datos (Supabase)
-- Solo la dueña (correo jessica@gmail.com, creada en Supabase Auth) puede crear, editar o borrar.
-- Cualquier visitante puede ver el catálogo. La contraseña NO va en este archivo.

create table public.trabajos (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  categoria text not null check (categoria in ('Peinados','Maquillaje')),
  descripcion text,
  precio numeric(10,2),
  imagen_url text,
  created_at timestamptz not null default now()
);

create table public.portada (
  id uuid primary key default gen_random_uuid(),
  posicion int not null unique check (posicion between 1 and 3),
  imagen_url text not null,
  created_at timestamptz not null default now()
);

create table public.redes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  url text not null,
  created_at timestamptz not null default now()
);

alter table public.trabajos enable row level security;
alter table public.portada  enable row level security;
alter table public.redes    enable row level security;

create policy "ver trabajos" on public.trabajos for select to anon, authenticated using (true);
create policy "ver portada"  on public.portada  for select to anon, authenticated using (true);
create policy "ver redes"    on public.redes    for select to anon, authenticated using (true);

create policy "admin trabajos" on public.trabajos for all to authenticated
  using ((select auth.jwt() ->> 'email') = 'jessica@gmail.com')
  with check ((select auth.jwt() ->> 'email') = 'jessica@gmail.com');
create policy "admin portada" on public.portada for all to authenticated
  using ((select auth.jwt() ->> 'email') = 'jessica@gmail.com')
  with check ((select auth.jwt() ->> 'email') = 'jessica@gmail.com');
create policy "admin redes" on public.redes for all to authenticated
  using ((select auth.jwt() ->> 'email') = 'jessica@gmail.com')
  with check ((select auth.jwt() ->> 'email') = 'jessica@gmail.com');

-- Fotos subidas desde el panel
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict (id) do nothing;
create policy "admin sube fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (select auth.jwt() ->> 'email') = 'jessica@gmail.com');
create policy "admin cambia fotos" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (select auth.jwt() ->> 'email') = 'jessica@gmail.com');
create policy "admin borra fotos" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (select auth.jwt() ->> 'email') = 'jessica@gmail.com');

-- Datos iniciales (las fotos están en la carpeta images/ del sitio)
insert into public.portada (posicion, imagen_url) values
  (1, 'images/trabajo-1.jpg'), (2, 'images/trabajo-3.jpg'), (3, 'images/trabajo-4.jpg');

insert into public.redes (nombre, url) values
  ('Facebook', 'https://www.facebook.com/profile.php?id=100050961611771&locale=es_LA'),
  ('TikTok', 'https://www.tiktok.com/@normastyle1');

insert into public.trabajos (titulo, categoria, descripcion, imagen_url) values
  ('Recogido con accesorio', 'Peinados', 'Recogido con rizos sueltos y joya brillante para eventos.', 'images/trabajo-1.jpg'),
  ('Peinado para 15 años', 'Peinados', 'Peinado con tiara para el día más especial.', 'images/trabajo-2.jpg'),
  ('Ondas largas', 'Peinados', 'Ondas con volumen y movimiento, listas para lucir.', 'images/trabajo-3.jpg'),
  ('Peinado de novia', 'Peinados', 'Semirecogido con rizos y accesorio de flores.', 'images/trabajo-5.jpg'),
  ('Maquillaje artístico', 'Maquillaje', 'Colores intensos, brillos y delineado gráfico.', 'images/trabajo-4.jpg'),
  ('Maquillaje colorido', 'Maquillaje', 'Sombras en verde, amarillo y rosa con labios coral.', 'images/trabajo-3.jpg'),
  ('Maquillaje para 15 años', 'Maquillaje', 'Look suave y luminoso que dura toda la fiesta.', 'images/trabajo-2.jpg'),
  ('Maquillaje natural', 'Maquillaje', 'Piel fresca y ojos suaves para eventos de día.', 'images/trabajo-1.jpg');
