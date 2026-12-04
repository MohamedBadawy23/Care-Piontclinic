import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../api.service';
import { AuthService } from '../../auth.service';
import { ToastService } from '../../toast.service';
import { Appointment, Clinic, Department, Doctor } from '../../models';
import { popIn, stepSlide } from '../../animations';

@Component({
  selector: 'app-book',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  animations: [stepSlide, popIn],
  template: `
    <h1 class="page-title">Book an appointment</h1>
    <p class="page-sub">
      {{ clinicFilter ? 'Booking at ' + clinicFilter.name + ' · ' : '' }}Five quick steps and the visit is reserved
    </p>

    <div class="wizard card" *ngIf="!confirmed">
      <div class="steps-bar">
        <div class="step-dot" *ngFor="let s of [1,2,3,4,5]"
             [class.done]="step > s" [class.current]="step === s">
          <span>{{ step > s ? '✓' : s }}</span>
        </div>
        <div class="steps-line"><div class="steps-fill" [style.width.%]="(step - 1) / 4 * 100"></div></div>
      </div>

      <!-- Step 1: department -->
      <div *ngIf="step === 1" [@stepSlide]="step" class="step-body">
        <h3>What do you need? <small class="muted">Pick the department that matches your complaint</small></h3>
        <div class="pick-grid">
          <button type="button" class="pick dept" *ngFor="let d of departments"
                  [class.selected]="department === d.name" (click)="department = d.name; doctor = null">
            <span class="dept-icon" [style.background]="deptColor(d.name)"><svg viewBox="0 0 24 24"><path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7V3z"/></svg></span>
            <span class="pick-name">{{ d.name }}</span>
            <span class="pick-sub">{{ d.doctorCount }} doctor{{ d.doctorCount > 1 ? 's' : '' }}</span>
          </button>
        </div>
      </div>

      <!-- Step 2: doctor -->
      <div *ngIf="step === 2" [@stepSlide]="step" class="step-body">
        <h3>Choose a doctor <small class="muted">{{ department }}{{ clinicFilter ? ' · ' + clinicFilter.name : '' }}</small></h3>
        <div class="pick-grid">
          <button type="button" class="pick" *ngFor="let d of filteredDoctors"
                  [class.selected]="doctor?.id === d.id" (click)="doctor = d">
            <span class="pick-avatar" [style.background]="d.avatarColor">{{ initials(d.name) }}</span>
            <span class="pick-name">{{ d.name }}</span>
            <span class="pick-sub">⭐ {{ d.rating }} · {{ d.consultationFee }} EGP</span>
            <span class="pick-clinic">{{ d.clinicName }}</span>
          </button>
        </div>
        <p class="muted small" *ngIf="!filteredDoctors.length">No {{ department }} doctors at this clinic. Pick another department or clinic.</p>
      </div>

      <!-- Step 3: date -->
      <div *ngIf="step === 3" [@stepSlide]="step" class="step-body">
        <h3>Pick a day <small class="muted">Greyed days are the doctor's days off</small></h3>
        <div class="date-grid">
          <button type="button" class="date-cell" *ngFor="let d of nextDays"
                  [class.selected]="date === d.iso" [disabled]="!worksOn(d.dowIdx)" (click)="pickDate(d.iso)">
            <span class="dc-dow">{{ d.dow }}</span>
            <span class="dc-num">{{ d.num }}</span>
            <span class="dc-mon">{{ d.mon }}</span>
          </button>
        </div>
      </div>

      <!-- Step 4: time -->
      <div *ngIf="step === 4" [@stepSlide]="step" class="step-body">
        <h3>Pick a time <small class="muted">{{ date }} · {{ doctor?.name }}</small></h3>
        <div class="slot-grid">
          <button type="button" class="slot" *ngFor="let s of doctor?.availableSlots"
                  [disabled]="booked.includes(s) || isPast(s)" [class.selected]="timeSlot === s"
                  (click)="timeSlot = s">
            {{ s }}
          </button>
        </div>
        <p class="muted small" *ngIf="booked.length">Grey slots are already taken or have passed.</p>
      </div>

      <!-- Step 5: patient -->
      <div *ngIf="step === 5" [@stepSlide]="step" class="step-body">
        <h3>Visit details</h3>
        <div class="form-grid">
          <label class="full">Reason for visit<input [(ngModel)]="reason" name="reason" maxlength="300" placeholder="e.g. Check-up, headache for 3 days"></label>
          <label class="full check" *ngIf="auth.role === 'Patient'">
            <input type="checkbox" [(ngModel)]="forOther" name="forOther"> I am booking for someone else (child, parent...)
          </label>
          <ng-container *ngIf="forOther || auth.role === 'Admin'">
            <label>Patient full name<input [(ngModel)]="patientName" name="pn" placeholder="e.g. Ahmed Mostafa"></label>
            <label>Phone<input [(ngModel)]="phone" name="ph" placeholder="01xxxxxxxxx"></label>
            <label>Age<input type="number" [(ngModel)]="age" name="age" min="0" max="120"></label>
            <label>Gender
              <select [(ngModel)]="gender" name="gender"><option value="">Select</option><option>Male</option><option>Female</option></select>
            </label>
          </ng-container>
        </div>
        <p class="muted small" *ngIf="!forOther && auth.role === 'Patient'">Booking for you ({{ auth.user?.fullName }}). Confirmation goes to your email and phone on file.</p>
        <div class="summary">
          <strong>{{ doctor?.name }}</strong> · {{ doctor?.clinicName }} · {{ date }} at {{ timeSlot }} · {{ doctor?.consultationFee }} EGP, paid at the clinic
        </div>
        <p class="error" *ngIf="error">{{ error }}</p>
      </div>

      <div class="wizard-nav">
        <button class="btn ghost" *ngIf="step > 1" (click)="step = step - 1">Back</button>
        <span class="spacer"></span>
        <button class="btn" *ngIf="step < 5" [disabled]="!canNext()" (click)="next()">Continue</button>
        <button class="btn" *ngIf="step === 5" [disabled]="!canSubmit() || saving" (click)="submit()">
          {{ saving ? 'Booking...' : 'Confirm booking' }}
        </button>
      </div>
    </div>

    <!-- Confirmation -->
    <div class="confirmed card" *ngIf="confirmed" @popIn>
      <div class="check-ring">
        <svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-16"/></svg>
      </div>
      <h2>Appointment confirmed</h2>
      <p class="muted">Booking #{{ confirmed.id }}</p>
      <div class="confirm-box">
        <div><span>Patient</span><strong>{{ confirmed.patientName }}</strong></div>
        <div><span>Doctor</span><strong>{{ confirmed.doctor.name }}</strong></div>
        <div><span>Department</span><strong>{{ confirmed.doctor.specialty }}</strong></div>
        <div><span>Clinic</span><strong>{{ confirmed.doctor.clinicName }}</strong></div>
        <div><span>Date</span><strong>{{ confirmed.date }}</strong></div>
        <div><span>Time</span><strong>{{ confirmed.timeSlot }}</strong></div>
      </div>
      <div class="confirm-actions">
        <a class="btn ghost" routerLink="/appointments">View appointments</a>
        <button class="btn" (click)="reset()">Book another</button>
      </div>
    </div>
  `,
  styles: [`
    .wizard { max-width: 780px; margin: 0 auto; }
    .steps-bar { position: relative; display: flex; justify-content: space-between; margin-bottom: 26px; padding: 0 6px; }
    .step-dot {
      width: 38px; height: 38px; border-radius: 50%; background: #efedf9; color: var(--muted);
      display: grid; place-items: center; font-weight: 800; z-index: 1;
      transition: background .3s, color .3s, transform .3s;
    }
    .step-dot.current { background: linear-gradient(135deg, var(--primary), var(--primary-2)); color: #fff; transform: scale(1.15); box-shadow: 0 6px 16px rgba(108,92,231,.4); }
    .step-dot.done { background: var(--green); color: #fff; }
    .steps-line { position: absolute; top: 19px; left: 26px; right: 26px; height: 4px; background: #efedf9; border-radius: 2px; }
    .steps-fill { height: 100%; background: linear-gradient(90deg, var(--green), var(--primary)); border-radius: 2px; transition: width .4s ease; }

    .step-body h3 { margin-bottom: 16px; font-size: 17px; }
    .muted { color: var(--muted); font-weight: 500; } .small { font-size: 12.5px; margin-top: 10px; }

    .pick-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(195px, 1fr)); gap: 12px; }
    .pick {
      display: flex; flex-direction: column; align-items: center; gap: 7px; padding: 18px 12px;
      border: 2px solid #eceaf6; border-radius: 15px; background: #fbfbff; cursor: pointer;
      font-family: inherit; transition: border-color .2s, transform .2s, box-shadow .2s;
    }
    .pick:hover { transform: translateY(-3px); box-shadow: var(--shadow); }
    .pick.selected { border-color: var(--primary); background: #f3f1fe; box-shadow: 0 8px 20px rgba(108,92,231,.18); }
    .pick-avatar { width: 52px; height: 52px; border-radius: 16px; color: #fff; font-weight: 800; display: grid; place-items: center; }
    .pick-name { font-weight: 700; font-size: 14px; }
    .pick-sub { font-size: 12px; color: var(--muted); }
    .pick-clinic { font-size: 11px; color: var(--primary); font-weight: 700; }
    .dept-icon { width: 52px; height: 52px; border-radius: 16px; display: grid; place-items: center; }
    .dept-icon svg { width: 26px; height: 26px; fill: #fff; }

    .date-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(82px, 1fr)); gap: 10px; }
    .date-cell {
      display: flex; flex-direction: column; align-items: center; gap: 2px; padding: 14px 6px;
      border: 2px solid #eceaf6; border-radius: 15px; background: #fbfbff; cursor: pointer;
      font-family: inherit; transition: all .2s;
    }
    .date-cell:hover { transform: translateY(-3px); }
    .date-cell:disabled { opacity: .35; cursor: not-allowed; transform: none; background: #f1f1f5; }
    .check { flex-direction: row !important; align-items: center; gap: 8px !important; font-weight: 600 !important; }
    .check input { width: auto; }
    .date-cell.selected { border-color: var(--primary); background: linear-gradient(160deg, var(--primary), var(--primary-2)); color: #fff; transform: translateY(-3px); box-shadow: 0 10px 22px rgba(108,92,231,.35); }
    .dc-dow { font-size: 11px; font-weight: 700; text-transform: uppercase; opacity: .75; }
    .dc-num { font-size: 20px; font-weight: 800; }
    .dc-mon { font-size: 11px; opacity: .75; }

    .slot-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 10px; }
    .slot {
      padding: 11px 4px; border-radius: 12px; border: 2px solid #eceaf6; background: #fbfbff;
      font-family: inherit; font-weight: 700; font-size: 13.5px; cursor: pointer; transition: all .18s;
    }
    .slot:hover:not(:disabled) { transform: translateY(-2px); border-color: #c9c3ef; }
    .slot.selected { background: linear-gradient(135deg, var(--primary), var(--primary-2)); border-color: transparent; color: #fff; box-shadow: 0 8px 18px rgba(108,92,231,.35); }
    .slot:disabled { background: #eee; color: #bbb; cursor: not-allowed; text-decoration: line-through; }

    .form-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-bottom: 16px; }
    .form-grid label { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 700; }
    .form-grid .full { grid-column: 1 / -1; }
    @media (max-width: 560px) { .form-grid { grid-template-columns: 1fr; } }
    .summary { background: #f3f1fe; border-radius: 12px; padding: 13px 16px; font-size: 14px; }
    .error { color: #d84a4a; font-size: 13px; margin-top: 10px; font-weight: 600; }

    .wizard-nav { display: flex; gap: 12px; margin-top: 24px; }
    .spacer { flex: 1; }

    .confirmed { max-width: 560px; margin: 30px auto; text-align: center; padding: 40px 30px; }
    .check-ring { width: 92px; margin: 0 auto 18px; }
    .check-ring svg { width: 100%; }
    .check-ring circle {
      fill: none; stroke: var(--green); stroke-width: 3;
      stroke-dasharray: 151; stroke-dashoffset: 151; animation: draw .7s ease forwards;
    }
    .check-ring path {
      fill: none; stroke: var(--green); stroke-width: 4; stroke-linecap: round;
      stroke-dasharray: 34; stroke-dashoffset: 34; animation: draw .4s .55s ease forwards;
    }
    @keyframes draw { to { stroke-dashoffset: 0; } }
    .confirmed h2 { margin-bottom: 6px; }
    .confirm-box {
      display: grid; grid-template-columns: 1fr 1fr; gap: 12px; text-align: left;
      background: #f8f7fd; border-radius: 14px; padding: 18px; margin: 22px 0;
    }
    .confirm-box span { display: block; font-size: 11.5px; color: var(--muted); text-transform: uppercase; letter-spacing: .5px; }
    .confirm-box strong { font-size: 14px; }
    .confirm-actions { display: flex; gap: 12px; justify-content: center; }
  `]
})
export class BookComponent implements OnInit {
  step = 1;
  departments: Department[] = [];
  department = '';
  doctors: Doctor[] = [];
  doctor: Doctor | null = null;
  clinicFilter: Clinic | null = null;
  date = '';
  timeSlot = '';
  booked: string[] = [];
  patientName = ''; phone = ''; age: number | null = null; gender = ''; reason = '';
  saving = false; error = '';
  confirmed: Appointment | null = null;
  nextDays: { iso: string; dow: string; dowIdx: number; num: number; mon: string }[] = [];

