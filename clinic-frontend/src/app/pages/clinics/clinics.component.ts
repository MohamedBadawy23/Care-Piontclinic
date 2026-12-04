import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../api.service';
import { Clinic } from '../../models';
import { fadeSlide, listStagger } from '../../animations';

interface ClinicWithDistance extends Clinic { distanceKm: number | null; }

@Component({
  selector: 'app-clinics',
  standalone: true,
  imports: [CommonModule, RouterLink],
  animations: [listStagger, fadeSlide],
  template: `
    <h1 class="page-title">Find your nearest clinic</h1>
    <p class="page-sub">We use your location only to sort clinics by distance. It never leaves your browser.</p>

    <div class="locate card" *ngIf="locState !== 'ok'" @fadeSlide>
      <div class="locate-icon"><svg viewBox="0 0 24 24" width="34" height="34" fill="#6c5ce7"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z"/></svg></div>
      <div>
        <strong>{{ locState === 'asking' ? 'Locating you...' : locState === 'denied' ? 'Location unavailable' : 'Show clinics sorted by distance' }}</strong>
        <p>{{ locState === 'denied' ? 'No problem — clinics are listed below without distances.' : 'Tap the button and allow location access.' }}</p>
      </div>
      <button class="btn" *ngIf="locState === 'idle' || locState === 'denied'" (click)="locate()">
        {{ locState === 'denied' ? 'Try again' : 'Use my location' }}
      </button>
    </div>

    <div class="located-note" *ngIf="locState === 'ok'" @fadeSlide>
      Sorted by distance from you · nearest first
    </div>

    <div class="grid" @listStagger>
      <div class="card hoverable clinic" *ngFor="let c of clinics; let i = index">
        <div class="rank" *ngIf="c.distanceKm !== null && i === 0">Nearest</div>
        <div class="clinic-head">
          <div class="clinic-pin" [class.near]="c.distanceKm !== null && i === 0">
            <svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z"/></svg>
          </div>
          <div>
            <div class="clinic-name">{{ c.name }}</div>
            <div class="clinic-area">{{ c.address || c.area }}</div>
          </div>
        </div>
        <div class="clinic-distance" *ngIf="c.distanceKm !== null">
          {{ c.distanceKm < 1 ? (c.distanceKm * 1000 | number:'1.0-0') + ' m' : (c.distanceKm | number:'1.1-1') + ' km' }} away
        </div>
        <div class="clinic-depts">
          <span class="dept" *ngFor="let d of c.departments">{{ d }}</span>
        </div>
        <a class="btn book-btn" [routerLink]="['/book']" [queryParams]="{ clinic: c.id }">Book here</a>
      </div>
    </div>
  `,
  styles: [`
    .locate { display: flex; align-items: center; gap: 16px; margin-bottom: 20px; flex-wrap: wrap; }
    .locate-icon { font-size: 30px; animation: bob 2.4s ease-in-out infinite; }
    @keyframes bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
    .locate p { color: var(--muted); font-size: 13px; margin-top: 3px; }
    .locate .btn { margin-left: auto; }
    .located-note { color: var(--green); font-weight: 700; font-size: 13.5px; margin-bottom: 16px; }

    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 18px; }
    .clinic { position: relative; display: flex; flex-direction: column; gap: 12px; }
    .rank {
      position: absolute; top: -10px; right: 16px; background: linear-gradient(90deg, var(--green), #1fd49a);
      color: #fff; font-size: 11.5px; font-weight: 800; padding: 4px 12px; border-radius: 999px;
      box-shadow: 0 6px 14px rgba(47,230,168,.4); animation: bob 2.6s ease-in-out infinite;
    }
    .clinic-head { display: flex; align-items: center; gap: 13px; }
    .clinic-pin {
      width: 48px; height: 48px; border-radius: 15px; background: #efedf9;
      display: grid; place-items: center; transition: transform .3s cubic-bezier(.34,1.56,.64,1);
    }
    .clinic-pin svg { width: 24px; height: 24px; fill: var(--primary); }
    .clinic-pin.near { background: #e2faf1; } .clinic-pin.near svg { fill: #0aa96f; }
    .clinic:hover .clinic-pin { transform: scale(1.1) rotate(-6deg); }
    .clinic-name { font-weight: 800; font-size: 15.5px; }
    .clinic-area { color: var(--muted); font-size: 13px; }
    .clinic-distance { font-size: 13.5px; font-weight: 700; color: var(--primary); }
    .clinic-depts { display: flex; flex-wrap: wrap; gap: 6px; }
    .dept { background: #f3f1fe; color: var(--primary); font-size: 11.5px; font-weight: 700; padding: 4px 10px; border-radius: 999px; }
    .book-btn { text-align: center; text-decoration: none; margin-top: auto; }
  `]
})
export class ClinicsComponent implements OnInit {
  clinics: ClinicWithDistance[] = [];
  locState: 'idle' | 'asking' | 'ok' | 'denied' = 'idle';

  constructor(private api: ApiService) {}

  ngOnInit() {
    this.api.getClinics().subscribe(cs => {
      this.clinics = cs.map(c => ({ ...c, distanceKm: null }));
      this.locate(); // ask right away; the user can decline
    });
  }

  locate() {
    if (!navigator.geolocation) { this.locState = 'denied'; return; }
    this.locState = 'asking';
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        this.clinics = this.clinics
          .map(c => ({ ...c, distanceKm: this.haversine(latitude, longitude, c.lat, c.lng) }))
          .sort((a, b) => (a.distanceKm ?? 0) - (b.distanceKm ?? 0));
        this.locState = 'ok';
      },
      () => this.locState = 'denied',
      { timeout: 8000 });
  }

  private haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371, rad = Math.PI / 180;
    const dLat = (lat2 - lat1) * rad, dLon = (lon2 - lon1) * rad;
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }
}
