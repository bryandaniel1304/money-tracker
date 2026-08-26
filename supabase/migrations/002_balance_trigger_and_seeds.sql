-- AI Money Tracker - Balance Trigger & Seed Data

-- ============================================================
-- BALANCE TRIGGER: Keep accounts.balance consistent
-- ============================================================
create or replace function public.update_account_balance()
returns trigger as $$
begin
  if TG_OP = 'INSERT' then
    if new.type = 'income' then
      update public.accounts set balance = balance + new.amount where id = new.account_id;
    elsif new.type = 'expense' then
      update public.accounts set balance = balance - new.amount where id = new.account_id;
    elsif new.type = 'transfer' then
      update public.accounts set balance = balance - new.amount where id = new.account_id;
      if new.to_account_id is not null then
        update public.accounts set balance = balance + new.amount where id = new.to_account_id;
      end if;
    end if;
    return new;

  elsif TG_OP = 'UPDATE' then
    -- Reverse old transaction
    if old.type = 'income' then
      update public.accounts set balance = balance - old.amount where id = old.account_id;
    elsif old.type = 'expense' then
      update public.accounts set balance = balance + old.amount where id = old.account_id;
    elsif old.type = 'transfer' then
      update public.accounts set balance = balance + old.amount where id = old.account_id;
      if old.to_account_id is not null then
        update public.accounts set balance = balance - old.amount where id = old.to_account_id;
      end if;
    end if;
    -- Apply new transaction
    if new.type = 'income' then
      update public.accounts set balance = balance + new.amount where id = new.account_id;
    elsif new.type = 'expense' then
      update public.accounts set balance = balance - new.amount where id = new.account_id;
    elsif new.type = 'transfer' then
      update public.accounts set balance = balance - new.amount where id = new.account_id;
      if new.to_account_id is not null then
        update public.accounts set balance = balance + new.amount where id = new.to_account_id;
      end if;
    end if;
    return new;

  elsif TG_OP = 'DELETE' then
    if old.type = 'income' then
      update public.accounts set balance = balance - old.amount where id = old.account_id;
    elsif old.type = 'expense' then
      update public.accounts set balance = balance + old.amount where id = old.account_id;
    elsif old.type = 'transfer' then
      update public.accounts set balance = balance + old.amount where id = old.account_id;
      if old.to_account_id is not null then
        update public.accounts set balance = balance - old.amount where id = old.to_account_id;
      end if;
    end if;
    return old;
  end if;
end;
$$ language plpgsql security definer;

create trigger on_transaction_change
  after insert or update or delete on public.transactions
  for each row execute function public.update_account_balance();

-- ============================================================
-- SEED DEFAULT CATEGORIES (Indonesian-relevant)
-- ============================================================
insert into public.categories (id, user_id, name, type, icon, color, is_default) values
  -- Expense categories
  ('a1000000-0000-0000-0000-000000000001', null, 'Makanan & Minuman', 'expense', 'utensils', '#ef4444', true),
  ('a1000000-0000-0000-0000-000000000002', null, 'Transportasi', 'expense', 'car', '#f97316', true),
  ('a1000000-0000-0000-0000-000000000003', null, 'Belanja', 'expense', 'shopping-bag', '#eab308', true),
  ('a1000000-0000-0000-0000-000000000004', null, 'Tagihan & Utilitas', 'expense', 'receipt', '#84cc16', true),
  ('a1000000-0000-0000-0000-000000000005', null, 'Hiburan', 'expense', 'gamepad-2', '#22c55e', true),
  ('a1000000-0000-0000-0000-000000000006', null, 'Kesehatan', 'expense', 'heart-pulse', '#14b8a6', true),
  ('a1000000-0000-0000-0000-000000000007', null, 'Pendidikan', 'expense', 'graduation-cap', '#06b6d4', true),
  ('a1000000-0000-0000-0000-000000000008', null, 'Asuransi', 'expense', 'shield', '#3b82f6', true),
  ('a1000000-0000-0000-0000-000000000009', null, 'Rumah Tangga', 'expense', 'home', '#8b5cf6', true),
  ('a1000000-0000-0000-0000-000000000010', null, 'Pakaian', 'expense', 'shirt', '#a855f7', true),
  ('a1000000-0000-0000-0000-000000000011', null, 'Perawatan Diri', 'expense', 'sparkles', '#d946ef', true),
  ('a1000000-0000-0000-0000-000000000012', null, 'Hadiah & Donasi', 'expense', 'gift', '#ec4899', true),
  ('a1000000-0000-0000-0000-000000000013', null, 'Lainnya', 'expense', 'more-horizontal', '#6b7280', true),
  -- Income categories
  ('a1000000-0000-0000-0000-000000000020', null, 'Gaji', 'income', 'briefcase', '#22c55e', true),
  ('a1000000-0000-0000-0000-000000000021', null, 'Freelance', 'income', 'laptop', '#10b981', true),
  ('a1000000-0000-0000-0000-000000000022', null, 'Investasi', 'income', 'trending-up', '#06b6d4', true),
  ('a1000000-0000-0000-0000-000000000023', null, 'Bonus', 'income', 'star', '#3b82f6', true),
  ('a1000000-0000-0000-0000-000000000024', null, 'Penjualan', 'income', 'store', '#8b5cf6', true),
  ('a1000000-0000-0000-0000-000000000025', null, 'Hadiah Diterima', 'income', 'gift', '#a855f7', true),
  ('a1000000-0000-0000-0000-000000000026', null, 'Lainnya', 'income', 'more-horizontal', '#6b7280', true);
