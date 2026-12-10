import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('../../theme/vizTokens', async () => {
  const actual = await vi.importActual<typeof import('../../theme/vizTokens')>('../../theme/vizTokens');
  return { ...actual, useVizTokens: () => actual.LIGHT };
});

import AiopsTelemetrySplitDiagram from './AiopsTelemetrySplitDiagram';
import AiopsNormalizationLayersDiagram from './AiopsNormalizationLayersDiagram';
import AiopsAlertCorrelationFunnelDiagram from './AiopsAlertCorrelationFunnelDiagram';
import AiopsRcaDependencyWalkDiagram from './AiopsRcaDependencyWalkDiagram';
import AiopsRemediationRiskGateDiagram from './AiopsRemediationRiskGateDiagram';
import AiopsFeedbackCalibrationDiagram from './AiopsFeedbackCalibrationDiagram';
import CqrsEventReplayDiagram from './CqrsEventReplayDiagram';
import BffStranglerMigrationDiagram from './BffStranglerMigrationDiagram';

describe('AIOps and architecture diagrams', () => {
  it('AiopsTelemetrySplitDiagram toggles between 4,000 GB and 600 GB policies', () => {
    render(<AiopsTelemetrySplitDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('600 GB/day');
    fireEvent.click(screen.getByRole('button', { name: 'Collect everything (4,000 GB)' }));
    expect(screen.getByRole('status')).toHaveTextContent('4,000 GB/day');
  });

  it('AiopsNormalizationLayersDiagram switches through raw, normalized, enriched, and stale catalog', () => {
    render(<AiopsNormalizationLayersDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('config v7.3');
    fireEvent.click(screen.getByRole('button', { name: 'Stale catalog' }));
    expect(screen.getByRole('status')).toHaveTextContent('catalog ownership drifts');
  });

  it('AiopsAlertCorrelationFunnelDiagram contrasts balanced correlation with over-grouping', () => {
    render(<AiopsAlertCorrelationFunnelDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('1 checkout incident');
    fireEvent.click(screen.getByRole('button', { name: 'Over-grouped' }));
    expect(screen.getByRole('status')).toHaveTextContent('search disk-full');
  });

  it('AiopsRcaDependencyWalkDiagram switches from ranked causes to upstream trace walk', () => {
    render(<AiopsRcaDependencyWalkDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('87%');
    fireEvent.click(screen.getByRole('button', { name: '2. Trace back' }));
    expect(screen.getByRole('status')).toHaveTextContent('Payment failed earliest');
  });

  it('AiopsRemediationRiskGateDiagram shows approval gate and rate limit protection', () => {
    render(<AiopsRemediationRiskGateDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('human approval');
    fireEvent.click(screen.getByRole('button', { name: 'Rate limit hit' }));
    expect(screen.getByRole('status')).toHaveTextContent('3 actions/hour');
  });

  it('AiopsFeedbackCalibrationDiagram switches between frozen, validated, and regression-blocked states', () => {
    render(<AiopsFeedbackCalibrationDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('61% to 72% to 84%');
    fireEvent.click(screen.getByRole('button', { name: 'Regression blocked' }));
    expect(screen.getByRole('status')).toHaveTextContent('76% < 84%');
  });

  it('CqrsEventReplayDiagram switches between CQRS traffic split and snapshot replay', () => {
    render(<CqrsEventReplayDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('12,000 reads/s');
    fireEvent.click(screen.getByRole('button', { name: 'Snapshot replay cost' }));
    expect(screen.getByRole('status')).toHaveTextContent('40 tail events');
  });

  it('BffStranglerMigrationDiagram steps from BFF payload savings to 4/4 Strangler Fig cutover', () => {
    render(<BffStranglerMigrationDiagram />);
    expect(screen.getByRole('status')).toHaveTextContent('180 KB');
    fireEvent.click(screen.getByRole('button', { name: 'Strangler 4/4' }));
    expect(screen.getByRole('status')).toHaveTextContent('4 of 4 routes served by new services');
  });
});
