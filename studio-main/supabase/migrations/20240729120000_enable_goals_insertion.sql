
-- Habilita a RLS (Row Level Security) na tabela 'metas', caso ainda não esteja habilitada.
-- Isso garante que as políticas definidas abaixo sejam aplicadas.
alter table public.metas enable row level security;

-- Remove qualquer política de inserção existente para evitar conflitos.
drop policy if exists "Allow authenticated users to insert goals" on public.metas;

-- Cria uma nova política que permite que qualquer usuário autenticado (logado)
-- possa inserir novos registros (metas) na tabela 'metas'.
create policy "Allow authenticated users to insert goals"
on public.metas
for insert
to authenticated
with check (true);

-- Remove qualquer política de seleção (leitura) existente para evitar conflitos.
drop policy if exists "Allow authenticated users to read goals" on public.metas;

-- Cria uma nova política que permite que qualquer usuário autenticado (logado)
-- possa ler (select) os registros da tabela 'metas'.
create policy "Allow authenticated users to read goals"
on public.metas
for select
to authenticated
using (true);

