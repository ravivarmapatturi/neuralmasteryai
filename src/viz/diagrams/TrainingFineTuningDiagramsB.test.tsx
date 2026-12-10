import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../theme/vizTokens', async () => {
  const actual = await vi.importActual<typeof import('../../theme/vizTokens')>('../../theme/vizTokens');
  return { ...actual, useVizTokens: () => actual.LIGHT };
});

import TfSftLossMaskingDiagram from './TfSftLossMaskingDiagram';
import TfLoraDecompositionDiagram from './TfLoraDecompositionDiagram';
import TfPeftComparisonDiagram from './TfPeftComparisonDiagram';
import TfQloraPipelineDiagram from './TfQloraPipelineDiagram';
import TfRlhfPipelineAndKlDiagram from './TfRlhfPipelineAndKlDiagram';
import TfDpoObjectiveDiagram from './TfDpoObjectiveDiagram';
import TfGrpoAdvantageDiagram from './TfGrpoAdvantageDiagram';
import TfDistillationDarkKnowledgeDiagram from './TfDistillationDarkKnowledgeDiagram';
import TfSyntheticPipelineCollapseDiagram from './TfSyntheticPipelineCollapseDiagram';
import TfDecisionTriageDiagram from './TfDecisionTriageDiagram';

describe('Training & Fine-tuning pen-style diagrams (pages 10-18)', () => {
  it('TfSftLossMaskingDiagram switches between masked, unmasked, and 7B memory views', () => {
    render(<TfSftLossMaskingDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('0.90');
    fireEvent.click(screen.getByRole('button', { name: 'All tokens (unmasked)' }));
    expect(screen.getByRole('status')).toHaveTextContent('1.32');
    fireEvent.click(screen.getByRole('button', { name: '7B memory (112 GB)' }));
    expect(screen.getByRole('status')).toHaveTextContent('112 GB');
  });

  it('TfLoraDecompositionDiagram switches between 8x8 ranks and Llama-2-7B scale', () => {
    render(<TfLoraDecompositionDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('2.7%');
    fireEvent.click(screen.getByRole('button', { name: '8x8: r = 1' }));
    expect(screen.getByRole('status')).toHaveTextContent('53.3%');
    fireEvent.click(screen.getByRole('button', { name: 'Llama-2-7B (r=16)' }));
    expect(screen.getByRole('status')).toHaveTextContent('8.39M');
  });

  it('TfPeftComparisonDiagram switches between PEFT variants and Multi-LoRA serving', () => {
    render(<TfPeftComparisonDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('0.12%');
    fireEvent.click(screen.getByRole('button', { name: 'Merge vs. Multi-LoRA' }));
    expect(screen.getByRole('status')).toHaveTextContent('56 GB');
  });

  it('TfQloraPipelineDiagram switches across memory, NF4 vs int4, and runtime flow', () => {
    render(<TfQloraPipelineDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('37.7 GB');
    fireEvent.click(screen.getByRole('button', { name: 'NF4 vs. int4 + DQ' }));
    expect(screen.getByRole('status')).toHaveTextContent('2.014e-3');
    fireEvent.click(screen.getByRole('button', { name: 'Runtime forward pass' }));
    expect(screen.getByRole('status')).toHaveTextContent('dequantizes to bf16');
  });

  it('TfRlhfPipelineAndKlDiagram sweeps beta and shows PPO 4-model and length-bias views', () => {
    render(<TfRlhfPipelineAndKlDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('0.207');
    fireEvent.click(screen.getByRole('button', { name: 'β = 0.3' }));
    expect(screen.getByRole('status')).toHaveTextContent('82%');
    fireEvent.click(screen.getByRole('button', { name: 'Length bias trap' }));
    expect(screen.getByRole('status')).toHaveTextContent('0.46');
  });

  it('TfDpoObjectiveDiagram switches across PPO comparison, beta sweep, and preference family', () => {
    render(<TfDpoObjectiveDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('2 models instead of 4');
    fireEvent.click(screen.getByRole('button', { name: 'Worked β sweep' }));
    expect(screen.getByRole('status')).toHaveTextContent('94.4%');
    fireEvent.click(screen.getByRole('button', { name: 'IPO / KTO / ORPO' }));
    expect(screen.getByRole('status')).toHaveTextContent('KTO');
  });

  it('TfGrpoAdvantageDiagram steps across 0, 30, 60 and PPO vs GRPO', () => {
    render(<TfGrpoAdvantageDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('83.1%');
    fireEvent.click(screen.getByRole('button', { name: 'Step 0' }));
    expect(screen.getByRole('status')).toHaveTextContent('33.9%');
    fireEvent.click(screen.getByRole('button', { name: 'GRPO vs. PPO' }));
    expect(screen.getByRole('status')).toHaveTextContent('critic');
  });

  it('TfDistillationDarkKnowledgeDiagram toggles temperature and distilled student', () => {
    render(<TfDistillationDarkKnowledgeDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('kitten 0.327');
    fireEvent.click(screen.getByRole('button', { name: 'Teacher T = 4' }));
    expect(screen.getByRole('status')).toHaveTextContent('kitten 0.290');
    fireEvent.click(screen.getByRole('button', { name: 'Distilled student' }));
    expect(screen.getByRole('status')).toHaveTextContent('cat 0.661');
  });

  it('TfSyntheticPipelineCollapseDiagram toggles funnel and collapse', () => {
    render(<TfSyntheticPipelineCollapseDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('8 of 12');
    fireEvent.click(screen.getByRole('button', { name: 'Model collapse (σ → 0.02)' }));
    expect(screen.getByRole('status')).toHaveTextContent('0.02');
  });

  it('TfDecisionTriageDiagram switches between bottleneck triage and 500k workload', () => {
    render(<TfDecisionTriageDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('Prompting fixes instruction');
    fireEvent.click(screen.getByRole('button', { name: '500k req/mo workload' }));
    expect(screen.getByRole('status')).toHaveTextContent('$1,364/mo');
  });
});
