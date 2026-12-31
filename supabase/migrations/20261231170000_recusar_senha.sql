-- O login é só por link ou código (D3 do design doc da Identidade), mas o Auth sempre aceita cadastro com
-- senha. Quem se cadastrasse com o e-mail de outra pessoa entraria na conta dela quando ela o confirmasse.
-- O Auth chama esta função a cada senha conferida, onde o config.toml ligar o hook (hoje, só na casa).
create function identidade.recusar_senha(event jsonb) returns jsonb
  language sql immutable set search_path = ''
  as $$ select jsonb_build_object('decision', 'reject', 'message', 'O Ninho não usa senha.') $$;

revoke execute on function identidade.recusar_senha(jsonb) from public;
grant usage on schema identidade to supabase_auth_admin;
grant execute on function identidade.recusar_senha(jsonb) to supabase_auth_admin;
