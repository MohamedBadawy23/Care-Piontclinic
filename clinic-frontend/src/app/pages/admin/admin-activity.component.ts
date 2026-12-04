import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../api.service';
import { AuditRow, NotificationRow } from '../../models';

@Component({
  selector: 'app-admin-activity',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h1 class="page-title">Activity log</h1>
    <p class="page-sub">Who did what, and every message the system tried to send</p>
    <div class="toolbar">
      <button class="btn sm" [class.ghost]="tab !== 'audit'" (click)="tab = 'audit'">Audit trail</button>
      <button class="btn sm" [class.ghost]="tab !== 'msgs'" (click)="tab = 'msgs'">Messages</button>
    </div>

    <div class="card tbl-wrap" *ngIf="tab === 'audit'">
      <table class="tbl">
        <thead><tr><th>When</th><th>User</th><th>Action</th><th>Item</th><th>Details</th></tr></thead>
        <tbody>
          <tr *ngFor="let a of audit">
            <td>{{ a.at | date: 'd MMM, HH:mm' }}</td>
            <td>{{ a.userEmail || 'system / anonymous' }}</td>
            <td><span class="pill">{{ a.action }}</span></td>
            <td>{{ a.entity }} {{ a.entityId }}</td>
            <td>{{ a.details }}</td>
          </tr>
        </tbody>
      </table>
      <p class="empty" *ngIf="!audit.length">Nothing recorded yet.</p>
    </div>

    <div class="card tbl-wrap" *ngIf="tab === 'msgs'">
      <p class="note">"Not configured" means no email, SMS or WhatsApp provider is connected yet, so nothing was sent. The message text is saved here.</p>
      <table class="tbl">
        <thead><tr><th>When</th><th>Channel</th><th>To</th><th>Subject</th><th>Status</th></tr></thead>
        <tbody>
          <tr *ngFor="let n of msgs">
            <td>{{ n.at | date: 'd MMM, HH:mm' }}</td>
            <td>{{ n.channel }}</td>
            <td>{{ n.recipient }}</td>
            <td>{{ n.subject }}</td>
            <td><span class="pill" [ngClass]="n.status">{{ n.status === 'NotConfigured' ? 'Not configured' : n.status }}</span><small *ngIf="n.error">{{ n.error }}</small></td>
          </tr>
        </tbody>
      </table>
      <p class="empty" *ngIf="!msgs.length">No messages yet. Book an appointment to see one.</p>
    </div>
  `,
  styles: [`.note { background: #fff6e5; color: #9a6410; padding: 9px 12px; border-radius: 10px; font-size: 13px; margin-bottom: 12px; }`]
})
export class AdminActivityComponent implements OnInit {
  tab: 'audit' | 'msgs' = 'audit';
  audit: AuditRow[] = [];
  msgs: NotificationRow[] = [];
  constructor(private api: ApiService) {}
  ngOnInit() {
    this.api.adminAudit().subscribe(a => this.audit = a);
    this.api.adminNotifications().subscribe(n => this.msgs = n);
  }
}
