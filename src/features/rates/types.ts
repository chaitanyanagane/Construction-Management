export interface RateHistoryDTO {
  id: string;
  materialId: string;
  materialName: string;
  materialCode: string;
  unit: string;
  rate: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  createdBy: string;
}

export interface UpdateRateInput {
  materialId: string;
  newRate: number;
  effectiveFrom: string;
}
