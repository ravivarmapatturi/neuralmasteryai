import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../theme/vizTokens', async () => {
  const actual = await vi.importActual<typeof import('../../theme/vizTokens')>('../../theme/vizTokens');
  return { ...actual, useVizTokens: () => actual.LIGHT };
});

import TfLifecycleOverviewDiagram from './TfLifecycleOverviewDiagram';
import TfClassicalPipelineLeakDiagram from './TfClassicalPipelineLeakDiagram';
import TfTrainingStepMemoryDiagram from './TfTrainingStepMemoryDiagram';
import TfLossCurveDebuggerDiagram from './TfLossCurveDebuggerDiagram';
import TfDistributedMemoryDiagram from './TfDistributedMemoryDiagram';
import TfContrastiveBatchMatrixDiagram from './TfContrastiveBatchMatrixDiagram';
import TfDomainEmbedShiftDiagram from './TfDomainEmbedShiftDiagram';
import TfBertFineTuneFreezeDiagram from './TfBertFineTuneFreezeDiagram';
import TfPretrainingComputeDiagram from './TfPretrainingComputeDiagram';

describe('Training & Fine-tuning interactive diagrams', () => {
  it('TfLifecycleOverviewDiagram switches between regimes', () => {
    render(<TfLifecycleOverviewDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('Deep training needs');
    fireEvent.click(screen.getByRole('button', { name: 'Classical' }));
    expect(screen.getByRole('status')).toHaveTextContent('Classical ML wins on tabular data');
  });

  it('TfClassicalPipelineLeakDiagram compares CV leakage and tuning budgets', () => {
    render(<TfClassicalPipelineLeakDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('66.8%');
    fireEvent.click(screen.getByRole('button', { name: '25-run tuning budget' }));
    expect(screen.getByRole('status')).toHaveTextContent('92.8%');
  });

  it('TfTrainingStepMemoryDiagram toggles optimizer precision setups', () => {
    render(<TfTrainingStepMemoryDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('1.60 GB');
    fireEvent.click(screen.getByRole('button', { name: 'SGD fp32 (0.80 GB)' }));
    expect(screen.getByRole('status')).toHaveTextContent('0.80 GB');
  });

  it('TfLossCurveDebuggerDiagram switches across four curve signatures', () => {
    render(<TfLossCurveDebuggerDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('6.200 to 0.003');
    fireEvent.click(screen.getByRole('button', { name: 'LR too high' }));
    expect(screen.getByRole('status')).toHaveTextContent('774.54');
    fireEvent.click(screen.getByRole('button', { name: 'Overfitting' }));
    expect(screen.getByRole('status')).toHaveTextContent('4.92');
  });

  it('TfDistributedMemoryDiagram compares DDP, ZeRO stages, and pipeline bubbles', () => {
    render(<TfDistributedMemoryDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('14.00 GB');
    fireEvent.click(screen.getByRole('button', { name: 'DDP' }));
    expect(screen.getByRole('status')).toHaveTextContent('112.0 GB');
    fireEvent.click(screen.getByRole('button', { name: 'Pipeline bubble' }));
    expect(screen.getByRole('status')).toHaveTextContent('42.9%');
  });

  it('TfContrastiveBatchMatrixDiagram switches batch training and temperature views', () => {
    render(<TfContrastiveBatchMatrixDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('0.988');
    fireEvent.click(screen.getByRole('button', { name: 'Untrained (step 0)' }));
    expect(screen.getByRole('status')).toHaveTextContent('15.02');
    fireEvent.click(screen.getByRole('button', { name: 'Warm tau (1.00)' }));
    expect(screen.getByRole('status')).toHaveTextContent('0.693');
  });

  it('TfDomainEmbedShiftDiagram toggles between general and fine-tuned weights', () => {
    render(<TfDomainEmbedShiftDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('100%');
    fireEvent.click(screen.getByRole('button', { name: 'General W0 (0%)' }));
    expect(screen.getByRole('status')).toHaveTextContent('0%');
  });

  it('TfBertFineTuneFreezeDiagram switches trainable parameter scopes', () => {
    render(<TfBertFineTuneFreezeDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('109,483,778');
    fireEvent.click(screen.getByRole('button', { name: 'Head only' }));
    expect(screen.getByRole('status')).toHaveTextContent('1,538');
  });

  it('TfPretrainingComputeDiagram toggles scaling laws and sequence packing', () => {
    render(<TfPretrainingComputeDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('7.2e23 FLOPs');
    fireEvent.click(screen.getByRole('button', { name: 'Packing vs padding' }));
    expect(screen.getByRole('status')).toHaveTextContent('92.8%');
  });
});
