import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import {
  Appointment, AuditRow, AuthResponse, BookRequest, Clinic, ClinicUpsert, DashboardStats, Department,
  Doctor, DoctorUpsert, Me, NotificationRow, RegisterRequest, UserRow
} from './models';
import { environment } from '../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiUrl;
  constructor(private http: HttpClient) {}

  // auth
  login(email: string, password: string) { return this.http.post<AuthResponse>(`${this.base}/auth/login`, { email, password }); }
  register(req: RegisterRequest) { return this.http.post<AuthResponse>(`${this.base}/auth/register`, req); }
  me() { return this.http.get<Me>(`${this.base}/auth/me`); }
  changePassword(currentPassword: string, newPassword: string) {
    return this.http.post<void>(`${this.base}/auth/change-password`, { currentPassword, newPassword });
  }

  // catalog
  getDoctors() { return this.http.get<Doctor[]>(`${this.base}/doctors`); }
  getClinics() { return this.http.get<Clinic[]>(`${this.base}/clinics`); }
  getDepartments() { return this.http.get<Department[]>(`${this.base}/doctors/departments`); }
  getBookedSlots(doctorId: number, date: string) {
    return this.http.get<string[]>(`${this.base}/doctors/${doctorId}/booked-slots`, { params: { date } });
  }

  // appointments
  getAppointments(status?: string): Observable<Appointment[]> {
    return this.http.get<Appointment[]>(`${this.base}/appointments`, status ? { params: { status } } : {});
  }
  book(req: BookRequest) { return this.http.post<Appointment>(`${this.base}/appointments`, req); }
  cancel(id: number) { return this.http.post<void>(`${this.base}/appointments/${id}/cancel`, {}); }
  complete(id: number, notes: string) { return this.http.post<void>(`${this.base}/appointments/${id}/complete`, { notes }); }
  getDashboard() { return this.http.get<DashboardStats>(`${this.base}/stats/dashboard`); }

  // admin
  adminDoctors() { return this.http.get<Doctor[]>(`${this.base}/admin/doctors`); }
  createDoctor(d: DoctorUpsert) { return this.http.post<Doctor>(`${this.base}/admin/doctors`, d); }
  updateDoctor(id: number, d: DoctorUpsert) { return this.http.put<Doctor>(`${this.base}/admin/doctors/${id}`, d); }
  deactivateDoctor(id: number) { return this.http.delete<void>(`${this.base}/admin/doctors/${id}`); }
  adminClinics() { return this.http.get<Clinic[]>(`${this.base}/admin/clinics`); }
  createClinic(c: ClinicUpsert) { return this.http.post<Clinic>(`${this.base}/admin/clinics`, c); }
  updateClinic(id: number, c: ClinicUpsert) { return this.http.put<Clinic>(`${this.base}/admin/clinics/${id}`, c); }
  adminUsers() { return this.http.get<UserRow[]>(`${this.base}/admin/users`); }
  setUserActive(id: number, value: boolean) { return this.http.post<void>(`${this.base}/admin/users/${id}/active`, {}, { params: { value } }); }
  adminAudit() { return this.http.get<AuditRow[]>(`${this.base}/admin/audit`); }
  adminNotifications() { return this.http.get<NotificationRow[]>(`${this.base}/admin/notifications`); }
}
