// KL-regularized policy explorer: five possible responses, each with a
// reference-model probability and a reward. The policy that maximizes
// E[reward] − β·KL(π‖π_ref) has a closed form, π* ∝ π_ref·exp(r/β).
// Slide β and watch the trade-off (src/lib/rl.ts).
import { useState } from 'react';
import { klOptimal, KL_EXAMPLE } from '../lib/rl';
import { RUN_COLORS } from '../lib/palette';

export default function KlPolicy() {
  const [logBeta, setLogBeta] = useState(0);
  const beta = 10 ** logBeta;
  const { pi, kl, expectedReward } = klOptimal(KL_EXAMPLE.ref, KL_EXAMPLE.reward, beta);
  const refReward = KL_EXAMPLE.ref.reduce((s, p, i) => s + p * KL_EXAMPLE.reward[i], 0);
  return (
    <div className="klp">
      <div className="opt-row">
        <label>
          KL strength β <input type="range" min={-1.5} max={1} step={0.02} value={logBeta} onChange={(e) => setLogBeta(Number(e.target.value))} /> <output>{beta.toPrecision(2)}</output>
        </label>
      </div>
      <table className="opt-table">
        <thead>
          <tr>
            <th scope="col">Response</th>
            <th scope="col">Reward</th>
            <th scope="col">Reference π_ref</th>
            <th scope="col">Optimal π*</th>
          </tr>
        </thead>
        <tbody>
          {KL_EXAMPLE.names.map((n, i) => (
            <tr key={n}>
              <td>{n}</td>
              <td>{KL_EXAMPLE.reward[i].toFixed(1)}</td>
              <td>
                <span className="att-bar" style={{ width: `${Math.round(KL_EXAMPLE.ref[i] * 120)}px`, background: '#8a867d' }} /> {KL_EXAMPLE.ref[i].toFixed(2)}
              </td>
              <td>
                <span className="att-bar" style={{ width: `${Math.round(pi[i] * 120)}px`, background: RUN_COLORS[0] }} /> {pi[i].toFixed(2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="opt-note">
        Expected reward: <strong>{expectedReward.toFixed(2)}</strong> (reference model: {refReward.toFixed(2)}) · KL from the reference: <strong>{kl.toFixed(2)}</strong> nats
      </p>
      <p className="opt-about">
        The reward model here slightly prefers flattery over a genuinely helpful answer. With a small β the policy chases the reward and becomes mostly flattering; with a
        larger β it stays close to the reference model, which keeps the helpful answer on top. A toy example with five responses, computed exactly.
      </p>
    </div>
  );
}
