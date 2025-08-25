
import { createClientComponentClient } from '@supabase/auth-helpers-nextjs';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import SalesChart from '@/components/dashboard/SalesChart';
import TopCoursesChart from '@/components/dashboard/TopCoursesChart';
import DateRangePicker from '@/components/dashboard/DateRangePicker';
import SalesTrendAnalysis from '@/components/dashboard/SalesTrendAnalysis';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { DollarSign, Users } from 'lucide-react';
import { format, startOfDay, endOfDay, subDays, differenceInDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import Pagination from '@/components/dashboard/Pagination';

// Types for better type safety
interface Sale {
  created_at: string | null;
  valor: string | null;
  nome?: string | null;
  email?: string | null;
  produto?: string | null;
  situacao?: string | null;
}

interface SalesData {
  date: string;
  Vendas: number;
}

interface RecentSale {
  name: string | null;
  email: string | null;
  course: string | null;
  amount: number;
  status: string;
  date: string | null;
}

interface RecentSalesResult {
  sales: RecentSale[];
  count: number;
}

interface TopCourse {
  name: string;
  value: number;
}

interface Stats {
  revenue: number;
  newStudents: number;
  isFiltered: boolean;
}

// Helper to parse currency string to number with better error handling
function parseCurrency(value: string | null | undefined): number {
  if (!value || typeof value !== 'string') return 0;
  
  try {
    // Remove currency symbol and normalize decimal separator
    const normalizedValue = value
      .replace(/R\$\s?/gi, '')
      .replace(/\s/g, '')
      .replace(/\./g, '')
      .replace(',', '.');
    
    const parsed = parseFloat(normalizedValue);
    return isNaN(parsed) ? 0 : parsed;
  } catch (error) {
    console.error('Error parsing currency:', value, error);
    return 0;
  }
}

// Helper to get date range with proper timezone handling
function getDateRange(startDate?: string, endDate?: string) {
  if (startDate && endDate) {
    // When parsing, treat the date strings as UTC to avoid timezone shifts
    return {
      start: startOfDay(new Date(startDate + 'T00:00:00Z')),
      end: endOfDay(new Date(endDate + 'T23:59:59Z'))
    };
  }
  
  // Default to last 30 days
  const end = endOfDay(new Date());
  const start = startOfDay(subDays(end, 30));
  
  return { start, end };
}

async function getSalesData(startDate?: string, endDate?: string): Promise<SalesData[]> {
  try {
    const supabase = createClientComponentClient();
    const { start, end } = getDateRange(startDate, endDate);
    
    const { data, error } = await supabase
      .from('compra_aprovada')
      .select('created_at, valor')
      .gte('created_at', start.toISOString())
      .lte('created_at', end.toISOString())
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error fetching sales data:', error);
      return [];
    }
    
    if (!data || data.length === 0) {
      return [];
    }

    const isShortRange = differenceInDays(end, start) <= 31;
    const formatKey = isShortRange ? 'yyyy-MM-dd' : 'yyyy-MM';
    
    // Group sales by day or month with proper null checking
    const groupedSales = data.reduce<Record<string, number>>((acc, item) => {
      if (!item.created_at) return acc;
      
      const date = new Date(item.created_at);
      const key = format(date, formatKey);
      
      if (!acc[key]) {
        acc[key] = 0;
      }
      
      acc[key] += parseCurrency(item.valor);
      return acc;
    }, {});

    // Convert to array and sort
    return Object.entries(groupedSales)
      .map(([date, vendas]) => ({
        date: isShortRange ? date : `${date}-01`,
        Vendas: Math.round(vendas * 100) / 100
      }))
      .sort((a, b) => a.date.localeCompare(b.date));
      
  } catch (error) {
    console.error('Error in getSalesData:', error);
    return [];
  }
}

async function getRecentSales(startDate?: string, endDate?: string, page = 1, limit = 5): Promise<RecentSalesResult> {
  try {
    const supabase = createClientComponentClient();
    const isFiltered = startDate && endDate;
    let query = supabase
      .from('compra_aprovada')
      .select('nome, email, produto, valor, situacao, created_at', { count: 'exact' });

    if (isFiltered) {
      const { start, end } = getDateRange(startDate, endDate);
      const offset = (page - 1) * limit;
      query = query
        .gte('created_at', start.toISOString())
        .lte('created_at', end.toISOString())
        .range(offset, offset + limit - 1);
    } else {
      // Default to today's sales
      const today = startOfDay(new Date());
      const tomorrow = endOfDay(today);
      
      query = query
        .gte('created_at', today.toISOString())
        .lte('created_at', tomorrow.toISOString())
        .limit(limit);
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching recent sales:', error);
      return { sales: [], count: 0 };
    }
    
    if (!data || data.length === 0) {
      return { sales: [], count: 0 };
    }
    
    const sales = data.map(sale => ({
      name: sale.nome || 'Cliente',
      email: sale.email || 'email@exemplo.com',
      course: sale.produto || 'Produto',
      amount: parseCurrency(sale.valor),
      status: sale.situacao || 'approved',
      date: sale.created_at
    }));

    return { sales, count: count || 0 };
    
  } catch (error) {
    console.error('Error in getRecentSales:', error);
    return { sales: [], count: 0 };
  }
}

