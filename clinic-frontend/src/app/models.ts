export type Role = 'Patient' | 'Doctor' | 'Admin';

export interface Doctor {
  id: number;
  name: string;
  specialty: string;
  bio: string;
  avatarColor: string;
  yearsExperience: number;
  rating: number;
  consultationFee: number;
  availableSlots: string[];
  workingDays: number[];   // 0 = Sunday
  clinicId: number;
  clinicName: string;
  isActive: boolean;
}

export interface Clinic {
  id: number;
  name: string;
  area: string;
  address: string;
  phone: string;
  lat: number;
  lng: number;
  departments: string[];
  isActive: boolean;
}

export interface Department { name: string; doctorCount: number; }

export interface AuthResponse {
  token: string;
  email: string;
  fullName: string;
  role: Role;
  expiresAt: string;
}

export interface Me { email: string; fullName: string; phone: string; role: Role; }

export interface Appointment {
  id: number;
  doctor: Doctor;
  patientName: string;
  phone: string;
  date: string;      // yyyy-MM-dd
  timeSlot: string;  // HH:mm
  reason: string;
  status: 'Upcoming' | 'Completed' | 'Cancelled';
  doctorNotes: string;
  fee: number;
}

export interface DashboardStats {
  role: Role;
  totalAppointmentsToday: number;
  upcomingAppointments: number;
  completedThisWeek: number;
  registeredPatients: number;
  revenueThisMonth: number;
  weeklyChart: number[];
  nextAppointments: Appointment[];
}

export interface RegisterRequest {
  email: string; fullName: string; phone: string; password: string;
  age: number; gender: string; acceptTerms: boolean;
}

export interface BookRequest {
  doctorId: number;
  date: string;
  timeSlot: string;
  reason: string;
  patientName?: string;
  phone?: string;
  age?: number;
  gender?: string;
}

export interface DoctorUpsert {
  name: string; specialty: string; bio: string; clinicId: number;
  yearsExperience: number; consultationFee: number;
  availableSlots: string[]; workingDays: number[]; isActive: boolean;
  loginEmail?: string; loginPassword?: string;
}

export interface ClinicUpsert {
  name: string; area: string; address: string; phone: string; lat: number; lng: number; isActive: boolean;
}

export interface UserRow { id: number; email: string; fullName: string; phone: string; role: Role; isActive: boolean; createdAt: string; }
export interface AuditRow { id: number; at: string; userEmail: string; action: string; entity: string; entityId: string; details: string; }
export interface NotificationRow { id: number; at: string; channel: string; recipient: string; subject: string; status: string; error: string; }
