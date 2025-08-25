import DashboardContent from '@/components/dashboard/DashboardContent';

export const dynamic = 'force-dynamic';

interface DashboardPageProps {
  searchParams?: {
    startDate?: string;
    endDate?: string;
    page?: string;
  };
}

// Esta página agora atua como um "container" que lê os searchParams
// e os passa para o componente filho que fará o trabalho pesado.
// Isso resolve o erro de renderização estática do Next.js.
export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const startDate = searchParams?.startDate;
  const endDate = searchParams?.endDate;
  const page = searchParams?.page;

  return (
    <DashboardContent
      startDate={startDate}
      endDate={endDate}
      page={page}
    />
  );
}
