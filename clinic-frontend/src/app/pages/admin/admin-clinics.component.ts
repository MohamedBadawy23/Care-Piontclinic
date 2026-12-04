import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { ToastService } from '../../toast.service';
import { Clinic, ClinicUpsert } from '../../models';

@Component({
  selector: 'app-admin-clinics',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title">Manage clinics</h1>
    <p class="page-sub">Branches patients can book at</p>
    <div class="toolbar"><span class="spacer"></span><button class="btn" (click)="open()">+ Add clinic</button></div>
    <div class="card tbl-wrap">
      <table class="tbl">
        <thead><tr><th>Clinic</th><th>Address</th><th>Phone</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let c of clinics">
            <td><strong>{{ c.name }}</strong><small>{{ c.area }}</small></td>
            <td>{{ c.address }}</td>
            <td>{{ c.phone }}</td>
            <td><span class="pill" [class.ok]="c.isActive" [class.off]="!c.isActive">{{ c.isActive ? 'Open' : 'Closed' }}</span></td>
            <td class="actions"><button class="btn ghost sm" (click)="open(c)">Edit</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <div class="modal-bg" *ngIf="form" (click)="form = null">
      <form class="modal" (click)="$event.stopPropagation()" (ngSubmit)="save()" #f="ngForm">
        <h2>{{ editId ? 'Edit clinic' : 'Add clinic' }}</h2>
        <div class="fgrid">
          <label>Name<input [(ngModel)]="form.name" name="name" required minlength="3"></label>
          <label>Area<input [(ngModel)]="form.area" name="area" required></label>
          <label class="full">Address<input [(ngModel)]="form.address" name="addr"></label>
          <label>Phone<input [(ngModel)]="form.phone" name="phone" pattern="^\\+?[0-9]{10,15}$" placeholder="0221000000"></label>
          <label class="check"><input type="checkbox" [(ngModel)]="form.isActive" name="active"> Open for booking</label>
          <label>Latitude<input type="number" step="0.0001" [(ngModel)]="form.lat" name="lat" required></label>
          <label>Longitude<input type="number" step="0.0001" [(ngModel)]="form.lng" name="lng" required></label>
        </div>
        <p class="err-text" *ngIf="error">{{ error }}</p>
        <div class="modal-actions">
          <button type="button" class="btn ghost" (click)="form = null">Cancel</button>
          <button class="btn" [disabled]="f.invalid || busy">{{ busy ? 'Saving...' : 'Save' }}</button>
        </div>
      </form>
    </div>
  `
})
export class AdminClinicsComponent implements OnInit {
  clinics: Clinic[] = [];
  form: ClinicUpsert | null = null;
  editId: number | null = null;
  error = ''; busy = false;
  constructor(private api: ApiService, private toast: ToastService) {}
  ngOnInit() { this.load(); }
  load() { this.api.adminClinics().subscribe(c => this.clinics = c); }
  open(c?: Clinic) {
    this.error = ''; this.editId = c?.id ?? null;
    this.form = c ? { name: c.name, area: c.area, address: c.address, phone: c.phone, lat: c.lat, lng: c.lng, isActive: c.isActive }
      : { name: 'CarePoint ', area: '', address: '', phone: '', lat: 30.0444, lng: 31.2357, isActive: true };
  }
  save() {
    if (!this.form) return;
    this.busy = true; this.error = '';
    const call = this.editId ? this.api.updateClinic(this.editId, this.form) : this.api.createClinic(this.form);
    call.subscribe({
      next: () => { this.busy = false; this.form = null; this.toast.ok('Clinic saved'); this.load(); },
      error: e => { this.busy = false; this.error = ToastService.message(e); }
    });
  }
}