  private deptColors: Record<string, string> = {
    'Cardiology': '#e25563', 'Dermatology': '#00b894', 'Pediatrics': '#ff9f43', 'Orthopedics': '#0984e3',
    'Neurology': '#6c5ce7', 'Dentistry': '#5a8bff', 'Ophthalmology': '#0aa96f', 'Internal Medicine': '#a55eea',
  };

  forOther = false;
  constructor(private api: ApiService, private route: ActivatedRoute, public auth: AuthService, private toast: ToastService) {}

  worksOn(dowIdx: number): boolean { return !this.doctor || this.doctor.workingDays.includes(dowIdx); }

  isPast(slot: string): boolean {
    if (this.date !== this.nextDays[0]?.iso) return false;
    const n = new Date();
    const [h, m] = slot.split(':').map(Number);
    return h * 60 + m <= n.getHours() * 60 + n.getMinutes();
  }

  get filteredDoctors(): Doctor[] {
    return this.doctors.filter(d =>
      d.specialty === this.department && (!this.clinicFilter || d.clinicId === this.clinicFilter!.id));
  }

  ngOnInit() {
    const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const mon = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    for (let i = 0; i < 21; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      this.nextDays.push({ iso, dow: dow[d.getDay()], dowIdx: d.getDay(), num: d.getDate(), mon: mon[d.getMonth()] });
    }

    const clinicId = Number(this.route.snapshot.queryParamMap.get('clinic'));
    if (clinicId) {
      this.api.getClinics().subscribe(cs => this.clinicFilter = cs.find(c => c.id === clinicId) ?? null);
    }

    this.api.getDepartments().subscribe(ds => this.departments = ds);
    this.api.getDoctors().subscribe(ds => {
      this.doctors = ds;
      const pre = Number(this.route.snapshot.paramMap.get('doctorId'));
      if (pre) {
        this.doctor = ds.find(d => d.id === pre) ?? null;
        if (this.doctor) { this.department = this.doctor.specialty; this.step = 3; }
      }
    });
  }


