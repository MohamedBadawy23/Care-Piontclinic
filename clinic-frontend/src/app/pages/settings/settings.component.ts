import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { AuthService } from '../../auth.service';
import { ToastService } from '../../toast.service';
import { Me } from '../../models';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title">My account</h1>
    <p class="page-sub">Your details and password</p>
    <div class="grid">
      <div class="card" *ngIf="me">
        <h3>Profile</h3>
        <dl>
          <dt>Name</dt><dd>{{ me.fullName }}</dd>
          <dt>Email</dt><dd>{{ me.email }}</dd>
          <dt>Phone</dt><dd>{{ me.phone || 'Not set' }}</dd>
          <dt>Role</dt><dd><span class="pill">{{ me.role }}</span></dd>
        </dl>
      </div>
      <form class="card" (ngSubmit)="save()" #f="ngForm">
        <h3>Change password</h3>
        <div class="fgrid">
          <label class="full">Current password<input type="password" [(ngModel)]="current" name="c" required autocomplete="current-password"></label>
          <label class="full">New password<input type="password" [(ngModel)]="next" name="n" required minlength="8" autocomplete="new-password">
            <span class="hint">8+ characters with letters and numbers</span></label>
        </div>
        <div class="modal-actions"><button class="btn" [disabled]="f.invalid || busy">Update password</button></div>
      </form>
    </div>
  `,
  styles: [`
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 18px; max-width: 900px; }
    h3 { margin-bottom: 14px; }
    dl { display: grid; grid-template-columns: 90px 1fr; gap: 10px 12px; font-size: 14px; }
    dt { color: var(--muted); font-weight: 600; } dd { font-weight: 700; word-break: break-all; }
  `]
})
export class SettingsComponent implements OnInit {
  me: Me | null = null;
  current = ''; next = ''; busy = false;
  constructor(private api: ApiService, private toast: ToastService, private auth: AuthService) {}
  ngOnInit() { this.api.me().subscribe(m => this.me = m); }
  save() {
    this.busy = true;
    this.api.changePassword(this.current, this.next).subscribe({
      next: () => { this.busy = false; this.current = this.next = ''; this.toast.ok('Password updated'); },
      error: e => { this.busy = false; this.toast.fromError(e); }
    });
  }
}
