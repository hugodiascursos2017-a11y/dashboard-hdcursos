'use client';

import { useMemo, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Bar,
  BarChart,
} from 'recharts';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface SalesChartProps {
  data: Array<{
    date: string;
    Vendas: number;
  }>;
  isShortRange?: boolean;
}

export default function SalesChart({ data, isShortRange = false }: SalesChartProps) {
  // Estado para controlar se o componente está montado
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const processedData = useMemo(() => {
    if (!data || data.length === 0) {
      return [];
    }

    // Se for um período curto (≤31 dias), mostrar dados diários
    if (isShortRange) {
      // Processamento em lote para melhorar o desempenho
      const result = [];
      const batchSize = 50;
      
      for (let i = 0; i < data.length; i += batchSize) {
        const batch = data.slice(i, i + batchSize);
        
        for (const item of batch) {
          try {
            if (!item.date) continue;
            const date = new Date(item.date);
            if (isNaN(date.getTime())) continue;
            
            result.push({
              name: format(date, 'dd/MM', { locale: ptBR }),
              vendas: Math.round(item.Vendas || 0),
              fullDate: item.date,
            });
          } catch (error) {
            console.error('Erro ao processar data:', item.date, error);
          }
        }
      }
      
      return result;
    }

    // Para períodos longos, agrupar por mês
    const monthlyData: Record<string, { total: number; count: number; month: string }> = {};
    
    data.forEach(item => {
      const date = new Date(item.date);
      const monthKey = format(date, 'yyyy-MM');
      const monthLabel = format(date, 'MMM/yy', { locale: ptBR });
      
      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          total: 0,
          count: 0,
          month: monthLabel,
        };
      }
      
      monthlyData[monthKey].total += item.Vendas;
      monthlyData[monthKey].count += 1;
    });

    return Object.entries(monthlyData)
      .map(([key, value]) => ({
        name: value.month,
        vendas: Math.round(value.total),
        fullDate: `${key}-01`,
      }))
      .sort((a, b) => a.fullDate.localeCompare(b.fullDate));
  }, [data, isShortRange]);

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-background/95 backdrop-blur-sm border rounded-lg p-3 shadow-lg">
          <p className="font-semibold text-sm mb-1">{label}</p>
          <p className="text-sm">
            <span className="text-muted-foreground">Vendas: </span>
            <span className="font-medium">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(payload[0]?.value || 0)}
            </span>
          </p>
        </div>
      );
    }
    return null;
  };

  // Calcular estatísticas
  const stats = useMemo(() => {
    if (processedData.length === 0) return null;
    
    const total = processedData.reduce((sum, d) => sum + d.vendas, 0);
    const average = total / processedData.length;
    const max = Math.max(...processedData.map(d => d.vendas));
    
    return { total, average, max };
  }, [processedData]);

  // Renderizar loading durante SSR ou enquanto não está montado
  if (!isMounted) {
    return (
      <div className="flex flex-col items-center justify-center h-[350px]">
        <div className="animate-pulse w-full">
          <div className="h-4 bg-muted rounded w-32 mb-4"></div>
          <div className="h-64 bg-muted rounded w-full"></div>
        </div>
      </div>
    );
  }

  if (!data || data.length === 0 || processedData.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[350px] text-muted-foreground">
        <p>Sem dados para exibir</p>
        <p className="text-sm mt-2">Selecione um período com vendas</p>
      </div>
    );
  }

  // Se houver apenas um ponto de dados, usar gráfico de barras
  if (processedData.length === 1) {
    return (
      <div className="w-full space-y-4">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">
            Total: {' '}
            <span className="font-medium text-foreground">
              {new Intl.NumberFormat('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              }).format(stats?.total || 0)}
            </span>
          </span>
        </div>

        <ResponsiveContainer width="100%" height={350}>
          <BarChart data={processedData}>
            <CartesianGrid 
              strokeDasharray="3 3" 
              className="stroke-muted/20" 
              vertical={false}
            />
            
            <XAxis
              dataKey="name"
              className="text-xs"
              tick={{ fill: 'currentColor' }}
              tickLine={false}
              axisLine={false}
            />
            
            <YAxis
              className="text-xs"
              tick={{ fill: 'currentColor' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) =>
                new Intl.NumberFormat('pt-BR', {
                  notation: 'compact',
                  compactDisplay: 'short',
                }).format(value)
              }
            />
            
            <Tooltip content={<CustomTooltip />} />
            
            <Bar
              dataKey="vendas"
              fill="#3b82f6"
              radius={[8, 8, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }

  // Calcular tendência apenas quando montado
  const trend = processedData.length >= 2 
    ? processedData[processedData.length - 1].vendas > processedData[processedData.length - 2].vendas 
      ? 'up' 
      : processedData[processedData.length - 1].vendas < processedData[processedData.length - 2].vendas 
        ? 'down' 
        : 'stable'
    : 'stable';

  return (
    <div className="w-full space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          Tendência: {' '}
          {trend === 'up' && <span className="text-green-500">↗ Crescimento</span>}
          {trend === 'down' && <span className="text-red-500">↘ Queda</span>}
          {trend === 'stable' && <span className="text-yellow-500">→ Estável</span>}
        </span>
        <span className="text-muted-foreground">
          Média: {' '}
          <span className="font-medium text-foreground">
            {new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
            }).format(stats?.average || 0)}
          </span>
        </span>
      </div>

      <ResponsiveContainer width="100%" height={350}>
        {isShortRange && processedData.length > 7 ? (
          <BarChart
            data={processedData}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <CartesianGrid 
              strokeDasharray="3 3" 
              className="stroke-muted/20" 
              vertical={false}
            />
            
            <XAxis
              dataKey="name"
              className="text-xs"
              tick={{ fill: 'currentColor' }}
              tickLine={false}
              axisLine={false}
              angle={-45}
              textAnchor="end"
              height={60}
            />
            
            <YAxis
              className="text-xs"
              tick={{ fill: 'currentColor' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) =>
                new Intl.NumberFormat('pt-BR', {
                  notation: 'compact',
                  compactDisplay: 'short',
                }).format(value)
              }
            />
            
            <Tooltip content={<CustomTooltip />} />
            
            <Bar
              dataKey="vendas"
              fill="#3b82f6"
              radius={[8, 8, 0, 0]}
            />
          </BarChart>
        ) : (
          <AreaChart
            data={processedData}
            margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
          >
            <defs>
              <linearGradient id="colorVendas" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            
            <CartesianGrid 
              strokeDasharray="3 3" 
              className="stroke-muted/20" 
              vertical={false}
            />
            
            <XAxis
              dataKey="name"
              className="text-xs"
              tick={{ fill: 'currentColor' }}
              tickLine={false}
              axisLine={false}
            />
            
            <YAxis
              className="text-xs"
              tick={{ fill: 'currentColor' }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) =>
                new Intl.NumberFormat('pt-BR', {
                  notation: 'compact',
                  compactDisplay: 'short',
                }).format(value)
              }
            />
            
            <Tooltip content={<CustomTooltip />} />
            
            <Area
              type="monotone"
              dataKey="vendas"
              stroke="#3b82f6"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#colorVendas)"
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}