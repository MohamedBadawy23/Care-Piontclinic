import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../api.service';
import { AuthService } from '../../auth.service';
import { ToastService } from '../../toast.service';
import { fadeSlide, popIn } from '../../animations';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  animations: [fadeSlide, popIn],
  template: `
    <div class="auth-wrap">
      <div class="auth-bg"><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div></div>

      <div class="auth-card" @fadeSlide>
        <div class="auth-brand" @popIn>
          <div class="mark">+</div>
          <h1>CarePoint Clinic</h1>
          <p>{{ mode === 'login' ? 'Welcome back. Sign in to book and manage your visits.' : 'Create your patient account in a minute.' }}</p>
        </div>

        <form (ngSubmit)="submit()" class="auth-form" #f="ngForm">
          <label *ngIf="mode === 'register'" @fadeSlide>Full name
            <input [(ngModel)]="fullName" name="fullName" required minlength="2" placeholder="e.g. Ahmed Mostafa" autocomplete="name">
          </label>
          <label>Email
            <input type="email" [(ngModel)]="email" name="email" required placeholder="you@example.com" autocomplete="email">
          </label>
          <ng-container *ngIf="mode === 'register'">
            <label @fadeSlide>Mobile number
              <input [(ngModel)]="phone" name="phone" required pattern="^\\+?[0-9]{10,15}$" placeholder="01xxxxxxxxx" autocomplete="tel">
            </label>
            <div class="two" @fadeSlide>
              <label>Age<input type="number" [(ngModel)]="age" name="age" required min="0" max="120"></label>
              <label>Gender
                <select [(ngModel)]="gender" name="gender" required><option value="">Select</option><option>Male</option><option>Female</option></select>
              </label>
            </div>
          </ng-container>
          <label>Password
            <input type="password" [(ngModel)]="password" name="password" required minlength="8"
                   [placeholder]="mode === 'register' ? '8+ characters, letters and numbers' : 'Your password'"
                   [autocomplete]="mode === 'login' ? 'current-password' : 'new-password'">
          </label>
          <label class="terms" *ngIf="mode === 'register'" @fadeSlide>
            <input type="checkbox" [(ngModel)]="accept" name="accept">
            <span>I agree to the <a routerLink="/terms" target="_blank">Terms of Use</a> and
              <a routerLink="/privacy" target="_blank">Privacy Policy</a></span>
          </label>

          <p class="error" *ngIf="error" @fadeSlide>{{ error }}</p>

          <button class="btn submit" type="submit" [disabled]="loading || f.invalid || (mode === 'register' && !accept)">
            {{ loading ? 'One moment...' : mode === 'login' ? 'Sign in' : 'Create account' }}
          </button>
        </form>

        <button class="switch" (click)="toggle()">
          {{ mode === 'login' ? 'New patient? Create an account' : 'Already registered? Sign in' }}
        </button>

        <div class="demo" *ngIf="mode === 'login' && demo">
          <span>Demo logins (sample data only)</span>
          <div>
            <button type="button" (click)="fill('patient@carepoint.demo')">Patient</button>
            <button type="button" (click)="fill('doctor@carepoint.demo')">Doctor</button>
            <button type="button" (click)="fill('admin@carepoint.demo')">Admin</button>
          </div>
        </div>
        <p class="legal"><a routerLink="/privacy">Privacy</a> · <a routerLink="/terms">Terms</a></p>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrap {
      min-height: 100vh; display: grid; place-items: center; padding: 20px;
      background: linear-gradient(160deg, #2b2753, #1f1c3d); position: relative; overflow: hidden;
    }
    .blob { position: absolute; border-radius: 50%; filter: blur(90px); opacity: .5; }
    .b1 { width: 420px; height: 420px; background: #6c5ce7; top: -120px; left: -100px; animation: drift1 12s ease-in-out infinite; }
    .b2 { width: 360px; height: 360px; background: #5a8bff; bottom: -120px; right: -80px; animation: drift2 14s ease-in-out infinite; }
    .b3 { width: 220px; height: 220px; background: #2fe6a8; bottom: 20%; left: 12%; opacity: .25; animation: drift1 16s ease-in-out infinite reverse; }
    @keyframes drift1 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(60px,40px) scale(1.12); } }
    @keyframes drift2 { 0%,100% { transform: translate(0,0) scale(1); } 50% { transform: translate(-50px,-40px) scale(1.08); } }

    .auth-card {
      width: 100%; max-width: 420px; background: #fff; border-radius: 24px; padding: 34px 32px;
      box-shadow: 0 30px 80px rgba(0,0,0,.45); position: relative; z-index: 1;
    }
    .auth-brand { text-align: center; margin-bottom: 22px; }
    .mark {
      width: 56px; height: 56px; margin: 0 auto 14px; border-radius: 18px; display: grid; place-items: center;
      background: linear-gradient(135deg, #7c6cf0, #5a8bff); color: #fff; font-size: 30px; font-weight: 800;
      box-shadow: 0 10px 24px rgba(124,108,240,.45); animation: bob 3.2s ease-in-out infinite;
    }
    @keyframes bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
    h1 { font-size: 21px; font-weight: 800; margin-bottom: 6px; }
    .auth-brand p { color: var(--muted); font-size: 13.5px; }
    .auth-form { display: flex; flex-direction: column; gap: 13px; }
    label { display: flex; flex-direction: column; gap: 6px; font-size: 13px; font-weight: 700; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    label.terms { flex-direction: row; align-items: flex-start; gap: 9px; font-weight: 500; color: var(--muted); font-size: 12.5px; }
    label.terms input { width: auto; margin-top: 2px; }
    label.terms a, .legal a { color: var(--primary); font-weight: 700; text-decoration: none; }
    .error { color: #d84a4a; font-size: 13px; font-weight: 600; }
    .submit { margin-top: 4px; padding: 14px; font-size: 15px; }
    .switch {
      display: block; margin: 16px auto 0; background: none; border: 0; cursor: pointer;
      color: var(--primary); font-family: inherit; font-size: 13.5px; font-weight: 700;
    }
    .demo { margin-top: 16px; text-align: center; font-size: 12px; color: var(--muted); background: #f6f5fc; border-radius: 12px; padding: 10px; }
    .demo div { display: flex; gap: 8px; justify-content: center; margin-top: 8px; }
    .demo button { border: 0; background: #fff; color: var(--primary); font-family: inherit; font-weight: 700; font-size: 12.5px;
      padding: 6px 14px; border-radius: 999px; cursor: pointer; box-shadow: 0 2px 8px rgba(64,54,133,.1); }
    .legal { text-align: center; margin-top: 14px; font-size: 12px; color: var(--muted); }
  `]
})
export class LoginComponent {
  mode: 'login' | 'register' = 'login';
  email = ''; password = ''; fullName = ''; phone = ''; age: number | null = null; gender = ''; accept = false;
  loading = false; error = '';
  demo = environment.demoLogins;

  constructor(private api: ApiService, private auth: AuthService, private router: Router, private toast: ToastService) {}

  toggle() { this.mode = this.mode === 'login' ? 'register' : 'login'; this.error = ''; }

  fill(email: string) { this.email = email; this.password = 'Demo#12345'; }

  submit() {
    this.loading = true; this.error = '';
    const call = this.mode === 'login'
      ? this.api.login(this.email, this.password)
      : this.api.register({ email: this.email, fullName: this.fullName, phone: this.phone, password: this.password,
          age: this.age ?? 0, gender: this.gender, acceptTerms: this.accept });
    call.subscribe({
      next: res => { this.auth.setSession(res); this.router.navigateByUrl('/'); },
      error: e => {
        this.loading = false;
        this.error = e.status === 401 ? 'Wrong email or password.' : ToastService.message(e, 'Could not sign you in. Try again.');
      }
    });
  }
}
