-- Khusus proyek Supabase yang sudah berjalan: tempel di SQL Editor lalu Run.

-- Ubah tanggal dan waktu kunjungan (dipakai dialog "Ubah data tamu" di admin). Aman dijalankan ulang.
create or replace function public.admin_ubah_data(p_pin text, p_id bigint, p_keperluan text, p_tanggal date, p_waktu time) returns void language plpgsql security definer set search_path = public, extensions as $$
begin perform public._pin_ok(p_pin);
 if p_tanggal is null or p_waktu is null then raise exception 'Tanggal dan waktu wajib diisi'; end if;
 if p_tanggal > (timezone('Asia/Jakarta', now()))::date then raise exception 'Tanggal tidak boleh di masa depan'; end if;
 update public.tamu set keperluan = left(trim(p_keperluan), 200), tanggal = p_tanggal, waktu = p_waktu::time(0) where id = p_id; end $$;
