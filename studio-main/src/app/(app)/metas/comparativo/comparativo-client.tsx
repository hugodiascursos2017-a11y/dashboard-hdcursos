
'use client';

import { useState, useMemo, useEffect, useCallback } from 'react';
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Calendar,
  BarChart,
  XCircle,
  Loader2,
  Target,
  Clock,
  Zap,
  Info,
} from 'lucide-react';
import { subDays, subMonths, subYears, format, parseISO, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import type { Meta, CompraAprovada } from './types';
import {
  Bar as RechartsBar,
  BarChart as RechartsBarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import AnaliseGeralClient from './analise-geral-client';


interface PeriodData {
  value: number;
  salesCount: number;
  days: number;
  hasData: boolean;
}

interface ComparisonData {
  current: PeriodData;
  previousMonth: PeriodData;
  previousYear: PeriodData;
  threeMonthAverage: PeriodData;
}

const formatCurrency = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
const formatNumber = (value: number) => new Intl.NumberFormat('pt-BR').format(value);

const parseCurrency = (value: string | null): number => {
    if (!value) return 0;
    try {
        let normalizedValue = String(value);
        
        normalizedValue = normalizedValue.replace(/R\$\s?/gi, '').trim();
        
        if (!isNaN(parseFloat(normalizedValue)) && isFinite(parseFloat(normalizedValue))) {
            return parseFloat(normalizedValue);
        }
        
        if (normalizedValue.includes(',')) {
            normalizedValue = normalizedValue.replace(/\./g, '').replace(',', '.');
        }
        
        const result = parseFloat(normalizedValue);
        
        if (isNaN(result)) {
            console.warn(`⚠️ Valor inválido detectado: "${value}" → "${normalizedValue}" → NaN`);
            return 0;
        }
        
        return result;
    } catch (error) {
        console.warn(`⚠️ Erro ao processar valor: "${value}"`, error);
        return 0;
    }
};

const getPeriodData = async (supabase: any, meta: Meta, startDate: Date, endDate: Date): Promise<PeriodData> => {
    const nextDay = new Date(endDate);
    nextDay.setDate(nextDay.getDate() + 1);
    
    const { data: vendas, error } = await supabase
        .from('compra_aprovada')
        .select('valor, email, created_at')
        .gte('created_at', startDate.toISOString())
        .lt('created_at', nextDay.toISOString());

    if (error) {
        console.error('❌ Erro na query:', error);
        throw error;
    }

    if (!vendas || vendas.length === 0) {
        return { value: 0, salesCount: 0, days: 0, hasData: false };
    }

    const days = differenceInDays(endDate, startDate) + 1;
    let value = 0;

    switch (meta.tipo) {
        case 'faturamento':
        case 'vendas':
            const valores = vendas.map(v => parseCurrency(v.valor));
            value = valores.reduce((acc, val) => acc + val, 0);
            
            const nanValues = vendas.filter(v => isNaN(parseCurrency(v.valor)));
            if (nanValues.length > 0) {
                console.error(`❌ ${nanValues.length} valores inválidos encontrados:`, nanValues.slice(0, 3));
            }
            break;
        case 'novos_clientes':
            value = new Set(vendas.map((v: any) => v.email).filter(Boolean)).size;
            break;
        case 'ticket_medio':
            const valores_tm = vendas.map(v => parseCurrency(v.valor));
            const faturamento = valores_tm.reduce((acc, val) => acc + val, 0);
            value = vendas.length > 0 ? faturamento / vendas.length : 0;
            break;
    }
    
    return { value, salesCount: vendas.length, days, hasData: true };
}

export default function ComparativoClient({ metas, historico }: { metas: Meta[], historico: CompraAprovada[] }) {
  const [selectedMetaId, setSelectedMetaId] = useState<string | null>(metas.length > 0 ? String(metas[0].id) : null);
  const [loading, setLoading] = useState(false);
  const [comparison, setComparison] = useState<ComparisonData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClientComponentClient();

  const selectedMeta = useMemo(() => {
    if (!selectedMetaId) return null;
    return metas.find(m => m.id === Number(selectedMetaId));
  }, [selectedMetaId, metas]);

  const fetchComparisonData = useCallback(async (meta: Meta) => {
    setLoading(true);
    setComparison(null);
    setError(null);

    try {
        const startDate = parseISO(meta.data_inicio);
        const endDate = parseISO(meta.data_fim);
        const durationInDays = differenceInDays(endDate, startDate);

        const currentPeriodPromise = getPeriodData(supabase, meta, startDate, endDate);
        
        const prevMonthEndDate = subDays(startDate, 1);
        const prevMonthStartDate = subDays(prevMonthEndDate, durationInDays);
        const prevMonthPeriodPromise = getPeriodData(supabase, meta, prevMonthStartDate, prevMonthEndDate);
        
        const prevYearStartDate = subYears(startDate, 1);
        const prevYearEndDate = subYears(endDate, 1);
        const prevYearPeriodPromise = getPeriodData(supabase, meta, prevYearStartDate, prevYearEndDate);
        
        const threeMonthPromises = Array.from({ length: 3 }).map((_, i) => {
          const periodEndDate = subDays(prevMonthEndDate, i * (durationInDays + 1));
          const periodStartDate = subDays(periodEndDate, durationInDays);
          return getPeriodData(supabase, meta, periodStartDate, periodEndDate);
        });
        
        const [current, previousMonth, previousYear, ...threeMonthData] = await Promise.all([
            currentPeriodPromise,
            prevMonthPeriodPromise,
            prevYearPeriodPromise,
            ...threeMonthPromises
        ]);
        
        const validThreeMonthData = threeMonthData.filter(d => d.hasData);
        const totalValue = validThreeMonthData.reduce((sum, data) => sum + data.value, 0);
        const totalSales = validThreeMonthData.reduce((sum, data) => sum + data.salesCount, 0);
        const totalDays = validThreeMonthData.reduce((sum, data) => sum + data.days, 0);
        
        setComparison({
            current,
            previousMonth,
            previousYear,
            threeMonthAverage: {
                value: validThreeMonthData.length > 0 ? totalValue / validThreeMonthData.length : 0,
                salesCount: validThreeMonthData.length > 0 ? totalSales / validThreeMonthData.length : 0,
                days: validThreeMonthData.length > 0 ? totalDays / validThreeMonthData.length : 0,
                hasData: validThreeMonthData.length > 0,
            }
        });

    } catch (err: any) {
        console.error("❌ Erro ao buscar dados comparativos:", err);
        setError(err.message || "Não foi possível carregar os dados comparativos.");
    } finally {
        setLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    if (selectedMeta) {
      fetchComparisonData(selectedMeta);
    }
  }, [selectedMeta, fetchComparisonData]);

  const handleMetaChange = (id: string) => {
    setSelectedMetaId(id);
  };
  
  const insights = useMemo(() => {
    if (!comparison || !selectedMeta || !comparison.current.hasData) return null;

    const { current, previousMonth } = comparison;
    const currentDailyRate = current.days > 0 ? current.value / current.days : 0;
    const prevDailyRate = previousMonth.hasData && previousMonth.days > 0 ? previousMonth.value / previousMonth.days : 0;
    
    let trendStatus: 'crescimento' | 'estável' | 'declínio' = 'estável';
    if(previousMonth.hasData) {
        const percentage = previousMonth.value > 0 ? ((current.value - previousMonth.value) / previousMonth.value) * 100 : current.value > 0 ? 100 : 0;
        if (percentage > 5) trendStatus = 'crescimento';
        if (percentage < -5) trendStatus = 'declínio';
    } else if (current.value > 0) {
        trendStatus = 'crescimento'; 
    }

    const formatter = selectedMeta.tipo === 'novos_clientes' ? formatNumber : formatCurrency;

    return {
        currentDailyRate,
        prevDailyRate,
        trendStatus,
        formatter,
    }
  }, [comparison, selectedMeta]);


  const renderComparisonCard = (title: string, currentData: PeriodData, previousData: PeriodData, metaType: Meta['tipo']) => {
    const currentValue = currentData.value;
    const previousValue = previousData.value;
    const formatter = metaType === 'novos_clientes' ? formatNumber : formatCurrency;

    if (!previousData.hasData) {
      return (
        <Card className="flex-1">
          <CardHeader className="pb-2">
            <CardDescription>{title}</CardDescription>
            <CardTitle className="text-2xl">{formatter(currentValue)}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-xs text-muted-foreground flex items-center gap-1">
              <Info className="h-4 w-4" />
              <span>Sem dados históricos para comparação.</span>
            </div>
          </CardContent>
        </Card>
      );
    }

    const difference = currentValue - previousValue;
    const percentageChange = previousValue !== 0 ? (difference / previousValue) * 100 : (currentValue > 0 ? 100 : 0);
    const isPositive = difference >= 0;

    return (
        <Card className="flex-1">
            <CardHeader className="pb-2">
                <CardDescription>{title}</CardDescription>
                <CardTitle className="text-2xl">{formatter(currentValue)}</CardTitle>
            </CardHeader>
            <CardContent>
                <div className={`text-xs flex items-center gap-1 ${isPositive ? 'text-emerald-500' : 'text-red-500'}`}>
                    {isPositive ? <TrendingUp className="h-4 w-4" /> : <TrendingDown className="h-4 w-4" />}
                    <span>{percentageChange.toFixed(1)}% ({formatter(difference)})</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                    Anterior: {formatter(previousValue)}
                </p>
            </CardContent>
        </Card>
    );
  };
  
  const getLabelForType = (type: Meta['tipo']) => {
    const labels = {
        'faturamento': 'Faturamento',
        'vendas': 'Vendas (R$)',
        'novos_clientes': 'Novos Clientes',
        'ticket_medio': 'Ticket Médio',
    };
    return labels[type] || 'Meta';
  };
  

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
            <CardTitle>Seleção da Meta</CardTitle>
            <CardDescription>Escolha uma meta para ver a análise comparativa de desempenho.</CardDescription>
        </CardHeader>
        <CardContent>
            <Select onValueChange={handleMetaChange} defaultValue={selectedMetaId ?? undefined}>
                <SelectTrigger className="w-full md:w-1/2">
                <SelectValue placeholder="Selecione uma meta..." />
                </SelectTrigger>
                <SelectContent>
                {metas.map(meta => (
                    <SelectItem key={meta.id} value={String(meta.id)}>
                    {getLabelForType(meta.tipo)}: {formatCurrency(meta.valor_alvo)} ({format(parseISO(meta.data_inicio), 'dd/MM/yy')} - {format(parseISO(meta.data_fim), 'dd/MM/yy')})
                    </SelectItem>
                ))}
                </SelectContent>
            </Select>
        </CardContent>
      </Card>

      {loading && (
         <div className="flex items-center justify-center h-40">
            <div className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span>Analisando dados...</span>
            </div>
        </div>
      )}
      
      {error && (
        <Card className="border-destructive">
            <CardContent className="p-6 text-center text-destructive">
                <XCircle className="h-8 w-8 mx-auto mb-2" />
                <p className="font-semibold">Erro ao carregar análise</p>
                <p className="text-sm">{error}</p>
            </CardContent>
        </Card>
      )}

      {selectedMeta && comparison && !loading && (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Calendar className="h-5 w-5 text-primary" /> Comparação Temporal</CardTitle>
                    <CardDescription>Desempenho da meta selecionada em relação a períodos anteriores equivalentes.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col md:flex-row gap-4">
                    {renderComparisonCard('vs Período Anterior', comparison.current, comparison.previousMonth, selectedMeta.tipo)}
                    {renderComparisonCard('vs Ano Anterior', comparison.current, comparison.previousYear, selectedMeta.tipo)}
                    {renderComparisonCard('vs Média (3m)', comparison.current, comparison.threeMonthAverage, selectedMeta.tipo)}
                </CardContent>
            </Card>

            {insights && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-primary" /> Insights Rápidos</CardTitle>
                </CardHeader>
                <CardContent className="grid md:grid-cols-3 gap-4 text-sm">
                    <div className="flex flex-col gap-1">
                        <span className="text-muted-foreground">Velocidade Atual</span>
                        <span className="font-bold text-lg">{insights.formatter(insights.currentDailyRate)}/dia</span>
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-muted-foreground">Velocidade Anterior</span>
                        <span className="font-bold text-lg">{insights.formatter(insights.prevDailyRate)}/dia</span>
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-muted-foreground">Tendência</span>
                        <span className="font-bold text-lg flex items-center gap-1">
                            {insights.trendStatus === 'crescimento' && <TrendingUp className="h-4 w-4 text-emerald-500" />}
                            {insights.trendStatus === 'declínio' && <TrendingDown className="h-4 w-4 text-red-500" />}
                            {insights.trendStatus === 'estável' && <ArrowRight className="h-4 w-4 text-gray-500" />}
                            <span className="capitalize">{insights.trendStatus}</span>
                        </span>
                    </div>
                </CardContent>
              </Card>
            )}
            
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BarChart className="h-5 w-5 text-primary" /> Desempenho Visual</CardTitle>
                </CardHeader>
                <CardContent className="h-80">
                     <ResponsiveContainer width="100%" height="100%">
                        <RechartsBarChart data={[
                            { name: 'Ano Anterior', valor: comparison.previousYear.value, hasData: comparison.previousYear.hasData },
                            { name: 'Período Anterior', valor: comparison.previousMonth.value, hasData: comparison.previousMonth.hasData },
                            { name: 'Período Atual', valor: comparison.current.value, hasData: comparison.current.hasData },
                            { name: 'Meta', valor: selectedMeta.valor_alvo, hasData: true },
                        ].filter(d => d.hasData)}>
                            <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis 
                                stroke="#888888" 
                                fontSize={12} 
                                tickLine={false} 
                                axisLine={false} 
                                tickFormatter={(value) => {
                                    if (selectedMeta.tipo === 'novos_clientes') {
                                        return `${formatNumber(Number(value))}`;
                                    }
                                    return new Intl.NumberFormat('pt-BR', { notation: 'compact', compactDisplay: 'short' }).format(Number(value));
                                }} 
                            />
                            <Tooltip
                                contentStyle={{ backgroundColor: 'hsl(var(--background))', border: '1px solid hsl(var(--border))', borderRadius: 'var(--radius)' }}
                                cursor={{ fill: 'hsla(var(--muted))' }}
                                formatter={(value) => selectedMeta.tipo === 'novos_clientes' ? formatNumber(Number(value)) : formatCurrency(Number(value))}
                             />
                            <RechartsBar dataKey="valor" radius={[4, 4, 0, 0]}>
                               {
                                 [
                                    { name: 'Ano Anterior', data: comparison.previousYear },
                                    { name: 'Período Anterior', data: comparison.previousMonth },
                                    { name: 'Período Atual', data: comparison.current },
                                    { name: 'Meta', data: { hasData: true } },
                                 ]
                                 .filter(d => d.data.hasData)
                                 .map((item, index) => {
                                     const originalData = [
                                        { name: 'Ano Anterior', fill: 'hsl(var(--chart-3))' },
                                        { name: 'Período Anterior', fill: 'hsl(var(--chart-2))' },
                                        { name: 'Período Atual', fill: 'hsl(var(--chart-1))' },
                                        { name: 'Meta', fill: 'hsl(var(--primary))' },
                                     ];
                                     const originalItem = originalData.find(d => d.name === item.name);
                                     return <Cell key={`cell-${index}`} fill={originalItem?.fill || '#8884d8'} />;
                                 })
                               }
                            </RechartsBar>
                        </RechartsBarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
      )}

      {selectedMeta && !loading && (
        <AnaliseGeralClient 
          meta={selectedMeta} 
          historico={historico} 
        />
      )}
    </div>
  );
}
