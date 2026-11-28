import React, { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { DEFAULT_PROFILE, DEFAULT_SETTINGS } from '../data/defaults';
import { advanceDays, createGame, skipToNextHarvest } from '../engine/simulation';
import type { EstateProfile, GameState, SimulationSettings } from '../types';
import { autosave, loadAutosave } from '../storage/persistence';

export type Speed = 0 | 1 | 2 | 5 | 10 | 30 | 100;

interface ReducerAction {
  type: 'SET' | 'APPLY' | 'STEP' | 'SKIP_HARVEST';
  game?: GameState;
  fn?: (g: GameState) => GameState;
  days?: number;
}

function reducer(state: GameState | null, action: ReducerAction): GameState | null {
  switch (action.type) {
    case 'SET': return action.game ?? null;
    case 'APPLY': return state && action.fn ? action.fn(state) : state;
    case 'STEP': return state ? advanceDays(state, action.days ?? 1).game : state;
    case 'SKIP_HARVEST': return state ? skipToNextHarvest(state).game : state;
    default: return state;
  }
}

interface GameContextValue {
  game: GameState | null;
  loading: boolean;
  speed: Speed;
  playing: boolean;
  lastSummary: string[];
  setGame: (g: GameState | null) => void;
  apply: (fn: (g: GameState) => GameState) => void;
  newGame: (profile: EstateProfile, settings?: SimulationSettings) => void;
  setSpeed: (s: Speed) => void;
  togglePlay: () => void;
  stepDays: (days: number) => void;
  skipHarvest: () => void;
  saveNow: () => Promise<void>;
  refreshAutosave: () => Promise<void>;
}

const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [game, dispatch] = useReducer(reducer, null as GameState | null);
  const [loading, setLoading] = useState(true);
  const [speed, setSpeedState] = useState<Speed>(1);
  const [playing, setPlaying] = useState(false);
  const [lastSummary, setLastSummary] = useState<string[]>([]);
  const gameRef = useRef(game);
  gameRef.current = game;

  useEffect(() => {
    let alive = true;
    loadAutosave().then((slot) => {
      if (!alive) return;
      if (slot?.game) dispatch({ type: 'SET', game: slot.game });
      setLoading(false);
    }).catch(() => setLoading(false));
    return () => { alive = false; };
  }, []);

  const timer = useRef<number | null>(null);
  useEffect(() => {
    if (!playing || speed === 0 || !game) {
      if (timer.current) window.clearInterval(timer.current);
      timer.current = null;
      return;
    }
    timer.current = window.setInterval(() => {
      const g = gameRef.current;
      if (!g) return;
      const result = advanceDays(g, speed);
      dispatch({ type: 'SET', game: result.game });
      if (result.summary.length) setLastSummary(result.summary.slice(-6));
    }, 260);
    return () => { if (timer.current) window.clearInterval(timer.current); };
  }, [playing, speed, !!game]);

  // Auto-save debounced: progres aman walaupun aplikasi ditutup mendadak.
  useEffect(() => {
    if (!game) return;
    const t = window.setTimeout(() => { void autosave(game); }, 1500);
    return () => window.clearTimeout(t);
  }, [game?.updatedAt, game?.id]);

  const setGame = useCallback((g: GameState | null) => dispatch({ type: 'SET', game: g }), []);
  const apply = useCallback((fn: (g: GameState) => GameState) => dispatch({ type: 'APPLY', fn }), []);
  const newGame = useCallback((profile: EstateProfile, settings: SimulationSettings = DEFAULT_SETTINGS) => {
    dispatch({ type: 'SET', game: createGame(profile, settings) });
    setPlaying(false);
    setLastSummary([]);
  }, []);
  const setSpeed = useCallback((s: Speed) => setSpeedState(s), []);
  const togglePlay = useCallback(() => setPlaying((p) => !p), []);
  const stepDays = useCallback((days: number) => {
    const g = gameRef.current;
    if (!g) return;
    const r = advanceDays(g, days);
    dispatch({ type: 'SET', game: r.game });
    setLastSummary(r.summary.slice(-6));
  }, []);
  const skipHarvest = useCallback(() => {
    const g = gameRef.current;
    if (!g) return;
    const r = skipToNextHarvest(g);
    dispatch({ type: 'SET', game: r.game });
    setLastSummary(r.summary.slice(-6));
  }, []);
  const saveNow = useCallback(async () => {
    if (gameRef.current) await autosave(gameRef.current);
  }, []);
  const refreshAutosave = useCallback(async () => {
    const slot = await loadAutosave();
    if (slot?.game) dispatch({ type: 'SET', game: slot.game });
  }, []);

  const value = useMemo(() => ({
    game, loading, speed, playing, lastSummary, setGame, apply, newGame,
    setSpeed, togglePlay, stepDays, skipHarvest, saveNow, refreshAutosave,
  }), [game, loading, speed, playing, lastSummary, setGame, apply, newGame, setSpeed, togglePlay, stepDays, skipHarvest, saveNow, refreshAutosave]);

  return <GameContext.Provider value={value}>{children}</GameContext.Provider>;
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame harus digunakan di dalam GameProvider');
  return ctx;
}