  deptColor(name: string): string { return this.deptColors[name] ?? '#6c5ce7'; }

  pickDate(iso: string) {
    this.date = iso;
    this.timeSlot = '';
    if (this.doctor) this.api.getBookedSlots(this.doctor.id, iso).subscribe(b => this.booked = b);
  }

  canNext(): boolean {
    if (this.step === 1) return !!this.department;
    if (this.step === 2) return !!this.doctor;
    if (this.step === 3) return !!this.date;
    if (this.step === 4) return !!this.timeSlot;
    return true;
  }

  next() {
    if (this.step === 3 && this.doctor) this.pickDate(this.date);
    this.step++;
  }

  canSubmit(): boolean {
    if (this.reason.trim().length < 2) return false;
    if (this.forOther || this.auth.role === 'Admin')
      return !!this.patientName.trim() && /^\+?[0-9]{10,15}$/.test(this.phone.trim()) && this.age !== null && !!this.gender;
    return true;
  }

  submit() {
    if (!this.doctor) return;
    this.saving = true; this.error = '';
    const other = this.forOther || this.auth.role === 'Admin';
    this.api.book({
      doctorId: this.doctor.id, date: this.date, timeSlot: this.timeSlot, reason: this.reason.trim(),
      ...(other ? { patientName: this.patientName.trim(), phone: this.phone.trim(), age: this.age ?? 0, gender: this.gender } : {}),
    }).subscribe({
      next: a => { this.saving = false; this.confirmed = a; this.toast.ok('Appointment booked'); },
      error: e => {
        this.saving = false;
        this.error = e.status === 409 ? 'That slot was just taken. Please pick another time.' : ToastService.message(e, 'Could not complete the booking.');
      }
    });
  }

  reset() {
    this.confirmed = null; this.step = 1; this.department = ''; this.doctor = null;
    this.date = ''; this.timeSlot = ''; this.booked = [];
    this.patientName = ''; this.phone = ''; this.age = null; this.gender = ''; this.reason = ''; this.forOther = false;
  }

  initials(name: string): string {
    return name.replace('Dr. ', '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }
}
