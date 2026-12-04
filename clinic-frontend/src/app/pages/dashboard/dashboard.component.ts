import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../api.service';
import { AuthService } from '../../auth.service';
import { DashboardStats } from '../../models';
import { fadeSlide, listStagger, popIn } from '../../animations';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  animations: [listStagger, fadeSlide, popIn],
  template: `
    <ng-container *ngIf="stats; else loading">
      <div class="greeting" @fadeSlide>
        <div>
          <h1>Good {{ dayPart }}, {{ firstName }}</h1>
          <p *ngIf="stats.role === 'Patient'">You have {{ stats.upcomingAppointments }} upcoming visit{{ stats.upcomingAppointments === 1 ? '' : 's' }}.</p>
          <p *ngIf="stats.role !== 'Patient'">{{ stats.totalAppointmentsToday }} appointments today{{ stats.role === 'Doctor' ? ' on your schedule' : ' across the clinic' }}.</p>
        </div>
        <a class="btn" routerLink="/book" *ngIf="stats.role !== 'Doctor'">+ New appointment</a>
      </div>

      <div class="stats-grid" @listStagger>
        <div class="card stat">
          <div class="stat-icon" style="background:#efeafd">
            <svg viewBox="0 0 24 24" fill="#6c5ce7"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14v10z"/></svg>
          </div>
          <div><div class="stat-value">{{ stats.totalAppointmentsToday }}</div><div class="stat-label">Appointments today</div></div>
        </div>
        <div class="card stat">
          <div class="stat-icon" style="background:#e8f0ff">
            <svg viewBox="0 0 24 24" fill="#2f6fe4"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm4.2 14.2L11 13V7h1.5v5.2l4.5 2.7z"/></svg>
          </div>
          <div><div class="stat-value">{{ stats.upcomingAppointments }}</div><div class="stat-label">Upcoming visits</div></div>
        </div>
        <div class="card stat">
          <div class="stat-icon" style="background:#e2faf1">
            <svg viewBox="0 0 24 24" fill="#0aa96f"><path d="M12 2a10 10 0 1 0 10 10A10 10 0 0 0 12 2zm-2 15-5-5 1.4-1.4L10 14.2l7.6-7.6L19 8z"/></svg>
          </div>
          <div><div class="stat-value">{{ stats.completedThisWeek }}</div><div class="stat-label">Completed this week</div></div>
        </div>
        <div class="card stat" *ngIf="stats.role !== 'Patient'">
          <div class="stat-icon" style="background:#fff1e2">
            <svg viewBox="0 0 24 24" fill="#e8912d"><path d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1a4.2 4.2 0 0 1 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z"/></svg>
          </div>
          <div><div class="stat-value">{{ stats.registeredPatients }}</div><div class="stat-label">{{ stats.role === 'Admin' ? 'Registered patients' : 'My patients' }}</div></div>
        </div>
        <div class="card stat" *ngIf="stats.role !== 'Patient'">
          <div class="stat-icon" style="background:#e9fbf3">
            <svg viewBox="0 0 24 24" fill="#0aa96f"><path d="M11 2v2.1A6 6 0 0 0 6 10c0 3 2 4.3 5 5v3.7c-1.2-.2-2.2-.8-2.7-1.7L6.5 18.2C7.4 19.7 9 20.7 11 21V23h2v-2c2.5-.3 4.5-1.9 4.5-4.4 0-2.9-2.2-4.1-4.5-4.8V6.2c1 .2 1.8.8 2.2 1.5l1.7-1c-.8-1.4-2.3-2.3-3.9-2.6V2h-2zm0 4.2v4.5c-1.7-.5-3-1-3-2.3 0-1.1 1.2-2 3-2.2zm2 7.4c1.7.5 2.5 1.2 2.5 2.1 0 1-.9 1.9-2.5 2.2v-4.3z"/></svg>
          </div>
          <div><div class="stat-value">{{ stats.revenueThisMonth | number: '1.0-0' }}</div><div class="stat-label">Revenue this month (EGP)</div></div>
        </div>
      </div>

      <div class="mid-grid">
        <div class="card" @fadeSlide>
          <div class="card-head">
            <h3>Visits this week</h3>
            <span class="chip">last 7 days</span>
          </div>
          <div class="chart">
            <div class="bar-wrap" *ngFor="let v of stats.weeklyChart; let i = index">
              <div class="bar" [style.height.%]="barHeight(v)" [class.today]="i === 6"
                   [style.animation-delay]="i * 90 + 'ms'">
                <span class="bar-tip">{{ v }}</span>
              </div>
              <span class="bar-label">{{ dayLabel(i) }}</span>
            </div>
          </div>
        </div>

        <div class="card" @fadeSlide>
          <div class="card-head"><h3>This week</h3></div>
          <div class="cal-strip">
            <div class="cal-day" *ngFor="let d of weekDays" [class.today]="d.today" @popIn>
              <span class="cal-dow">{{ d.dow }}</span>
              <span class="cal-num">{{ d.num }}</span>
            </div>
          </div>
          <div class="cal-note">Today is {{ todayLong }}</div>
        </div>
      </div>

      <div class="card" @fadeSlide>
        <div class="card-head">
          <h3>Next appointments</h3>
          <a routerLink="/appointments" class="see-all">See all</a>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Patient</th><th>Doctor</th><th>Date</th><th>Time</th><th>Reason</th><th>Status</th></tr>
            </thead>
            <tbody @listStagger>
              <tr *ngFor="let a of stats.nextAppointments">
                <td class="patient-cell">
                  <span class="avatar" [style.background]="a.doctor.avatarColor">{{ initials(a.patientName) }}</span>
                  {{ a.patientName }}
                </td>
                <td>{{ a.doctor.name }}<small>{{ a.doctor.specialty }}</small></td>
                <td>{{ a.date }}</td>
                <td>{{ a.timeSlot }}</td>
                <td>{{ a.reason }}</td>
                <td><span class="badge" [class]="'badge ' + a.status">{{ a.status }}</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </ng-container>
    <ng-template #loading>
      <div class="loader"><div class="spinner"></div><p>Loading dashboard...</p></div>
    </ng-template>
  `,
  styles: [`
    .greeting {
      display: flex; justify-content: space-between; align-items: center; gap: 18px;
      background: linear-gradient(120deg, #6c5ce7, #5a8bff 60%, #4fb3ff);
      border-radius: var(--radius); color: #fff; padding: 26px 28px; margin-bottom: 22px;
      box-shadow: 0 14px 34px rgba(96, 110, 235, .35); position: relative; overflow: hidden;
    }
    .greeting::before, .greeting::after {
      content: ''; position: absolute; border-radius: 50%;
      background: rgba(255,255,255,.12);
    }
    .greeting::before { width: 180px; height: 180px; right: -40px; top: -70px; animation: drift 9s ease-in-out infinite; }
    .greeting::after { width: 110px; height: 110px; right: 120px; bottom: -60px; animation: drift 7s ease-in-out infinite reverse; }
    @keyframes drift { 0%,100% { transform: translate(0,0); } 50% { transform: translate(-14px, 10px); } }
    .greeting h1 { font-size: 23px; font-weight: 800; margin-bottom: 5px; }
    .greeting p { opacity: .85; font-size: 14px; }
    .greeting .btn { background: #fff; color: var(--primary); box-shadow: 0 8px 20px rgba(0,0,0,.18); z-index: 1; }

    .stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px; margin-bottom: 22px; }
    .stat { display: flex; align-items: center; gap: 15px; }
    .stat-icon {
      width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center;
      flex-shrink: 0;
    }
    .stat-icon svg { width: 24px; height: 24px; }
    .stat-value { font-size: 24px; font-weight: 800; }
    .stat-label { font-size: 12.5px; color: var(--muted); }

    .mid-grid { display: grid; grid-template-columns: 1.6fr 1fr; gap: 16px; margin-bottom: 22px; }
    @media (max-width: 980px) { .mid-grid { grid-template-columns: 1fr; } }

    .card-head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; }
    .card-head h3 { font-size: 16px; font-weight: 800; }
    .chip { font-size: 11.5px; background: #efedf9; color: var(--primary); padding: 4px 10px; border-radius: 999px; font-weight: 700; }
    .see-all { font-size: 13px; color: var(--primary); font-weight: 700; text-decoration: none; }

    .chart { display: flex; align-items: flex-end; gap: 10px; height: 190px; padding-top: 10px; }
    .bar-wrap { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; height: 100%; justify-content: flex-end; }
    .bar {
      width: 70%; max-width: 42px; border-radius: 9px 9px 4px 4px; min-height: 8px;
      background: linear-gradient(180deg, #8f80f2, #6c5ce7);
      transform-origin: bottom; animation: grow .7s cubic-bezier(.22,.9,.3,1) both;
      position: relative; cursor: pointer; transition: filter .2s, transform .2s;
    }
    .bar.today { background: linear-gradient(180deg, #ffb65e, var(--orange)); }
    .bar:hover { filter: brightness(1.1); transform: scaleY(1.03); }
    .bar-tip {
      position: absolute; top: -26px; left: 50%; transform: translateX(-50%);
      font-size: 11px; font-weight: 800; color: var(--ink); opacity: 0; transition: opacity .2s;
    }
    .bar:hover .bar-tip { opacity: 1; }
    @keyframes grow { from { transform: scaleY(0); } to { transform: scaleY(1); } }
    .bar-label { font-size: 11px; color: var(--muted); font-weight: 600; }

    .cal-strip { display: grid; grid-template-columns: repeat(7, 1fr); gap: 8px; margin-bottom: 14px; }
    .cal-day {
      display: flex; flex-direction: column; align-items: center; gap: 4px;
      padding: 10px 4px; border-radius: 13px; background: #f6f5fc;
    }
    .cal-day.today {
      background: linear-gradient(160deg, var(--primary), var(--primary-2)); color: #fff;
      box-shadow: 0 8px 18px rgba(108,92,231,.4); animation: bob 3s ease-in-out infinite;
    }
    @keyframes bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
    .cal-dow { font-size: 10.5px; font-weight: 700; text-transform: uppercase; opacity: .7; }
    .cal-num { font-size: 16px; font-weight: 800; }
    .cal-note { font-size: 13px; color: var(--muted); }

    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 14px; }
    th { text-align: left; font-size: 11.5px; text-transform: uppercase; letter-spacing: .6px; color: var(--muted); padding: 8px 10px; }
    td { padding: 11px 10px; border-top: 1px solid #f0eff7; }
    tbody tr { transition: background .2s; }
    tbody tr:hover { background: #f8f7fd; }
    td small { display: block; color: var(--muted); font-size: 11.5px; }
    .patient-cell { display: flex; align-items: center; gap: 10px; font-weight: 600; }
    .avatar {
      width: 32px; height: 32px; border-radius: 10px; color: #fff; font-size: 11px; font-weight: 800;
      display: inline-grid; place-items: center; flex-shrink: 0;
    }

    .loader { display: flex; flex-direction: column; align-items: center; gap: 14px; padding: 90px 0; color: var(--muted); }
    .spinner {
      width: 42px; height: 42px; border-radius: 50%;
      border: 4px solid #e3e0f5; border-top-color: var(--primary);
      animation: spin .8s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
  `]
})
export class DashboardComponent implements OnInit {
  stats: DashboardStats | null = null;
  statCards: { icon: string; bg: string; value: number; label: string }[] = [];
  weekDays: { dow: string; num: number; today: boolean }[] = [];
  todayLong = '';
  dayPart = 'morning';

  firstName = '';
  constructor(private api: ApiService, private auth: AuthService) {
    const n = (this.auth.user?.fullName ?? '').replace(/^Dr\.?\s+/i, '');
    this.firstName = (this.auth.user?.role === 'Doctor' ? 'Dr. ' : '') + n.split(' ')[0];
  }

  ngOnInit() {
    const h = new Date().getHours();
    this.dayPart = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
    this.todayLong = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });

    const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    for (let i = -3; i <= 3; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      this.weekDays.push({ dow: dow[d.getDay()], num: d.getDate(), today: i === 0 });
    }

    this.api.getDashboard().subscribe(s => {
      this.stats = s;
      this.statCards = [];
    });
  }

  barHeight(v: number): number {
    const max = Math.max(...(this.stats?.weeklyChart ?? [1]), 1);
    return Math.max(6, (v / max) * 100);
  }

  dayLabel(i: number): string {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    return ['Su','Mo','Tu','We','Th','Fr','Sa'][d.getDay()];
  }

  initials(name: string): string {
    return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }
}
