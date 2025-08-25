
'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Trophy, Clock, TrendingUp, TrendingDown, Target } from 'lucide-react';
import type { Meta, CompraAprovada } from './types';
import { parseISO, differenceInDays, addDays, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';


const getLabelForType = (type: Meta['tipo']) => {
  const labels = {
    'faturamento': 'Faturamento',
    'vendas': 'Vendas (R$)',
    'novos_clientes': 'Novos Clientes',
    'ticket_medio': 'Ticket Médio',
  };
  return labels[type] || 'Meta';
};

const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
const formatNumber = (value: number) => new Intl.NumberFormat('pt-BR').format(value);


const parseCurrency = (value: string | null): number => {
    if (!value) return 0;
    try {
        const normalizedValue = value.replace(/R\$\s?/gi, '').replace(/\./g, '').replace(',', '.');
        const parsedValue = parseFloat(normalizedValue);
        return isNaN(parsedValue) ? 0 : parsedValue;
    } catch { return 0; }
};

export default function AnaliseGeralClient({ meta, historico }: { meta: Meta, historico: CompraAprovada[] }) {
  
  const analiseGeral = useMemo(() => {
    if (!meta) return null;

    const dataInicioMeta = parseISO(meta.data_inicio);
    const dataFimMeta = parseISO(meta.data_fim);
    
    // Filtra o histórico para o período da meta selecionada
    const historicoMeta = historico
      .filter(v => {
          if (!v.created_at) return false;
          const dataVenda = parseISO(v.created_at);
          return dataVenda >= dataInicioMeta && dataVenda <= dataFimMeta;
      })
      .sort((a,b) => parseISO(a.created_at).getTime() - parseISO(b.created_at).getTime());

    let valorAtual = 0;
    let dataAtingimento: Date | null = null;
    const diasParaAtingir: number[] = [];

    if (meta.tipo === 'novos_clientes') {
        const clientesUnicos = new Set();
        for(const venda of historicoMeta) {
          if(venda.email && !clientesUnicos.has(venda.email)) {
              clientesUnicos.add(venda.email);
              if (clientesUnicos.size >= meta.valor_alvo && !dataAtingimento) {
                  dataAtingimento = parseISO(venda.created_at);
              }
          }
        }
        valorAtual = clientesUnicos.size;
    } else if (meta.tipo === 'ticket_medio') {
        const faturamentoTotal = historicoMeta.reduce((acc, v) => acc + parseCurrency(v.valor), 0);
        valorAtual = historicoMeta.length > 0 ? faturamentoTotal / historicoMeta.length : 0;
    } else { // Faturamento ou Vendas
        let acumulado = 0;
        for(const venda of historicoMeta) {
            acumulado += parseCurrency(venda.valor);
            if (acumulado >= meta.valor_alvo && !dataAtingimento) {
                dataAtingimento = parseISO(venda.created_at);
            }
        }
        valorAtual = acumulado;
    }
    
    const atingiu = valorAtual >= meta.valor_alvo;

    if (atingiu && dataAtingimento) {
        const dias = differenceInDays(dataAtingimento, dataInicioMeta) + 1;
        diasParaAtingir.push(dias);
    }
      
    const velocidadeMedia = diasParaAtingir.length > 0
      ? diasParaAtingir.reduce((a, b) => a + b, 0) / diasParaAtingir.length
      : 0;

    // Projeção
    let projecao: { diasRestantes: number; dataEstimada: Date; ritmoDiario: number } | null = null;
    if (!atingiu) {
      const diasCorridos = differenceInDays(new Date(), dataInicioMeta) + 1;
      if (diasCorridos > 0 && valorAtual > 0) {
        const ritmoDiario = valorAtual / diasCorridos;
        const valorRestante = meta.valor_alvo - valorAtual;
        if (ritmoDiario > 0) {
          const diasRestantes = Math.ceil(valorRestante / ritmoDiario);
          const dataEstimada = addDays(new Date(), diasRestantes);
          projecao = { diasRestantes, dataEstimada, ritmoDiario };
        }
      }
    }


    // Simulação de ranking e períodos - adaptado para meta única
    const rankingTipos = [{
        tipo: getLabelForType(meta.tipo),
        taxaSucesso: atingiu ? 100 : (valorAtual / meta.valor_alvo) * 100,
        atingidas: atingiu ? 1 : 0,
        total: 1,
    }];
    
    const melhorPeriodo = {
        periodo: dataInicioMeta.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
        taxaSucesso: rankingTipos[0].taxaSucesso
    };

    return {
      rankingTipos,
      melhorPeriodo,
      piorPeriodo: null, // Não aplicável para meta única
      velocidadeMedia,
      atingiu,
      projecao,
    };
  }, [meta, historico]);

  if (!analiseGeral) return null;
  const isCurrencyMeta = meta.tipo === 'faturamento' || meta.tipo === 'vendas' || meta.tipo === 'ticket_medio';

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-primary" /> Análise da Meta Selecionada
        </CardTitle>
        <CardDescription>
            Análise detalhada de performance para a meta "{getLabelForType(meta.tipo)}"
        </CardDescription>
      </CardHeader>
      <CardContent className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Ranking de Tipos de Meta */}
        <div className="space-y-3">
          <h4 className="font-semibold text-md">🏆 Progresso da Meta</h4>
          <div className="space-y-2 text-sm">
            {analiseGeral.rankingTipos.map((item, index) => (
              <div key={index}>
                <div className="flex justify-between items-center mb-1">
                  <span>{item.tipo}</span>
                  <span className="font-bold">{item.taxaSucesso.toFixed(0)}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div className="bg-primary h-2 rounded-full" style={{ width: `${item.taxaSucesso > 100 ? 100 : item.taxaSucesso}%` }}></div>
                </div>
                <p className="text-xs text-muted-foreground text-right mt-1">
                  {analiseGeral.atingiu ? "Meta Atingida!" : "Meta em andamento"}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Performance por Período */}
        <div className="space-y-3">
          <h4 className="font-semibold text-md">🗓️ Performance no Período</h4>
          <div className="space-y-4">
            {analiseGeral.melhorPeriodo && (
              <div className="flex items-start gap-3">
                <div className="bg-emerald-500/10 p-2 rounded-full">
                  <TrendingUp className="h-5 w-5 text-emerald-500" />
                </div>
                <div>
                  <p className="font-semibold">Desempenho no Mês</p>
                  <p className="text-sm text-muted-foreground">
                    {analiseGeral.melhorPeriodo.periodo} com <span className="font-bold text-foreground">{analiseGeral.melhorPeriodo.taxaSucesso.toFixed(0)}%</span> de progresso.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Velocidade Média */}
        <div className="space-y-3">
          <h4 className="font-semibold text-md">⚡ Velocidade para Atingir</h4>
           <div className="flex items-start gap-3">
              <div className="bg-sky-500/10 p-2 rounded-full">
                <Clock className="h-5 w-5 text-sky-500" />
              </div>
              <div>
                <p className="font-semibold">Tempo para o Sucesso</p>
                {analiseGeral.atingiu && analiseGeral.velocidadeMedia > 0 ? (
                    <p className="text-sm text-muted-foreground">
                        A meta foi atingida em <span className="font-bold text-foreground">{analiseGeral.velocidadeMedia.toFixed(0)} dias</span>.
                    </p>
                ) : analiseGeral.projecao ? (
                  <div className="text-sm text-muted-foreground">
                    <p>
                        Projeção: <span className="font-bold text-foreground">
                          {formatDistanceToNow(analiseGeral.projecao.dataEstimada, { addSuffix: true, locale: ptBR })}
                        </span>
                    </p>
                     <p className="text-xs mt-1">
                        Ritmo atual: {isCurrencyMeta ? formatCurrency(analiseGeral.projecao.ritmoDiario) : formatNumber(analiseGeral.projecao.ritmoDiario)}/dia
                    </p>
                  </div>
                ) : (
                     <p className="text-sm text-muted-foreground">
                        A meta ainda não foi atingida e não há dados para projeção.
                    </p>
                )}
              </div>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
