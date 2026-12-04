import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface Toast { id: number; text: string; kind: 'ok' | 'err'; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  private n = 0;
  toasts$ = new BehaviorSubject<Toast[]>([]);

  ok(text: string) { this.push(text, 'ok'); }
  err(text: string) { this.push(text, 'err'); }

  /** Picks the server's {error} message, or a ProblemDetails validation summary, or a fallback. */
  fromError(e: any, fallback = 'Something went wrong. Please try again.') {
    this.err(ToastService.message(e, fallback));
  }

  static message(e: any, fallback = 'Something went wrong. Please try again.'): string {
    const b = e?.error;
    if (b?.error) return b.error;
    if (b?.errors) { const first = Object.values(b.errors)[0] as string[]; if (first?.length) return first[0]; }
    if (e?.status === 429) return 'Too many attempts. Please wait a minute.';
    if (e?.status === 0) return 'Cannot reach the server. Check your connection.';
    return fallback;
  }

  private push(text: string, kind: 'ok' | 'err') {
    const t = { id: ++this.n, text, kind };
    this.toasts$.next([...this.toasts$.value, t]);
    setTimeout(() => this.toasts$.next(this.toasts$.value.filter(x => x.id !== t.id)), 4500);
  }
}
