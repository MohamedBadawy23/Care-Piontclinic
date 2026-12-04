import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../api.service';
import { AuthService } from '../../auth.service';
import { Doctor } from '../../models';
import { listStagger } from '../../animations';

@Component({
  selector: 'app-doctors',
  standalone: true,
  imports: [CommonModule, RouterLink],
  animations: [listStagger],
  template: `
    <h1 class="page-title">Our doctors</h1>
    <p class="page-sub">{{ doctors.length }} specialists accepting appointments</p>

    <div class="grid" @listStagger>
      <div class="card hoverable doc" *ngFor="let d of doctors">
        <div class="doc-top">
          <div class="doc-avatar" [style.background]="d.avatarColor">{{ initials(d.name) }}</div>
          <div>
            <div class="doc-name">{{ d.name }}</div>
            <div class="doc-spec">{{ d.specialty }}</div>
          </div>
        </div>
        <div class="doc-meta">
          <span>⭐ {{ d.rating }}</span>
          <span>{{ d.yearsExperience }} yrs exp.</span>
          <span class="fee">{{ d.consultationFee }} EGP</span>
        </div>
        <p class="doc-bio" *ngIf="d.bio">{{ d.bio }}</p>
        <div class="doc-slots">{{ d.clinicName }} · {{ days(d) }}</div>
        <a class="btn book-btn" *ngIf="auth.role !== 'Doctor'" [routerLink]="['/book', d.id]">Book appointment</a>
      </div>
    </div>
  `,
  styles: [`
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 18px; }
    .doc { display: flex; flex-direction: column; gap: 14px; }
    .doc-top { display: flex; align-items: center; gap: 14px; }
    .doc-avatar {
      width: 58px; height: 58px; border-radius: 18px; color: #fff; font-weight: 800; font-size: 17px;
      display: grid; place-items: center; box-shadow: 0 8px 18px rgba(0,0,0,.14);
      transition: transform .3s cubic-bezier(.34,1.56,.64,1);
    }
    .doc:hover .doc-avatar { transform: rotate(-6deg) scale(1.08); }
    .doc-name { font-weight: 800; font-size: 15.5px; }
    .doc-spec { color: var(--muted); font-size: 13px; }
    .doc-meta { display: flex; gap: 14px; font-size: 13px; color: var(--muted); font-weight: 600; flex-wrap: wrap; }
    .fee { color: var(--primary); }
    .doc-bio { font-size: 13px; color: #5f5d7a; line-height: 1.5; }
    .doc-slots { font-size: 12.5px; color: var(--muted); }
    .book-btn { text-align: center; text-decoration: none; margin-top: auto; }
  `]
})
export class DoctorsComponent implements OnInit {
  doctors: Doctor[] = [];
  constructor(private api: ApiService, public auth: AuthService) {}
  days(d: Doctor) { return d.workingDays.map(i => ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][i]).join(' '); }
  ngOnInit() { this.api.getDoctors().subscribe(d => this.doctors = d); }
  initials(name: string): string {
    return name.replace('Dr. ', '').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }
}
