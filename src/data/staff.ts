import { StaffMember } from '@/models/types';

export const mockStaffMembers: StaffMember[] = [
  {
    id: "staff-1",
    name: "diya",
    role: "massage",
    department: "massage",
    email: "diya@gmail.com",
    phone: "23468014",
    status: "Busy",
    appointmentsCount: 0,
  },
  {
    id: "staff-2",
    name: "aarav",
    role: "ayurveda specialist",
    department: "panchakarma",
    email: "aarav@gmail.com",
    phone: "9876543210",
    status: "Available",
    appointmentsCount: 3,
  },
  {
    id: "staff-3",
    name: "priya",
    role: "skin therapist",
    department: "facial & beauty",
    email: "priya@gmail.com",
    phone: "9812345678",
    status: "Available",
    appointmentsCount: 2,
  },
];

