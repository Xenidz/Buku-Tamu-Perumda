-- Supabase > SQL Editor > New query > tempel semua > Run. Aman dijalankan ulang (juga untuk proyek yang sudah memakai versi lama).
-- GANTI PIN AWAL '123456' di bawah sebelum Run, atau ganti lewat Pengaturan di halaman admin.
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.tamu(
  id bigint generated always as identity primary key,
  nama text not null check (char_length(nama) between 1 and 100),
  instansi text not null check (char_length(instansi) <= 100),
  hp text not null check (char_length(hp) <= 20),
  keperluan text not null check (char_length(keperluan) <= 200),
  tanggal date not null default (timezone('Asia/Jakarta', now()))::date,
  waktu time(0) not null default (timezone('Asia/Jakarta', now()))::time(0),
  dibuat timestamptz not null default now());
create index if not exists tamu_tanggal on public.tamu (tanggal);
alter table public.tamu enable row level security;
drop policy if exists tamu_baca  on public.tamu;  -- tutup akses baca publik
drop policy if exists tamu_hapus on public.tamu;
drop policy if exists tamu_isi   on public.tamu;
create policy tamu_isi on public.tamu for insert to anon with check (true);  -- tamu hanya boleh mengisi
create table if not exists public.pengaturan(id int primary key default 1 check (id = 1), pin_hash text not null, data jsonb not null default '{}');
alter table public.pengaturan enable row level security;  -- tanpa policy = tidak bisa diakses langsung
insert into public.pengaturan(id, pin_hash, data) values (1, extensions.crypt('123456', extensions.gen_salt('bf')),
 '{"kiri":{"label":"Diperiksa oleh","jabatan":"Asisten Manajer Umum & Personalia","nama":"Endang Sumartini, SE","nipp":"0316598"},"kanan":{"label":"Dibuat Oleh","jabatan":"Supervisior Perlengkapan Rumah Tangga","nama":"Novi Selfiani, SE","nipp":"0106325"}}'::jsonb)
 on conflict (id) do nothing;
create or replace function public._pin_ok(p text) returns void language plpgsql security definer set search_path = public, extensions as $$
begin if not exists (select 1 from public.pengaturan where id = 1 and pin_hash = crypt(coalesce(p,''), pin_hash)) then perform pg_sleep(1); raise exception 'PIN salah'; end if; end $$;
create or replace function public.admin_cek(p_pin text) returns boolean language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin); return true; end $$;
create or replace function public.admin_list(p_pin text, p_dari date, p_sampai date) returns setof public.tamu language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin); return query select * from public.tamu where tanggal between p_dari and p_sampai order by tanggal, waktu; end $$;
create or replace function public.admin_bulan(p_pin text) returns table(bulan text, jumlah bigint) language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin); return query select to_char(t.tanggal,'YYYY-MM'), count(*) from public.tamu t group by 1 order by 1 desc; end $$;
create or replace function public.admin_hapus(p_pin text, p_id bigint) returns void language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin); delete from public.tamu where id = p_id; end $$;
create or replace function public.admin_ubah(p_pin text, p_id bigint, p_keperluan text) returns void language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin); update public.tamu set keperluan = left(trim(p_keperluan), 200) where id = p_id; end $$;
create or replace function public.admin_get_set(p_pin text) returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare d jsonb; begin perform public._pin_ok(p_pin); select data into d from public.pengaturan where id = 1; return d; end $$;
create or replace function public.admin_set_set(p_pin text, p_data jsonb) returns void language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin); update public.pengaturan set data = p_data where id = 1; end $$;
create or replace function public.admin_set_pin(p_pin text, p_baru text) returns void language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin); if char_length(coalesce(p_baru,'')) < 4 then raise exception 'PIN terlalu pendek'; end if;
 update public.pengaturan set pin_hash = crypt(p_baru, gen_salt('bf')) where id = 1; end $$;

-- Ubah tanggal dan waktu kunjungan (dipakai dialog "Ubah data tamu" di admin). Aman dijalankan ulang.
create or replace function public.admin_ubah_data(p_pin text, p_id bigint, p_keperluan text, p_tanggal date, p_waktu time) returns void language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin);
 if p_tanggal is null or p_waktu is null then raise exception 'Tanggal dan waktu wajib diisi'; end if;
 if p_tanggal > (timezone('Asia/Jakarta', now()))::date then raise exception 'Tanggal tidak boleh di masa depan'; end if;
 update public.tamu set keperluan = left(trim(p_keperluan), 200), tanggal = p_tanggal, waktu = p_waktu::time(0) where id = p_id; end $$;
