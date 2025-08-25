
export interface Meta {
  id: number;
  tipo: 'faturamento' | 'vendas' | 'novos_clientes' | 'ticket_medio';
  periodo: string;
  valor_alvo: number;
  data_inicio: string;
  data_fim: string;
  descricao?: string;
  created_at: string;
}

export interface CompraAprovada {
  created_at: string;
  valor: string | null;
  email: string | null;
}
