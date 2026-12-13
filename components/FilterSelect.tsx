'use client';

import type { ComponentPropsWithoutRef } from 'react';

// Native pickers can leave :focus-visible active after a click or tap.
export default function FilterSelect(props: ComponentPropsWithoutRef<'select'>) {
  return <select
    {...props}
    onPointerDown={event => { event.currentTarget.dataset.pointerFocus = ''; }}
    onKeyDown={event => { delete event.currentTarget.dataset.pointerFocus; }}
    onBlur={event => { delete event.currentTarget.dataset.pointerFocus; }}
  />;
}
