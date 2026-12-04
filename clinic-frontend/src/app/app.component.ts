import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './auth.service';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <router-outlet *ngIf="!(auth.user$ | async)" />
    <div class="toasts" aria-live="polite">
      <div class="toast" *ngFor="let t of toast.toasts$ | async" [class.err]="t.kind === 'err'">{{ t.text }}</div>
    </div>
    <div class="shell" *ngIf="auth.user$ | async as user">
      <aside class="sidebar">
        <div class="brand">
          <div class="brand-mark">+</div>
          <span class="brand-name">CarePoint</span>
        </div>
        <nav>
          <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}" class="nav-item">
            <svg viewBox="0 0 24 24"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/></svg>
            <span>Dashboard</span>
          </a>
          <a routerLink="/clinics" routerLinkActive="active" class="nav-item">
            <svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 14.5 9 2.5 2.5 0 0 1 12 11.5z"/></svg>
            <span>Clinics</span>
          </a>
          <a routerLink="/doctors" routerLinkActive="active" class="nav-item">
            <svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0-4-4 4 4 0 0 0 4 4zm0 2c-4 0-8 2-8 5v2h16v-2c0-3-4-5-8-5z"/></svg>
            <span>Doctors</span>
          </a>
          <a routerLink="/book" routerLinkActive="active" class="nav-item" *ngIf="user.role !== 'Doctor'">
            <svg viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2zm0 16H5V10h14v10zM11 13h2v3h3v2h-3v-3H8v-2h3v-3z"/></svg>
            <span>Book Visit</span>
          </a>
          <a routerLink="/appointments" routerLinkActive="active" class="nav-item">
            <svg viewBox="0 0 24 24"><path d="M4 6h16v2H4zm0 5h16v2H4zm0 5h16v2H4z"/></svg>
            <span>Appointments</span>
          </a>
          <div class="nav-section" *ngIf="user.role === 'Admin'">Admin</div>
          <a routerLink="/admin/doctors" routerLinkActive="active" class="nav-item" *ngIf="user.role === 'Admin'">
            <svg viewBox="0 0 24 24"><path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm-2 10h-4v4h-2v-4H7v-2h4V7h2v4h4z"/></svg>
            <span>Manage doctors</span>
          </a>
          <a routerLink="/admin/clinics" routerLinkActive="active" class="nav-item" *ngIf="user.role === 'Admin'">
            <svg viewBox="0 0 24 24"><path d="M12 7V3H2v18h20V7H12zM6 19H4v-2h2v2zm0-4H4v-2h2v2zm0-4H4V9h2v2zm0-4H4V5h2v2zm4 12H8v-2h2v2zm0-4H8v-2h2v2zm0-4H8V9h2v2zm0-4H8V5h2v2zm10 12h-8v-2h2v-2h-2v-2h2v-2h-2V9h8v10z"/></svg>
            <span>Manage clinics</span>
          </a>
          <a routerLink="/admin/users" routerLinkActive="active" class="nav-item" *ngIf="user.role === 'Admin'">
            <svg viewBox="0 0 24 24"><path d="M16 11a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm-8 0a3 3 0 1 0-3-3 3 3 0 0 0 3 3zm0 2c-2.3 0-7 1.2-7 3.5V19h14v-2.5C15 14.2 10.3 13 8 13zm8 0c-.3 0-.6 0-1 .1a4.2 4.2 0 0 1 2 3.4V19h6v-2.5c0-2.3-4.7-3.5-7-3.5z"/></svg>
            <span>Users</span>
          </a>
          <a routerLink="/admin/activity" routerLinkActive="active" class="nav-item" *ngIf="user.role === 'Admin'">
            <svg viewBox="0 0 24 24"><path d="M13 3a9 9 0 0 0-9 9H1l3.9 3.9L9 12H6a7 7 0 1 1 2.1 5l-1.4 1.4A9 9 0 1 0 13 3zm-1 5v5l4.3 2.5.7-1.2-3.5-2V8z"/></svg>
            <span>Activity log</span>
          </a>
        </nav>
        <div class="sidebar-user">
          <a routerLink="/settings" class="user-avatar" title="Account">{{ initials(user.fullName) }}</a>
          <div class="user-info">
            <strong>{{ user.fullName }}</strong>
            <small class="role">{{ user.role }}</small>
            <button class="logout" (click)="logout()">
              <svg viewBox="0 0 24 24"><path d="M16 13v-2H7V8l-5 4 5 4v-3h9zM20 3H10v2h10v14H10v2h10a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2z" transform="scale(-1,1) translate(-24,0)"/></svg>
              Sign out
            </button>
          </div>
        </div>
      </aside>
      <main class="content">
        <router-outlet />
      </main>
    </div>
  `,
  styles: [`
    .shell { display: flex; min-height: 100vh; }
    .sidebar {
      width: 232px; flex-shrink: 0; background: linear-gradient(180deg, #2b2753 0%, #1f1c3d 100%);
      color: #cfd0ea; display: flex; flex-direction: column; padding: 22px 14px;
      position: sticky; top: 0; height: 100vh;
    }
    .brand { display: flex; align-items: center; gap: 10px; padding: 4px 10px 22px; }
    .brand-mark {
      width: 36px; height: 36px; border-radius: 12px; display: grid; place-items: center;
      background: linear-gradient(135deg, #7c6cf0, #5a8bff); color: #fff;
      font-size: 22px; font-weight: 800; box-shadow: 0 6px 16px rgba(124,108,240,.45);
      animation: bob 3.2s ease-in-out infinite;
    }
    @keyframes bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
    .nav-section { margin: 14px 14px 4px; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #77789f; font-weight: 700; }
    .role { display: block; color: #9a9cc4; font-size: 11px; }
    a.user-avatar { text-decoration: none; }
    .toasts { position: fixed; right: 18px; bottom: 18px; z-index: 100; display: flex; flex-direction: column; gap: 10px; }
    .toast { background: #1f1c3d; color: #fff; padding: 12px 18px; border-radius: 12px; font-size: 14px; font-weight: 600;
      box-shadow: 0 10px 30px rgba(0,0,0,.25); border-left: 4px solid #2fe6a8; animation: toastIn .3s ease both; max-width: 340px; }
    .toast.err { border-left-color: #ff6b6b; }
    @keyframes toastIn { from { opacity: 0; transform: translateY(12px); } }
    .brand-name { font-weight: 700; font-size: 17px; color: #fff; letter-spacing: .3px; }
    nav { display: flex; flex-direction: column; gap: 6px; }
    .nav-item {
      display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-radius: 12px;
      color: #b9badb; text-decoration: none; font-size: 14.5px; font-weight: 500;
      transition: background .2s, color .2s, transform .2s;
    }
    .nav-item svg { width: 19px; height: 19px; fill: currentColor; transition: transform .25s; }
    .nav-item:hover { background: rgba(255,255,255,.07); color: #fff; transform: translateX(3px); }
    .nav-item:hover svg { transform: scale(1.15); }
    .nav-item.active {
      background: linear-gradient(90deg, rgba(124,108,240,.9), rgba(90,139,255,.8));
      color: #fff; box-shadow: 0 6px 18px rgba(93,110,240,.4);
    }
    .sidebar-user {
      margin-top: auto; display: flex; align-items: center; gap: 11px;
      padding: 12px 10px; border-radius: 14px; background: rgba(255,255,255,.06);
    }
    .user-avatar {
      width: 38px; height: 38px; border-radius: 12px; flex-shrink: 0;
      background: linear-gradient(135deg, #7c6cf0, #5a8bff); color: #fff;
      display: grid; place-items: center; font-weight: 800; font-size: 14px;
    }
    .user-info { min-width: 0; }
    .user-info strong { display: block; color: #fff; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .logout {
      display: inline-flex; align-items: center; gap: 5px; margin-top: 3px;
      background: none; border: 0; color: #9a9cc4; font-family: inherit; font-size: 12px;
      cursor: pointer; padding: 0; transition: color .2s;
    }
    .logout svg { width: 13px; height: 13px; fill: currentColor; }
    .logout:hover { color: #ff8a8a; }
    .content { flex: 1; padding: 28px 34px; min-width: 0; }
    @media (max-width: 860px) {
      .shell { flex-direction: column; }
      .sidebar {
        width: 100%; height: auto; position: static; flex-direction: row;
        align-items: center; padding: 10px 14px; gap: 10px;
      }
      .brand { padding: 0; } .brand-name { display: none; }
      nav { flex-direction: row; flex: 1; justify-content: space-around; }
      .nav-item span, .nav-section { display: none; }
      .nav-item { padding: 10px 12px; }
      .sidebar-user { margin: 0; padding: 6px 8px; background: none; }
      .user-info strong { display: none; }
      .logout { font-size: 0; } .logout svg { width: 18px; height: 18px; }
      .content { padding: 18px 16px; }
    }
  `]
})
export class AppComponent {
  constructor(public auth: AuthService, public toast: ToastService, private router: Router) {}

  logout() {
    this.auth.clear();
    this.router.navigateByUrl('/login');
  }

  initials(name: string): string {
    return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  }
}
