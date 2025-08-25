// src/components/dashboard/TopCoursesChart.tsx
'use client';

import { useMemo, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  RadialBarChart,
  RadialBar,
} from 'recharts';
import { TrendingUp, TrendingDown, Award, DollarSign, Users, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { AnimatedPieChart } from '@/components/ui/animated-pie-chart';

interface TopCoursesChartProps {
  data: Array<{
    name: string;
    value: number;
  }>;
}

interface ProcessedCourse {
  name: string;
  value: number;
  percentage: number;
  rank: number;
  displayName: string;
  color: string;
}

export default function TopCoursesChart({ data }: TopCoursesChartProps) {
  // Processar dados e calcular métricas
  const processedData = useMemo(() => {
    if (!data || data.length === 0) return null;

    const total = data.reduce((sum, course) => sum + course.value, 0);
    
    // Adicionar percentual e ranking
    const withMetrics: ProcessedCourse[] = data.map((course, index) => ({
      ...course,
      percentage: (course.value / total) * 100,
      rank: index + 1,
      displayName: course.name.length > 20 
        ? course.name.substring(0, 20) + '...' 
        : course.name,
      color: getColorByIndex(index),
    }));

    // Calcular insights
    const topCourse = withMetrics[0];
    const concentration = withMetrics.slice(0, 3).reduce((sum, c) => sum + c.percentage, 0);
    const averageRevenue = total / data.length;

    return {
      courses: withMetrics,
      total,
      topCourse,
      concentration,
      averageRevenue,
      hasHighConcentration: concentration > 70,
    };
  }, [data]);

  // Cores para os gráficos
  function getColorByIndex(index: number) {
    const colors = [
      '#3b82f6', // blue
      '#10b981', // emerald
      '#f59e0b', // amber
      '#ef4444', // red
      '#8b5cf6', // violet
      '#ec4899', // pink
      '#06b6d4', // cyan
      '#84cc16', // lime
    ];
    return colors[index % colors.length];
  }

  // Custom Tooltip para os gráficos
  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background/95 backdrop-blur-sm border rounded-lg p-3 shadow-lg">
          <p className="font-semibold text-sm mb-2">{data.name}</p>
          <div className="space-y-1">
            <p className="text-sm">
              <span className="text-muted-foreground">Receita: </span>
              <span className="font-medium">
                {new Intl.NumberFormat('pt-BR', {
                  style: 'currency',
                  currency: 'BRL',
                }).format(data.value)}
              </span>
            </p>
            <p className="text-sm">
              <span className="text-muted-foreground">Participação: </span>
              <span className="font-medium">{data.percentage?.toFixed(1)}%</span>
            </p>
          </div>
        </div>
      );
    }
    return null;
  };

  // Custom Label para o Pie Chart - CORREÇÃO AQUI
  const renderCustomLabel = ({ percentage }: { percentage: number }) => {
    if (percentage < 5) return null;
    return `${percentage.toFixed(0)}%`;
  };

  if (!processedData) {
    return (
      <div className="flex flex-col items-center justify-center h-[300px] text-muted-foreground">
        <p>Sem dados para exibir</p>
        <p className="text-sm mt-2">Nenhuma venda registrada no período</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header com métricas */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-muted/30 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Receita Total</p>
            <DollarSign className="h-3 w-3 text-muted-foreground" />
          </div>
          <p className="text-lg font-bold mt-1">
            {new Intl.NumberFormat('pt-BR', {
              style: 'currency',
              currency: 'BRL',
              notation: 'compact',
            }).format(processedData.total)}
          </p>
        </div>
        
        <div className="bg-muted/30 rounded-lg p-3">
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Líder de Vendas</p>
            <Award className="h-3 w-3 text-muted-foreground" />
          </div>
          <p className="text-sm font-bold mt-1 truncate" title={processedData.topCourse.name}>
            {processedData.topCourse.displayName}
          </p>
          <p className="text-xs text-muted-foreground">
            {processedData.topCourse.percentage.toFixed(1)}% do total
          </p>
        </div>
      </div>

      {/* Alertas e Insights */}
      {processedData.hasHighConcentration && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-3">
          <div className="flex items-start gap-2">
            <Info className="h-4 w-4 text-amber-500 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-amber-500">Alta Concentração</p>
              <p className="text-xs text-muted-foreground mt-1">
                {processedData.concentration.toFixed(0)}% da receita vem dos top 3 cursos. 
                Considere diversificar o portfólio.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Gráfico de Pizza Animado */}
      <div className="h-[300px] w-full flex items-center justify-center">
        <AnimatedPieChart data={processedData.courses} />
      </div>

      {/* Lista dos top cursos */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-muted-foreground">Ranking Completo</p>
        {processedData.courses.slice(0, 5).map((course) => (
          <div key={course.name} className="flex items-center gap-3">
            <div className="flex items-center justify-center w-6 h-6 rounded-full bg-muted text-xs font-bold">
              {course.rank}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <TooltipProvider>
                  <UITooltip>
                    <TooltipTrigger asChild>
                      <p className="text-sm font-medium truncate cursor-help">
                        {course.displayName}
                      </p>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{course.name}</p>
                    </TooltipContent>
                  </UITooltip>
                </TooltipProvider>
                <p className="text-sm font-bold">
                  {new Intl.NumberFormat('pt-BR', {
                    style: 'currency',
                    currency: 'BRL',
                    notation: 'compact',
                  }).format(course.value)}
                </p>
              </div>
              <div className="flex items-center justify-between mt-1">
                <div className="flex-1 bg-muted rounded-full h-1.5 overflow-hidden">
                  <div
                    className="h-full transition-all duration-500"
                    style={{
                      width: `${course.percentage}%`,
                      backgroundColor: course.color,
                    }}
                  />
                </div>
                <span className="text-xs text-muted-foreground ml-2">
                  {course.percentage.toFixed(1)}%
                </span>
              </div>
            </div>
            {course.rank === 1 && (
              <TrendingUp className="h-4 w-4 text-green-500" />
            )}
          </div>
        ))}
      </div>

      {/* Recomendações */}
      {processedData.courses.length > 0 && (
        <div className="border-t pt-3">
          <p className="text-xs font-medium text-muted-foreground mb-2">Recomendações</p>
          <div className="space-y-1">
            {processedData.hasHighConcentration && (
              <p className="text-xs text-muted-foreground">
                • Promova os cursos de menor performance
              </p>
            )}
            {processedData.courses.length < 5 && (
              <p className="text-xs text-muted-foreground">
                • Considere adicionar novos cursos ao portfólio
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              • Crie combos com o curso &quot;{processedData.topCourse.displayName}&quot;
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
