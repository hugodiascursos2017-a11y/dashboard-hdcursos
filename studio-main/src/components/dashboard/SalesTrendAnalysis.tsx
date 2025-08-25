"use client";

import { useState } from "react";
import { 
  Bot, 
  ThumbsUp, 
  ThumbsDown, 
  Target, 
  Lightbulb, 
  Bell, 
  AlertTriangle, 
  TrendingUp, 
  TrendingDown, 
  BookOpen, 
  Wallet, 
  UserPlus, 
  ShoppingCart, 
  Rocket, 
  GitCommitHorizontal,
  Calendar 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { analyzeSalesTrends, type AnalyzeSalesTrendsInput, type AnalyzeSalesTrendsOutput } from "@/app/actions/analyze-sales-trends";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { format, isValid, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

// Types
interface ExecutiveSummaryData {
  strongPoints: string[];
  attentionPoints: string[];
  mainFocus: string;
}

interface GeneralTrendData {
  title: string;
  status: string;
  totalRevenue: number;
  revenueChangePercentage: number;
  bestMonth: string;
  worstMonth: string;
  identifiedPattern: string;
  recommendedAction: string;
}

interface ComparativeAnalysisData {
  title: string;
  currentVsPrevious: {
    revenue: { current: number; previous: number };
    sales: { current: number; previous: number };
    averageTicket: { current: number; previous: number };
  };
  topPerformers: {
    bestProduct: { name: string; sales: number; growth: number };
    bestRegion?: { name: string; value: number; totalPercentage: number };
    bestDay: { name: string; sales: number };
  };
  projections: {
    endOfMonth: number;
    nextMonth: number;
    quarterlyGoalPercentage: number;
  };
}

interface SmartAlertData {
  level: 'critical' | 'urgent';
  message: string;
  action: string;
}

interface AutomaticInsightData {
  type: 'alert' | 'pattern' | 'opportunity';
  title: string;
  text: string;
  action: string;
}

interface PeakSalesPeriod {
  period: string;
  growthPercentage: number;
  days: number;
  initialValue: number;
  finalValue: number;
  salesVolume: number;
  salesPerDay: number;
  topProducts: Array<{
    name: string;
    value: number;
    totalPercentage: number;
  }>;
  successFactors: string[];
  recommendations: string[];
}

interface LowSalesPeriod {
  period: string;
  decreasePercentage: number;
  lostValue: number;
  estimatedLostSales: number;
  criticalDays: string[];
  probableCauses: Array<{
    cause: string;
    probability: number;
  }>;
  recoveryPlan: Array<{
    urgent: boolean;
    action: string;
    expectedImpact: number;
  }>;
  nextSteps: Array<{
    date: string;
    action: string;
  }>;
}

interface RecommendationsData {
  immediate: Array<{
    action: string;
    reason: string;
    implementation: string;
    expectedResult: string;
    suggestedOwner: string;
  }>;
  shortTerm: Array<{
    action: string;
    investment: number;
    expectedROI: number;
    kpis: string[];
  }>;
  strategic: Array<{
    action: string;
    objective: string;
    successMetric: string;
    benchmark: string;
  }>;
}

// Helper functions for formatting
const formatCurrency = (value: number | null | undefined): string => {
  if (value == null || isNaN(value)) return "R$ 0,00";
  return new Intl.NumberFormat('pt-BR', { 
    style: 'currency', 
    currency: 'BRL' 
  }).format(value);
};

const formatPercent = (value: number | null | undefined): string => {
  if (value == null || isNaN(value)) return "0,0%";
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(1)}%`;
};

const formatDate = (dateString: string | null | undefined): string => {
  if (!dateString) return "Data não disponível";
  
  try {
    // Try parsing as ISO string first
    let date = parseISO(dateString);
    
    // If not valid, try creating directly
    if (!isValid(date)) {
      date = new Date(dateString.replace(/-/g, '/'));
    }
    
    // Check if date is valid
    if (!isValid(date)) {
      return "Data inválida";
    }
    
    return format(date, "dd/MM/yyyy", { locale: ptBR });
  } catch (error) {
    console.warn('Error formatting date:', dateString, error);
    return "Data inválida";
  }
};

const formatNumber = (value: number | null | undefined): string => {
  if (value == null || isNaN(value)) return "0";
  return new Intl.NumberFormat('pt-BR').format(value);
};

export default function SalesTrendAnalysis({ analysisData }: { analysisData: AnalyzeSalesTrendsInput }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalyzeSalesTrendsOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const handleAnalysis = async () => {
    setIsOpen(true);
    if (result) return;

    setLoading(true);
    setError(null);

    try {
      const analysisResult = await analyzeSalesTrends(analysisData);
      setResult(analysisResult);
    } catch (e: any) {
      console.error('Analysis error:', e);
      setError(e?.message || "Ocorreu um erro ao analisar os dados. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };
  
  const handleOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {
      // Reset state when closing
      setResult(null);
      setError(null);
      setLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button onClick={handleAnalysis} className="gap-2">
          <Bot className="h-4 w-4" />
          Analisar com IA
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-5xl h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" /> 
            Análise Inteligente de Vendas
          </DialogTitle>
          {result?.analysisPeriod && (
            <DialogDescription>
              Período: {formatDate(result.analysisPeriod.startDate)} a {formatDate(result.analysisPeriod.endDate)}
              {result.generatedAt && (
                <span className="ml-2">
                  (Gerado em: {new Date(result.generatedAt).toLocaleString('pt-BR')})
                </span>
              )}
            </DialogDescription>
          )}
        </DialogHeader>
        
        <ScrollArea className="flex-1 min-h-0 pr-6 -mr-6">
          {loading && <LoadingSkeleton />}
          {error && <ErrorDisplay error={error} onRetry={() => {
            setResult(null); 
            handleAnalysis();
          }} />}
          {result && <AnalysisResult result={result} />}
        </ScrollArea>
        
        <DialogFooter className="pt-4 border-t flex-shrink-0">
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LoadingSkeleton() {
  return (
    <div className="p-4">
      <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    </div>
  );
}

function ErrorDisplay({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="p-4">
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertTitle>Erro na Análise</AlertTitle>
        <AlertDescription className="mt-2">
          {error}
          <Button 
            variant="outline" 
            size="sm" 
            onClick={onRetry}
            className="mt-2 ml-2"
          >
            Tentar Novamente
          </Button>
        </AlertDescription>
      </Alert>
    </div>
  );
}

const AnalysisResult = ({ result }: { result: AnalyzeSalesTrendsOutput }) => (
  <div className="space-y-6 p-1 pr-4">
    {result.executiveSummary && <ExecutiveSummary summary={result.executiveSummary} />}
    
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {result.generalTrend && <GeneralTrend trend={result.generalTrend} />}
      {result.comparativeAnalysis && <ComparativeAnalysis analysis={result.comparativeAnalysis} />}
    </div>

    {result.smartAlerts && result.smartAlerts.length > 0 && (
      <SmartAlerts alerts={result.smartAlerts} />
    )}
    
    {result.automaticInsights && result.automaticInsights.length > 0 && (
      <AutomaticInsights insights={result.automaticInsights} />
    )}
    
    {result.peakSales && result.peakSales.length > 0 && (
      <div>
        <h2 className="text-xl font-bold tracking-tight text-emerald-400 flex items-center gap-2 mb-4">
          <TrendingUp className="h-5 w-5" /> Picos de Performance
        </h2>
        <div className="space-y-4">
          {result.peakSales.map((peakPeriod, index) => (
            <PeakSalesCard key={`peak-${index}`} period={peakPeriod} />
          ))}
        </div>
      </div>
    )}
    
    {result.lowSales && result.lowSales.length > 0 && (
      <div>
        <h2 className="text-xl font-bold tracking-tight text-red-400 flex items-center gap-2 mb-4">
          <TrendingDown className="h-5 w-5" /> Pontos de Melhoria
        </h2>
        <div className="space-y-4">
          {result.lowSales.map((lowPeriod, index) => (
            <LowSalesCard key={`low-${index}`} period={lowPeriod} />
          ))}
        </div>
      </div>
    )}
    
    {result.recommendations && <Recommendations recommendations={result.recommendations} />}
  </div>
);

const SectionCard = ({ 
  icon, 
  title, 
  children, 
  className 
}: { 
  icon: React.ReactNode; 
  title: string; 
  children: React.ReactNode; 
  className?: string;
}) => (
  <Card className={cn("bg-card/50", className)}>
    <CardHeader>
      <CardTitle className="flex items-center gap-3 text-lg">
        {icon}
        {title}
      </CardTitle>
    </CardHeader>
    <CardContent className="text-sm space-y-2">
      {children}
    </CardContent>
  </Card>
);

const ExecutiveSummary = ({ summary }: { summary: ExecutiveSummaryData }) => (
  <Card className="bg-primary/5 border-primary/20">
    <CardHeader>
      <CardTitle className="flex items-center gap-2 text-primary">
        <BookOpen className="h-5 w-5" /> Resumo Executivo
      </CardTitle>
    </CardHeader>
    <CardContent className="grid md:grid-cols-3 gap-4 text-sm">
      <div className="flex items-start gap-2">
        <ThumbsUp className="h-5 w-5 text-emerald-400 mt-1 flex-shrink-0" />
        <div>
          <h4 className="font-semibold mb-1 text-foreground">Pontos Fortes</h4>
          <ul className="list-disc list-inside text-muted-foreground space-y-1">
            {summary.strongPoints?.map((point, index) => (
              <li key={`strong-${index}`}>{point}</li>
            )) || <li>Nenhum ponto forte identificado</li>}
          </ul>
        </div>
      </div>
      
      <div className="flex items-start gap-2">
        <ThumbsDown className="h-5 w-5 text-amber-400 mt-1 flex-shrink-0" />
        <div>
          <h4 className="font-semibold mb-1 text-foreground">Pontos de Atenção</h4>
          <ul className="list-disc list-inside text-muted-foreground space-y-1">
            {summary.attentionPoints?.map((point, index) => (
              <li key={`attention-${index}`}>{point}</li>
            )) || <li>Nenhum ponto de atenção identificado</li>}
          </ul>
        </div>
      </div>
      
      <div className="flex items-start gap-2">
        <Target className="h-5 w-5 text-sky-400 mt-1 flex-shrink-0" />
        <div>
          <h4 className="font-semibold mb-1 text-foreground">Foco Principal (30 dias)</h4>
          <p className="text-muted-foreground">
            {summary.mainFocus || "Foco não definido"}
          </p>
        </div>
      </div>
    </CardContent>
  </Card>
);

const GeneralTrend = ({ trend }: { trend: GeneralTrendData }) => (
  <SectionCard icon={<TrendingUp className="h-5 w-5" />} title={trend.title || "Tendência Geral"}>
    <p><strong>Status Atual:</strong> <span className="font-bold text-primary">{trend.status}</span></p>
    <p><strong>Faturamento Total:</strong> {formatCurrency(trend.totalRevenue)} ({formatPercent(trend.revenueChangePercentage)} vs período anterior)</p>
    <p><strong>Melhor Mês:</strong> {trend.bestMonth || "Não identificado"}</p>
    <p><strong>Pior Mês:</strong> {trend.worstMonth || "Não identificado"}</p>
    <Separator className="my-2" />
    <p className="font-semibold">🎯 Padrão Identificado:</p>
    <p className="text-muted-foreground">{trend.identifiedPattern || "Nenhum padrão específico identificado"}</p>
    <p className="font-semibold mt-2">⚡ Ação Recomendada:</p>
    <p className="text-muted-foreground">{trend.recommendedAction || "Nenhuma ação específica recomendada"}</p>
  </SectionCard>
);

const ComparativeAnalysis = ({ analysis }: { analysis: ComparativeAnalysisData }) => {
  const renderChange = (current: number, previous: number, isCurrency = true) => {
    if (current == null || previous == null || isNaN(current) || isNaN(previous)) {
      const currentFormatted = isCurrency ? formatCurrency(current) : formatNumber(current);
      const previousFormatted = isCurrency ? formatCurrency(previous) : formatNumber(previous);
      return <span>{currentFormatted} vs {previousFormatted} (sem dados)</span>;
    }

    if (previous === 0 && current > 0) {
      const currentFormatted = isCurrency ? formatCurrency(current) : formatNumber(current);
      const previousFormatted = isCurrency ? formatCurrency(previous) : formatNumber(previous);
      return <span>{currentFormatted} vs {previousFormatted} (↗️ novo)</span>;
    }
    
    if (previous === 0 && current === 0) {
      const currentFormatted = isCurrency ? formatCurrency(current) : formatNumber(current);
      const previousFormatted = isCurrency ? formatCurrency(previous) : formatNumber(previous);
      return <span>{currentFormatted} vs {previousFormatted} (0,0%)</span>;
    }

    const change = current - previous;
    const percentChange = previous !== 0 ? (change / previous) * 100 : 0;
    const icon = change >= 0 ? '↗️' : '↘️';
    const currentFormatted = isCurrency ? formatCurrency(current) : formatNumber(current);
    const previousFormatted = isCurrency ? formatCurrency(previous) : formatNumber(previous);
    
    return (
      <span>
        {currentFormatted} vs {previousFormatted} ({icon} {Math.abs(percentChange).toFixed(1)}%)
      </span>
    );
  };

  return (
    <SectionCard icon={<GitCommitHorizontal className="rotate-90 h-5 w-5" />} title={analysis.title || "Análise Comparativa"}>
      <div className="space-y-1">
        <p><strong><Wallet className="inline-block mr-1 h-4 w-4" />Faturamento:</strong> {renderChange(analysis.currentVsPrevious?.revenue?.current, analysis.currentVsPrevious?.revenue?.previous)}</p>
        <p><strong><ShoppingCart className="inline-block mr-1 h-4 w-4" />Vendas:</strong> {renderChange(analysis.currentVsPrevious?.sales?.current, analysis.currentVsPrevious?.sales?.previous, false)}</p>
        <p><strong><UserPlus className="inline-block mr-1 h-4 w-4" />Ticket Médio:</strong> {renderChange(analysis.currentVsPrevious?.averageTicket?.current, analysis.currentVsPrevious?.averageTicket?.previous)}</p>
      </div>
      <Separator className="my-2" />
      <p className="font-semibold">🏆 Top Performers:</p>
      <ul className="list-none space-y-1 text-muted-foreground">
        <li><strong>Produto:</strong> {analysis.topPerformers?.bestProduct?.name || "N/A"} ({formatNumber(analysis.topPerformers?.bestProduct?.sales)} vendas, {formatPercent(analysis.topPerformers?.bestProduct?.growth)} ↗️)</li>
        <li><strong>Dia:</strong> {analysis.topPerformers?.bestDay?.name || "N/A"} ({formatNumber(analysis.topPerformers?.bestDay?.sales)} vendas)</li>
      </ul>
      <Separator className="my-2" />
      <p className="font-semibold">📈 Projeções:</p>
      <ul className="list-none space-y-1 text-muted-foreground">
        <li><strong>Fim do mês:</strong> {formatCurrency(analysis.projections?.endOfMonth)}</li>
        <li><strong>Próximo mês:</strong> {formatCurrency(analysis.projections?.nextMonth)}</li>
        <li><strong>Meta trimestral:</strong> {analysis.projections?.quarterlyGoalPercentage?.toFixed(1) || "0,0"}% atingido</li>
      </ul>
    </SectionCard>
  );
};

const SmartAlerts = ({ alerts }: { alerts: SmartAlertData[] }) => (
  <div>
    <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
      <Bell className="h-5 w-5" /> Alertas Inteligentes
    </h3>
    <div className="grid md:grid-cols-2 gap-4">
      {alerts.map((alert, index) => {
        const isCritical = alert.level === 'critical';
        return (
          <Alert 
            key={`alert-${index}`} 
            variant={isCritical ? "destructive" : "default"} 
            className={cn(!isCritical && "bg-amber-500/10 border-amber-500/20 text-amber-200")}
          >
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle className={cn(isCritical ? "" : "text-amber-400")}>
              {isCritical ? 'Alerta Crítico' : 'Alerta Urgente'}
            </AlertTitle>
            <AlertDescription className={cn(isCritical ? "" : "text-amber-500")}>
              {alert.message} 
              <br /> 
              <strong className="font-semibold">Ação: {alert.action}</strong>
            </AlertDescription>
          </Alert>
        );
      })}
    </div>
  </div>
);

const AutomaticInsights = ({ insights }: { insights: AutomaticInsightData[] }) => {
  const getIcon = (type: string) => {
    if (type === 'alert') return <AlertTriangle className="text-red-400 h-5 w-5" />;
    if (type === 'pattern') return <Calendar className="text-blue-400 h-5 w-5" />;
    return <Lightbulb className="text-yellow-400 h-5 w-5" />;
  };
  
  return (
    <div>
      <h3 className="text-lg font-semibold mb-2 flex items-center gap-2">
        <Lightbulb className="h-5 w-5" /> Insights Automáticos
      </h3>
      <div className="grid md:grid-cols-3 gap-4">
        {insights.map((insight, index) => (
          <Card key={`insight-${index}`} className="bg-card/30">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                {getIcon(insight.type)} {insight.title}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-sm">
              <p>{insight.text}</p>
              <p className="text-primary mt-2">→ {insight.action}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

const PeakSalesCard = ({ period }: { period: PeakSalesPeriod }) => (
  <Card className="bg-emerald-950/50 border-emerald-500/20">
    <CardHeader>
      <CardTitle className="text-emerald-400 flex items-center gap-2">
        <Rocket className="h-5 w-5" /> PICO: {period.period}
      </CardTitle>
      <CardDescription>
        Crescimento de <strong className="text-emerald-300">{formatPercent(period.growthPercentage)}</strong> em {period.days} dias. 
        De {formatCurrency(period.initialValue)} para {formatCurrency(period.finalValue)}.
      </CardDescription>
    </CardHeader>
    <CardContent className="grid md:grid-cols-3 gap-6 text-sm">
      <div>
        <h4 className="font-semibold mb-2">📊 Números</h4>
        <p><strong>Volume:</strong> {formatNumber(period.salesVolume)} vendas</p>
        <p><strong>Média:</strong> {period.salesPerDay?.toFixed(1) || "0,0"}/dia</p>
      </div>
      <div>
        <h4 className="font-semibold mb-2">⭐ Produtos Estrela</h4>
        <ul className="list-none space-y-1">
          {period.topProducts?.map((product, index) => (
            <li key={`top-product-${index}`}>
              {index + 1}. {product.name}: {formatCurrency(product.value)} ({product.totalPercentage}%)
            </li>
          )) || <li>Nenhum produto destacado</li>}
        </ul>
      </div>
      <div>
        <h4 className="font-semibold mb-2">💡 Fatores de Sucesso</h4>
        <ul className="list-disc list-inside">
          {period.successFactors?.map((factor, index) => (
            <li key={`success-${index}`}>{factor}</li>
          )) || <li>Nenhum fator identificado</li>}
        </ul>
        <h4 className="font-semibold mt-2 mb-2">✅ Replicar Sucesso</h4>
        <ul className="list-disc list-inside">
          {period.recommendations?.map((recommendation, index) => (
            <li key={`recommendation-${index}`}>{recommendation}</li>
          )) || <li>Nenhuma recomendação específica</li>}
        </ul>
      </div>
    </CardContent>
  </Card>
);

const LowSalesCard = ({ period }: { period: LowSalesPeriod }) => (
  <Card className="bg-red-950/50 border-red-500/20">
    <CardHeader>
      <CardTitle className="text-red-400 flex items-center gap-2">
        <AlertTriangle className="h-5 w-5" /> QUEDA: {period.period}
      </CardTitle>
      <CardDescription>
        Redução de <strong className="text-red-300">{formatPercent(period.decreasePercentage)}</strong>. 
        Perda estimada de {formatCurrency(period.lostValue)}.
      </CardDescription>
    </CardHeader>
    <CardContent className="grid md:grid-cols-2 gap-6 text-sm">
      <div>
        <h4 className="font-semibold mb-2">🔍 Diagnóstico</h4>
        <ul className="list-none space-y-1">
          {period.probableCauses?.map((cause, index) => (
            <li key={`cause-${index}`}>
              {index + 1}. {cause.cause} (Prob: {cause.probability}%)
            </li>
          )) || <li>Nenhuma causa identificada</li>}
        </ul>
        <h4 className="font-semibold mt-4 mb-2">📅 Próximos Passos</h4>
        <ul className="list-none space-y-1">
          {period.nextSteps?.map((step, index) => (
            <li key={`step-${index}`}>
              <strong>{formatDate(step.date)}:</strong> {step.action}
            </li>
          )) || <li>Nenhum passo definido</li>}
        </ul>
      </div>
      <div>
        <h4 className="font-semibold mb-2">🛠️ Plano de Recuperação</h4>
        <ul className="list-none space-y-2">
          {period.recoveryPlan?.map((plan, index) => (
            <li key={`recovery-${index}`}>
              <span className={cn("font-bold", plan.urgent ? "text-red-400" : "text-amber-400")}>
                {plan.urgent ? '🔴 URGENTE:' : '🟡 IMPORTANTE:'}
              </span> {plan.action}
              <p className="text-xs text-muted-foreground pl-2">
                Impacto esperado: +{plan.expectedImpact}% em vendas
              </p>
            </li>
          )) || <li>Nenhum plano definido</li>}
        </ul>
      </div>
    </CardContent>
  </Card>
);

const Recommendations = ({ recommendations }: { recommendations: RecommendationsData }) => (
  <div className="p-4 rounded-lg bg-card/30">
    <h2 className="text-xl font-bold tracking-tight text-primary mb-4 flex items-center gap-2">
      <Target className="h-5 w-5" /> Plano de Ação Personalizado
    </h2>
    <div className="space-y-6">
      {recommendations.immediate && recommendations.immediate.length > 0 && (
        <div>
          <h3 className="font-semibold text-lg text-primary/90 mb-2">🔴 Ações Imediatas (Próximas 48h)</h3>
          <div className="space-y-4">
            {recommendations.immediate.map((item, index) => (
              <div key={`immediate-${index}`} className="pl-4 border-l-2 border-primary/20 text-sm">
                <p className="font-semibold">{index + 1}. {item.action}</p>
                <div className="text-muted-foreground text-xs space-y-1 mt-1">
                  <p><strong>Por quê:</strong> {item.reason}</p>
                  <p><strong>Como:</strong> {item.implementation}</p>
                  <p><strong>Resultado esperado:</strong> {item.expectedResult}</p>
                  <p><strong>Responsável sugerido:</strong> {item.suggestedOwner}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {recommendations.shortTerm && recommendations.shortTerm.length > 0 && (
        <div>
          <h3 className="font-semibold text-lg text-primary/90 mb-2">🟡 Curto Prazo (Próximos 7 dias)</h3>
          <div className="space-y-4">
            {recommendations.shortTerm.map((item, index) => (
              <div key={`short-term-${index}`} className="pl-4 border-l-2 border-primary/20 text-sm">
                <p className="font-semibold">{index + 1}. {item.action}</p>
                <div className="text-muted-foreground text-xs space-y-1 mt-1">
                  <p><strong>Investimento:</strong> {formatCurrency(item.investment)}</p>
                  <p><strong>ROI esperado:</strong> {item.expectedROI}%</p>
                  <p><strong>KPIs para monitorar:</strong> {item.kpis?.join(', ') || 'Não definidos'}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {recommendations.strategic && recommendations.strategic.length > 0 && (
        <div>
          <h3 className="font-semibold text-lg text-primary/90 mb-2">🟢 Estratégicas (Próximo mês)</h3>
          <div className="space-y-4">
            {recommendations.strategic.map((item, index) => (
              <div key={`strategic-${index}`} className="pl-4 border-l-2 border-primary/20 text-sm">
                <p className="font-semibold">{index + 1}. {item.action}</p>
                <div className="text-muted-foreground text-xs space-y-1 mt-1">
                  <p><strong>Objetivo:</strong> {item.objective}</p>
                  <p><strong>Métrica de sucesso:</strong> {item.successMetric}</p>
                  <p><strong>Benchmark:</strong> {item.benchmark}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  </div>
);
