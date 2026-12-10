import React from 'react';

export function ProposalSelector({
  proposals,
  activeProposalId,
  onBack,
  onDeleteProposal,
  previewMode = false,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onUpdateActiveProposal
}) {
  const activeProposal = proposals.find((p) => p.id === activeProposalId) || proposals[0];
  const isInvoice = activeProposal?.documentType === 'invoice';
  const isDiscovery = activeProposal?.documentType === 'discovery';
  const isNda = activeProposal?.documentType === 'nda';
  const isMsa = activeProposal?.documentType === 'msa';
  const isCommercialProposal = activeProposal?.documentType === 'commercial_proposal';
  const isSla = activeProposal?.documentType === 'sla';
  const isPo = activeProposal?.documentType === 'po';
  const isHandover = activeProposal?.documentType === 'handover';
  const isClosure = activeProposal?.documentType === 'closure';

  const filteredProposals = proposals.filter((p) => {
    if (isInvoice) return p.documentType === 'invoice';
    if (isDiscovery) return p.documentType === 'discovery';
    if (isNda) return p.documentType === 'nda';
    if (isMsa) return p.documentType === 'msa';
    if (isCommercialProposal) return p.documentType === 'commercial_proposal';
    if (isSla) return p.documentType === 'sla';
    if (isPo) return p.documentType === 'po';
    if (isHandover) return p.documentType === 'handover';
    if (isClosure) return p.documentType === 'closure';
    return (
      p.documentType !== 'invoice' &&
      p.documentType !== 'discovery' &&
      p.documentType !== 'nda' &&
      p.documentType !== 'msa' &&
      p.documentType !== 'commercial_proposal' &&
      p.documentType !== 'sla' &&
      p.documentType !== 'po' &&
      p.documentType !== 'handover' &&
      p.documentType !== 'closure'
    );
  });

  const docTypeLabel = isInvoice
    ? 'Standard Invoice'
    : isDiscovery
    ? 'Discovery & Scoping'
    : isNda
    ? 'Mutual NDA'
    : isMsa
    ? 'Master Services Agreement'
    : isCommercialProposal
    ? 'Commercial Proposal & SOW'
    : isSla
    ? 'Service Level Agreement (SLA)'
    : isPo
    ? 'Purchase Order (PO)'
    : isHandover
    ? 'Delivery & Handover Sign-off'
    : isClosure
    ? 'Project Closure & Hypercare'
    : 'Proposal';

  const isCustomProposal = !isInvoice && !isDiscovery && !isNda && !isMsa && !isCommercialProposal && !isSla && !isPo && !isHandover && !isClosure;
  const hasTableRows = isInvoice || isDiscovery || isSla || isPo || isHandover || isCommercialProposal || isCustomProposal;

  const handleAddTableRow = () => {
    if (!onUpdateActiveProposal) return;
    onUpdateActiveProposal((prev) => {
      if (prev.documentType === 'invoice') {
        const items = [...(prev.invoiceItems || [])];
        items.push({ id: `inv-${Date.now()}`, description: 'New Service / Deliverable', detail: '', qty: 1, rate: 0, discountPct: 0, taxPct: 18 });
        return { ...prev, invoiceItems: items };
      }
      if (prev.documentType === 'discovery') {
        const stages = [...(prev.pipelineStages || [])];
        stages.push({ id: `stage-${Date.now()}`, stage: `Stage ${stages.length + 1}: New Pipeline Stage`, objective: 'Define primary objective here', action: 'Automated CRM action' });
        return { ...prev, pipelineStages: stages };
      }
      if (prev.documentType === 'sla') {
        const list = [...(prev.incidentBenchmarks || [])];
        list.push({ id: `inc-${Date.now()}`, level: `P${list.length + 1} - Custom`, impact: 'Define impact scope', responseSla: '< 4 Hours', resolutionTarget: '< 24 Hours' });
        return { ...prev, incidentBenchmarks: list };
      }
      if (prev.documentType === 'po') {
        const list = [...(prev.orderScheduleItems || [])];
        list.push({ id: `po-item-${Date.now()}`, description: 'New Order Line Item', qtyUnit: '1 Unit', unitPrice: '₹0', totalAmount: '₹0' });
        return { ...prev, orderScheduleItems: list };
      }
      if (prev.documentType === 'handover') {
        const list = [...(prev.handoverChecklistItems || [])];
        list.push({ id: `ho-item-${Date.now()}`, component: 'New Module', deliveredFeature: 'Describe delivered feature', status: 'Verified & Active' });
        return { ...prev, handoverChecklistItems: list };
      }
      if (prev.documentType === 'commercial_proposal' || isCustomProposal) {
        const list = [...(prev.commercialScheduleItems || prev.commercialItems || [])];
        list.push({ id: `cs-${Date.now()}`, component: 'New Service Component', scope: 'Define scope & deliverables', investment: '₹0' });
        return { ...prev, commercialScheduleItems: list };
      }
      return prev;
    });
  };

  const handleDeleteLastRow = () => {
    if (!onUpdateActiveProposal) return;
    onUpdateActiveProposal((prev) => {
      if (prev.documentType === 'invoice' && (prev.invoiceItems || []).length > 0) {
        return { ...prev, invoiceItems: prev.invoiceItems.slice(0, -1) };
      }
      if (prev.documentType === 'discovery' && (prev.pipelineStages || []).length > 0) {
        return { ...prev, pipelineStages: prev.pipelineStages.slice(0, -1) };
      }
      if (prev.documentType === 'sla' && (prev.incidentBenchmarks || []).length > 0) {
        return { ...prev, incidentBenchmarks: prev.incidentBenchmarks.slice(0, -1) };
      }
      if (prev.documentType === 'po' && (prev.orderScheduleItems || []).length > 0) {
        return { ...prev, orderScheduleItems: prev.orderScheduleItems.slice(0, -1) };
      }
      if (prev.documentType === 'handover' && (prev.handoverChecklistItems || []).length > 0) {
        return { ...prev, handoverChecklistItems: prev.handoverChecklistItems.slice(0, -1) };
      }
      if ((prev.documentType === 'commercial_proposal' || isCustomProposal) && (prev.commercialScheduleItems || []).length > 0) {
        return { ...prev, commercialScheduleItems: prev.commercialScheduleItems.slice(0, -1) };
      }
      return prev;
    });
  };

  const handleAddTableColumn = () => {
    if (!onUpdateActiveProposal) return;
    const key = `custom_${Date.now()}`;
    onUpdateActiveProposal((prev) => {
      if (prev.documentType === 'invoice') {
        const baseCols = [
          { key: 'number', label: 'S. No.' },
          { key: 'description', label: 'Description' },
          { key: 'qty', label: 'Qty' },
          { key: 'rate', label: 'Rate' },
          { key: 'amount', label: 'Amount' }
        ];
        const cols = [...(prev.invoiceColumns || baseCols), { key, label: 'New Column' }];
        return { ...prev, invoiceColumns: cols };
      }
      const cols = [...(prev.customTableColumns || []), { key, label: 'New Column' }];
      return { ...prev, customTableColumns: cols };
    });
  };

  const handleDeleteLastColumn = () => {
    if (!onUpdateActiveProposal) return;
    onUpdateActiveProposal((prev) => {
      if (prev.documentType === 'invoice') {
        const baseKeys = new Set(['number', 'description', 'qty', 'rate', 'amount']);
        const cols = prev.invoiceColumns || [];
        const lastCustomIdx = [...cols].reverse().findIndex((c) => !baseKeys.has(c.key));
        if (lastCustomIdx === -1) return prev;
        const removeIdx = cols.length - 1 - lastCustomIdx;
        return { ...prev, invoiceColumns: cols.filter((_, idx) => idx !== removeIdx) };
      }
      const cols = prev.customTableColumns || [];
      if (cols.length === 0) return prev;
      return { ...prev, customTableColumns: cols.slice(0, -1) };
    });
  };

  const canDeleteColumn = isInvoice
    ? (activeProposal?.invoiceColumns || []).some((c) => !['number', 'description', 'qty', 'rate', 'amount'].includes(c.key))
    : (activeProposal?.customTableColumns || []).length > 0;

  return (
    <div className="proposal-selector-bar">
      <div className="selector-left">
        <span className="selector-doc-badge">{docTypeLabel}</span>
        <span className="selector-doc-title">
          {activeProposal?.proposalTitle || docTypeLabel}
          {activeProposal?.preparedFor ? ` · ${activeProposal.preparedFor}` : ''}
        </span>
      </div>

      {!previewMode && (
        <div className="global-doc-toolbar" role="toolbar" aria-label="Document editing toolbar">
          <button type="button" className="toolbar-pill-btn" onClick={onUndo} disabled={!canUndo} title="Undo">
            ↶ Undo
          </button>
          <button type="button" className="toolbar-pill-btn" onClick={onRedo} disabled={!canRedo} title="Redo">
            ↷ Redo
          </button>
          {hasTableRows && (
            <>
              <span className="toolbar-divider" aria-hidden="true" />
              <button type="button" className="toolbar-pill-btn" onClick={handleAddTableRow} title="Add table row">
                + Add Row
              </button>
              <button type="button" className="toolbar-pill-btn" onClick={handleDeleteLastRow} title="Delete last row">
                − Delete Row
              </button>
              <span className="toolbar-divider" aria-hidden="true" />
              <button type="button" className="toolbar-pill-btn" onClick={handleAddTableColumn} title="Add table column">
                + Add Column
              </button>
              <button type="button" className="toolbar-pill-btn" onClick={handleDeleteLastColumn} disabled={!canDeleteColumn} title="Delete last custom column">
                − Delete Column
              </button>
            </>
          )}
        </div>
      )}

      <div className="selector-actions">
        <button
          type="button"
          className="secondary sm selector-back-btn"
          onClick={onBack}
          title="Go back to workspace"
          aria-label="Go back to workspace"
        >
          ← Back
        </button>
        {filteredProposals.length > 1 && (
          <button type="button" className="danger sm" onClick={() => onDeleteProposal(activeProposal.id)}>
            Delete
          </button>
        )}
      </div>
    </div>
  );
}

export default ProposalSelector;