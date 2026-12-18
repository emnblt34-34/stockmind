-- Yalnız doğrulanmış geliştirme ortamında, migration SONRASI postgres rolüyle.
-- psql: ON_ERROR_STOP=1 kullanın. Başarıda da tüm fixture/grant'ler ROLLBACK olur.
-- İş tabloları doluysa durur; mevcut kayıtları silmez veya değiştirmez.
begin;
set local statement_timeout = '30s';
set local lock_timeout = '5s';

create temporary table phase3_results (
  test_name text primary key,
  result text not null default 'PASS'
) on commit drop;

create function pg_temp.assert_true(test_name text, actual boolean)
returns void language plpgsql as $function$
begin
  if actual is distinct from true then
    raise exception 'Kontrol başarısız: %', test_name;
  end if;
  insert into phase3_results (test_name) values (test_name);
end;
$function$;

create function pg_temp.expect_error(
  test_name text, statement text, expected_state text, expected_constraint text default null
) returns void language plpgsql as $function$
declare
  actual_state text;
  actual_constraint text;
begin
  begin
    execute statement;
  exception when others then
    get stacked diagnostics actual_state = returned_sqlstate,
      actual_constraint = constraint_name;
    if actual_state <> expected_state or (
      expected_constraint is not null and actual_constraint <> expected_constraint
    ) then
      raise exception 'Kontrol %: beklenen %/%, gelen %/%',
        test_name, expected_state, expected_constraint, actual_state, actual_constraint;
    end if;
    insert into phase3_results (test_name) values (test_name);
    return;
  end;
  raise exception 'Kontrol %: hatalı işlem kabul edildi', test_name;
end;
$function$;

-- Rol gerçekten değiştirilir; mock veya yalnız ACL metni kontrolü değildir.
create function pg_temp.expect_denied(test_name text, role_name text, statement text)
returns void language plpgsql as $function$
declare
  actual_state text;
begin
  execute format('set local role %I', role_name);
  begin
    execute statement;
  exception when others then
    get stacked diagnostics actual_state = returned_sqlstate;
  end;
  reset role;
  if actual_state is distinct from '42501' then
    raise exception 'Kontrol %: 42501 bekleniyordu, gelen %', test_name, actual_state;
  end if;
  insert into phase3_results (test_name) values (test_name);
end;
$function$;

do $tests$
declare
  fixture_user uuid := gen_random_uuid();
  second_user uuid := gen_random_uuid();
  fixture_category uuid;
  fixture_product uuid;
  fixture_request uuid := gen_random_uuid();
  table_name text;
  role_name text;
  privilege_name text;
  column_name text;
  bad_value text;
  type_name text;
  row_count bigint;
