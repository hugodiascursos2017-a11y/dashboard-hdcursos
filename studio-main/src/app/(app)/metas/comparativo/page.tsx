
import { createServerComponentClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import ComparativoClient from './comparativo-client';
import AnaliseGeralClient from './analise-geral-client';
import { Target, BarChart } from 'lucide-react';
import type { Meta } from './types';
import { CompraAprovada } from './types';

export const dynamic = 'force-dynamic';

async function getMetasEHistorico(): Promise<{ metas: Meta[], historico: CompraAprovada[] }> {
  const supabase = createServerComponentClient({ cookies });

  const { data: metas, error: metasError } = await supabase
    .from('metas')
    .select('*')
    .order('data_inicio', { ascending: false });

  if (metasError) {
    console.error('Erro ao buscar metas:', metasError);
    throw new Error(`Erro ao buscar metas: ${metasError.message}`);
  }

  const { data: historico, error: historicoError } = await supabase
    .from('compra_aprovada')
    .select('created_at, valor, email');
  
  if (historicoError) {
    console.error('Erro ao buscar histórico de vendas:', historicoError);
    throw new Error(`Erro ao buscar histórico de vendas: ${historicoError.message}`);
  }


  return { metas: metas || [], historico: historico || [] };
}

export default async function ComparativoPage() {
  try {
    const { metas, historico } = await getMetasEHistorico();

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-bold tracking-tight">Comparativo de Metas</h1>
            <p className="text-muted-foreground">
                Analise o desempenho das suas metas em relação a períodos anteriores e veja rankings de performance.
            </p>
        </div>
        
        {metas && metas.length > 0 ? (
          <>
            <ComparativoClient metas={metas} historico={historico} />
          </>
        ) : (
          <Card>
            <CardContent className="p-6 text-center text-muted-foreground">
              <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
              <p className="mb-2 text-lg font-medium">Nenhuma meta encontrada</p>
              <p className="text-sm">Vá para a aba "Definir Metas" para criar sua primeira meta e poder compará-la.</p>
            </CardContent>
          </Card>
        )}
      </div>
    );
  } catch (error: any) {
    return (
        <Card className="border-destructive/50">
            <CardHeader>
                <CardTitle className="text-destructive">Erro ao Carregar Dados</CardTitle>
                <CardDescription className="text-destructive/80">
                    Não foi possível carregar os dados para a página de comparativos.
                </CardDescription>
            </CardHeader>
            <CardContent>
                <p className="text-sm text-destructive">{error.message}</p>
                <p className="text-xs text-muted-foreground mt-2">
                    Verifique sua conexão e as configurações do Supabase. Se o erro persistir, pode haver um problema com as políticas de segurança (RLS) ou a disponibilidade do banco de dados.
                </p>
            </CardContent>
        </Card>
    );
  }
}
