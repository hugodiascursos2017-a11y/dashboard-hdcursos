
'use client';

import { useState, useEffect } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { 
  Target, 
  DollarSign, 
  ShoppingCart, 
  Users, 
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Loader2
} from "lucide-react";
import { format, isPast, parseISO } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// Tipos
interface Meta {
  id: number;
  tipo: 'faturamento' | 'vendas' | 'novos_clientes' | 'ticket_medio';
  periodo: string;
  valor_alvo: number;
  data_inicio: string;
  data_fim: string;
  descricao?: string;
  created_at: string;
}

interface MetaComProgresso extends Meta {
  valor_atual: number;
  progresso_percentual: number;
  status: 'Em andamento' | 'Concluída' | 'Atrasada';
}

const parseCurrency = (value: string | null): number => {
  if (!value) return 0;
  try {
    const normalizedValue = value
      .replace(/R\$\s?/gi, '')
      .replace(/\./g, '')
      .replace(',', '.');
    return parseFloat(normalizedValue);
  } catch {
    return 0;
  }
};

const getIconForType = (type: Meta['tipo']) => {
  switch (type) {
    case 'faturamento': return <DollarSign className="h-5 w-5" />;
    case 'vendas': return <ShoppingCart className="h-5 w-5" />;
    case 'novos_clientes': return <Users className="h-5 w-5" />;
    case 'ticket_medio': return <TrendingUp className="h-5 w-5" />;
    default: return <Target className="h-5 w-5" />;
  }
};

const getStatusInfo = (status: MetaComProgresso['status']) => {
  switch (status) {
    case 'Concluída':
      return {
        icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" />,
        badgeClass: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
      };
    case 'Atrasada':
      return {
        icon: <AlertTriangle className="h-4 w-4 text-red-500" />,
        badgeClass: "bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 border-red-500/30",
      };
    case 'Em andamento':
    default:
      return {
        icon: <Clock className="h-4 w-4 text-sky-500" />,
        badgeClass: "bg-sky-100 dark:bg-sky-900/50 text-sky-600 dark:text-sky-400 border-sky-500/30",
      };
  }
}

const formatValue = (value: number, type: Meta['tipo']) => {
  switch (type) {
    case 'faturamento':
    case 'ticket_medio':
    case 'vendas': // Also format 'vendas' as currency now
      return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
    case 'novos_clientes':
      return new Intl.NumberFormat('pt-BR').format(value);
    default:
      return value.toString();
  }
}

