import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { AuthService } from '../../auth.service';
import { ToastService } from '../../toast.service';
import { Appointment } from '../../models';
import { fadeSlide, listStagger } from '../../animations';

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule],
  animations: [listStagger, fadeSlide],
  template: `
    <h1 class="page-title">{{ auth.role === 'Patient' ? 'My appointments' : auth.role === 'Doctor' ? 'My schedule' : 'Appointments' }}</h1>
    <p class="page-sub">{{ auth.role === 'Admin' ? 'Every visit across the clinic' : auth.role === 'Doctor' ? 'Your patients, past and upcoming' : 'Your visits, past and upcoming' }}</p>

    <div class="filters">
      <button class="filter" *ngFor="let f of filters" [class.on]="filter === f" (click)="setFilter(f)">{{ f }}</button>
      <input class="search" placeholder="Search name, doctor, reason" [(ngModel)]="q" *ngIf="auth.role !== 'Patient'">
    </div>

    <div class="list" @listStagger>
      <div class="card row" *ngFor="let a of visible()" @fadeSlide [class.dim]="a.status === 'Cancelled'">
        <span class="avatar" [style.background]="a.doctor.avatarColor">{{ initials(auth.role === 'Patient' ? a.doctor.name : a.patientName) }}</span>
        <div class="row-main">
          <strong>{{ a.patientName }}</strong>
          <small>{{ a.reason }}<span *ngIf="auth.role !== 'Patient'"> · {{ a.phone }}</span></small>
          <small class="notes" *ngIf="a.doctorNotes">Doctor's notes: {{ a.doctorNotes }}</small>
        </div>
        <div class="row-doc">
          <strong>{{ a.doctor.name }}</strong>
          <small>{{ a.doctor.specialty }} · {{ a.doctor.clinicName }}</small>
        </div>
        <div class="row-when">
          <strong>{{ a.date }}</strong>
          <small>{{ a.timeSlot }}</small>
        </div>
        <span class="badge" [class]="'badge ' + a.status">{{ a.status }}</span>
        <div class="row-actions" *ngIf="a.status === 'Upcoming'">
          <button class="mini done" *ngIf="auth.role !== 'Patient'" (click)="startComplete(a)" title="Mark completed">✓</button>
          <button class="mini cancel" (click)="cancel(a)" title="Cancel appointment">✕</button>
        </div>
      </div>
      <p class="empty" *ngIf="loaded && !visible().length">No appointments in this view.</p>
    </div>

    <div class="modal-bg" *ngIf="completing" (click)="completing = null">
      <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="finish()">
        <h2>Complete visit: {{ completing.patientName }}</h2>
        <label class="notes-label">Visit notes <span class="muted">(visible to the patient and clinic admins)</span>
          <textarea [(ngModel)]="notes" name="notes" rows="5" maxlength="2000" placeholder="Diagnosis, advice, follow-up..."></textarea>
        </label>
        <div class="modal-actions">
          <button type="button" class="btn ghost" (click)="completing = null">Close</button>
          <button class="btn">Mark completed</button>
        </div>
      </form>
    </div>
  `,
  styles: [`
    .filters { display: flex; gap: 8px; margin-bottom: 18px; flex-wrap: wrap; align-items: center; }
    .search { width: 240px; margin-left: auto; }
    .filter {
      border: 0; background: #e9e7f6; color: var(--muted); font-family: inherit;
      padding: 9px 18px; border-radius: 999px; font-weight: 700; font-size: 13px; cursor: pointer; transition: all .2s;
    }
    .filter:hover { transform: translateY(-2px); }
    .filter.on { background: linear-gradient(90deg, var(--primary), var(--primary-2)); color: #fff; box-shadow: 0 6px 16px rgba(108,92,231,.35); }
    .list { display: flex; flex-direction: column; gap: 12px; }
    .row { display: flex; align-items: center; gap: 16px; padding: 15px 20px; flex-wrap: wrap; }
    .row.dim { opacity: .55; }
    .avatar { width: 40px; height: 40px; border-radius: 12px; color: #fff; font-weight: 800; font-size: 13px; display: grid; place-items: center; flex-shrink: 0; }
    .row-main { flex: 1.4; min-width: 150px; }
    .row-doc { flex: 1.2; min-width: 140px; }
    .row-when { min-width: 100px; }
    .row small { display: block; color: var(--muted); font-size: 12px; }
    .row small.notes { color: #5f5d7a; margin-top: 4px; }
    .row-actions { display: flex; gap: 8px; }
    .mini { width: 34px; height: 34px; border-radius: 10px; border: 0; cursor: pointer; font-size: 15px; font-weight: 800; transition: transform .18s; }
    .mini:hover { transform: scale(1.12); }
    .mini.done { background: #e2faf1; color: #0aa96f; }
    .mini.cancel { background: #ffe8e8; color: #d84a4a; }
    .notes-label { display: flex; flex-direction: column; gap: 8px; font-size: 13px; font-weight: 700; }
    .muted { color: var(--muted); font-weight: 500; }
  `]
})
export class AppointmentsComponent implements OnInit {
  appointments: Appointment[] = [];
  filters = ['All', 'Upcoming', 'Completed', 'Cancelled'];
  filter = 'Upcoming';
  q = '';
  loaded = false;
  completing: Appointment | null = null;
  notes = '';

  constructor(private api: ApiService, public auth: AuthService, private toast: ToastService) {}

  ngOnInit() { this.load(); }
  setFilter(f: string) { this.filter = f; this.load(); }

  load() {
    this.api.getAppointments(this.filter === 'All' ? undefined : this.filter)
      .subscribe(a => { this.appointments = a; this.loaded = true; });
  }

  visible() {
    const q = this.q.trim().toLowerCase();
    if (!q) return this.appointments;
    return this.appointments.filter(a => [a.patientName, a.doctor.name, a.reason, a.phone].some(x => x.toLowerCase().includes(q)));
  }

  cancel(a: Appointment) {
    if (!confirm(`Cancel the appointment on ${a.date} at ${a.timeSlot}?`)) return;
    this.api.cancel(a.id).subscribe({
      next: () => { this.toast.ok('Appointment cancelled'); this.load(); },
      error: e => this.toast.fromError(e)
    });
  }

  startComplete(a: Appointment) { this.completing = a; this.notes = ''; }

  finish() {
    if (!this.completing) return;
    this.api.complete(this.completing.id, this.notes).subscribe({
      next: () => { this.completing = null; this.toast.ok('Visit marked completed'); this.load(); },
      error: e => this.toast.fromError(e)
    });
  }

  initials(name: string): string {
    return name.replace('Dr. ', '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }
}
