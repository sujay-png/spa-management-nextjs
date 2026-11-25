import { Booking, TopService, Customer } from '@/models/types';

export const mockDashboardStats = {
  totalRevenue: 3120,
  todaysBookings: 4,
  totalCustomers: 4,
  pendingBookings: 4,
  avgWaitTime: 3,
};

export const mockUpcomingAppointments: Booking[] = [
  {
    id: "1",
    customerName: "ira",
    service: "abcd",
    therapist: "diya",
    time: "10:00 AM - 11:00 AM",
    status: "Pending",
  },
  {
    id: "2",
    customerName: "test",
    service: "abcd",
    therapist: "diya",
    time: "10:00 AM - 11:00 AM",
    status: "Pending",
  },
  {
    id: "3",
    customerName: "tiya-t",
    service: "abcd",
    therapist: "diya",
    time: "10:00 AM - 11:00 AM",
    status: "Pending",
  },
  {
    id: "4",
    customerName: "Sanjana",
    service: "abcd",
    therapist: "diya",
    time: "10:00 AM - 11:00 AM",
    status: "Pending",
  },
];

export const mockTopServices: TopService[] = [
  {
    id: "1",
    name: "Massage",
    price: 220,
    bookingsCount: 0,
    revenue: 0,
    percentage: 0,
  },
  {
    id: "2",
    name: "massage",
    price: 2250,
    bookingsCount: 0,
    revenue: 0,
    percentage: 0,
  },
];


export const mockBookingsList: Booking[] = [
  {
    id: "1",
    bookingId: "Bk204",
    customerName: "Anjali",
    phone: "-",
    service: "Sanjana THERAPY, BALINESE THERAPY",
    therapist: "diya",
    date: "06-11-2026",
    time: "04:00 PM - 05:00 PM",
    paymentStatus: "Unpaid",
    status: "Completed",
  },
];


export const mockCustomerStats = {
  totalCustomers: 4,
  activeMembers: 4,
  newThisMonth: 0,
};

export const mockCustomersList: Customer[] = [
  {
    id: "1",
    name: "Anjali",
    phone: "-",
    totalBookings: 5,
    totalSpent: 14500,
    lastVisit: "Today",
    status: "Active",
  },
  {
    id: "2",
    name: "ira",
    phone: "+91 98765 43210",
    totalBookings: 1,
    totalSpent: 3120,
    lastVisit: "Today",
    status: "Active",
  },
  {
    id: "3",
    name: "test",
    phone: "+91 98765 43211",
    totalBookings: 1,
    totalSpent: 2200,
    lastVisit: "Today",
    status: "Active",
  },
  {
    id: "4",
    name: "tiya-t",
    phone: "-",
    totalBookings: 1,
    totalSpent: 2750,
    lastVisit: "Today",
    status: "Active",
  },
];