export default function ProgressoPage() {
  const [metas, setMetas] = useState<MetaComProgresso[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const supabase = createClientComponentClient();

  useEffect(() => {
    // Usando um timeout para evitar bloqueio da renderização inicial
    const timeoutId = setTimeout(() => {
      carregarMetas();
    }, 0);
    
    return () => clearTimeout(timeoutId);
  }, []);

  const carregarMetas = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const metasData = await getMetasComProgresso();
      setMetas(metasData);
    } catch (error: any) {
      console.error('❌ Erro ao carregar metas:', error);
      setError(error.message || 'Erro ao carregar metas');
    } finally {
      setLoading(false);
    }
  };

  const atualizarMetas = async () => {
    setRefreshing(true);
    await carregarMetas();
    setRefreshing(false);
  };

  // Função para buscar metas e calcular progresso
  const getMetasComProgresso = async (): Promise<MetaComProgresso[]> => {
    
    const { data: metas, error: metasError } = await supabase
      .from('metas')
      .select('*')
      .order('data_fim', { ascending: false });

    if (metasError) {
      throw new Error(`Erro ao buscar metas: ${metasError.message}`);
    }

    if (!metas || metas.length === 0) {
      return [];
    }

    const metasComProgresso = await Promise.all(
      metas.map(async (meta): Promise<MetaComProgresso> => {
        let valor_atual = 0;

        try {
          const { data: vendas, error: vendasError } = await supabase
            .from('compra_aprovada')
            .select('valor, email, created_at')
            .gte('created_at', meta.data_inicio)
            .lte('created_at', meta.data_fim);
          
          if (vendasError) {
            console.error(`❌ Erro ao buscar vendas para meta ${meta.id}:`, vendasError);
          }

          if (vendas && vendas.length > 0) {
            switch (meta.tipo) {
              case 'faturamento':
                valor_atual = vendas.reduce((acc, venda) => acc + parseCurrency(venda.valor), 0);
                break;
              case 'vendas': // CORRECTED: Now calculates revenue for "vendas" type
                valor_atual = vendas.reduce((acc, venda) => acc + parseCurrency(venda.valor), 0);
                break;
              case 'novos_clientes':
                const emailsUnicos = new Set(vendas.map(v => v.email).filter(Boolean));
                valor_atual = emailsUnicos.size;
                break;
              case 'ticket_medio':
                const faturamentoTotal = vendas.reduce((acc, venda) => acc + parseCurrency(venda.valor), 0);
                valor_atual = vendas.length > 0 ? faturamentoTotal / vendas.length : 0;
                break;
            }
          }
        } catch (error) {
          console.error(`❌ Erro ao processar vendas da meta ${meta.id}:`, error);
        }

        const progresso_percentual = meta.valor_alvo > 0 ? (valor_atual / meta.valor_alvo) * 100 : 0;

        let status: MetaComProgresso['status'] = 'Em andamento';
        if (progresso_percentual >= 100) {
          status = 'Concluída';
        } else if (isPast(parseISO(meta.data_fim))) {
          status = 'Atrasada';
        }

        return {
          ...meta,
          valor_atual: Math.round(valor_atual * 100) / 100,
          progresso_percentual: Math.round(progresso_percentual),
          status,
        };
      })
    );

    return metasComProgresso;
  };
  
  const getLabelForType = (type: Meta['tipo']) => {
    switch (type) {
      case 'faturamento': return 'Faturamento';
      case 'vendas': return 'Vendas (R$)';
      case 'novos_clientes': return 'Novos Clientes';
      case 'ticket_medio': return 'Ticket Médio';
      default: return 'Meta';
    }
  };

  const renderMetaCard = (meta: MetaComProgresso) => {
    const statusInfo = getStatusInfo(meta.status);
    const tipoLabel = getLabelForType(meta.tipo);

    return (
      <Card key={meta.id} className="flex flex-col">
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-3 text-xl">
                {getIconForType(meta.tipo)}
                {tipoLabel}
              </CardTitle>
              <CardDescription className="mt-1">
                Período: {format(parseISO(meta.data_inicio), 'dd/MM/yy', {locale: ptBR})} - {format(parseISO(meta.data_fim), 'dd/MM/yy', {locale: ptBR})}
              </CardDescription>
            </div>
            <Badge variant="outline" className={`flex items-center gap-1.5 ${statusInfo.badgeClass}`}>
              {statusInfo.icon}
              {meta.status}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="flex-grow">
          <div className="mb-2">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-muted-foreground">Progresso</span>
              <span className="font-semibold">{meta.progresso_percentual}%</span>
            </div>
            <Progress value={meta.progresso_percentual} aria-label={`${meta.progresso_percentual}% concluído`} />
          </div>
          <div className="flex justify-between items-end">
            <div className="text-sm">
              <p className="text-muted-foreground">Alcançado</p>
              <p className="font-bold text-lg">{formatValue(meta.valor_atual, meta.tipo)}</p>
            </div>
            <div className="text-sm text-right">
              <p className="text-muted-foreground">Meta</p>
              <p className="font-bold text-lg">{formatValue(meta.valor_alvo, meta.tipo)}</p>
            </div>
          </div>
        </CardContent>
        {meta.descricao && (
          <CardFooter className="text-xs text-muted-foreground italic pt-4">
            <p>"{meta.descricao}"</p>
          </CardFooter>
        )}
      </Card>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center gap-2">
          <Loader2 className="h-6 w-6 animate-spin" />
          <span>Carregando metas...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Progresso das Metas</h1>
          <p className="text-muted-foreground">Acompanhe o desempenho de suas metas em tempo real.</p>
        </div>
        <Card className="border-red-200">
          <CardContent className="p-6 text-center">
            <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-red-700 mb-2">Erro ao carregar dados</h3>
            <p className="text-red-600 mb-4">{error}</p>
            <button
              onClick={carregarMetas}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
            >
              Tentar Novamente
            </button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const metasAtivas = metas.filter(m => m.status === 'Em andamento');
  const metasFinalizadas = metas.filter(m => m.status !== 'Em andamento');

  return (
    <div className="space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Progresso das Metas</h1>
          <p className="text-muted-foreground">Acompanhe o desempenho de suas metas em tempo real.</p>
        </div>
        <button
          onClick={atualizarMetas}
          disabled={refreshing}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          {refreshing ? 'Atualizando...' : 'Atualizar'}
        </button>
      </div>

      {metas.length === 0 ? (
        <Card>
          <CardContent className="p-6 text-center text-muted-foreground">
            <Target className="h-12 w-12 mx-auto mb-4 text-muted-foreground/50" />
            <p className="mb-2 text-lg font-medium">Nenhuma meta encontrada</p>
            <p className="text-sm">Vá para a aba "Definir Metas" para criar sua primeira meta.</p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div>
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Metas em Andamento ({metasAtivas.length})
            </h2>
            {metasAtivas.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {metasAtivas.map(renderMetaCard)}
              </div>
            ) : (
              <Card>
                <CardContent className="p-6 text-center text-muted-foreground">
                  Nenhuma meta em andamento no momento.
                </CardContent>
              </Card>
            )}
          </div>
          
          {metasFinalizadas.length > 0 && (
            <div>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5" />
                Metas Finalizadas ({metasFinalizadas.length})
              </h2>
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {metasFinalizadas.map(renderMetaCard)}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

    