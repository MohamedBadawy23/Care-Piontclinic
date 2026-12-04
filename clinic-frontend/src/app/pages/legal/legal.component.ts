import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-legal',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="wrap">
      <a class="back" routerLink="/">&larr; Back</a>
      <article class="card" *ngIf="doc === 'privacy'">
        <h1>Privacy Policy</h1>
        <p class="note">Template for the demo. Replace the bracketed items and have a lawyer review it before real patients use the system.</p>
        <h2>Who we are</h2>
        <p>[Clinic legal name] ("CarePoint") runs this appointment system. Contact: [privacy email address], [clinic address].</p>
        <h2>What we collect</h2>
        <ul>
          <li>Account details: name, email, mobile number, age, gender and a password (stored only as a one-way hash).</li>
          <li>Appointment details: doctor, date, time, reason for visit and, after the visit, the doctor's notes.</li>
          <li>Technical records: sign-in events and actions such as booking or cancelling, kept in an audit log for security.</li>
        </ul>
        <h2>Why we use it</h2>
        <p>To book and manage your visits, to send confirmations and reminders by email, SMS or WhatsApp, to keep the service secure, and to meet legal duties. We do not sell your data and do not use it for advertising.</p>
        <h2>Who can see it</h2>
        <p>You see your own appointments. A doctor sees only the patients booked with them. Authorised clinic administrators can see appointments and accounts to run the clinic. Message providers (email, SMS, WhatsApp) receive only the text of the message they deliver.</p>
        <h2>Health information</h2>
        <p>Appointment reasons and doctor's notes are health data. Please share only what the clinic needs. In an emergency do not use this system: call the emergency number.</p>
        <h2>How long we keep it</h2>
        <p>Appointment records are kept for [retention period, set by the clinic and local rules]. You can ask us to correct or delete your account details.</p>
        <h2>Your rights</h2>
        <p>Under Egypt's Personal Data Protection Law (Law No. 151 of 2020) and similar rules you can ask to access, correct, or erase your data, and withdraw consent. Write to [privacy email address].</p>
        <h2>Security</h2>
        <p>Connections use HTTPS, passwords are hashed, access is limited by role, and sign-in attempts are rate limited and logged.</p>
        <p class="note">Last updated: [date]</p>
      </article>
      <article class="card" *ngIf="doc === 'terms'">
        <h1>Terms of Use</h1>
        <p class="note">Template for the demo. Replace the bracketed items and have a lawyer review it before launch.</p>
        <h2>The service</h2>
        <p>CarePoint lets patients book, view and cancel appointments with the clinic's doctors. It is a booking tool. It does not give medical advice and is not for emergencies.</p>
        <h2>Your account</h2>
        <p>Give accurate details and keep your password private. You are responsible for activity on your account. Tell us if you think someone else is using it.</p>
        <h2>Bookings and cancellations</h2>
        <p>A booking is confirmed once you receive the confirmation. You can cancel online up to 2 hours before the visit; after that please call the clinic. The consultation fee is paid at the clinic unless stated otherwise. [Add the clinic's late-cancellation or no-show policy here.]</p>
        <h2>Acceptable use</h2>
        <p>Do not misuse the service, try to access other people's data, or book appointments you do not intend to attend.</p>
        <h2>Liability</h2>
        <p>We work to keep the service available but cannot promise it will always be uninterrupted. Medical care is provided by the doctors, under their own professional responsibility. [Add liability wording approved by your lawyer.]</p>
        <h2>Changes and law</h2>
        <p>We may update these terms and will show the new date. These terms are governed by the laws of [Egypt].</p>
        <p class="note">Last updated: [date]</p>
      </article>
    </div>
  `,
  styles: [`
    .wrap { max-width: 760px; margin: 0 auto; padding: 28px 18px 60px; }
    .back { color: var(--primary); font-weight: 700; text-decoration: none; display: inline-block; margin-bottom: 14px; }
    h1 { font-size: 26px; margin-bottom: 8px; }
    h2 { font-size: 16px; margin: 22px 0 6px; }
    p, li { color: #4a4863; line-height: 1.65; font-size: 14.5px; }
    ul { padding-left: 20px; }
    .note { background: #fff6e5; color: #9a6410; padding: 9px 12px; border-radius: 10px; font-size: 13px; margin: 10px 0; }
  `]
})
export class LegalComponent {
  doc: string;
  constructor(route: ActivatedRoute) { this.doc = route.snapshot.data['doc']; }
}
