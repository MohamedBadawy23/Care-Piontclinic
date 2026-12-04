import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { AuthService } from './auth.service';
import { Role } from './models';
import { DashboardComponent } from './pages/dashboard/dashboard.component';
import { DoctorsComponent } from './pages/doctors/doctors.component';
import { BookComponent } from './pages/book/book.component';
import { AppointmentsComponent } from './pages/appointments/appointments.component';
import { LoginComponent } from './pages/login/login.component';
import { ClinicsComponent } from './pages/clinics/clinics.component';
import { LegalComponent } from './pages/legal/legal.component';
import { AdminDoctorsComponent } from './pages/admin/admin-doctors.component';
import { AdminClinicsComponent } from './pages/admin/admin-clinics.component';
import { AdminUsersComponent } from './pages/admin/admin-users.component';
import { AdminActivityComponent } from './pages/admin/admin-activity.component';
import { SettingsComponent } from './pages/settings/settings.component';

const requireAuth: CanActivateFn = () =>
  inject(AuthService).user ? true : inject(Router).createUrlTree(['/login']);

const requireRole = (...roles: Role[]): CanActivateFn => () => {
  const auth = inject(AuthService);
  if (!auth.user) return inject(Router).createUrlTree(['/login']);
  return auth.hasRole(...roles) ? true : inject(Router).createUrlTree(['/']);
};

const T = ' - CarePoint Clinic';
export const routes: Routes = [
  { path: 'login', component: LoginComponent, title: 'Sign in' + T },
  { path: 'privacy', component: LegalComponent, data: { doc: 'privacy' }, title: 'Privacy Policy' + T },
  { path: 'terms', component: LegalComponent, data: { doc: 'terms' }, title: 'Terms of Use' + T },
  { path: '', component: DashboardComponent, canActivate: [requireAuth], title: 'Dashboard' + T },
  { path: 'clinics', component: ClinicsComponent, canActivate: [requireAuth], title: 'Clinics' + T },
  { path: 'doctors', component: DoctorsComponent, canActivate: [requireAuth], title: 'Doctors' + T },
  { path: 'book', component: BookComponent, canActivate: [requireRole('Patient', 'Admin')], title: 'Book Appointment' + T },
  { path: 'book/:doctorId', component: BookComponent, canActivate: [requireRole('Patient', 'Admin')], title: 'Book Appointment' + T },
  { path: 'appointments', component: AppointmentsComponent, canActivate: [requireAuth], title: 'Appointments' + T },
  { path: 'settings', component: SettingsComponent, canActivate: [requireAuth], title: 'Account' + T },
  { path: 'admin/doctors', component: AdminDoctorsComponent, canActivate: [requireRole('Admin')], title: 'Manage doctors' + T },
  { path: 'admin/clinics', component: AdminClinicsComponent, canActivate: [requireRole('Admin')], title: 'Manage clinics' + T },
  { path: 'admin/users', component: AdminUsersComponent, canActivate: [requireRole('Admin')], title: 'Users' + T },
  { path: 'admin/activity', component: AdminActivityComponent, canActivate: [requireRole('Admin')], title: 'Activity log' + T },
  { path: '**', redirectTo: '' },
];
