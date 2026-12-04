import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../api.service';
import { AuthService } from '../../auth.service';
import { ToastService } from '../../toast.service';
import { UserRow } from '../../models';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h1 class="page-title">Users</h1>
    <p class="page-sub">Everyone who can sign in. Deactivate an account to block access without deleting history.</p>
    <div class="toolbar">
      <input placeholder="Search name or email" [(ngModel)]="q">
      <select [(ngModel)]="role"><option value="">All roles</option><option>Patient</option><option>Doctor</option><option>Admin</option></select>
    </div>
    <div class="card tbl-wrap">
      <table class="tbl">
        <thead><tr><th>User</th><th>Phone</th><th>Role</th><th>Joined</th><th>Status</th><th></th></tr></thead>
        <tbody>
          <tr *ngFor="let u of filtered()">
            <td><strong>{{ u.fullName }}</strong><small>{{ u.email }}</small></td>
            <td>{{ u.phone || '-' }}</td>
            <td><span class="pill">{{ u.role }}</span></td>
            <td>{{ u.createdAt | date: 'd MMM yyyy' }}</td>
            <td><span class="pill" [class.ok]="u.isActive" [class.off]="!u.isActive">{{ u.isActive ? 'Active' : 'Blocked' }}</span></td>
            <td class="actions">
              <button class="btn sm" [class.danger]="u.isActive" [class.ghost]="!u.isActive" [disabled]="u.email === me" (click)="toggle(u)">
                {{ u.isActive ? 'Block' : 'Unblock' }}
              </button>
            </td>
          </tr>
        </tbody>
      </table>
      <p class="empty" *ngIf="!filtered().length">No users match.</p>
    </div>
  `
})
export class AdminUsersComponent implements OnInit {
  users: UserRow[] = [];
  q = ''; role = '';
  me = '';
  constructor(private api: ApiService, private toast: ToastService, auth: AuthService) { this.me = auth.user?.email ?? ''; }
  ngOnInit() { this.load(); }
  load() { this.api.adminUsers().subscribe(u => this.users = u); }
  filtered() {
    const q = this.q.trim().toLowerCase();
    return this.users.filter(u => (!this.role || u.role === this.role) && (!q || u.fullName.toLowerCase().includes(q) || u.email.includes(q)));
  }
  toggle(u: UserRow) {
    this.api.setUserActive(u.id, !u.isActive).subscribe({
      next: () => { this.toast.ok(u.isActive ? 'Account blocked' : 'Account unblocked'); this.load(); },
      error: e => this.toast.fromError(e)
    });
  }
}
