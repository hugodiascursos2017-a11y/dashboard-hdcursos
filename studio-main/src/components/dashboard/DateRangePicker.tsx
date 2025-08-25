// src/components/dashboard/DateRangePicker.tsx
'use client';

import * as React from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import { useRouter, useSearchParams } from 'next/navigation';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export default function DateRangePicker({
  className,
}: React.HTMLAttributes<HTMLDivElement>) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isOpen, setIsOpen] = React.useState(false);
  
  // Estado inicial baseado nos searchParams
  const [date, setDate] = React.useState<DateRange | undefined>(() => {
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    
    if (startDate && endDate) {
      try {
        return {
          from: new Date(startDate),
          to: new Date(endDate),
        };
      } catch {
        return undefined;
      }
    }
    return undefined;
  });

  // Estado temporário para seleção antes de aplicar
  const [tempDate, setTempDate] = React.useState<DateRange | undefined>(date);

  // 🔴 PROTEÇÃO 1: Estado para controlar renderização no cliente
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Atualizar tempDate quando date mudar
  React.useEffect(() => {
    setTempDate(date);
  }, [date]);

  const handleApply = React.useCallback(() => {
    if (tempDate?.from && tempDate?.to) {
      setDate(tempDate);
      
      const params = new URLSearchParams(searchParams.toString());
      params.set('startDate', format(tempDate.from, 'yyyy-MM-dd'));
      params.set('endDate', format(tempDate.to, 'yyyy-MM-dd'));
      
      router.push(`?${params.toString()}`);
      setIsOpen(false);
    }
  }, [tempDate, router, searchParams]);

  const handleCancel = React.useCallback(() => {
    setTempDate(date);
    setIsOpen(false);
  }, [date]);

  const handleClear = React.useCallback(() => {
    setDate(undefined);
    setTempDate(undefined);
    
    const params = new URLSearchParams(searchParams.toString());
    params.delete('startDate');
    params.delete('endDate');
    
    router.push(`?${params.toString()}`);
    setIsOpen(false);
  }, [router, searchParams]);

  // 🔴 PROTEÇÃO 2: Formatação consistente sem locale variável
  const buttonText = React.useMemo(() => {
    if (!date?.from) return 'Selecione um período';
    
    // Usando formato fixo dd/MM/yyyy sem locale
    const fromDate = format(date.from, 'dd/MM/yyyy');
    if (!date.to) return fromDate;
    
    const toDate = format(date.to, 'dd/MM/yyyy');
    return `${fromDate} - ${toDate}`;
  }, [date]);

  // 🔴 PROTEÇÃO 3: Renderização diferente durante SSR
  if (!mounted) {
    return (
      <div className={cn('grid gap-2', className)}>
        <Button
          variant="outline"
          className="w-[280px] justify-start text-left font-normal text-muted-foreground"
          disabled
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          <span>Selecione um período</span>
        </Button>
      </div>
    );
  }

  // 🔴 PROTEÇÃO 4: suppressHydrationWarning nos elementos que podem variar
  return (
    <div className={cn('grid gap-2', className)}>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn(
              'w-[280px] justify-start text-left font-normal',
              !date && 'text-muted-foreground'
            )}
            suppressHydrationWarning // 🔴 Suprime avisos de hidratação
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            <span suppressHydrationWarning>{buttonText}</span> {/* 🔴 Suprime avisos aqui também */}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="p-3">
            <Calendar
              initialFocus
              mode="range"
              defaultMonth={tempDate?.from || new Date()}
              selected={tempDate}
              onSelect={setTempDate}
              numberOfMonths={1}
              locale={ptBR}
              disabled={(day) => {
                const today = new Date();
                today.setHours(23, 59, 59, 999);
                return day > today || day < new Date('2020-01-01');
              }}
            />
            
            <div className="flex items-center justify-between gap-2 pt-3 border-t">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClear}
                className="h-8"
              >
                Limpar
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCancel}
                  className="h-8"
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  onClick={handleApply}
                  disabled={!tempDate?.from || !tempDate?.to}
                  className="h-8"
                >
                  Aplicar
                </Button>
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
