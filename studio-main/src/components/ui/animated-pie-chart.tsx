// src/components/ui/animated-pie-chart.tsx
"use client"

import * as React from "react"
import { useState, useEffect } from "react"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from "recharts"
import { cn } from "@/lib/utils"

interface AnimatedPieChartProps {
  data: Array<{
    name: string;
    value: number;
    color: string;
    percentage: number;
  }>;
}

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


export function AnimatedPieChart({ data }: AnimatedPieChartProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  // Memoizando os dados para evitar re-renderizações desnecessárias
  const memoizedData = React.useMemo(() => data, [JSON.stringify(data)]);

  useEffect(() => {
    setIsMounted(true);
    
    // Limpeza do estado ao desmontar o componente
    return () => {
      setHoveredIndex(null);
    };
  }, []);

  if (!isMounted) {
    return <div className="h-[250px] w-full animate-pulse bg-muted rounded-full" />;
  }

  return (
    <ResponsiveContainer width="100%" height={300}>
      <PieChart>
        <Tooltip content={<CustomTooltip />} />
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          outerRadius={100}
          innerRadius={60}
          fill="#8884d8"
          dataKey="value"
          paddingAngle={5}
          onMouseEnter={(_, index) => setHoveredIndex(index)}
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {data.map((entry, index) => (
            <Cell
              key={`cell-${index}`}
              fill={entry.color}
              className={cn(
                "transition-all duration-300 ease-in-out",
                hoveredIndex === index ? "opacity-100" : "opacity-70"
              )}
              style={{
                filter: hoveredIndex === index ? `drop-shadow(0px 0px 8px ${entry.color})` : "none",
                transform: hoveredIndex === index ? "scale(1.05)" : "scale(1)",
                transformOrigin: "center center",
              }}
            />
          ))}
        </Pie>
      </PieChart>
    </ResponsiveContainer>
  );
}
