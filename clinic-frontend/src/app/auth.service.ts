import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { AuthResponse, Role } from './models';

const KEY = 'cp_auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private subject = new BehaviorSubject<AuthResponse | null>(this.read());
  user$ = this.subject.asObservable();

  get user(): AuthResponse | null { return this.subject.value; }
  get token(): string | null { return this.subject.value?.token ?? null; }
  get role(): Role | null { return this.subject.value?.role ?? null; }
  hasRole(...roles: Role[]): boolean { return !!this.role && roles.includes(this.role); }

  setSession(res: AuthResponse) {
    try { sessionStorage.setItem(KEY, JSON.stringify(res)); } catch {}
    this.subject.next(res);
  }

  clear() {
    try { sessionStorage.removeItem(KEY); } catch {}
    this.subject.next(null);
  }

  /** Session lives in sessionStorage (cleared when the tab closes) and is dropped once the token expires. */
  private read(): AuthResponse | null {
    try {
      const s: AuthResponse | null = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (s && new Date(s.expiresAt).getTime() > Date.now()) return s;
      sessionStorage.removeItem(KEY);
    } catch {}
    return null;
  }
}