begin
  if exists (select 1 from public.allowed_users)
    or exists (select 1 from public.categories)
    or exists (select 1 from public.products)
    or exists (select 1 from public.stock_movements) then
    raise exception 'Test yalnız boş StockMind iş tablolarında çalışır; var olan veriyi sıfırlamayın.';
  end if;

  -- Hesap oluşturma akışı değildir; parola yok, tamamı transaction sonunda geri alınır.
  insert into auth.users (id, aud, role, email) values
    (fixture_user, 'authenticated', 'authenticated', fixture_user || '@example.invalid'),
    (second_user, 'authenticated', 'authenticated', second_user || '@example.invalid');
  insert into public.allowed_users (user_id) values (fixture_user);
  perform pg_temp.expect_error('ikinci etkin yönetici', format(
    'insert into public.allowed_users (user_id) values (%L)', second_user
  ), '23505', 'allowed_users_one_active_idx');
  insert into public.allowed_users (user_id, is_active) values (second_user, false);
  perform pg_temp.expect_error('olmayan auth kullanıcısı', format(
    'insert into public.allowed_users (user_id, is_active) values (%L, false)', gen_random_uuid()
  ), '23503', 'allowed_users_user_id_fkey');

  insert into public.categories (name) values ('Faz3 Grup') returning id into fixture_category;
  perform pg_temp.expect_error('tekrar kategori',
    'insert into public.categories (name) values (''FAZ3 GRUP'')', '23505', 'categories_name_key');
  perform pg_temp.expect_error('boş kategori',
    'insert into public.categories (name) values (''   '')', '23514', 'categories_name_valid');
  insert into public.products (category_id, sku, name)
    values (fixture_category, 'FAZ3-TEST', 'Sentetik ürün') returning id into fixture_product;
  perform pg_temp.assert_true('başlangıç bakiyesi sıfır',
    (select current_stock = 0 from public.products where id = fixture_product));
  perform pg_temp.expect_error('tekrar SKU', format(
    'insert into public.products (category_id, sku, name) values (%L, ''FAZ3-TEST'', ''Tekrar'')', fixture_category
  ), '23505', 'products_sku_key');
  foreach bad_value in array array['faz3-test', ' FAZ3-TEST ', '', 'ÜRÜN'] loop
    perform pg_temp.expect_error('kanonik SKU ' || quote_literal(bad_value), format(
      'update public.products set sku = %L where id = %L', bad_value, fixture_product
    ), '23514', 'products_sku_canonical');
  end loop;
  perform pg_temp.expect_error('boş ürün adı', format(
    'update public.products set name = '''' where id = %L', fixture_product
  ), '23514', 'products_name_valid');

  foreach column_name in array array['current_stock', 'minimum_stock', 'lead_time_days', 'safety_days'] loop
    foreach bad_value in array array['-1', '1.5', '2147483648', 'NaN', 'Infinity', '-Infinity'] loop
      perform pg_temp.expect_error(column_name || ' reddi ' || bad_value, format(
        'update public.products set %I = %L::numeric where id = %L', column_name, bad_value, fixture_product
      ), '23514');
    end loop;
  end loop;

  perform pg_temp.expect_error('olmayan kategori', format(
    'update public.products set category_id = %L where id = %L', gen_random_uuid(), fixture_product
  ), '23503', 'products_category_id_fkey');
  perform pg_temp.expect_error('bağlı kategori silme', format(
    'delete from public.categories where id = %L', fixture_category
  ), '23503', 'products_category_id_fkey');
  perform pg_temp.expect_error('gelecek izleme başlangıcı', format(
    'update public.products set tracking_started_at = created_at + interval ''1 day'' where id = %L', fixture_product
  ), '23514', 'products_tracking_valid');
  perform pg_temp.expect_error('geçersiz arşiv tarihi', format(
    'update public.products set archived_at = created_at - interval ''1 day'' where id = %L', fixture_product
  ), '23514', 'products_archive_valid');

  -- Sentetik fixture: hareket ve bakiye aynı transaction'da, dışarıya açılmadan.
  insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity)
    values (fixture_request, fixture_product, fixture_user, 'opening', 20);
  update public.products set current_stock = 20 where id = fixture_product;
  perform pg_temp.assert_true('fixture bakiye ve geçmiş uyumu',
    (select current_stock = (select sum(case when movement_type in ('out', 'adjustment_out')
      then -quantity else quantity end) from public.stock_movements where product_id = fixture_product)
    from public.products where id = fixture_product));

  foreach bad_value in array array['0', '-1', '1.5', '2147483648', 'NaN', 'Infinity', '-Infinity'] loop
    perform pg_temp.expect_error('hareket miktarı reddi ' || bad_value, format(
      'insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity)
       values (gen_random_uuid(), %L, %L, ''in'', %L::numeric)', fixture_product, fixture_user, bad_value
    ), '23514', 'stock_movements_quantity_valid');
  end loop;
  perform pg_temp.expect_error('tekrar istek kimliği', format(
    'insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity)
     values (%L, %L, %L, ''in'', 1)', fixture_request, fixture_product, fixture_user
  ), '23505', 'stock_movements_request_key');
  perform pg_temp.expect_error('ikinci açılış', format(
    'insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity)
     values (gen_random_uuid(), %L, %L, ''opening'', 1)', fixture_product, fixture_user
  ), '23505', 'stock_movements_one_opening_idx');
  foreach type_name in array array['adjustment_in', 'adjustment_out'] loop
    perform pg_temp.expect_error('gerekçesiz ' || type_name, format(
      'insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity)
       values (gen_random_uuid(), %L, %L, %L, 1)', fixture_product, fixture_user, type_name
    ), '23514', 'stock_movements_adjustment_reason_required');
  end loop;
  perform pg_temp.expect_error('geçersiz hareket türü', format(
    'insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity)
     values (gen_random_uuid(), %L, %L, ''invalid'', 1)', fixture_product, fixture_user
  ), '23514', 'stock_movements_type_valid');
  perform pg_temp.expect_error('olmayan ürün', format(
    'insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity)
     values (gen_random_uuid(), %L, %L, ''in'', 1)', gen_random_uuid(), fixture_user
  ), '23503', 'stock_movements_product_id_fkey');
  perform pg_temp.expect_error('izin listesinde olmayan aktör', format(
    'insert into public.stock_movements (request_id, product_id, created_by, movement_type, quantity)
     values (gen_random_uuid(), %L, %L, ''in'', 1)', fixture_product, gen_random_uuid()
  ), '23503', 'stock_movements_created_by_fkey');
  perform pg_temp.expect_error('hareketli ürün silme', format(
    'delete from public.products where id = %L', fixture_product
  ), '23503', 'stock_movements_product_id_fkey');
  perform pg_temp.expect_error('hareketli kullanıcı silme', format(
    'delete from public.allowed_users where user_id = %L', fixture_user
  ), '23503', 'stock_movements_created_by_fkey');
  perform pg_temp.expect_error('geçmiş güncelleme',
    'update public.stock_movements set quantity = 3', '23514');
  perform pg_temp.expect_error('geçmiş silme', 'delete from public.stock_movements', '23514');
  perform pg_temp.expect_error('geçmiş truncate', 'truncate public.stock_movements', '23514');

  foreach table_name in array array['allowed_users', 'categories', 'products', 'stock_movements'] loop
    perform pg_temp.assert_true(table_name || ' RLS açık',
      (select relrowsecurity from pg_class where oid = ('public.' || table_name)::regclass));
    perform pg_temp.assert_true(table_name || ' politika yok',
      not exists (select 1 from pg_policy where polrelid = ('public.' || table_name)::regclass));
    foreach role_name in array array['anon', 'authenticated', 'service_role'] loop
      foreach privilege_name in array array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER'] loop
        perform pg_temp.assert_true(table_name || ' ' || role_name || ' ' || privilege_name || ' yetkisi yok',
          not has_table_privilege(role_name, 'public.' || table_name, privilege_name));
      end loop;
      foreach privilege_name in array array['SELECT', 'INSERT', 'UPDATE', 'REFERENCES'] loop
        perform pg_temp.assert_true(table_name || ' ' || role_name || ' sütun ' || privilege_name || ' yok',
          not has_any_column_privilege(role_name, 'public.' || table_name, privilege_name));
      end loop;
      perform pg_temp.expect_denied(table_name || ' ' || role_name || ' okuma reddi', role_name,
        format('select * from public.%I', table_name));
      perform pg_temp.expect_denied(table_name || ' ' || role_name || ' ekleme reddi', role_name,
        format('insert into public.%I default values', table_name));
      perform pg_temp.expect_denied(table_name || ' ' || role_name || ' güncelleme reddi', role_name,
        format('update public.%I set created_at = created_at', table_name));
      perform pg_temp.expect_denied(table_name || ' ' || role_name || ' silme reddi', role_name,
        format('delete from public.%I', table_name));
      perform pg_temp.expect_denied(table_name || ' ' || role_name || ' truncate reddi', role_name,
        format('truncate public.%I', table_name));
    end loop;
    -- GRANT katmanından bağımsız RLS: bu izinler de ROLLBACK ile geri alınır.
    execute format('grant select on public.%I to anon, authenticated', table_name);
    foreach role_name in array array['anon', 'authenticated'] loop
      execute format('set local role %I', role_name);
      execute format('select count(*) from public.%I', table_name) into row_count;
      reset role;
      perform pg_temp.assert_true(table_name || ' ' || role_name || ' RLS sıfır satır', row_count = 0);
    end loop;
  end loop;
  foreach role_name in array array['anon', 'authenticated', 'service_role'] loop
    perform pg_temp.assert_true(role_name || ' işlev çağrı izni yok',
      not has_function_privilege(role_name, 'public.reject_stock_movement_mutation()', 'EXECUTE'));
  end loop;
end;
$tests$;

select test_name, result from phase3_results order by test_name;
select count(*) as passed_checks from phase3_results;
rollback;
