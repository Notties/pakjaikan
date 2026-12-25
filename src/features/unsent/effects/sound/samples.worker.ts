import { makeSamples } from "./samples";

const samples = makeSamples();
const { lead, noise, room, crickets } = samples;
// Handed over instead of copied.
const transfer = [...Object.values(lead).flat(), ...noise, ...room, ...crickets].map(
  ({ buffer }) => buffer,
);
self.postMessage(samples, { transfer });
