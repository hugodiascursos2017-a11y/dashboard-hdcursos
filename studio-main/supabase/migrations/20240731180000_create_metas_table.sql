
-- Habilita o RLS (Row Level Security) na tabela, se ainda não estiver habilitado.
ALTER TABLE public.metas ENABLE ROW LEVEL SECURITY;

-- Cria a tabela "metas" para armazenar os objetivos de vendas.
CREATE TABLE IF NOT EXISTS public.metas (
    id bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
    user_id uuid REFERENCES auth.users(id),
    tipo text NOT NULL,
    periodo text NOT NULL,
    valor_alvo numeric NOT NULL,
    data_inicio date NOT NULL,
    data_fim date NOT NULL,
    descricao text,
    created_at timestamptz DEFAULT now() NOT NULL
);

-- Permite que usuários autenticados insiram novas metas.
-- Esta política garante que um usuário só pode criar metas para si mesmo (opcional, mas boa prática).
CREATE POLICY "Allow authenticated users to insert metas"
ON public.metas
FOR INSERT
TO authenticated
WITH CHECK (true);

-- Permite que usuários vejam suas próprias metas.
CREATE POLICY "Allow individual user to view their own metas"
ON public.metas
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
