import { animate, query, stagger, style, transition, trigger } from '@angular/animations';

/* Cards and rows rise in one after another when a list renders. */
export const listStagger = trigger('listStagger', [
  transition(':enter, * => *', [
    query(':enter', [
      style({ opacity: 0, transform: 'translateY(18px)' }),
      stagger(60, animate('450ms cubic-bezier(.22,.9,.3,1)',
        style({ opacity: 1, transform: 'translateY(0)' })))
    ], { optional: true })
  ])
]);

export const fadeSlide = trigger('fadeSlide', [
  transition(':enter', [
    style({ opacity: 0, transform: 'translateY(14px)' }),
    animate('400ms cubic-bezier(.22,.9,.3,1)', style({ opacity: 1, transform: 'translateY(0)' }))
  ]),
  transition(':leave', [
    animate('220ms ease-in', style({ opacity: 0, transform: 'translateY(-8px)' }))
  ])
]);

export const popIn = trigger('popIn', [
  transition(':enter', [
    style({ opacity: 0, transform: 'scale(.85)' }),
    animate('300ms cubic-bezier(.34,1.56,.64,1)', style({ opacity: 1, transform: 'scale(1)' }))
  ])
]);

/* Booking wizard steps slide sideways. */
export const stepSlide = trigger('stepSlide', [
  transition(':increment', [
    style({ opacity: 0, transform: 'translateX(40px)' }),
    animate('380ms cubic-bezier(.22,.9,.3,1)', style({ opacity: 1, transform: 'translateX(0)' }))
  ]),
  transition(':decrement', [
    style({ opacity: 0, transform: 'translateX(-40px)' }),
    animate('380ms cubic-bezier(.22,.9,.3,1)', style({ opacity: 1, transform: 'translateX(0)' }))
  ])
]);