async function getStats(startDate?: string, endDate?: string): Promise<Stats> {
  try {
    const supabase = createClientComponentClient();
    const { start, end } = getDateRange(startDate, endDate);
    
    const { data, count, error } = await supabase
      .from('compra_aprovada')
      .select('valor', { count: 'exact' })
      .gte('created_at', start.toISOString())
      .lte('created_at', end.toISOString());
    
    if (error) {
      console.error('Error fetching stats data:', error);
      return { revenue: 0, newStudents: 0, isFiltered: false };
    }

    const revenue = data?.reduce((acc, sale) => {
      return acc + parseCurrency(sale.valor);
    }, 0) || 0;

    return {
      revenue: Math.round(revenue * 100) / 100,
      newStudents: count || 0,
      isFiltered: !!(startDate && endDate)
    };
    
  } catch (error) {
    console.error('Error in getStats:', error);
    return { revenue: 0, newStudents: 0, isFiltered: false };
  }
}

async function getTopCourses(startDate?: string, endDate?: string): Promise<TopCourse[]> {
  try {
    const supabase = createClientComponentClient();
    const { start, end } = getDateRange(startDate, endDate);
    
    const { data, error } = await supabase
      .from('compra_aprovada')
      .select('produto, valor')
      .gte('created_at', start.toISOString())
      .lte('created_at', end.toISOString());

    if (error) {
      console.error('Error fetching top courses:', error);
      return [];
    }
    
    if (!data || data.length === 0) {
      return [];
    }

    // Group by product and calculate revenue
    const coursesRevenue = data.reduce<Record<string, number>>((acc, sale) => {
      if (!sale.produto) return acc;
      
      const courseName = sale.produto.trim();
      if (!courseName) return acc;
      
      if (!acc[courseName]) {
        acc[courseName] = 0;
      }
      
      acc[courseName] += parseCurrency(sale.valor);
      return acc;
    }, {});

    // Sort and get top 5
    return Object.entries(coursesRevenue)
      .map(([name, value]) => ({
        name,
        value: Math.round(value * 100) / 100
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
      
  } catch (error) {
    console.error('Error in getTopCourses:', error);
    return [];
  }
}

// Status configuration with proper typing
const statusMap = {
  approved: {
    text: 'Aprovado',
    className: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800'
  },
  canceled: {
    text: 'Cancelado',
    className: 'bg-red-100 dark:bg-red-900/50 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800'
  },
  abandoned: {
    text: 'Carrinho Abandonado',
    className: 'bg-amber-100 dark:bg-amber-900/50 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800'
  },
  default: {
    text: 'Indefinido',
    className: 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700'
  }
} as const;

type StatusKey = keyof typeof statusMap;

interface DashboardContentProps {
  startDate?: string;
  endDate?: string;
  page?: string;
}

export default async function DashboardContent({ startDate, endDate, page }: DashboardContentProps) {
  // Validate date inputs
  const validStartDate = startDate && !isNaN(Date.parse(startDate)) ? startDate : undefined;
  const validEndDate = endDate && !isNaN(Date.parse(endDate)) ? endDate : undefined;
  const currentPage = Number(page) || 1;
  const salesPerPage = 5;
  
  // Fetch all data in parallel with error handling
  const [salesData, recentSalesResult, stats, topCoursesData] = await Promise.allSettled([
    getSalesData(validStartDate, validEndDate),
    getRecentSales(validStartDate, validEndDate, currentPage, salesPerPage),
    getStats(validStartDate, validEndDate),
    getTopCourses(validStartDate, validEndDate)
  ]).then(results => results.map(result => 
    result.status === 'fulfilled' ? result.value : 
    result.reason?.message?.includes('sales') ? { sales: [], count: 0 } :
    result.reason?.message?.includes('stats') ? { revenue: 0, newStudents: 0, isFiltered: false } :
    []
  )) as [SalesData[], RecentSalesResult, Stats, TopCourse[]];
  
  const { sales: recentSales, count: totalSales } = recentSalesResult;
  const totalPages = Math.ceil(totalSales / salesPerPage);


  const statsCards = [
    {
      title: stats.isFiltered ? 'Faturamento no Período' : 'Faturamento (30d)',
      value: new Intl.NumberFormat('pt-BR', { 
        style: 'currency', 
        currency: 'BRL' 
      }).format(stats.revenue),
      change: stats.isFiltered ? 'no período selecionado' : 'nos últimos 30 dias',
      icon: DollarSign,
    },
    {
      title: stats.isFiltered ? 'Novos Alunos no Período' : 'Novos Alunos (30d)',
      value: `+${stats.newStudents.toLocaleString('pt-BR')}`,
      change: stats.isFiltered ? 'no período selecionado' : 'nos últimos 30 dias',
      icon: Users,
    }
  ];

  const getAnalysisPeriod = () => {
    if (validStartDate && validEndDate) {
      return { startDate: validStartDate, endDate: validEndDate };
    }
    
    const end = new Date();
    const start = subDays(end, 30);
    
    return {
      startDate: format(start, 'yyyy-MM-dd'),
      endDate: format(end, 'yyyy-MM-dd'),
    };
  };

  const analysisData = {
    period: getAnalysisPeriod(),
    salesData: JSON.stringify(salesData),
    stats: JSON.stringify(stats),
    topCourses: JSON.stringify(topCoursesData),
    recentSales: JSON.stringify(recentSales),
  };

  // Helper function to get initials from name
  const getInitials = (name: string | null): string => {
    if (!name) return 'U';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const isShortDateRange = validStartDate && validEndDate ? differenceInDays(new Date(validEndDate), new Date(validStartDate)) <= 31 : false;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Olá, Bem-vindo(a) de volta!
          </h1>
          <p className="text-muted-foreground">
            Aqui está um resumo das suas vendas.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <DateRangePicker />
          <SalesTrendAnalysis analysisData={analysisData} />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statsCards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <card.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              <p className="text-xs text-muted-foreground">{card.change}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Visão Geral das Vendas</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
            <SalesChart data={salesData} isShortRange={isShortDateRange} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Cursos Mais Vendidos</CardTitle>
            <CardDescription>
              Os cursos que mais geraram receita no período.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <TopCoursesChart data={topCoursesData} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {validStartDate && validEndDate ? 'Vendas do Período' : 'Vendas de Hoje'}
          </CardTitle>
          <CardDescription>
            {validStartDate && validEndDate 
              ? `Exibindo ${recentSales.length} de ${totalSales} vendas realizadas de ${format(new Date(validStartDate + 'T00:00:00Z'), 'dd/MM/yyyy', { locale: ptBR })} a ${format(new Date(validEndDate + 'T00:00:00Z'), 'dd/MM/yyyy', { locale: ptBR })}`
              : 'As 5 vendas mais recentes de hoje.'
            }
          </CardDescription>
        </CardHeader>
        <CardContent>
          {!recentSales || recentSales.length === 0 ? (
            <div className="text-center py-6 text-muted-foreground">
              Nenhuma venda realizada no período.
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead className="hidden sm:table-cell">Curso</TableHead>
                    <TableHead className="hidden md:table-cell">Status</TableHead>
                    <TableHead className="hidden lg:table-cell">Data</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentSales.map((sale, index) => {
                    const saleStatus = (sale.status || 'default') as StatusKey;
                    const statusInfo = statusMap[saleStatus] || statusMap.default;
                    const initials = getInitials(sale.name);
                    
                    return (
                      <TableRow key={`sale-${index}-${sale.date}`}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                              <AvatarImage 
                                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(sale.name || 'User')}&background=random`} 
                                alt={`Avatar de ${sale.name}`}
                              />
                              <AvatarFallback>{initials}</AvatarFallback>
                            </Avatar>
                            <div className="min-w-0">
                              <div className="font-medium truncate">{sale.name}</div>
                              <div className="text-sm text-muted-foreground truncate">
                                {sale.email}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                          <div className="truncate max-w-[200px]" title={sale.course || undefined}>
                            {sale.course}
                          </div>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <Badge variant="outline" className={statusInfo.className}>
                            {statusInfo.text}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-muted-foreground">
                          {sale.date ? format(new Date(sale.date), 'dd/MM/yyyy HH:mm', { locale: ptBR }) : '-'}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {new Intl.NumberFormat('pt-BR', { 
                            style: 'currency', 
                            currency: 'BRL' 
                          }).format(sale.amount)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
              {validStartDate && validEndDate && totalPages > 1 && (
                <div className="flex justify-center mt-4">
                  <Pagination 
                    currentPage={currentPage} 
                    totalPages={totalPages} 
                  />
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
