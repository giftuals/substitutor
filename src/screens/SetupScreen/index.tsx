import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Player, Position, TournamentConfig, LiveMatchState } from '../../types';
import { buildTournamentPlan } from '../../algorithm/buildTournamentPlan';
import { createTournament } from '../../lib/tournamentService';
import { POSITION_PRESETS } from '../../algorithm/utils';

function generateId() {
  return Math.random().toString(36).slice(2, 10);
}

function makeInitialLiveState(): LiveMatchState {
  return {
    currentMatchIndex: 0,
    currentMinute: 0,
    isMatchActive: false,
    confirmedSubs: {},
    minutesPlayed: {},
    positionCounts: {},
  };
}

export default function SetupScreen() {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Step 1 fields
  const [name, setName] = useState('');
  const [opponentsText, setOpponentsText] = useState('');
  const [matchDuration, setMatchDuration] = useState(60);
  const [rotationInterval, setRotationInterval] = useState(15);
  const [pitchSize, setPitchSize] = useState(7);
  const [crossMatch, setCrossMatch] = useState(true);

  // Step 2 fields
  const [playersText, setPlayersText] = useState('');
  const [players, setPlayers] = useState<Player[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);

  function handleStep1(e: React.FormEvent) {
    e.preventDefault();
    const preset = POSITION_PRESETS[pitchSize] ?? Array.from({ length: pitchSize }, (_, i) => `Position ${i + 1}`);
    setPositions(preset.map((label) => ({ id: generateId(), label })));
    setStep(2);
  }

  function handlePlayersTextChange(text: string) {
    setPlayersText(text);
    const parsed = text
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ id: generateId(), name }));
    setPlayers(parsed);
  }

  function updatePositionLabel(idx: number, label: string) {
    setPositions((prev) => prev.map((p, i) => (i === idx ? { ...p, label } : p)));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const opponents = opponentsText.split('\n').map((s) => s.trim()).filter(Boolean);
    if (opponents.length === 0) return;
    if (players.length < pitchSize + 1) {
      setSaveError(`Need at least ${pitchSize + 1} players for a bench.`);
      return;
    }

    const config: TournamentConfig = {
      name,
      opponents,
      players,
      positions,
      pitchSize,
      matchDurationMinutes: matchDuration,
      rotationIntervalMinutes: rotationInterval,
      crossMatchRotation: crossMatch,
    };

    const matchPlans = buildTournamentPlan(config);
    const liveState = makeInitialLiveState();

    setSaving(true);
    setSaveError(null);
    try {
      const tournament = await createTournament(config, matchPlans, liveState);
      navigate(`/tournament/${tournament.id}`);
    } catch (err) {
      setSaveError((err as Error).message);
      setSaving(false);
    }
  }

  if (step === 1) {
    return (
      <div className="setup-screen">
        <button className="back-btn" onClick={() => navigate('/home')}>&larr; Home</button>
        <h1>New Tournament</h1>
        <form onSubmit={handleStep1} className="setup-form">
          <label>Tournament name
            <input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Cup April 5" />
          </label>

          <label>Opponents (one per line)
            <textarea
              value={opponentsText}
              onChange={(e) => setOpponentsText(e.target.value)}
              rows={4}
              required
              placeholder={"Ajax\nPSV\nFeyenoord"}
            />
          </label>

          <div className="form-row">
            <label>Match duration (min)
              <input type="number" min={1} max={120} value={matchDuration} onChange={(e) => setMatchDuration(Number(e.target.value))} required />
            </label>
            <label>Rotation every (min)
              <input type="number" min={1} max={120} value={rotationInterval} onChange={(e) => setRotationInterval(Number(e.target.value))} required />
            </label>
          </div>

          <label>Players on pitch (excluding GK counted separately?)
            <input type="number" min={2} max={11} value={pitchSize} onChange={(e) => setPitchSize(Number(e.target.value))} required />
          </label>

          <label className="checkbox-label">
            <input type="checkbox" checked={crossMatch} onChange={(e) => setCrossMatch(e.target.checked)} />
            Continue rotation across matches
          </label>

          <button type="submit" className="btn-primary">Next: Players &amp; positions &rarr;</button>
        </form>
      </div>
    );
  }

  return (
    <div className="setup-screen">
      <button className="back-btn" onClick={() => setStep(1)}>&larr; Back</button>
      <h1>Players &amp; Positions</h1>
      <form onSubmit={handleSubmit} className="setup-form">
        <label>Player names (paste list, one per line or comma-separated)
          <textarea
            value={playersText}
            onChange={(e) => handlePlayersTextChange(e.target.value)}
            rows={6}
            placeholder={"Jurre\nFedde\nMilos\nSander\nTom\nLuca\nMax\nKai\nNoa"}
            required
          />
        </label>

        {players.length > 0 && (
          <p className="player-count">
            {players.length} players detected
            {players.length < pitchSize + 1 && (
              <span className="warning"> — need at least {pitchSize + 1}</span>
            )}
          </p>
        )}

        <h2>Position names</h2>
        <p className="hint">Pre-filled from preset. Edit as needed.</p>
        <div className="positions-grid">
          {positions.map((pos, idx) => (
            <label key={pos.id}>
              Position {idx + 1}
              <input
                value={pos.label}
                onChange={(e) => updatePositionLabel(idx, e.target.value)}
                required
              />
            </label>
          ))}
        </div>

        {saveError && <p className="error">{saveError}</p>}
        <button
          type="submit"
          className="btn-primary"
          disabled={saving || players.length < pitchSize + 1}
        >
          {saving ? 'Saving…' : 'Generate plan'}
        </button>
      </form>
    </div>
  );
}
