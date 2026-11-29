// App.jsx – Routing, engine timer, global state
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { loadState, saveState, resetState } from './store.js';
import { tick } from './engine/engine.js';
import { now, setDemoOffset, getDemoOffset } from './engine/clock.js';
import PatientView from './views/PatientView.jsx';
import FamilyView from './views/FamilyView.jsx';

function getRoute() {
  const hash = window.location.hash || '#/patient';
  if (hash.startsWith('#/family')) return 'family';
  return 'patient';
}

export default function App() {
  // Tick once on load so today's doses exist from the first render
  // (otherwise the dose list is empty until the 2-second interval fires).
  const [state, setState] = useState(() => {
    const loaded = loadState();
    const ticked = tick(loaded, now());
    saveState(ticked);
    return ticked;
  });
  const [route, setRoute] = useState(getRoute);
  const [currentTime, setCurrentTime] = useState(now);
  const intervalRef = useRef(null);

  // Hash routing
  useEffect(() => {
    const onHash = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  // Cross-tab sync
  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === 'dbh:v1' && e.newValue) {
        try {
          const newState = JSON.parse(e.newValue);
          setState(newState);
        } catch (err) { /* ignore */ }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Tick every 2 seconds
  useEffect(() => {
    intervalRef.current = setInterval(() => {
      const t = now();
      setCurrentTime(t);
      setState(prev => {
        const ticked = tick(prev, t);
        if (JSON.stringify(ticked) !== JSON.stringify(prev)) {
          saveState(ticked);
          return ticked;
        }
        return prev;
      });
    }, 2000);
    return () => clearInterval(intervalRef.current);
  }, []);

  const handleStateChange = useCallback((updater) => {
    setState(prev => {
      const newState = typeof updater === 'function' ? updater(prev) : updater;
      const copy = { ...newState, demoOffsetMs: getDemoOffset() };
      saveState(copy);
      return copy;
    });
  }, []);

  const doTick = useCallback(() => {
    const t = now();
    setCurrentTime(t);
    setState(prev => {
      const ticked = tick(prev, t);
      saveState(ticked);
      return ticked;
    });
  }, []);

  const handleFastForward = useCallback(() => {
    setDemoOffset(getDemoOffset() + 10 * 60 * 1000);
    doTick();
  }, [doTick]);

  const handleNextDose = useCallback(() => {
    // Find the next scheduled dose time
    const t = now();
    let nextDue = Infinity;
    for (const med of state.medicines) {
      const [h, m] = med.time.split(':').map(Number);
      const today = new Date(t);
      today.setHours(h, m, 0, 0);
      let dueAt = today.getTime();
      if (dueAt <= t) dueAt += 24 * 60 * 60 * 1000;
      if (dueAt < nextDue) nextDue = dueAt;
    }
    if (nextDue !== Infinity) {
      const jump = nextDue - t + 1000; // 1 second past
      setDemoOffset(getDemoOffset() + jump);
      doTick();
    }
  }, [state.medicines, doTick]);

  const handleReset = useCallback(() => {
    setDemoOffset(0);
    const fresh = resetState();
    setState(fresh);
    setCurrentTime(now());
  }, []);

  const demoTimeStr = new Date(currentTime).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  return (
    <div className="app-container">
      <nav className="nav-bar">
        <a href="#/patient" className={route === 'patient' ? 'nav-active' : ''}>
          मरीज़
        </a>
        <a href="#/family" className={route === 'family' ? 'nav-active' : ''}>
          परिवार
        </a>
      </nav>
      {route === 'patient' ? (
        <PatientView
          state={state}
          onStateChange={handleStateChange}
          currentTime={currentTime}
          onFastForward={handleFastForward}
          onNextDose={handleNextDose}
          onReset={handleReset}
          demoTime={demoTimeStr}
        />
      ) : (
        <FamilyView
          state={state}
          onStateChange={handleStateChange}
          currentTime={currentTime}
          onFastForward={handleFastForward}
          onNextDose={handleNextDose}
          onReset={handleReset}
          demoTime={demoTimeStr}
        />
      )}
    </div>
  );
}
