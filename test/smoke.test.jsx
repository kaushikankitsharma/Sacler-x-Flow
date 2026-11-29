// @vitest-environment jsdom
// smoke.test.jsx – Mounts the whole App and checks both views render.
// Catches JSX/runtime errors in PatientView / FamilyView / SetupFlow.

import { describe, it, expect, beforeEach } from 'vitest';
import React from 'react';
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import App from '../src/App.jsx';

function mount(hash) {
  window.location.hash = hash;
  localStorage.clear();
  const div = document.createElement('div');
  document.body.appendChild(div);
  const root = createRoot(div);
  flushSync(() => {
    root.render(<App />);
  });
  return { div, root };
}

describe('smoke: app mounts', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('patient start screen renders', () => {
    const { div, root } = mount('#/patient');
    expect(div.textContent).toContain('दवाई बोलती है');
    expect(div.textContent).toContain('शुरू करें');
    expect(div.textContent).toContain('मरीज़');
    root.unmount();
  });

  it('family view renders stat, medicines, alerts and dose log', () => {
    const { div, root } = mount('#/family');
    expect(div.textContent).toContain('परिवार');
    expect(div.textContent).toContain('समय पर खुराक');
    expect(div.textContent).toContain('दवाई जोड़ें');
    expect(div.textContent).toContain('BP');
    expect(div.textContent).toContain('थायराइड');
    expect(div.textContent).toContain('शुगर');
    expect(div.textContent).toContain('आज की दवाइयाँ');
    root.unmount();
  });

  it('family view setup opens the voice + manual form', () => {
    const { div, root } = mount('#/family');
    const buttons = [...div.querySelectorAll('button')];
    const addBtn = buttons.find((b) => b.textContent.includes('दवाई जोड़ें'));
    expect(addBtn).toBeTruthy();
    flushSync(() => {
      addBtn.click();
    });
    expect(div.textContent).toContain('बोलकर जोड़ें');
    expect(div.textContent).toContain('या हाथ से जोड़ें');
    expect(div.textContent).toContain('जोड़ें');
    root.unmount();
  });
});
