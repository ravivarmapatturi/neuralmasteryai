import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../../theme/ThemeProvider';
import { AzureDataRouterDiagram } from './AzureDataRouterDiagram';
import { AzureObservabilityTraceDiagram } from './AzureObservabilityTraceDiagram';
import { AzureFoundryAgentLoopDiagram } from './AzureFoundryAgentLoopDiagram';
import { AzureComputeHostingSpectrumDiagram } from './AzureComputeHostingSpectrumDiagram';
import { AzureStorageRedundancyDiagram } from './AzureStorageRedundancyDiagram';
import { AzureDatabasePartitionDiagram } from './AzureDatabasePartitionDiagram';
import { AzureVnetPrivateLinkDiagram } from './AzureVnetPrivateLinkDiagram';
import { AzurePipelineAndSecurityDiagram } from './AzurePipelineAndSecurityDiagram';

function wrap(ui: React.ReactElement) {
  return render(<ThemeProvider>{ui}</ThemeProvider>);
}

describe('Azure pen-style diagram components', () => {
  it('renders and switches views in AzureDataRouterDiagram', async () => {
    const user = userEvent.setup();
    wrap(<AzureDataRouterDiagram />);
    expect(screen.getByText(/Support assistant workload routed by data shape/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Cache hit vs\. model call/i }));
    expect(screen.getByText(/1800 ms/i)).toBeInTheDocument();
  });

  it('renders and switches views in AzureObservabilityTraceDiagram', async () => {
    const user = userEvent.setup();
    wrap(<AzureObservabilityTraceDiagram />);
    expect(screen.getByText(/2,420 ms total/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Foundry groundedness %/i }));
    expect(screen.getByText(/Alert threshold: 85%/i)).toBeInTheDocument();
  });

  it('steps through AzureFoundryAgentLoopDiagram and switches matrix', async () => {
    const user = userEvent.setup();
    wrap(<AzureFoundryAgentLoopDiagram />);
    expect(screen.getByText(/5\. Grounded, cited reply returned/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Prev' }));
    expect(screen.getByText(/4\. Tools execute and return JSON/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Foundry vs\. Copilot/i }));
    expect(screen.getByText(/Outlook, Word, Excel/i)).toBeInTheDocument();
  });

  it('renders AzureComputeHostingSpectrumDiagram, AzureStorageRedundancyDiagram, AzureDatabasePartitionDiagram, AzureVnetPrivateLinkDiagram, and AzurePipelineAndSecurityDiagram', () => {
    wrap(
      <>
        <AzureComputeHostingSpectrumDiagram />
        <AzureStorageRedundancyDiagram />
        <AzureDatabasePartitionDiagram />
        <AzureVnetPrivateLinkDiagram />
        <AzurePipelineAndSecurityDiagram />
      </>,
    );
    expect(screen.getByText(/Virtual Machine \(IaaS\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Where Azure places your synchronous/i)).toBeInTheDocument();
    expect(screen.getByText(/Direct single-partition read\/write/i)).toBeInTheDocument();
    expect(screen.getByText(/Private Endpoint pulls Orders SQL/i)).toBeInTheDocument();
    expect(screen.getByText(/Contoso nightly 02:00 UTC sales pipeline/i)).toBeInTheDocument();
  });
});
