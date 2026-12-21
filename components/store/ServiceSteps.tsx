import { Check } from 'lucide-react';

export default function ServiceSteps({ steps, current }: {
  steps: [string, string][];
  current: number;
}) {
  return <nav className="service-steps" aria-label="Your progress">
    {steps.map(([id, label], index) => (
      <button key={id} type="button" disabled={index > current}
        aria-current={index === current ? 'step' : undefined}
        onClick={() => document.getElementById(id)?.scrollIntoView({ block: 'start' })}>
        <span>{index < current ? <Check size={15} /> : index + 1}</span>
        {label}
      </button>
    ))}
  </nav>;
}
