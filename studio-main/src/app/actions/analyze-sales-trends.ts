'use server';

/**
 * @fileOverview A sales trend analysis AI agent.
 *
 * - analyzeSalesTrends - A function that handles the sales trend analysis process.
 * - AnalyzeSalesTrendsInput - The input type for the analyzeSalesTrends function.
 * - AnalyzeSalesTrendsOutput - The return type for the analyzeSalesTrends function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeSalesTrendsInputSchema = z.object({
  period: z.object({
    startDate: z.string().optional().describe('The start date for the analysis period. Format: YYYY-MM-DD'),
    endDate: z.string().optional().describe('The end date for the analysis period. Format: YYYY-MM-DD'),
  }),
  salesData: z.string().describe('Monthly sales data in JSON format.'),
  stats: z.string().describe('General statistics (revenue, new students) for the period in JSON format.'),
  topCourses: z.string().describe('Top selling courses for the period in JSON format.'),
  recentSales: z.string().describe('Most recent sales in JSON format.'),
});
export type AnalyzeSalesTrendsInput = z.infer<typeof AnalyzeSalesTrendsInputSchema>;

const AnalyzeSalesTrendsOutputSchema = z.object({
  analysisPeriod: z.object({
    startDate: z.string().describe('The start date of the analysis period provided in the input.'),
    endDate: z.string().describe('The end date of the analysis period provided in the input.'),
  }),
  generatedAt: z.string().describe('The ISO 8601 timestamp of when the analysis was generated.'),

  generalTrend: z.object({
    title: z.string(),
    status: z.string(),
    totalRevenue: z.number(),
    revenueChangePercentage: z.number(),
    bestMonth: z.string(),
    worstMonth: z.string(),
    identifiedPattern: z.string(),
    recommendedAction: z.string(),
  }),

  comparativeAnalysis: z.object({
    title: z.string(),
    currentVsPrevious: z.object({
      revenue: z.object({current: z.number(), previous: z.number()}),
      sales: z.object({current: z.number(), previous: z.number()}),
      averageTicket: z.object({current: z.number(), previous: z.number()}),
    }),
    topPerformers: z.object({
      bestProduct: z.object({name: z.string(), sales: z.number(), growth: z.number()}),
      bestRegion: z.object({name: z.string(), value: z.number(), totalPercentage: z.number()}).optional(),
      bestDay: z.object({name: z.string(), sales: z.number()}),
    }),
    projections: z.object({
      endOfMonth: z.number(),
      nextMonth: z.number(),
      quarterlyGoalPercentage: z.number(),
    }),
  }),

  peakSales: z.array(z.object({
    period: z.string(),
    growthPercentage: z.number(),
    days: z.number(),
    initialValue: z.number(),
    finalValue: z.number(),
    salesVolume: z.number(),
    salesPerDay: z.number(),
    topProducts: z.array(z.object({
      name: z.string(),
      value: z.number(),
      totalPercentage: z.number(),
    })),
    successFactors: z.array(z.string()),
    recommendations: z.array(z.string()),
  })),
  
  lowSales: z.array(z.object({
    period: z.string(),
    decreasePercentage: z.number(),
    lostValue: z.number(),
    estimatedLostSales: z.number(),
    criticalDays: z.array(z.string()),
    probableCauses: z.array(z.object({
      cause: z.string(),
      probability: z.number(),
    })),
    recoveryPlan: z.array(z.object({
      urgent: z.boolean(),
      action: z.string(),
      expectedImpact: z.number(),
    })),
    nextSteps: z.array(z.object({
      date: z.string(),
      action: z.string(),
    })),
  })),

  automaticInsights: z.array(z.object({
    type: z.enum(['alert', 'pattern', 'opportunity']),
    title: z.string(),
    text: z.string(),
    action: z.string(),
  })),

  smartAlerts: z.array(z.object({
    level: z.enum(['critical', 'urgent']),
    message: z.string(),
    action: z.string(),
  })),

  recommendations: z.object({
    immediate: z.array(z.object({
      action: z.string(),
      reason: z.string(),
      implementation: z.string(),
      expectedResult: z.string(),
      suggestedOwner: z.string(),
    })),
    shortTerm: z.array(z.object({
      action: z.string(),
      investment: z.number(),
      expectedROI: z.number(),
      kpis: z.array(z.string()),
    })),
    strategic: z.array(z.object({
      action: z.string(),
      objective: z.string(),
      successMetric: z.string(),
      benchmark: z.string(),
    })),
  }),

  executiveSummary: z.object({
    strongPoints: z.array(z.string()),
    attentionPoints: z.array(z.string()),
    mainFocus: z.string(),
  }),
});

export type AnalyzeSalesTrendsOutput = z.infer<typeof AnalyzeSalesTrendsOutputSchema>;

function getDefaultDates() {
  const today = new Date();
  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);
  
  return {
    startDate: thirtyDaysAgo.toISOString().split('T')[0],
    endDate: today.toISOString().split('T')[0]
  };
}

export async function analyzeSalesTrends(input: AnalyzeSalesTrendsInput): Promise<AnalyzeSalesTrendsOutput> {
  const processedInput = {
    ...input,
    period: {
      startDate: input.period?.startDate || getDefaultDates().startDate,
      endDate: input.period?.endDate || getDefaultDates().endDate,
    }
  };

  try {
    JSON.parse(processedInput.salesData);
    JSON.parse(processedInput.stats);
    JSON.parse(processedInput.topCourses);
    JSON.parse(processedInput.recentSales);
  } catch (jsonError) {
    console.error('Invalid JSON format in input data', jsonError);
    throw new Error('Invalid JSON format in input data');
  }

  return await analyzeSalesTrendsFlow(processedInput);
}

const prompt = ai.definePrompt({
  name: 'analyzeSalesTrendsPrompt',
  input: {schema: AnalyzeSalesTrendsInputSchema},
  output: {schema: AnalyzeSalesTrendsOutputSchema},
  prompt: `
You are a world-class sales analysis expert AI for a Brazilian company. Your task is to generate a complete and intelligent sales analysis based on the provided data. The output must be in JSON format, strictly following the output schema. All monetary values must be in BRL (Brazilian Reais), and all text must be in pt-BR.

**Crucial Instructions:**
1. **Analysis Period**: Use the exact 'startDate' and 'endDate' from the input 'period' object for the 'analysisPeriod' in the output.
2. **Generation Timestamp**: The 'generatedAt' field MUST be the current ISO 8601 timestamp (e.g., "${new Date().toISOString()}"). Do not use a past date.
3. **Language & Currency**: All output text MUST be in Brazilian Portuguese (pt-BR). All monetary values MUST be numbers representing BRL.
4. **Data Validation**: The input JSON is pre-validated. Assume it's correct.
5. **Realistic Analysis**: Base all analysis on actual data patterns. Do not generate future dates.
6. **Actionable Insights**: Focus on specific, measurable actions.
7. **JSON Output**: Return only valid JSON that matches the schema exactly.

**Input Data:**
- Analysis Period: {{period.startDate}} to {{period.endDate}}
- Monthly Sales Data: {{{salesData}}}
- Period Statistics: {{{stats}}}
- Top Selling Courses: {{{topCourses}}}
- Recent Sales: {{{recentSales}}}

**Required Analysis Sections:**

1. **analysisPeriod & generatedAt:**
   - startDate: Use from input.
   - endDate: Use from input.
   - generatedAt: Current ISO timestamp.

2. **generalTrend:**
   - Calculate actual revenue from provided data.
   - Identify real patterns (not hypothetical).
   - Status options: "Crescimento", "Estável", "Declínio".
   - Provide specific, actionable recommendations.

3. **comparativeAnalysis:**
   - Compare only available periods.
   - Calculate real percentages.
   - Use actual product names from topCourses.
   - Base projections on historical data.

4. **peakSales (array):**
   - Identify periods with >30% growth.
   - List actual products from data.
   - Maximum 3 peak periods.
   - Success factors must be data-driven.

5. **lowSales (array):**
   - Identify periods with >30% decline.
   - Calculate real financial impact.
   - Maximum 3 low periods.
   - Recovery plans must be specific.

6. **automaticInsights (array):**
   - Minimum 1, maximum 3 insights.
   - Types: 'alert' (problems), 'pattern' (trends), 'opportunity' (potential).
   - Based on actual data patterns.

7. **smartAlerts (array):**
   - Minimum 0, maximum 2 alerts.
   - Only for critical or urgent issues.
   - Must be actionable immediately.

8. **recommendations:**
   - immediate: 0-2 actions for next 48h.
   - shortTerm: 0-3 actions for next 7 days.
   - strategic: 0-3 actions for next month.
   - All must be SMART goals.

9. **executiveSummary:**
   - strongPoints: 2-3 positive aspects.
   - attentionPoints: 2-3 areas needing improvement.
   - mainFocus: Single most important action.

**Data Processing Rules:**
- If salesData shows declining trend, status = "Declínio".
- If revenue variation <10%, status = "Estável".
- If revenue variation >10%, status = "Crescimento".
- Empty arrays are acceptable for peakSales/lowSales if no significant variations.
- All percentages should be calculated, not estimated.
- Dates must be in YYYY-MM-DD format.
- Numbers must not include currency symbols or formatting.

**Example Output Structure Compliance:**
Ensure all fields match the exact schema structure. Arrays can be empty [] but objects cannot be null.
`,
});

const analyzeSalesTrendsFlow = ai.defineFlow(
  {
    name: 'analyzeSalesTrendsFlow',
    inputSchema: AnalyzeSalesTrendsInputSchema,
    outputSchema: AnalyzeSalesTrendsOutputSchema,
  },
  async (input) => {
    const {output} = await prompt(input);
    if (!output) {
      throw new Error('No output generated from AI prompt');
    }
    return output;
  }
);
