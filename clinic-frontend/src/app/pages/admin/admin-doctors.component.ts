import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { ToastService } from '../../toast.service';
import { Clinic, Doctor, DoctorUpsert } from '../../models';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

@Component({
  selector: 'app-admin-doctors',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title">Manage doctors</h1>
    <p class="page-sub">Add doctors, set their clinic, fee, working days and bookable times</p>
    <div class="toolbar">
      <input placeholder="Search name or specialty" [(ngModel)]="q">
      <span class="spacer"></span>
      <button class="btn" (click)="open()">+ Add doctor</button>
    </div>

    <div class="card tbl-wrap">
      <table class="tbl">
        <thead><tr><th>Doctor</th><th>Clinic</th><th>Fee</th><th>Days</th><th>Slots</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let d of filtered()">
            <td><strong>{{ d.name }}</strong><small>{{ d.specialty }} · {{ d.yearsExperience }} yrs</small></td>
            <td>{{ d.clinicName }}</td>
            <td>{{ d.consultationFee }} EGP</td>
            <td>{{ dayNames(d) }}</td>
            <td>{{ d.availableSlots.length }}<small>{{ d.availableSlots[0] }} - {{ d.availableSlots[d.availableSlots.length - 1] }}</small></td>
            <td><span class="pill" [class.ok]="d.isActive" [class.off]="!d.isActive">{{ d.isActive ? 'Active' : 'Inactive' }}</span></td>
            <td class="actions">
              <button class="btn ghost sm" (click)="open(d)">Edit</button>
              <button class="btn danger sm" *ngIf="d.isActive" (click)="deactivate(d)">Deactivate</button>
            </td>
          </tr>
        </tbody>
      </table>
      <p class="empty" *ngIf="!filtered().length">No doctors found.</p>
    </div>

    <div class="modal-bg" *ngIf="form" (click)="close()">
      <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="save()" #f="ngForm">
        <h2>{{ editId ? 'Edit doctor' : 'Add doctor' }}</h2>
        <div class="fgrid">
          <label>Full name<input [(ngModel)]="form.name" name="name" required minlength="3" placeholder="Dr. ..."></label>
          <label>Specialty<input [(ngModel)]="form.specialty" name="spec" required></label>
          <label>Clinic
            <select [(ngModel)]="form.clinicId" name="clinic" required>
              <option *ngFor="let c of clinics" [ngValue]="c.id">{{ c.name }}</option>
            </select>
          </label>
          <label>Consultation fee (EGP)<input type="number" [(ngModel)]="form.consultationFee" name="fee" required min="0"></label>
          <label>Years of experience<input type="number" [(ngModel)]="form.yearsExperience" name="yrs" required min="0" max="60"></label>
          <label class="check"><input type="checkbox" [(ngModel)]="form.isActive" name="active"> Active (visible for booking)</label>
          <label class="full">Short bio<textarea [(ngModel)]="form.bio" name="bio" rows="2" maxlength="600"></textarea></label>
          <div class="full">
            <strong style="font-size:13px">Working days</strong><br>
            <label class="check" *ngFor="let n of days; let i = index" style="margin-right:12px">
              <input type="checkbox" [checked]="form.workingDays.includes(i)" (change)="toggleDay(i)" [name]="'day' + i"> {{ n }}
            </label>
          </div>
          <div class="full">
            <strong style="font-size:13px">Bookable times</strong>
            <div class="gen">
              <input type="time" [(ngModel)]="from" name="from"> to <input type="time" [(ngModel)]="to" name="to">
              every <select [(ngModel)]="step" name="step"><option [ngValue]="15">15</option><option [ngValue]="20">20</option><option [ngValue]="30">30</option><option [ngValue]="60">60</option></select> min
              <button type="button" class="btn ghost sm" (click)="generate()">Add range</button>
              <button type="button" class="btn ghost sm" (click)="slotText = ''">Clear</button>
            </div>
            <textarea [(ngModel)]="slotText" name="slots" rows="2" placeholder="09:00, 09:30, 10:00"></textarea>
            <span class="hint">Comma separated, 24-hour. {{ parsedSlots().length }} slots.</span>
          </div>
          <ng-container *ngIf="!editId">
            <label>Doctor login email <span class="hint">optional</span><input type="email" [(ngModel)]="form.loginEmail" name="le"></label>
            <label>Doctor login password <span class="hint">8+ chars, letters and numbers</span><input type="password" [(ngModel)]="form.loginPassword" name="lp" autocomplete="new-password"></label>
          </ng-container>
        </div>
        <p class="err-text" *ngIf="error">{{ error }}</p>
        <div class="modal-actions">
          <button type="button" class="btn ghost" (click)="close()">Cancel</button>
          <button class="btn" [disabled]="f.invalid || !parsedSlots().length || !form.workingDays.length || busy">{{ busy ? 'Saving...' : 'Save' }}</button>
        </div>
      </form>
    </div>
  `,
  styles: [`.gen { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin: 8px 0; font-size: 13px; }
    .gen input, .gen select { width: auto; padding: 8px 10px; }`]
})
export class AdminDoctorsComponent implements OnInit {
  doctors: Doctor[] = [];
  clinics: Clinic[] = [];
  days = DAYS;
  q = '';
  form: DoctorUpsert | null = null;
  editId: number | null = null;
  slotText = ''; from = '09:00'; to = '13:00'; step = 30;
  error = ''; busy = false;

  constructor(private api: ApiService, private toast: ToastService) {}

  ngOnInit() {
    this.api.adminClinics().subscribe(c => this.clinics = c.filter(x => x.isActive));
    this.load();
  }
  load() { this.api.adminDoctors().subscribe(d => this.doctors = d); }
  filtered() {
    const q = this.q.trim().toLowerCase();
    return this.doctors.filter(d => !q || d.name.toLowerCase().includes(q) || d.specialty.toLowerCase().includes(q));
  }
  dayNames(d: Doctor) { return d.workingDays.map(i => DAYS[i]).join(' '); }

  open(d?: Doctor) {
    this.error = ''; this.editId = d?.id ?? null;
    this.form = d ? { name: d.name, specialty: d.specialty, bio: d.bio, clinicId: d.clinicId, yearsExperience: d.yearsExperience,
        consultationFee: d.consultationFee, availableSlots: d.availableSlots, workingDays: [...d.workingDays], isActive: d.isActive }
      : { name: 'Dr. ', specialty: '', bio: '', clinicId: this.clinics[0]?.id ?? 0, yearsExperience: 0, consultationFee: 300,
          availableSlots: [], workingDays: [6, 0, 1, 2, 3, 4], isActive: true };
    this.slotText = this.form.availableSlots.join(', ');
  }
  close() { this.form = null; }

  toggleDay(i: number) {
    const w = this.form!.workingDays;
    this.form!.workingDays = w.includes(i) ? w.filter(x => x !== i) : [...w, i].sort();
  }

  parsedSlots(): string[] {
    return [...new Set(this.slotText.split(/[,\s]+/).map(s => s.trim()).filter(s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s)))].sort();
  }

  generate() {
    const toMin = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
    const out = this.parsedSlots();
    for (let m = toMin(this.from); m < toMin(this.to); m += this.step)
      out.push(`${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`);
    this.slotText = [...new Set(out)].sort().join(', ');
  }

  save() {
    if (!this.form) return;
    this.busy = true; this.error = '';
    const body: DoctorUpsert = { ...this.form, availableSlots: this.parsedSlots() };
    if (!body.loginEmail) { delete body.loginEmail; delete body.loginPassword; }
    const call = this.editId ? this.api.updateDoctor(this.editId, body) : this.api.createDoctor(body);
    call.subscribe({
      next: () => { this.busy = false; this.form = null; this.toast.ok('Doctor saved'); this.load(); },
      error: e => { this.busy = false; this.error = ToastService.message(e); }
    });
  }

  deactivate(d: Doctor) {
    if (!confirm(`Deactivate ${d.name}? They disappear from booking. Existing appointments stay.`)) return;
    this.api.deactivateDoctor(d.id).subscribe({ next: () => { this.toast.ok('Doctor deactivated'); this.load(); }, error: e => this.toast.fromError(e) });
  }
}
