export interface CustomerFormValues {
  fullName: string;
  email: string;
  phone: string;
  dob: string;
  address: string;
  notes: string;
}

export interface CustomerFormErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  dob?: string;
  address?: string;
  notes?: string;
}

