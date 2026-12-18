export interface CustomerDTO {
  id: string;
  organizationId: string;
  name: string;
  phone: string;
  email?: string | null;
  gstin?: string | null;
  billingAddress: string;
  shippingAddress?: string | null;
  stateCode: string;
  outstandingBalance: number;
  isActive: boolean;
  createdAt: string;
}

export interface CreateCustomerInput {
  name: string;
  phone: string;
  email?: string;
  gstin?: string;
  billingAddress: string;
  shippingAddress?: string;
  stateCode?: string;
}
