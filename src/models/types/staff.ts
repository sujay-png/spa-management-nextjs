export type StaffStatus = "Available" | "Busy" | "Off-duty";

export interface StaffMember {
  id: string;
  name: string;
  role: string;
  department: string;
  email: string;
  phone: string;
  status: StaffStatus;
  appointmentsCount: number;
}


export interface StaffFormValues {
  name: string;
  email: string;
  phone: string;
  role: string;
  department: string;
  status: StaffStatus;
}
