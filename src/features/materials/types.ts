export interface MaterialDTO {
  id: string;
  organizationId: string;
  name: string;
  code: string;
  unit: string;
  description?: string | null;
  defaultTaxRate: number;
  currentRate: number;
  isActive: boolean;
  createdAt: string;
}

export interface CreateMaterialInput {
  name: string;
  code: string;
  unit: string;
  description?: string;
  defaultTaxRate: number;
  initialRate: number;
}
