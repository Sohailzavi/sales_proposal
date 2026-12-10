import React, { useEffect, useState } from 'react';
import { calculateCommercialTotals, calculateInvoiceTotals, getInvoiceItemAmount, paginateProposal, formatPortalsText } from '../../services/exportService.js';
import { SAMPLE_LETTERHEAD_BASE64 } from '../../data/letterheadBase64.js';
import { DEFAULT_COMMERCIAL_SCOPES } from '../../data/defaults.js';
import { InlineRichText, InlineNumberCell } from '../common/InlineEditors.jsx';
const DEFAULT_INVOICE_COLUMNS = [
  { key: 'number', label: 'S. No.' },
  { key: 'description', label: 'Description' },
  { key: 'qty', label: 'Qty' },
  { key: 'rate', label: 'Rate' },
  { key: 'amount', label: 'Amount' }
];

function sanitizeProposalData(data) {
  if (typeof data === 'string') {
    return data
      .replace(/[iI][bB][uU][nN][iI][fF][yY]/g, 'ibunify');
  }
  if (Array.isArray(data)) {
    return data.map(sanitizeProposalData);
  }
  if (data && typeof data === 'object') {
    const res = {};
    for (const key of Object.keys(data)) {
      res[key] = sanitizeProposalData(data[key]);
    }
    return res;
  }
  return data;
}

// Helper to strip any raw HTML tags like <p> from single-line fields
function stripHtml(val = '') {
  return String(val).replace(/<[^>]*>/g, '').trim();
}

function EditableInvoiceLabel({ value, fallback, field, onUpdateField, className = '' }) {
  const text = value || fallback;
  return onUpdateField ? (
    <InlineRichText value={text} onChange={(next) => onUpdateField(field, stripHtml(next))} className={`invoice-editable-label ${className}`} singleLine={true} />
  ) : text;
}

function EditableText({ value, fallback = '', onChange, className = '', singleLine = false, placeholder, style, as: Tag = 'span' }) {
  const display = value !== undefined && value !== null && value !== '' ? value : fallback;
  if (onChange) {
    return (
      <InlineRichText
        value={display}
        onChange={(val) => onChange(singleLine ? stripHtml(val) : val)}
        className={className}
        singleLine={singleLine}
        placeholder={placeholder}
        style={style}
      />
    );
  }
  return <Tag className={className} style={style}>{stripHtml(display)}</Tag>;
}

function chunkArray(items = [], firstSize = 4, nextSize = 6) {
  if (!items || items.length <= firstSize) {
    return [{ startIndex: 0, items: items || [], isFirst: true, isLast: true }];
  }
  const pages = [{ startIndex: 0, items: items.slice(0, firstSize), isFirst: true, isLast: false }];
  let offset = firstSize;
  while (offset < items.length) {
    const chunk = items.slice(offset, offset + nextSize);
    const nextOffset = offset + chunk.length;
    pages.push({
      startIndex: offset,
      items: chunk,
      isFirst: false,
      isLast: nextOffset >= items.length
    });
    offset = nextOffset;
  }
  return pages;
}

function EditableCoverPage({
  proposal,
  onUpdateField,
  pageNumber = 1,
  totalPages = 2,
  paperClass = 'discovery-cover-paper',
  defaultTitle,
  defaultRef,
  dateField = 'date',
  showBadge = false,
  defaultBadge = '',
  showProposalMeta = false,
  showFooterBrand = true,
  preparedForHeading = 'PREPARED FOR'
}) {
  const dateVal = (dateField !== 'date' && proposal[dateField]) ? proposal[dateField] : (proposal.date || '');
  return (
    <div className="preview-page-card">
      <div className="preview-page-card-header">
        <span>Page {pageNumber} of {totalPages} · Cover Page</span>
      </div>
      <section className={paperClass}>
        <img
          src={SAMPLE_LETTERHEAD_BASE64}
          className="letterhead-bg-img"
          alt="Letterhead Background"
        />
        <div className="letterhead-content-wrap">
          <div className="cover-card-inner">
            <div className="discovery-cover-main">
              {showBadge && (
                <div className="discovery-badge-pill">
                  <EditableText
                    value={proposal.badge}
                    fallback={defaultBadge}
                    onChange={onUpdateField ? (val) => onUpdateField('badge', val) : undefined}
                    singleLine={true}
                  />
                </div>
              )}
              <EditableText
                as="h1"
                value={proposal.proposalTitle}
                fallback={defaultTitle}
                onChange={onUpdateField ? (val) => onUpdateField('proposalTitle', val) : undefined}
                className="discovery-main-title"
                singleLine={true}
              />
              <EditableText
                as="div"
                value={proposal.subtitle}
                fallback="ibunify CRM by iGLOBUS Corporate Consulting"
                onChange={onUpdateField ? (val) => onUpdateField('subtitle', val) : undefined}
                className="discovery-main-subtitle"
                singleLine={true}
              />
              <EditableText
                as="p"
                value={proposal.description || proposal.descriptionText}
                fallback="Official enterprise documentation for platform deployment, legal governance, and operational handover."
                onChange={onUpdateField ? (val) => onUpdateField('description', val) : undefined}
                className="discovery-main-description"
              />
            </div>

            <div className="discovery-cover-bottom-meta">
              <div className="discovery-meta-col">
                <div className="discovery-meta-heading">{preparedForHeading}</div>
                <EditableText
                  as="div"
                  value={proposal.preparedFor}
                  fallback="[Client Company Name]"
                  onChange={onUpdateField ? (val) => onUpdateField('preparedFor', val) : undefined}
                  className="discovery-meta-value-bold"
                  singleLine={true}
                />
                <EditableText
                  as="div"
                  value={proposal.clientAttention}
                  fallback="Attn: Project Sponsor / Sales Leadership"
                  onChange={onUpdateField ? (val) => onUpdateField('clientAttention', val) : undefined}
                  className="discovery-meta-sub"
                  singleLine={true}
                />
                {showProposalMeta && (
                  <div className="discovery-meta-sub">
                    Engagement:{' '}
                    <EditableText
                      value={proposal.engagement}
                      fallback="ibunify CRM & Automation Platform Deployment"
                      onChange={onUpdateField ? (val) => onUpdateField('engagement', val) : undefined}
                      singleLine={true}
                      style={{ display: 'inline-block' }}
                    />
                  </div>
                )}
                <div className="discovery-meta-sub">
                  {showProposalMeta ? 'Proposal Ref: ' : 'Document Ref: '}
                  <EditableText
                    value={proposal.proposalNumber}
                    fallback={defaultRef}
                    onChange={onUpdateField ? (val) => onUpdateField('proposalNumber', val) : undefined}
                    singleLine={true}
                    style={{ display: 'inline-block' }}
                  />
                </div>
                {showProposalMeta && proposal.documentType === 'commercial_proposal' ? (
                  <div className="discovery-meta-sub">
                    SOW Ref:{' '}
                    <EditableText
                      value={proposal.sowNumber}
                      fallback="IGC-ibunify-SOW-2026"
                      onChange={onUpdateField ? (val) => onUpdateField('sowNumber', val) : undefined}
                      singleLine={true}
                      style={{ display: 'inline-block' }}
                    />
                  </div>
                ) : (
                  <div className="discovery-meta-sub">
                    Date:{' '}
                    <EditableText
                      value={dateVal}
                      fallback={onUpdateField ? '' : '______________________'}
                      placeholder="[Enter Date]"
                      onChange={onUpdateField ? (val) => onUpdateField(dateField, val) : undefined}
                      singleLine={true}
                      style={{ display: 'inline-block' }}
                    />
                  </div>
                )}
              </div>

              <div className="discovery-meta-col">
                <div className="discovery-meta-heading">SERVICE PROVIDER</div>
                <EditableText
                  as="div"
                  value={proposal.company || proposal.preparedBy}
                  fallback="ibunify (iGLOBUS Corporate Consulting)"
                  onChange={onUpdateField ? (val) => onUpdateField('company', val) : undefined}
                  className="discovery-meta-value-bold"
                  singleLine={true}
                />
                <EditableText
                  as="div"
                  value={proposal.companyAddress}
                  fallback="Office: Madhapur, Opp. Raheja Mindspace, Hyderabad"
                  onChange={onUpdateField ? (val) => onUpdateField('companyAddress', val) : undefined}
                  className="discovery-meta-sub"
                  singleLine={true}
                />
                <div className="discovery-meta-sub">
                  <EditableText
                    value={proposal.portals || formatPortalsText(proposal.portals)}
                    fallback="Portals: www.ibunify.com | www.iglobuscc.com"
                    onChange={onUpdateField ? (val) => onUpdateField('portals', val) : undefined}
                    singleLine={true}
                  />
                </div>
                <EditableText
                  as="div"
                  value={proposal.contacts}
                  fallback="Product Owner: Pavan Chandra Duddilla"
                  onChange={onUpdateField ? (val) => onUpdateField('contacts', val) : undefined}
                  className="discovery-meta-sub"
                  singleLine={true}
                />
                <EditableText
                  as="div"
                  value={proposal.productLead}
                  fallback="Product Lead: Ramya | Sohail"
                  onChange={onUpdateField ? (val) => onUpdateField('productLead', val) : undefined}
                  className="discovery-meta-sub"
                  singleLine={true}
                />
              </div>
            </div>

            {showFooterBrand && (
              <div className="discovery-cover-footer-brand">
                <span>ibunify</span>
                <small>CRM BY IGLOBUS</small>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

function EditableSignoffGrid({
  proposal,
  onUpdateField,
  clientNameField = 'clientSignatoryName',
  clientTitleField = 'clientSignatoryTitle',
  clientDateField = 'clientSignDate',
  providerNameField = 'providerSignatoryName',
  providerTitleField = 'providerSignatoryTitle',
  providerDateField = 'providerSignDate',
  compact = false
}) {
  const clientName = proposal[clientNameField] || proposal.clientSignatoryName || '';
  const clientTitle = proposal[clientTitleField] || proposal.clientSignatoryTitle || '';
  const clientDate = proposal[clientDateField] || proposal.clientSignDate || proposal.date || '';
  const providerName = proposal[providerNameField] || proposal.leadSignatoryName || proposal.providerSignatoryName || 'Pavan Chandra Duddilla';
  const providerTitle = proposal[providerTitleField] || proposal.leadSignatoryTitle || proposal.providerSignatoryTitle || 'Director';
  const providerDate = proposal[providerDateField] || proposal.leadSignDate || proposal.providerSignDate || proposal.date || '';

  return (
    <div style={{ display: 'flex', gap: compact ? '10px' : '16px', width: '100%', boxSizing: 'border-box', marginTop: compact ? '4px' : '10px' }}>
      <div style={{ flex: 1, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: compact ? '7px 11px' : '12px 16px', boxSizing: 'border-box' }}>
        <div style={{ fontWeight: '700', color: '#0f2b6e', fontSize: '12px', marginBottom: '2px' }}>
          <EditableText
            value={proposal.clientSignatoryHeader || proposal.clientSignatory}
            fallback={`ACCEPTED FOR: [${proposal.preparedFor || 'CLIENT ENTERPRISE'}]`}
            onChange={onUpdateField ? (val) => onUpdateField('clientSignatoryHeader', val) : undefined}
            singleLine={true}
          />
        </div>
        <div style={{ fontSize: '10.5px', color: '#64748b', marginBottom: compact ? '2px' : '4px' }}>
          <EditableText
            value={proposal.clientSignatorySub}
            fallback="Authorized Signatory"
            onChange={onUpdateField ? (val) => onUpdateField('clientSignatorySub', val) : undefined}
            singleLine={true}
          />
        </div>
        <div style={{ height: compact ? '18px' : '38px' }}></div>
        <div style={{ borderBottom: '1px dashed #cbd5e1', marginBottom: compact ? '4px' : '8px' }}></div>
        <div className="sign-line" style={{ marginTop: '3px', fontSize: '11.5px', color: '#1e293b' }}>
          Name:{' '}
          <EditableText
            value={clientName}
            fallback={onUpdateField ? '' : '___________________________'}
            placeholder="___________________________"
            onChange={onUpdateField ? (val) => onUpdateField(clientNameField, val) : undefined}
            singleLine={true}
            style={{ display: 'inline-block' }}
          />
        </div>
        <div className="sign-line" style={{ marginTop: '3px', fontSize: '11.5px', color: '#1e293b' }}>
          Title:{' '}
          <EditableText
            value={clientTitle}
            fallback={onUpdateField ? '' : '____________________________'}
            placeholder="____________________________"
            onChange={onUpdateField ? (val) => onUpdateField(clientTitleField, val) : undefined}
            singleLine={true}
            style={{ display: 'inline-block' }}
          />
        </div>
        <div className="sign-date" style={{ marginTop: '3px', fontSize: '11px', color: '#1e293b' }}>
          Date:{' '}
          <EditableText
            value={clientDate}
            fallback={onUpdateField ? '' : '____________________________'}
            placeholder="____________________________"
            onChange={onUpdateField ? (val) => onUpdateField(clientDateField, val) : undefined}
            singleLine={true}
            style={{ display: 'inline-block' }}
          />
        </div>
      </div>

      <div style={{ flex: 1, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: compact ? '7px 11px' : '12px 16px', boxSizing: 'border-box' }}>
        <div style={{ fontWeight: '700', color: '#0f2b6e', fontSize: '12px', marginBottom: '2px' }}>
          <EditableText
            value={proposal.providerSignatoryHeader || proposal.leadSignatory}
            fallback="ACCEPTED FOR: ibunify (iGLOBUS)"
            onChange={onUpdateField ? (val) => onUpdateField('providerSignatoryHeader', val) : undefined}
            singleLine={true}
          />
        </div>
        <div style={{ fontSize: '10.5px', color: '#64748b', marginBottom: compact ? '2px' : '4px' }}>
          <EditableText
            value={proposal.providerSignatorySub}
            fallback="Authorized Signatory"
            onChange={onUpdateField ? (val) => onUpdateField('providerSignatorySub', val) : undefined}
            singleLine={true}
          />
        </div>
        <div style={{ height: compact ? '18px' : '38px' }}></div>
        <div style={{ borderBottom: '1px dashed #cbd5e1', marginBottom: compact ? '4px' : '8px' }}></div>
        <div className="sign-line" style={{ marginTop: '3px', fontSize: '11.5px', color: '#1e293b' }}>
          Name:{' '}
          <EditableText
            value={providerName}
            fallback="Pavan Chandra Duddilla"
            onChange={onUpdateField ? (val) => onUpdateField(providerNameField, val) : undefined}
            singleLine={true}
            style={{ display: 'inline-block' }}
          />
        </div>
        <div className="sign-line" style={{ marginTop: '3px', fontSize: '11.5px', color: '#1e293b' }}>
          Title:{' '}
          <EditableText
            value={providerTitle}
            fallback="Director"
            onChange={onUpdateField ? (val) => onUpdateField(providerTitleField, val) : undefined}
            singleLine={true}
            style={{ display: 'inline-block' }}
          />
        </div>
        <div className="sign-date" style={{ marginTop: '3px', fontSize: '11px', color: '#1e293b' }}>
          Date:{' '}
          <EditableText
            value={providerDate}
            fallback={onUpdateField ? '' : '____________________________'}
            placeholder="____________________________"
            onChange={onUpdateField ? (val) => onUpdateField(providerDateField, val) : undefined}
            singleLine={true}
            style={{ display: 'inline-block' }}
          />
        </div>
      </div>
    </div>
  );
}

export function ProposalPreview({ proposal: rawProposal, onUpdateField, onUpdateProposal, onSelectInvoiceCell, invoiceSelection }) {
  const proposal = sanitizeProposalData(rawProposal) || {};
  const currencySymbol = proposal.currency === 'USD' ? '$' : '₹';
  const isInvoice = proposal.documentType === 'invoice';
  const [invoicePageSizes, setInvoicePageSizes] = useState(null);
  const invoiceItemCount = proposal.invoiceItems?.length || 0;
  const focusInvoiceCell = (event, row, column) => {
    onSelectInvoiceCell?.({ row, column });
    const editor = event.currentTarget.querySelector('.ProseMirror, input, textarea, .inline-number-display');
    if (!editor) return;
    if (editor.classList.contains('inline-number-display')) editor.click();
    else editor.focus();
  };

  useEffect(() => {
    if (!isInvoice || proposal.invoiceStyle !== 'standard') return;
    const frame = requestAnimationFrame(() => {
    const pageElements = [...document.querySelectorAll('.invoice-pages-container .standard-invoice-paper')];
    if (!pageElements.length) return;
    const currentSizes = invoicePageSizes && invoicePageSizes.reduce((sum, size) => sum + size, 0) === invoiceItemCount
      ? invoicePageSizes : [invoiceItemCount];
    if (!invoicePageSizes || currentSizes !== invoicePageSizes) {
      setInvoicePageSizes(currentSizes);
      return;
    }
    const overflowIndex = pageElements.findIndex((page) => {
      const body = page.querySelector('.letterhead-content-wrap');
      const content = page.querySelector('.std-inv-items-section');
      if (!body || !content) return false;
      const safeBottom = page.getBoundingClientRect().bottom - 160;
      return content.getBoundingClientRect().bottom > safeBottom + 1 || body.scrollHeight > body.clientHeight + 1;
    });
    if (overflowIndex < 0) return;
    const next = [...currentSizes];
    if (next[overflowIndex] > 0) {
      next[overflowIndex] -= 1;
      next[overflowIndex + 1] = (next[overflowIndex + 1] || 0) + 1;
      setInvoicePageSizes(next);
    } else if (overflowIndex === next.length - 1 && next.length < invoiceItemCount + 2) {
      // A full first page can leave totals and payment details on a page alone.
      next.push(0);
      setInvoicePageSizes(next);
    }
    });
    return () => cancelAnimationFrame(frame);
  }, [isInvoice, proposal.invoiceStyle, invoicePageSizes, invoiceItemCount, proposal.invoiceItems, proposal.notes, proposal.clientAddress, proposal.companyAddress, proposal.invoiceColumns]);

  const updateItem = (itemIndex, field, value) => {
    if (!onUpdateProposal) return;
    onUpdateProposal((prev) => {
      const currentItems = [...(prev.invoiceItems || [])];
      if (!currentItems[itemIndex]) return prev;
      const updatedItem = { ...currentItems[itemIndex], [field]: value };
      if (field === 'qty' || field === 'rate' || field === 'unitPrice') {
        updatedItem.amountOverride = null;
      }
      currentItems[itemIndex] = updatedItem;
      return { ...prev, invoiceItems: currentItems };
    });
  };

  const addItem = () => {
    if (!onUpdateProposal) return;
    onUpdateProposal((prev) => {
      const currentItems = [...(prev.invoiceItems || [])];
      currentItems.push({
        id: `item-${Date.now()}`,
        description: 'New Service / Deliverable',
        detail: '',
        qty: 1,
        rate: 0
      });
      return { ...prev, invoiceItems: currentItems };
    });
  };

  const deleteItem = (itemIndex) => {
    if (!onUpdateProposal) return;
    onUpdateProposal((prev) => {
      const currentItems = (prev.invoiceItems || []).filter((_, idx) => idx !== itemIndex);
      return { ...prev, invoiceItems: currentItems };
    });
  };

  if (isInvoice) {
    const style = proposal.invoiceStyle === 'standard' ? 'standard' : 'compact';
    const items = proposal.invoiceItems || [];
    const cgstPct = typeof proposal.cgstPct === 'number' ? proposal.cgstPct : 9;
    const sgstPct = typeof proposal.sgstPct === 'number' ? proposal.sgstPct : 9;
    const { netSubtotal, totalDiscount, cgstAmount, sgstAmount, totalDue } = calculateInvoiceTotals(items, cgstPct, sgstPct);

    if (style === 'standard') {
      const subtotal = netSubtotal;
      const curr = proposal.currency === 'USD' ? 'INR' : (proposal.currency || 'INR');
      const formatMoney = (amount) => {
        try {
          return new Intl.NumberFormat(curr === 'INR' ? 'en-IN' : 'en-US', {
            style: 'currency',
            currency: curr,
            maximumFractionDigits: 2
          }).format(amount);
        } catch {
          return `₹${Number(amount).toLocaleString()}`;
        }
      };

      const cgst = cgstAmount;
      const sgst = sgstAmount;
      const total = totalDue;

      const companyAddressLines = (proposal.companyAddress || proposal.companyMeta || 'Techno Enclave Madhapur, Hyderabad, Telangana 500081').split('\n');
      const clientAddressLines = (proposal.clientAddress || '22 Harbour Line Road\nBandra East, Mumbai 400051\nIndia').split('\n');
      const columns = proposal.invoiceColumns || DEFAULT_INVOICE_COLUMNS;
      const updateColumnLabel = (key, label) => onUpdateProposal?.((prev) => ({
        ...prev,
        invoiceColumns: (prev.invoiceColumns || DEFAULT_INVOICE_COLUMNS).map((column) => column.key === key ? { ...column, label } : column)
      }));

      const sizes = invoicePageSizes?.reduce((sum, size) => sum + size, 0) === items.length ? invoicePageSizes : [items.length];
      let offset = 0;
      const invoicePages = sizes.map((size, index) => {
        const page = { pageNum: index + 1, items: items.slice(offset, offset + size), hasTotals: index === sizes.length - 1, startIndex: offset };
        offset += size;
        return page;
      });

      return (
        <div className="proposal-pages-container invoice-pages-container">
          {invoicePages.map((page, pageIndex) => {
            const isFirst = page.pageNum === 1;
            const isLast = page.hasTotals;
            const startIndex = page.startIndex ?? 0;

            return (
              <section key={page.pageNum} className="invoice-paper standard-invoice-paper">
                <img
                  src={SAMPLE_LETTERHEAD_BASE64}
                  className="letterhead-bg-img"
                  alt="Letterhead Background"
                />
                <span className="inv-page-counter">Page {page.pageNum} of {invoicePages.length}</span>

                <div className="letterhead-content-wrap">
                  {isFirst ? (
                    <>
                      <header className="std-inv-header">
                        <div>
                          {onUpdateField ? (
                            <InlineRichText
                              value={proposal.proposalTitle || 'Invoice'}
                              onChange={(val) => onUpdateField('proposalTitle', val)}
                              className="std-inv-title"
                              singleLine={true}
                              placeholder="Invoice Title..."
                            />
                          ) : (
                            <h1 className="std-inv-title">{proposal.proposalTitle || 'Invoice'}</h1>
                          )}
                          <dl className="std-inv-meta-grid">
                            <dt><EditableInvoiceLabel value={proposal.invoiceNumberLabel} fallback="Invoice no." field="invoiceNumberLabel" onUpdateField={onUpdateField} /></dt>
                            <dd>
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.proposalNumber || 'INV-2026-0148'}
                                  onChange={(val) => onUpdateField('proposalNumber', val)}
                                  singleLine={true}
                                />
                              ) : (
                                proposal.proposalNumber || 'INV-2026-0148'
                              )}
                            </dd>
                            <dt><EditableInvoiceLabel value={proposal.issuedLabel} fallback="Issued" field="issuedLabel" onUpdateField={onUpdateField} /></dt>
                            <dd>
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.date || 'Sep 10, 2026'}
                                  onChange={(val) => onUpdateField('date', val)}
                                  singleLine={true}
                                />
                              ) : (
                                proposal.date || 'Sep 10, 2026'
                              )}
                            </dd>
                            <dt><EditableInvoiceLabel value={proposal.dueLabel} fallback="Due" field="dueLabel" onUpdateField={onUpdateField} /></dt>
                            <dd>
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.validUntil || 'Oct 10, 2026'}
                                  onChange={(val) => onUpdateField('validUntil', val)}
                                  singleLine={true}
                                />
                              ) : (
                                proposal.validUntil || 'Oct 10, 2026'
                              )}
                            </dd>
                            <dt><EditableInvoiceLabel value={proposal.termsLabel} fallback="Terms" field="termsLabel" onUpdateField={onUpdateField} /></dt>
                            <dd>
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.paymentTerms || 'Net 30'}
                                  onChange={(val) => onUpdateField('paymentTerms', val)}
                                  singleLine={true}
                                />
                              ) : (
                                proposal.paymentTerms || 'Net 30'
                              )}
                            </dd>
                          </dl>
                        </div>

                        <div className="std-inv-company-block">
                          {proposal.companyLogoUrl ? (
                            <img
                              src={proposal.companyLogoUrl}
                              alt={`${proposal.company} logo`}
                              className="std-inv-logo"
                            />
                          ) : (
                            <div className="std-inv-brand-mark">
                              {proposal.companyBadge || 'iG'}
                            </div>
                          )}
                          {onUpdateField ? (
                            <InlineRichText
                              value={proposal.company || 'iGlobus Corporate Consulting'}
                              onChange={(val) => onUpdateField('company', val)}
                              className="std-inv-company-name"
                              singleLine={true}
                            />
                          ) : (
                            <p className="std-inv-company-name">{proposal.company || 'iGlobus Corporate Consulting'}</p>
                          )}
                          <address className="std-inv-address">
                            {onUpdateField ? (
                              <InlineRichText
                                value={proposal.companyAddress || proposal.companyMeta || 'Techno Enclave Madhapur, Hyderabad, Telangana 500081'}
                                onChange={(val) => onUpdateField('companyAddress', val)}
                              />
                            ) : (
                              companyAddressLines.map((line, i) => (
                                <p key={i}>{line}</p>
                              ))
                            )}
                            {proposal.companyPhone && <p>Phone: {proposal.companyPhone}</p>}
                          </address>
                        </div>
                      </header>

                      <section className="std-inv-billto-section" aria-labelledby="std-bill-to">
                        <h2 id="std-bill-to" className="std-inv-section-label"><EditableInvoiceLabel value={proposal.billToLabel} fallback="Bill to" field="billToLabel" onUpdateField={onUpdateField} /></h2>
                        {onUpdateField ? (
                          <InlineRichText
                            value={proposal.preparedFor || 'Northwind Retail Pvt. Ltd.'}
                            onChange={(val) => onUpdateField('preparedFor', val)}
                            className="std-inv-client-name"
                            singleLine={true}
                          />
                        ) : (
                          <p className="std-inv-client-name">{proposal.preparedFor || 'Northwind Retail Pvt. Ltd.'}</p>
                        )}
                        <address className="std-inv-client-address">
                          {onUpdateField ? (
                            <InlineRichText
                              value={proposal.clientAddress || '22 Harbour Line Road\nBandra East, Mumbai 400051\nIndia'}
                              onChange={(val) => onUpdateField('clientAddress', val)}
                            />
                          ) : (
                            clientAddressLines.map((line, i) => <p key={i}>{line}</p>)
                          )}
                        </address>
                      </section>
                    </>
                  ) : (
                    <div style={{ marginBottom: '24px', borderBottom: '1px solid #e4e7ec', paddingBottom: '12px' }}>
                      <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: '#101828' }}>
                        {stripHtml(proposal.proposalTitle || 'Invoice')} (Continued)
                      </h2>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        Invoice No: {stripHtml(proposal.proposalNumber || 'INV-2026-0148')}
                      </span>
                    </div>
                  )}

                  <section className="std-inv-items-section" style={{ flex: 1 }}>
                    <table className="std-inv-table">
                      <thead>
                        <tr>
                          {columns.map((column) => <th key={column.key} style={{ textAlign: ['number', 'description'].includes(column.key) ? 'left' : 'right' }} onClick={(event) => { onSelectInvoiceCell?.({ row: null, column: column.key }); event.currentTarget.querySelector('input')?.focus(); }}>
                            {onUpdateProposal ? <input className="invoice-column-heading" aria-label={`${column.label} column heading`} value={column.label} onChange={(event) => updateColumnLabel(column.key, event.target.value)} /> : column.label}
                          </th>)}
                        </tr>
                      </thead>
                      <tbody>
                        {page.items.map((item, localIdx) => {
                          const globalIdx = startIndex + localIdx;
                          const qty = Number(item.qty) || 0;
                          const rate = Number(item.rate ?? item.unitPrice) || 0;
                          const amount = getInvoiceItemAmount(item);
                          return (
                            <tr key={item.id || globalIdx} className="interactive-inv-row">
                              {columns.map((column) => <td
                                key={column.key}
                                className={`${column.key === 'number' ? 'std-inv-sno' : ''} ${invoiceSelection?.row === globalIdx && invoiceSelection?.column === column.key ? 'invoice-selected-cell' : ''}`}
                                style={{ textAlign: ['number', 'description'].includes(column.key) ? 'left' : 'right' }}
                                onClick={(event) => focusInvoiceCell(event, globalIdx, column.key)}
                              >
                                {column.key === 'number' ? globalIdx + 1 :
                                  column.key === 'description' ? <>
                                    {onUpdateProposal ? <>
                                      <InlineRichText value={item.description} onChange={(val) => updateItem(globalIdx, 'description', val)} className="std-inv-item-desc" singleLine={true} />
                                      <InlineRichText value={item.detail || ''} onChange={(val) => updateItem(globalIdx, 'detail', val)} className="std-inv-item-detail" />
                                    </> : <><p className="std-inv-item-desc">{stripHtml(item.description)}</p>{item.detail && <p className="std-inv-item-detail">{stripHtml(item.detail)}</p>}</>}
                                  </> : column.key === 'qty' ? (onUpdateProposal ? <InlineNumberCell value={qty} onChange={(val) => updateItem(globalIdx, 'qty', val)} min={0} /> : qty) :
                                  column.key === 'rate' ? (onUpdateProposal ? <InlineNumberCell value={rate} prefix={currencySymbol} onChange={(val) => updateItem(globalIdx, 'rate', val)} min={0} /> : formatMoney(rate)) :
                                  column.key === 'amount' ? (onUpdateProposal ? <input className="invoice-custom-cell invoice-amount-cell" aria-label={`Amount row ${globalIdx + 1}`} type="number" min="0" step="0.01" value={item.amountOverride ?? amount} onChange={(event) => updateItem(globalIdx, 'amountOverride', event.target.value === '' ? null : Number(event.target.value))} /> : formatMoney(amount)) :
                                  onUpdateProposal ? <input className="invoice-custom-cell" aria-label={`${column.label} row ${globalIdx + 1}`} value={item[column.key] || ''} onChange={(event) => updateItem(globalIdx, column.key, event.target.value)} /> : item[column.key] || ''}
                              </td>)}
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>

                    {isLast && onUpdateProposal && (
                      <div style={{ marginTop: '8px', marginBottom: '12px' }}>
                        <button
                          type="button"
                          onClick={addItem}
                          className="std-inv-add-row-btn"
                          style={{
                            padding: '4px 10px',
                            fontSize: '12px',
                            fontWeight: 600,
                            color: '#0284c7',
                            background: '#f0f9ff',
                            border: '1px dashed #0284c7',
                            borderRadius: '4px',
                            cursor: 'pointer'
                          }}
                        >
                          + Add Line Item
                        </button>
                      </div>
                    )}

                    {isLast && (
                      <>
                        <div className="std-inv-totals-wrap">
                          <dl className="std-inv-totals-list">
                            <div className="std-inv-totals-row">
                              <dt><EditableInvoiceLabel value={proposal.subtotalLabel} fallback="Subtotal" field="subtotalLabel" onUpdateField={onUpdateField} /></dt>
                              <dd>{formatMoney(subtotal)}</dd>
                            </div>
                            <div className="std-inv-totals-row">
                              <dt><EditableInvoiceLabel value={proposal.cgstLabel} fallback={`CGST (${cgstPct}%)`} field="cgstLabel" onUpdateField={onUpdateField} /></dt>
                              <dd>{formatMoney(cgst)}</dd>
                            </div>
                            <div className="std-inv-totals-row">
                              <dt><EditableInvoiceLabel value={proposal.sgstLabel} fallback={`SGST (${sgstPct}%)`} field="sgstLabel" onUpdateField={onUpdateField} /></dt>
                              <dd>{formatMoney(sgst)}</dd>
                            </div>
                            <div className="std-inv-totals-row std-inv-total-due">
                              <dt><EditableInvoiceLabel value={proposal.totalDueLabel} fallback="Total due" field="totalDueLabel" onUpdateField={onUpdateField} /></dt>
                              <dd>{formatMoney(total)}</dd>
                            </div>
                          </dl>
                        </div>

                        <footer className="std-inv-footer">
                          <h2 className="std-inv-section-label"><EditableInvoiceLabel value={proposal.paymentDetailsLabel} fallback="Payment details" field="paymentDetailsLabel" onUpdateField={onUpdateField} /></h2>
                          {onUpdateField ? <InlineRichText value={proposal.notes || '<p>Payment by bank transfer. Please reference the invoice number with your payment.</p>'} onChange={(value) => onUpdateField('notes', value)} className="std-inv-notes rich-invoice-notes" /> : <div className="std-inv-notes rich-invoice-notes" dangerouslySetInnerHTML={{ __html: proposal.notes || '<p>Payment by bank transfer. Please reference the invoice number with your payment.</p>' }} />}
                        </footer>
                      </>
                    )}
                  </section>
                </div>
              </section>
            );
          })}
        </div>
      );
    }

    // Compact Invoice View
    return (
      <div className="proposal-pages-container invoice-pages-container">
        <section className="invoice-paper compact-invoice-paper">
          <img
            src={SAMPLE_LETTERHEAD_BASE64}
            className="letterhead-bg-img"
            alt="Letterhead Background"
          />
          <div className="letterhead-content-wrap">
            <div className="compact-top">
              <div>
                <div className="compact-company-name">{proposal.company}</div>
                <div className="compact-company-meta">{proposal.companyMeta}</div>

              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="compact-doc-title">{proposal.proposalTitle || 'INVOICE'}</div>
                <div className="compact-doc-meta">
                  No. {proposal.proposalNumber} &nbsp;|&nbsp; Issued {proposal.date} &nbsp;|&nbsp; Due {proposal.validUntil}
                </div>
                <span className="compact-status-tag">{proposal.invoiceStatus || 'PENDING'}</span>
              </div>
            </div>

            <div className="compact-parties">
              <div>
                <div className="compact-lbl">Bill to</div>
                <div className="compact-name">{proposal.preparedFor}</div>
                {proposal.clientAddress}
              </div>
              <div>
                <div className="compact-lbl">Terms</div>
                {proposal.paymentTerms || 'Net 15 days'} &nbsp;|&nbsp; Place of supply: {proposal.placeOfSupply || 'Telangana'}
              </div>
            </div>

            <table className="compact-items-table">
              <thead>
                <tr>
                  <th style={{ width: '40%' }}>Description</th>
                  <th style={{ textAlign: 'right' }}>Qty</th>
                  <th style={{ textAlign: 'right' }}>Rate</th>
                  <th style={{ textAlign: 'right' }}>Disc.</th>
                  <th style={{ textAlign: 'right' }}>Tax</th>
                  <th style={{ textAlign: 'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const qty = Number(item.qty) || 0;
                  const rate = Number(item.rate) || 0;
                  const lineGross = getInvoiceItemAmount(item);
                  let lineDisc = 0;
                  if (item.discountAmount) lineDisc = Number(item.discountAmount) || 0;
                  else if (item.discountPct) lineDisc = (lineGross * (Number(item.discountPct) || 0)) / 100;
                  const lineNet = lineGross - lineDisc;
                  const taxRate = item.taxPct || ((Number(proposal.cgstPct) || 0) + (Number(proposal.sgstPct) || 0));
                  const lineTotal = lineNet + (lineNet * taxRate) / 100;

                  return (
                    <tr key={item.id}>
                      <td>{item.description} ({item.hsnSac || ''})</td>
                      <td style={{ textAlign: 'right' }}>{qty} {item.unit || ''}</td>
                      <td style={{ textAlign: 'right' }}>{rate.toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        {item.discountPct ? `${item.discountPct}%` : item.discountAmount ? `${item.discountAmount}` : '—'}
                      </td>
                      <td style={{ textAlign: 'right' }}>{taxRate}%</td>
                      <td style={{ textAlign: 'right' }}>{lineTotal.toLocaleString()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="compact-totals-wrap">
              <div className="compact-totals">
                <div className="compact-row"><span>Subtotal</span><span>{(netSubtotal + totalDiscount).toLocaleString()}</span></div>
                <div className="compact-row"><span>Discount</span><span>−{totalDiscount.toLocaleString()}</span></div>
                <div className="compact-row"><span>CGST {proposal.cgstPct || 9}%</span><span>{cgstAmount.toLocaleString()}</span></div>
                <div className="compact-row"><span>SGST {proposal.sgstPct || 9}%</span><span>{sgstAmount.toLocaleString()}</span></div>
                <div className="compact-row compact-grand"><span>Total Due</span><span>{currencySymbol}{totalDue.toLocaleString()}</span></div>
              </div>
            </div>

            <div className="compact-lower">
              <div>
                <div className="compact-lbl">Notes</div>
                {proposal.notes}
              </div>
              <div>
                <div className="compact-lbl">Payment</div>
                <div className="compact-bank-grid">
                  <div><span className="compact-k">Bank</span>{proposal.bankName}</div>
                  <div><span className="compact-k">A/C</span>{proposal.accountNo}</div>
                  <div><span className="compact-k">IFSC</span>{proposal.ifscCode}</div>
                  <div><span className="compact-k">UPI</span>{proposal.upiId}</div>
                </div>
              </div>
            </div>

            <div className="compact-footer">Computer-generated invoice · {proposal.company}</div>
          </div>
        </section>
      </div>
    );
  }

  const isDiscovery = proposal.documentType === 'discovery';

  const updatePipelineStage = (stageIdx, field, val) => {
    if (!onUpdateProposal) return;
    onUpdateProposal((prev) => {
      const currentStages = [...(prev.pipelineStages || [])];
      if (!currentStages[stageIdx]) return prev;
      currentStages[stageIdx] = { ...currentStages[stageIdx], [field]: val };
      return { ...prev, pipelineStages: currentStages };
    });
  };

  const addPipelineStage = () => {
    if (!onUpdateProposal) return;
    onUpdateProposal((prev) => {
      const currentStages = [...(prev.pipelineStages || [])];
      currentStages.push({
        id: `st-${Date.now()}`,
        stage: `Stage ${currentStages.length + 1}: New Pipeline Stage`,
        objective: 'Define primary objective here',
        action: 'Automated CRM action'
      });
      return { ...prev, pipelineStages: currentStages };
    });
  };

  const deletePipelineStage = (stageIdx) => {
    if (!onUpdateProposal) return;
    onUpdateProposal((prev) => {
      const currentStages = (prev.pipelineStages || []).filter((_, idx) => idx !== stageIdx);
      return { ...prev, pipelineStages: currentStages };
    });
  };

  const updateDiscoverySection = (secIdx, field, val) => {
    if (!onUpdateProposal) return;
    onUpdateProposal((prev) => {
      const sections = [...(prev.sections || defaultDiscoverySections)];
      if (!sections[secIdx]) return prev;
      sections[secIdx] = { ...sections[secIdx], [field]: val };
      return { ...prev, sections };
    });
  };

  if (isDiscovery) {
    const rawPipelineStages = proposal.pipelineStages || [];
    const pipelineStages = rawPipelineStages.filter(st => st && (st.stage?.trim() || st.objective?.trim() || st.action?.trim()));
    const useStructuredTable = proposal.useStructuredTable !== false;

    const defaultDiscoverySections = [
      {
        id: 'sec-1',
        title: '1. BUSINESS OBJECTIVES & OPERATIONAL SCOPE',
        content:
          'This Discovery Document establishes the functional and technical requirements for deploying the ibunify platform. It maps existing lead channels, sales team structures, and automation triggers.'
      },
      {
        id: 'sec-2',
        title: '2. LEAD INGESTION & CHANNEL ARCHITECTURE',
        content:
          '• Digital Channels: Meta Ads (Facebook/Instagram), Google Search & Display Ads, Website Landing Page forms.\n• Portals: Automated webhook ingestion from 99acres, MagicBricks, Housing.com, and CommonFloor.\n• Inbound & Offline: Dedicated Cloud Telephony virtual numbers, QR code campaign scans, and property walk-in entries.'
      },
      {
        id: 'sec-3',
        title: '3. SALES HIERARCHY & PIPELINE STAGES',
        content: 'Configured pipeline stage mapping and automated CRM actions upon lead state transitions.'
      },
      {
        id: 'sec-4',
        title: '4. SIGN-OFF FOR SCOPING BASELINE',
        content: 'The undersigned agree that the requirements detailed above represent the baseline for project deployment.',
        isSignoff: true
      }
    ];

    const rawSections = proposal.sections !== undefined ? proposal.sections : defaultDiscoverySections;
    const activeSections = rawSections.filter(s => s && (s.title?.trim() || s.content?.trim()));

    // Separate pre-pipeline sections, the pipeline section, and sign-off section
    const prePipelineSections = activeSections.filter(s => {
      const isPipeline = s.title?.toUpperCase().includes('PIPELINE') || s.title?.includes('3.');
      const isSignoff = s.isSignoff || s.title?.toUpperCase().includes('SIGN-OFF') || s.title?.includes('4.');
      return !isPipeline && !isSignoff;
    });

    const pipelineSection = activeSections.find(s => s.title?.toUpperCase().includes('PIPELINE') || s.title?.includes('3.'));
    const signoffSection = activeSections.find(s => s.isSignoff || s.title?.toUpperCase().includes('SIGN-OFF') || s.title?.includes('4.'));

    // Dynamic pagination calculation for Discovery Document
    // Page 1 is always the Cover Page
    // Page 2 has Sections 1 & 2 + first chunk of pipeline stages (max 3 stages if sign-off is on the same page, or max 4 stages if paginated)
    const STAGES_PER_PAGE_P2 = 3; // Leaves ample room for Sec 1, Sec 2, and either Sign-off or clean transition
    const STAGES_PER_PAGE_SUBSEQUENT = 6; // Subsequent continuation pages have the full page height available

    const stagePages = [];
    if (pipelineStages.length <= STAGES_PER_PAGE_P2) {
      stagePages.push({
        startIndex: 0,
        stages: pipelineStages,
        isFirstContentPage: true,
        hasSignoff: true
      });
    } else {
      // First content page gets stages 0 to STAGES_PER_PAGE_P2
      stagePages.push({
        startIndex: 0,
        stages: pipelineStages.slice(0, STAGES_PER_PAGE_P2),
        isFirstContentPage: true,
        hasSignoff: false
      });

      let remaining = pipelineStages.slice(STAGES_PER_PAGE_P2);
      let currStart = STAGES_PER_PAGE_P2;
      while (remaining.length > 0) {
        // If remaining stages fit with sign-off (max 4)
        if (remaining.length <= 4) {
          stagePages.push({
            startIndex: currStart,
            stages: remaining,
            isFirstContentPage: false,
            hasSignoff: true
          });
          remaining = [];
        } else {
          const sliceCount = STAGES_PER_PAGE_SUBSEQUENT;
          const chunk = remaining.slice(0, sliceCount);
          remaining = remaining.slice(sliceCount);
          stagePages.push({
            startIndex: currStart,
            stages: chunk,
            isFirstContentPage: false,
            hasSignoff: remaining.length === 0
          });
          currStart += sliceCount;
        }
      }
    }

    const totalDiscoveryPages = 1 + stagePages.length;

    return (
      <div className="proposal-pages-container discovery-pages-container">
        {/* Page 1: Official Cover Page */}
        <div className="preview-page-card">
          <div className="preview-page-card-header">
            <span>Page 1 of {totalDiscoveryPages} · Cover Page</span>
          </div>
          <section className="discovery-cover-paper">
            <img
              src={SAMPLE_LETTERHEAD_BASE64}
              className="letterhead-bg-img"
              alt="Letterhead Background"
            />
            <div className="letterhead-content-wrap">
              <div className="cover-card-inner">

                {/* Title & Overview */}
                <div className="discovery-cover-main">
                  {onUpdateField ? (
                    <InlineRichText
                      value={proposal.proposalTitle || 'Discovery — Requirement Gathering & Scoping'}
                      onChange={(val) => onUpdateField('proposalTitle', val)}
                      className="discovery-main-title"
                      singleLine={true}
                    />
                  ) : (
                    <h1 className="discovery-main-title">
                      {proposal.proposalTitle || 'Discovery — Requirement Gathering & Scoping'}
                    </h1>
                  )}
                  {onUpdateField ? (
                    <InlineRichText
                      value={proposal.subtitle || 'ibunify CRM by iGLOBUS Corporate Consulting'}
                      onChange={(val) => onUpdateField('subtitle', val)}
                      className="discovery-main-subtitle"
                      singleLine={true}
                    />
                  ) : (
                    <div className="discovery-main-subtitle">
                      {proposal.subtitle || 'ibunify CRM by iGLOBUS Corporate Consulting'}
                    </div>
                  )}
                  {onUpdateField ? (
                    <InlineRichText
                      value={proposal.description || proposal.descriptionText || 'Official enterprise documentation for platform deployment, legal governance, and operational handover.'}
                      onChange={(val) => onUpdateField('description', val)}
                      className="discovery-main-description"
                    />
                  ) : (
                    <p className="discovery-main-description">
                      {proposal.description || proposal.descriptionText || 'Official enterprise documentation for platform deployment, legal governance, and operational handover.'}
                    </p>
                  )}
                </div>

                {/* Bottom Two-Column Metadata Box */}
                <div className="discovery-cover-bottom-meta">
                  <div className="discovery-meta-col">
                    <div className="discovery-meta-heading">
                      {onUpdateField ? (
                        <InlineRichText
                          value={proposal.preparedForLabel || 'PREPARED FOR'}
                          onChange={(val) => onUpdateField('preparedForLabel', val)}
                          singleLine={true}
                        />
                      ) : (
                        proposal.preparedForLabel || 'PREPARED FOR'
                      )}
                    </div>
                    {onUpdateField ? (
                      <InlineRichText
                        value={proposal.preparedFor || '[Client Company Name]'}
                        onChange={(val) => onUpdateField('preparedFor', val)}
                        className="discovery-meta-value-bold"
                        singleLine={true}
                      />
                    ) : (
                      <div className="discovery-meta-value-bold">{proposal.preparedFor || '[Client Company Name]'}</div>
                    )}
                    {onUpdateField ? (
                      <InlineRichText
                        value={proposal.clientAttention || 'Attn: Project Sponsor / Sales Leadership'}
                        onChange={(val) => onUpdateField('clientAttention', val)}
                        className="discovery-meta-sub"
                        singleLine={true}
                      />
                    ) : (
                      <div className="discovery-meta-sub">{proposal.clientAttention || 'Attn: Project Sponsor / Sales Leadership'}</div>
                    )}
                    <div className="discovery-meta-sub">
                      {onUpdateField ? (
                        <InlineRichText
                          value={proposal.docRefLabel ? `${proposal.docRefLabel}: ${proposal.proposalNumber || 'IGC-ibunify-01-2026'}` : `Document Ref: ${proposal.proposalNumber || 'IGC-ibunify-01-2026'}`}
                          onChange={(val) => {
                            const clean = stripHtml(val);
                            if (clean.includes(':')) {
                              const parts = clean.split(':');
                              onUpdateField('docRefLabel', parts[0].trim());
                              onUpdateField('proposalNumber', parts.slice(1).join(':').trim());
                            } else {
                              onUpdateField('proposalNumber', clean);
                            }
                          }}
                          singleLine={true}
                        />
                      ) : (
                        `${proposal.docRefLabel || 'Document Ref'}: ${proposal.proposalNumber || 'IGC-ibunify-01-2026'}`
                      )}
                    </div>
                    <div className="discovery-meta-sub">
                      {onUpdateField ? (
                        <InlineRichText
                          value={proposal.dateLabel ? `${proposal.dateLabel}: ${proposal.date || ''}` : `Date: ${proposal.date || ''}`}
                          onChange={(val) => {
                            const clean = stripHtml(val);
                            if (clean.includes(':')) {
                              const parts = clean.split(':');
                              onUpdateField('dateLabel', parts[0].trim());
                              onUpdateField('date', parts.slice(1).join(':').trim());
                            } else {
                              onUpdateField('date', clean);
                            }
                          }}
                          singleLine={true}
                          placeholder="Date: [Enter Date]"
                        />
                      ) : (
                        `${proposal.dateLabel || 'Date'}: ${proposal.date ? proposal.date : '______________________'}`
                      )}
                    </div>
                  </div>

                  <div className="discovery-meta-col">
                    <div className="discovery-meta-heading">
                      {onUpdateField ? (
                        <InlineRichText
                          value={proposal.serviceProviderLabel || 'SERVICE PROVIDER'}
                          onChange={(val) => onUpdateField('serviceProviderLabel', val)}
                          singleLine={true}
                        />
                      ) : (
                        proposal.serviceProviderLabel || 'SERVICE PROVIDER'
                      )}
                    </div>
                    {onUpdateField ? (
                      <InlineRichText
                        value={proposal.company || 'ibunify (iGLOBUS Corporate Consulting)'}
                        onChange={(val) => onUpdateField('company', val)}
                        className="discovery-meta-value-bold"
                        singleLine={true}
                      />
                    ) : (
                      <div className="discovery-meta-value-bold">{proposal.company || 'ibunify (iGLOBUS Corporate Consulting)'}</div>
                    )}
                    {onUpdateField ? (
                      <InlineRichText
                        value={proposal.companyAddress || 'Office: Madhapur, Opp. Raheja Mindspace, Hyderabad'}
                        onChange={(val) => onUpdateField('companyAddress', val)}
                        className="discovery-meta-sub"
                        singleLine={true}
                      />
                    ) : (
                      <div className="discovery-meta-sub">{proposal.companyAddress || 'Office: Madhapur, Opp. Raheja Mindspace, Hyderabad'}</div>
                    )}
                    <div className="discovery-meta-sub">
                      {onUpdateField ? (
                        <InlineRichText
                          value={proposal.portals || 'Portals: www.ibunify.com | www.iglobuscc.com'}
                          onChange={(val) => onUpdateField('portals', val)}
                          singleLine={true}
                        />
                      ) : (
                        formatPortalsText(proposal.portals)
                      )}
                    </div>
                    {onUpdateField ? (
                      <InlineRichText
                        value={proposal.contacts || 'Product Owner: Pavan Chandra Duddilla'}
                        onChange={(val) => onUpdateField('contacts', val)}
                        className="discovery-meta-sub"
                        singleLine={true}
                      />
                    ) : (
                      <div className="discovery-meta-sub">{proposal.contacts || 'Product Owner: Pavan Chandra Duddilla'}</div>
                    )}
                    {onUpdateField ? (
                      <InlineRichText
                        value={proposal.productLead || 'Product Lead: Ramya | Sohail'}
                        onChange={(val) => onUpdateField('productLead', val)}
                        className="discovery-meta-sub"
                        singleLine={true}
                      />
                    ) : (
                      <div className="discovery-meta-sub">{proposal.productLead || 'Product Lead: Ramya | Sohail'}</div>
                    )}
                  </div>
                </div>

                <div className="discovery-cover-footer-brand">
                  <span>ibunify</span>
                  <small>CRM BY IGLOBUS</small>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Content Pages (Paged dynamically to never collide or spill) */}
        {stagePages.map((pageChunk, pageIdx) => {
          const currentPageNum = 2 + pageIdx;

          return (
            <div key={`discovery-page-${currentPageNum}`} className="preview-page-card">
              <div className="preview-page-card-header">
                <span>
                  Page {currentPageNum} of {totalDiscoveryPages} · {pageChunk.isFirstContentPage ? 'Requirement Gathering & Scoping' : 'Requirement Gathering & Scoping (Continued)'}
                </span>
              </div>
              <section className="discovery-content-paper">
                <img
                  src={SAMPLE_LETTERHEAD_BASE64}
                  className="letterhead-bg-img"
                  alt="Letterhead Background"
                />
                <div className="letterhead-content-wrap">
                  <div className="discovery-p2-body">

                    {/* Continued Header on subsequent content pages */}
                    {!pageChunk.isFirstContentPage && (
                      <div className="discovery-section-block" style={{ marginBottom: '14px', borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: '#0f2b6e' }}>
                            {stripHtml(proposal.proposalTitle || 'Requirement Gathering & Scoping')} (Continued)
                          </h3>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            Doc Ref: {stripHtml(proposal.proposalNumber || 'IGC-ibunify-01-2026')}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Render Initial Sections (1 & 2) only on the first content page */}
                    {pageChunk.isFirstContentPage && prePipelineSections.map((sec, sIdx) => (
                      <div key={sec.id || sIdx} className="discovery-section-block">
                        {onUpdateProposal ? (
                          <InlineRichText
                            value={sec.title || ''}
                            onChange={(val) => updateDiscoverySection(sIdx, 'title', val)}
                            className="discovery-section-title"
                            singleLine={true}
                          />
                        ) : (
                          sec.title && <h2 className="discovery-section-title">{sec.title}</h2>
                        )}

                        <div className="discovery-section-text discovery-bullet-list">
                          {onUpdateProposal ? (
                            <InlineRichText
                              value={sec.content || ''}
                              onChange={(val) => updateDiscoverySection(sIdx, 'content', val)}
                            />
                          ) : (
                            sec.content && sec.content.split('\n').filter(l => l.trim() !== '').map((line, lIdx) => (
                              <div key={lIdx} className="discovery-bullet-item">{line}</div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}

                    {/* Render Pipeline Stages Table */}
                    {useStructuredTable && (
                      <div className="discovery-section-block">
                        {pageChunk.isFirstContentPage ? (
                          onUpdateProposal ? (
                            <InlineRichText
                              value={pipelineSection?.title || '3. SALES HIERARCHY & PIPELINE STAGES'}
                              onChange={(val) => {
                                const idx = rawSections.findIndex(s => s.title?.toUpperCase().includes('PIPELINE') || s.title?.includes('3.'));
                                if (idx !== -1) updateDiscoverySection(idx, 'title', val);
                              }}
                              className="discovery-section-title"
                              singleLine={true}
                            />
                          ) : (
                            <h2 className="discovery-section-title">
                              {pipelineSection?.title || '3. SALES HIERARCHY & PIPELINE STAGES'}
                            </h2>
                          )
                        ) : (
                          <div style={{ fontSize: '11.5px', fontWeight: '700', color: '#1e3a8a', marginBottom: '6px' }}>
                            Pipeline Stages (Continued)
                          </div>
                        )}

                        <div className="discovery-pipeline-table-wrap">
                          <table className="discovery-pipeline-table" style={{ tableLayout: (proposal.customTableColumns || []).length > 0 ? 'auto' : 'fixed' }}>
                            <thead>
                              <tr>
                                <th style={(proposal.customTableColumns || []).length > 0 ? undefined : { width: '28%' }}>
                                  {onUpdateField ? (
                                    <InlineRichText
                                      value={proposal.pipelineStageColHeader || 'PIPELINE STAGE'}
                                      onChange={(val) => onUpdateField('pipelineStageColHeader', val)}
                                      singleLine={true}
                                    />
                                  ) : (
                                    proposal.pipelineStageColHeader || 'PIPELINE STAGE'
                                  )}
                                </th>
                                <th style={(proposal.customTableColumns || []).length > 0 ? undefined : { width: '32%' }}>
                                  {onUpdateField ? (
                                    <InlineRichText
                                      value={proposal.pipelineObjectiveColHeader || 'PRIMARY OBJECTIVE'}
                                      onChange={(val) => onUpdateField('pipelineObjectiveColHeader', val)}
                                      singleLine={true}
                                    />
                                  ) : (
                                    proposal.pipelineObjectiveColHeader || 'PRIMARY OBJECTIVE'
                                  )}
                                </th>
                                <th style={(proposal.customTableColumns || []).length > 0 ? undefined : { width: '40%' }}>
                                  {onUpdateField ? (
                                    <InlineRichText
                                      value={proposal.pipelineActionColHeader || 'AUTOMATED SYSTEM ACTION'}
                                      onChange={(val) => onUpdateField('pipelineActionColHeader', val)}
                                      singleLine={true}
                                    />
                                  ) : (
                                    proposal.pipelineActionColHeader || 'AUTOMATED SYSTEM ACTION'
                                  )}
                                </th>
                                {(proposal.customTableColumns || []).map((col, cIdx) => (
                                  <th key={col.key}>
                                    <EditableText
                                      value={col.label}
                                      onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => ({
                                        ...prev,
                                        customTableColumns: (prev.customTableColumns || []).map((c, i) => i === cIdx ? { ...c, label: stripHtml(val) } : c)
                                      })) : undefined}
                                      singleLine={true}
                                    />
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {pageChunk.stages.map((st, sLocalIdx) => {
                                const globalIdx = pageChunk.startIndex + sLocalIdx;
                                return (
                                  <tr key={st.id || globalIdx} className="interactive-inv-row">
                                    <td className="stage-name-cell">
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        {onUpdateProposal && (
                                          <button
                                            type="button"
                                            onClick={() => deletePipelineStage(globalIdx)}
                                            title="Delete stage"
                                            style={{
                                              border: 'none',
                                              background: 'transparent',
                                              color: '#ef4444',
                                              cursor: 'pointer',
                                              fontSize: '11px',
                                              padding: 0
                                            }}
                                          >
                                            ✕
                                          </button>
                                        )}
                                        {onUpdateProposal ? (
                                          <InlineRichText
                                            value={st.stage}
                                            onChange={(val) => updatePipelineStage(globalIdx, 'stage', val)}
                                            singleLine={true}
                                          />
                                        ) : (
                                          <strong>{st.stage}</strong>
                                        )}
                                      </div>
                                    </td>
                                    <td>
                                      {onUpdateProposal ? (
                                        <InlineRichText
                                          value={st.objective}
                                          onChange={(val) => updatePipelineStage(globalIdx, 'objective', val)}
                                        />
                                      ) : (
                                        st.objective
                                      )}
                                    </td>
                                    <td>
                                      {onUpdateProposal ? (
                                        <InlineRichText
                                          value={st.action}
                                          onChange={(val) => updatePipelineStage(globalIdx, 'action', val)}
                                        />
                                      ) : (
                                        st.action
                                      )}
                                    </td>
                                    {(proposal.customTableColumns || []).map((col) => (
                                      <td key={col.key}>
                                        <EditableText
                                          value={st[col.key] || ''}
                                          placeholder="Enter value"
                                          onChange={onUpdateProposal ? (val) => updatePipelineStage(globalIdx, col.key, val) : undefined}
                                          singleLine={true}
                                        />
                                      </td>
                                    ))}
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>

                          {/* Only show + Add Pipeline Stage on the page containing the last chunk */}
                          {onUpdateProposal && pageIdx === stagePages.length - 1 && (
                            <div style={{ marginTop: '8px', marginBottom: '8px' }}>
                              <button
                                type="button"
                                onClick={addPipelineStage}
                                style={{
                                  padding: '4px 10px',
                                  fontSize: '11.5px',
                                  fontWeight: 600,
                                  color: '#0284c7',
                                  background: '#f0f9ff',
                                  border: '1px dashed #0284c7',
                                  borderRadius: '4px',
                                  cursor: 'pointer'
                                }}
                              >
                                + Add Pipeline Stage
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Sign-Off Block (Rendered cleanly on the final pageChunk) */}
                    {pageChunk.hasSignoff && (
                      <div className="discovery-section-block" style={{ marginTop: 'auto', paddingTop: '10px' }}>
                        {onUpdateProposal ? (
                          <InlineRichText
                            value={signoffSection?.title || '4. SIGN-OFF FOR SCOPING BASELINE'}
                            onChange={(val) => {
                              const idx = rawSections.findIndex(s => s.isSignoff || s.title?.toUpperCase().includes('SIGN-OFF') || s.title?.includes('4.'));
                              if (idx !== -1) updateDiscoverySection(idx, 'title', val);
                            }}
                            className="discovery-section-title"
                            singleLine={true}
                          />
                        ) : (
                          <h2 className="discovery-section-title">
                            {signoffSection?.title || '4. SIGN-OFF FOR SCOPING BASELINE'}
                          </h2>
                        )}

                        {onUpdateProposal ? (
                          <InlineRichText
                            value={signoffSection?.content || 'The undersigned agree that the requirements detailed above represent the baseline for project deployment.'}
                            onChange={(val) => {
                              const idx = rawSections.findIndex(s => s.isSignoff || s.title?.toUpperCase().includes('SIGN-OFF') || s.title?.includes('4.'));
                              if (idx !== -1) updateDiscoverySection(idx, 'content', val);
                            }}
                            className="discovery-signoff-desc"
                          />
                        ) : (
                          <p className="discovery-signoff-desc">
                            {signoffSection?.content || 'The undersigned agree that the requirements detailed above represent the baseline for project deployment.'}
                          </p>
                        )}

                        <div style={{ display: 'flex', gap: '16px', width: '100%', boxSizing: 'border-box', marginTop: '8px' }}>
                          <div style={{ flex: 1, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px 14px', boxSizing: 'border-box' }}>
                            <div style={{ fontWeight: '700', color: '#0f2b6e', fontSize: '11.5px', marginBottom: '2px' }}>
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.clientSignatoryHeader || proposal.clientSignatory || `ACCEPTED FOR: [${proposal.preparedFor || 'CLIENT ENTERPRISE'}]`}
                                  onChange={(val) => onUpdateField('clientSignatoryHeader', val)}
                                  singleLine={true}
                                />
                              ) : (
                                proposal.clientSignatoryHeader || proposal.clientSignatory || `ACCEPTED FOR: [${proposal.preparedFor || 'CLIENT ENTERPRISE'}]`
                              )}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b', marginBottom: '4px' }}>
                              {proposal.clientSignatorySub || 'Authorized Signatory'}
                            </div>
                            <div style={{ height: '36px' }}></div>
                            <div style={{ borderBottom: '1px dashed #cbd5e1', marginBottom: '6px' }}></div>
                            <div className="sign-line" style={{ marginTop: '3px', fontSize: '11px', color: '#1e293b' }}>
                              Name:{' '}
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.clientSignatoryName || ''}
                                  onChange={(val) => onUpdateField('clientSignatoryName', val)}
                                  singleLine={true}
                                  style={{ display: 'inline-block' }}
                                  placeholder="___________________________"
                                />
                              ) : (
                                proposal.clientSignatoryName || '___________________________'
                              )}
                            </div>
                            <div className="sign-line" style={{ marginTop: '3px', fontSize: '11px', color: '#1e293b' }}>
                              Title:{' '}
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.clientSignatoryTitle || ''}
                                  onChange={(val) => onUpdateField('clientSignatoryTitle', val)}
                                  singleLine={true}
                                  style={{ display: 'inline-block' }}
                                  placeholder="____________________________"
                                />
                              ) : (
                                proposal.clientSignatoryTitle || '____________________________'
                              )}
                            </div>
                            <div className="sign-date" style={{ marginTop: '3px', fontSize: '10.5px', color: '#1e293b' }}>
                              Date:{' '}
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.clientSignDate || proposal.date || ''}
                                  onChange={(val) => onUpdateField('clientSignDate', val)}
                                  singleLine={true}
                                  style={{ display: 'inline-block' }}
                                  placeholder="____________________________"
                                />
                              ) : (
                                proposal.clientSignDate ? proposal.clientSignDate : (proposal.date ? proposal.date : '____________________________')
                              )}
                            </div>
                          </div>

                          <div style={{ flex: 1, background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '8px', padding: '10px 14px', boxSizing: 'border-box' }}>
                            <div style={{ fontWeight: '700', color: '#0f2b6e', fontSize: '11.5px', marginBottom: '2px' }}>
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.providerSignatoryHeader || proposal.leadSignatory || 'ACCEPTED FOR: ibunify (iGLOBUS)'}
                                  onChange={(val) => onUpdateField('providerSignatoryHeader', val)}
                                  singleLine={true}
                                />
                              ) : (
                                proposal.providerSignatoryHeader || proposal.leadSignatory || 'ACCEPTED FOR: ibunify (iGLOBUS)'
                              )}
                            </div>
                            <div style={{ fontSize: '10px', color: '#64748b', marginBottom: '4px' }}>
                              {proposal.providerSignatorySub || 'Authorized Signatory'}
                            </div>
                            <div style={{ height: '36px' }}></div>
                            <div style={{ borderBottom: '1px dashed #cbd5e1', marginBottom: '6px' }}></div>
                            <div className="sign-line" style={{ marginTop: '3px', fontSize: '11px', color: '#1e293b' }}>
                              Name:{' '}
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.leadSignatoryName || proposal.providerSignatoryName || 'Pavan Chandra Duddilla'}
                                  onChange={(val) => onUpdateField('leadSignatoryName', val)}
                                  singleLine={true}
                                  style={{ display: 'inline-block' }}
                                />
                              ) : (
                                proposal.leadSignatoryName || proposal.providerSignatoryName || 'Pavan Chandra Duddilla'
                              )}
                            </div>
                            <div className="sign-line" style={{ marginTop: '3px', fontSize: '11px', color: '#1e293b' }}>
                              Title:{' '}
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.leadSignatoryTitle || proposal.providerSignatoryTitle || 'Director'}
                                  onChange={(val) => onUpdateField('leadSignatoryTitle', val)}
                                  singleLine={true}
                                  style={{ display: 'inline-block' }}
                                />
                              ) : (
                                proposal.leadSignatoryTitle || proposal.providerSignatoryTitle || 'Director'
                              )}
                            </div>
                            <div className="sign-date" style={{ marginTop: '3px', fontSize: '10.5px', color: '#1e293b' }}>
                              Date:{' '}
                              {onUpdateField ? (
                                <InlineRichText
                                  value={proposal.leadSignDate || proposal.providerSignDate || proposal.date || ''}
                                  onChange={(val) => onUpdateField('leadSignDate', val)}
                                  singleLine={true}
                                  style={{ display: 'inline-block' }}
                                  placeholder="____________________________"
                                />
                              ) : (
                                proposal.leadSignDate ? proposal.leadSignDate : (proposal.providerSignDate ? proposal.providerSignDate : (proposal.date ? proposal.date : '____________________________'))
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                  </div>
                </div>
              </section>
            </div>
          );
        })}
      </div>
    );
  }

  const isNda = proposal.documentType === 'nda';

  if (isNda) {
    const defaultNdaSections = [
      {
        id: 'sec-nda-1',
        title: '1. PURPOSE OF ENGAGEMENT',
        content: `This Mutual Non-Disclosure Agreement ("Agreement") is entered into as of ${proposal.effectiveDate || proposal.date ? (proposal.effectiveDate || proposal.date) : '______________________'} by and between iGLOBUS Corporate Consulting Private Limited ("ibunify") and ${proposal.preparedFor || '[Client Company Name]'} ("Client") to protect proprietary technical, commercial, and customer information.`
      },
      {
        id: 'sec-nda-2',
        title: '2. DEFINITION OF CONFIDENTIAL INFORMATION',
        content:
          '"Confidential Information" includes all technical data, customer leads, pricing matrices, source codes, AI prompts, marketing strategies, telephony records, and business workflows disclosed by either party.'
      },
      {
        id: 'sec-nda-3',
        title: '3. OBLIGATIONS OF CONFIDENTIALITY',
        content:
          '• Both parties agree to hold all Confidential Information in strict trust and confidence using the same degree of care as for their own proprietary data (at minimum reasonable care).\n• Confidential Information shall not be disclosed to any third party without prior written authorization.\n• Full compliance with Indian Digital Personal Data Protection (DPDPA) Act 2023 regulations regarding Data Principal rights.'
      },
      {
        id: 'sec-nda-4',
        title: '4. TERM & EXECUTION',
        content:
          'This Agreement remains in effect for a period of Three (3) Years from the Effective Date.',
        isExecution: true
      }
    ];

    const rawSections = proposal.sections !== undefined ? proposal.sections : defaultNdaSections;
    const activeSections = rawSections.filter(s => s && (s.title?.trim() || s.content?.trim()));
    const sectionPages = chunkArray(activeSections, 5, 5);
    const totalNdaPages = 1 + sectionPages.length;

    const updateNdaSection = (secIdx, field, val) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const base = [...(prev.sections !== undefined ? prev.sections : defaultNdaSections)];
        if (!base[secIdx]) return prev;
        base[secIdx] = { ...base[secIdx], [field]: val };
        return { ...prev, sections: base };
      });
    };

    return (
      <div className="proposal-pages-container nda-pages-container">
        <EditableCoverPage
          proposal={proposal}
          onUpdateField={onUpdateField}
          pageNumber={1}
          totalPages={totalNdaPages}
          paperClass="discovery-cover-paper nda-cover-paper"
          defaultTitle="Mutual Non-Disclosure Agreement (NDA)"
          defaultRef="IGC-ibunify-02-2026"
          dateField="effectiveDate"
        />

        {sectionPages.map((pageChunk, pIdx) => {
          const pageNum = 2 + pIdx;
          return (
            <div key={`nda-page-${pageNum}`} className="preview-page-card">
              <div className="preview-page-card-header">
                <span>Page {pageNum} of {totalNdaPages} · {pageChunk.isFirst ? 'Terms & Execution' : 'Terms & Execution (Continued)'}</span>
              </div>
              <section className="discovery-content-paper nda-content-paper">
                <img
                  src={SAMPLE_LETTERHEAD_BASE64}
                  className="letterhead-bg-img"
                  alt="Letterhead Background"
                />
                <div className="letterhead-content-wrap">
                  <div className="discovery-p2-body">
                    {!pageChunk.isFirst && (
                      <div className="discovery-section-block" style={{ marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: '#0f2b6e' }}>
                            {stripHtml(proposal.proposalTitle || 'Mutual Non-Disclosure Agreement')} (Continued)
                          </h3>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            Doc Ref: {stripHtml(proposal.proposalNumber || 'IGC-ibunify-02-2026')}
                          </span>
                        </div>
                      </div>
                    )}
                    {pageChunk.items.map((sec, localIdx) => {
                      const globalIdx = pageChunk.startIndex + localIdx;
                      const isExecutionSec = sec.isExecution || sec.title?.toUpperCase().includes('EXECUTION') || sec.title?.includes('4.');

                      return (
                        <div key={sec.id || globalIdx} className="discovery-section-block">
                          <EditableText
                            as="h2"
                            value={sec.title}
                            onChange={onUpdateProposal ? (val) => updateNdaSection(globalIdx, 'title', val) : undefined}
                            className="discovery-section-title"
                            singleLine={true}
                          />
                          {isExecutionSec ? (
                            <>
                              {onUpdateProposal ? (
                                <InlineRichText
                                  value={sec.content || ''}
                                  onChange={(val) => updateNdaSection(globalIdx, 'content', val)}
                                  className="discovery-signoff-desc"
                                />
                              ) : (
                                sec.content && <p className="discovery-signoff-desc">{sec.content}</p>
                              )}
                              <EditableSignoffGrid
                                proposal={proposal}
                                onUpdateField={onUpdateField}
                                providerNameField="leadSignatoryName"
                                providerTitleField="leadSignatoryTitle"
                                providerDateField="leadSignDate"
                              />
                            </>
                          ) : (
                            <div className="discovery-section-text discovery-bullet-list">
                              {onUpdateProposal ? (
                                <InlineRichText
                                  value={sec.content || ''}
                                  onChange={(val) => updateNdaSection(globalIdx, 'content', val)}
                                />
                              ) : (
                                sec.content && sec.content.split('\n').filter(l => l.trim() !== '').map((line, lIdx) => (
                                  <div key={lIdx} className="discovery-bullet-item">{line}</div>
                                ))
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>
          );
        })}
      </div>
    );
  }

  const isMsa = proposal.documentType === 'msa';

  if (isMsa) {
    const defaultMsaSections = [
      {
        id: 'sec-msa-1',
        title: '1. FRAMEWORK AGREEMENT & TERM',
        content: `This Master Services Agreement ("MSA") is entered into as of ${proposal.effectiveDate || proposal.date ? (proposal.effectiveDate || proposal.date) : '______________________'} by and between iGLOBUS Corporate Consulting Private Limited ("ibunify") and ${proposal.preparedFor || '[Client Company Name]'} ("Client"). This MSA governs all Statements of Work (SOW) executed between the parties for a term of 12 months with automatic annual renewal.`
      },
      {
        id: 'sec-msa-2',
        title: '2. SCOPE OF PLATFORM SERVICES',
        content:
          'ibunify agrees to provide SaaS licensing, AI Calling agents, Cloud Telephony, WhatsApp Business API integrations, and ongoing technical support as set forth in applicable SOWs.'
      },
      {
        id: 'sec-msa-3',
        title: '3. INTELLECTUAL PROPERTY RIGHTS',
        content:
          '• Client Ownership: Client exclusively owns all customer records, prospect leads, call recordings, and corporate data stored within the platform.\n• Service Provider Ownership: ibunify exclusively owns the software platform, source code, AI voice models, API connectors, and system enhancements.'
      },
      {
        id: 'sec-msa-4',
        title: '4. PAYMENT TERMS & INVOICING',
        content:
          'All invoices are payable within 30 calendar days (NET 30). Late payments shall incur interest at 1.5% per month or the maximum rate permitted by law.'
      },
      {
        id: 'sec-msa-5',
        title: '5. GOVERNING LAW & DISPUTE RESOLUTION',
        content:
          'This Agreement shall be governed by the laws of India with exclusive jurisdiction in Hyderabad, Telangana.',
        isExecution: true
      }
    ];

    const rawSections = proposal.sections !== undefined ? proposal.sections : defaultMsaSections;
    const activeSections = rawSections.filter(s => s && (s.title?.trim() || s.content?.trim()));
    const sectionPages = chunkArray(activeSections, 5, 5);
    const totalMsaPages = 1 + sectionPages.length;

    const updateMsaSection = (secIdx, field, val) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const base = [...(prev.sections !== undefined ? prev.sections : defaultMsaSections)];
        if (!base[secIdx]) return prev;
        base[secIdx] = { ...base[secIdx], [field]: val };
        return { ...prev, sections: base };
      });
    };

    return (
      <div className="proposal-pages-container msa-pages-container">
        <EditableCoverPage
          proposal={proposal}
          onUpdateField={onUpdateField}
          pageNumber={1}
          totalPages={totalMsaPages}
          paperClass="discovery-cover-paper msa-cover-paper"
          defaultTitle="Master Services Agreement (MSA)"
          defaultRef="IGC-ibunify-04-2026"
          dateField="executionDate"
        />

        {sectionPages.map((pageChunk, pIdx) => {
          const pageNum = 2 + pIdx;
          return (
            <div key={`msa-page-${pageNum}`} className="preview-page-card">
              <div className="preview-page-card-header">
                <span>Page {pageNum} of {totalMsaPages} · {pageChunk.isFirst ? 'Framework & Execution' : 'Framework & Execution (Continued)'}</span>
              </div>
              <section className="discovery-content-paper msa-content-paper">
                <img
                  src={SAMPLE_LETTERHEAD_BASE64}
                  className="letterhead-bg-img"
                  alt="Letterhead Background"
                />
                <div className="letterhead-content-wrap">
                  <div className="discovery-p2-body">
                    {!pageChunk.isFirst && (
                      <div className="discovery-section-block" style={{ marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: '#0f2b6e' }}>
                            {stripHtml(proposal.proposalTitle || 'Master Services Agreement (MSA)')} (Continued)
                          </h3>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            Doc Ref: {stripHtml(proposal.proposalNumber || 'IGC-ibunify-04-2026')}
                          </span>
                        </div>
                      </div>
                    )}
                    {pageChunk.items.map((sec, localIdx) => {
                      const globalIdx = pageChunk.startIndex + localIdx;
                      const isExecutionSec = sec.isExecution || sec.title?.toUpperCase().includes('GOVERNING LAW') || sec.title?.includes('5.');

                      return (
                        <div key={sec.id || globalIdx} className="discovery-section-block">
                          <EditableText
                            as="h2"
                            value={sec.title}
                            onChange={onUpdateProposal ? (val) => updateMsaSection(globalIdx, 'title', val) : undefined}
                            className="discovery-section-title"
                            singleLine={true}
                          />
                          <div className="discovery-section-text discovery-bullet-list">
                            {onUpdateProposal ? (
                              <InlineRichText
                                value={sec.content || ''}
                                onChange={(val) => updateMsaSection(globalIdx, 'content', val)}
                              />
                            ) : (
                              sec.content && sec.content.split('\n').filter(l => l.trim() !== '').map((line, lIdx) => (
                                <div key={lIdx} className="discovery-bullet-item">{line}</div>
                              ))
                            )}
                          </div>
                          {isExecutionSec && (
                            <EditableSignoffGrid
                              proposal={proposal}
                              onUpdateField={onUpdateField}
                              providerNameField="leadSignatoryName"
                              providerTitleField="leadSignatoryTitle"
                              providerDateField="leadSignDate"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            </div>
          );
        })}
      </div>
    );
  }

  const isSla = proposal.documentType === 'sla';

  if (isSla) {
    const defaultIncidentBenchmarks = [
      {
        id: 'inc-1',
        level: 'P1 - Critical',
        impact: 'Total platform outage, lead ingestion halted, telephony down',
        responseSla: '< 30 Minutes',
        resolutionTarget: '< 4 Hours'
      },
      {
        id: 'inc-2',
        level: 'P2 - High',
        impact: 'Core feature degraded (e.g., WhatsApp dispatch lag), workaround available',
        responseSla: '< 2 Hours',
        resolutionTarget: '< 8 Hours'
      },
      {
        id: 'inc-3',
        level: 'P3 - Medium',
        impact: 'Minor UI defect, non-critical report generation delay',
        responseSla: '< 4 Hours',
        resolutionTarget: '< 24 Hours'
      },
      {
        id: 'inc-4',
        level: 'P4 - Low',
        impact: 'General query, configuration assistance, user permission update',
        responseSla: '< 8 Hours',
        resolutionTarget: '< 48 Hours'
      }
    ];
    const rawIncidentBenchmarks = proposal.incidentBenchmarks || defaultIncidentBenchmarks;
    const incidentBenchmarks = rawIncidentBenchmarks.filter(inc => inc && (inc.level?.trim() || inc.impact?.trim()));

    const defaultEscalationMatrix = [
      'Level 1 (Helpdesk): support@ibunify.com | Ticket Portal',
      'Level 2 (Technical Lead): Rama Krishna (ramakrishna@iglobus.com)',
      'Level 3 (Practice Lead): Rama Krishna (ramakrishna@iglobuscc.com)'
    ];
    const rawEscalationMatrix = proposal.escalationMatrix || defaultEscalationMatrix;
    const escalationMatrix = rawEscalationMatrix.filter(esc => typeof esc === 'string' && esc.trim() !== '');

    const slaPages = chunkArray(incidentBenchmarks, 5, 7);
    const totalSlaPages = 1 + slaPages.length;

    const updateBenchmark = (idx, field, val) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const list = [...(prev.incidentBenchmarks || defaultIncidentBenchmarks)];
        if (!list[idx]) return prev;
        list[idx] = { ...list[idx], [field]: stripHtml(val) };
        return { ...prev, incidentBenchmarks: list };
      });
    };

    const addBenchmark = () => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const list = [...(prev.incidentBenchmarks || defaultIncidentBenchmarks)];
        list.push({
          id: `inc-${Date.now()}`,
          level: `P${list.length + 1} - Custom`,
          impact: 'Define impact scope',
          responseSla: '< 4 Hours',
          resolutionTarget: '< 24 Hours'
        });
        return { ...prev, incidentBenchmarks: list };
      });
    };

    const deleteBenchmark = (idx) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => ({
        ...prev,
        incidentBenchmarks: (prev.incidentBenchmarks || defaultIncidentBenchmarks).filter((_, i) => i !== idx)
      }));
    };

    const updateEscalation = (idx, val) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const list = [...(prev.escalationMatrix || defaultEscalationMatrix)];
        list[idx] = stripHtml(val);
        return { ...prev, escalationMatrix: list };
      });
    };

    return (
      <div className="proposal-pages-container sla-pages-container">
        <EditableCoverPage
          proposal={proposal}
          onUpdateField={onUpdateField}
          pageNumber={1}
          totalPages={totalSlaPages}
          paperClass="discovery-cover-paper sla-cover-paper"
          defaultTitle="Service Level Agreement (SLA)"
          defaultRef="IGC-ibunify-06-2026"
          dateField="effectiveDate"
        />

        {slaPages.map((pageChunk, pIdx) => {
          const pageNum = 2 + pIdx;
          return (
            <div key={`sla-page-${pageNum}`} className="preview-page-card">
              <div className="preview-page-card-header">
                <span>Page {pageNum} of {totalSlaPages} · {pageChunk.isFirst ? 'SLA Matrix & Support' : 'SLA Matrix & Support (Continued)'}</span>
              </div>
              <section className="discovery-content-paper sla-content-paper">
                <img
                  src={SAMPLE_LETTERHEAD_BASE64}
                  className="letterhead-bg-img"
                  alt="Letterhead Background"
                />
                <div className="letterhead-content-wrap">
                  <div className="discovery-p2-body">
                    {!pageChunk.isFirst && (
                      <div className="discovery-section-block" style={{ marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: '#0f2b6e' }}>
                            {stripHtml(proposal.proposalTitle || 'Service Level Agreement (SLA)')} (Continued)
                          </h3>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            Doc Ref: {stripHtml(proposal.proposalNumber || 'IGC-ibunify-06-2026')}
                          </span>
                        </div>
                      </div>
                    )}

                    {pageChunk.isFirst && (
                      <div className="discovery-section-block">
                        <h2 className="discovery-section-title">1. SERVICE UPTIME & INFRASTRUCTURE COMMITMENT</h2>
                        <div className="discovery-section-text">
                          <EditableText
                            value={proposal.uptimeCommitment}
                            fallback="ibunify guarantees a minimum of 99.9% Platform Availability for core cloud telephony, CRM databases, and AI routing endpoints, excluding scheduled maintenance windows."
                            onChange={onUpdateField ? (val) => onUpdateField('uptimeCommitment', val) : undefined}
                          />
                        </div>
                      </div>
                    )}

                    <div className="discovery-section-block">
                      <h2 className="discovery-section-title">
                        {pageChunk.isFirst ? '2. INCIDENT PRIORITY & TURNAROUND BENCHMARKS' : '2. INCIDENT PRIORITY & TURNAROUND BENCHMARKS (CONTINUED)'}
                      </h2>
                      <table className="discovery-pipeline-table" style={{ tableLayout: (proposal.customTableColumns || []).length > 0 ? 'auto' : 'fixed' }}>
                        <thead>
                          <tr>
                            <th style={(proposal.customTableColumns || []).length > 0 ? undefined : { width: '22%' }}>PRIORITY LEVEL</th>
                            <th style={(proposal.customTableColumns || []).length > 0 ? undefined : { width: '42%' }}>DEFINITION & IMPACT</th>
                            <th style={(proposal.customTableColumns || []).length > 0 ? { textAlign: 'center' } : { width: '18%', textAlign: 'center' }}>RESPONSE SLA</th>
                            <th style={(proposal.customTableColumns || []).length > 0 ? { textAlign: 'center' } : { width: '18%', textAlign: 'center' }}>RESOLUTION TARGET</th>
                            {(proposal.customTableColumns || []).map((col, cIdx) => (
                              <th key={col.key}>
                                <EditableText
                                  value={col.label}
                                  onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => ({
                                    ...prev,
                                    customTableColumns: (prev.customTableColumns || []).map((c, i) => i === cIdx ? { ...c, label: stripHtml(val) } : c)
                                  })) : undefined}
                                  singleLine={true}
                                />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pageChunk.items.map((inc, localIdx) => {
                            const globalIdx = pageChunk.startIndex + localIdx;
                            return (
                              <tr key={inc.id || globalIdx} className="interactive-inv-row">
                                <td style={{ fontWeight: '700', color: '#1e3a8a' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {onUpdateProposal && (
                                      <button type="button" onClick={() => deleteBenchmark(globalIdx)} title="Delete row" style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: '11px', padding: 0 }}>✕</button>
                                    )}
                                    <EditableText value={inc.level} onChange={onUpdateProposal ? (val) => updateBenchmark(globalIdx, 'level', val) : undefined} singleLine={true} />
                                  </div>
                                </td>
                                <td>
                                  <EditableText value={inc.impact} onChange={onUpdateProposal ? (val) => updateBenchmark(globalIdx, 'impact', val) : undefined} />
                                </td>
                                <td style={{ textAlign: 'center', fontWeight: '600', color: '#0f766e' }}>
                                  <EditableText value={inc.responseSla} onChange={onUpdateProposal ? (val) => updateBenchmark(globalIdx, 'responseSla', val) : undefined} singleLine={true} />
                                </td>
                                <td style={{ textAlign: 'center', fontWeight: '600', color: '#1e3a8a' }}>
                                  <EditableText value={inc.resolutionTarget} onChange={onUpdateProposal ? (val) => updateBenchmark(globalIdx, 'resolutionTarget', val) : undefined} singleLine={true} />
                                </td>
                                {(proposal.customTableColumns || []).map((col) => (
                                  <td key={col.key}>
                                    <EditableText value={inc[col.key] || ''} placeholder="Enter value" onChange={onUpdateProposal ? (val) => updateBenchmark(globalIdx, col.key, val) : undefined} singleLine={true} />
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {onUpdateProposal && pageChunk.isLast && (
                        <div style={{ marginTop: '8px' }}>
                          <button type="button" onClick={addBenchmark} style={{ padding: '4px 10px', fontSize: '11.5px', fontWeight: 600, color: '#0284c7', background: '#f0f9ff', border: '1px dashed #0284c7', borderRadius: '4px', cursor: 'pointer' }}>
                            + Add Priority Level
                          </button>
                        </div>
                      )}
                    </div>

                    {pageChunk.isLast && (
                      <>
                        <div className="discovery-section-block">
                          <h2 className="discovery-section-title">3. ESCALATION MATRIX</h2>
                          <div className="discovery-bullet-list">
                            {escalationMatrix.map((esc, idx) => (
                              <div key={idx} className="discovery-bullet-item">
                                • <EditableText value={esc} onChange={onUpdateProposal ? (val) => updateEscalation(idx, val) : undefined} singleLine={true} style={{ display: 'inline-block' }} />
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="discovery-section-block" style={{ marginTop: '10px' }}>
                          <EditableSignoffGrid
                            proposal={proposal}
                            onUpdateField={onUpdateField}
                            providerNameField="leadSignatoryName"
                            providerTitleField="leadSignatoryTitle"
                            providerDateField="leadSignDate"
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </section>
            </div>
          );
        })}
      </div>
    );
  }

  const isPo = proposal.documentType === 'po';

  if (isPo) {
    const defaultOrderScheduleItems = [
      {
        id: 'po-item-1',
        description: 'One-Time Implementation & Setup Fee',
        qtyUnit: '1 Package',
        unitPrice: '₹50,000',
        totalAmount: '₹50,000'
      },
      {
        id: 'po-item-2',
        description: 'ibunify CRM User Licenses (Quarterly)',
        qtyUnit: '[User Count]',
        unitPrice: '₹2,500 / user / mo',
        totalAmount: 'As Per Count'
      },
      {
        id: 'po-item-3',
        description: 'WhatsApp Business Platform Setup (6 Months)',
        qtyUnit: '1 Package',
        unitPrice: '₹15,000',
        totalAmount: '₹15,000'
      },
      {
        id: 'po-item-4',
        description: 'WhatsApp Prepaid Message Wallet',
        qtyUnit: '1 Wallet',
        unitPrice: '₹10,000',
        totalAmount: '₹10,000'
      },
      {
        id: 'po-item-5',
        description: 'Cloud Telephony Virtual Numbers',
        qtyUnit: '[Qty] Nos.',
        unitPrice: '₹1,500 / no / mo',
        totalAmount: 'As Per Qty'
      }
    ];
    const rawOrderScheduleItems = proposal.orderScheduleItems || defaultOrderScheduleItems;
    const orderScheduleItems = rawOrderScheduleItems.filter(item => item && (item.description?.trim() || item.totalAmount?.trim() || item.unitPrice?.trim()));
    const poPages = chunkArray(orderScheduleItems, 6, 8);
    const totalPoPages = 1 + poPages.length;

    const updatePoItem = (idx, field, val) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const list = [...(prev.orderScheduleItems || defaultOrderScheduleItems)];
        if (!list[idx]) return prev;
        list[idx] = { ...list[idx], [field]: stripHtml(val) };
        return { ...prev, orderScheduleItems: list };
      });
    };

    const addPoItem = () => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const list = [...(prev.orderScheduleItems || defaultOrderScheduleItems)];
        list.push({
          id: `po-item-${Date.now()}`,
          description: 'New Order Line Item',
          qtyUnit: '1 Unit',
          unitPrice: '₹0',
          totalAmount: '₹0'
        });
        return { ...prev, orderScheduleItems: list };
      });
    };

    const deletePoItem = (idx) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => ({
        ...prev,
        orderScheduleItems: (prev.orderScheduleItems || defaultOrderScheduleItems).filter((_, i) => i !== idx)
      }));
    };

    return (
      <div className="proposal-pages-container po-pages-container">
        <EditableCoverPage
          proposal={proposal}
          onUpdateField={onUpdateField}
          pageNumber={1}
          totalPages={totalPoPages}
          paperClass="discovery-cover-paper po-cover-paper"
          defaultTitle="Purchase Order (PO Template)"
          defaultRef="IGC-ibunify-07-2026"
          dateField="poDate"
        />

        {poPages.map((pageChunk, pIdx) => {
          const pageNum = 2 + pIdx;
          return (
            <div key={`po-page-${pageNum}`} className="preview-page-card">
              <div className="preview-page-card-header">
                <span>Page {pageNum} of {totalPoPages} · {pageChunk.isFirst ? 'PO Summary & Schedule' : 'PO Schedule (Continued)'}</span>
              </div>
              <section className="discovery-content-paper po-content-paper">
                <img
                  src={SAMPLE_LETTERHEAD_BASE64}
                  className="letterhead-bg-img"
                  alt="Letterhead Background"
                />
                <div className="letterhead-content-wrap">
                  <div className="discovery-p2-body">
                    {!pageChunk.isFirst && (
                      <div className="discovery-section-block" style={{ marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: '#0f2b6e' }}>
                            {stripHtml(proposal.proposalTitle || 'Purchase Order')} (Continued)
                          </h3>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            PO No: {stripHtml(proposal.poNumber || 'PO-ibunify-2026-001')}
                          </span>
                        </div>
                      </div>
                    )}

                    {pageChunk.isFirst && (
                      <div className="discovery-section-block">
                        <h2 className="discovery-section-title">1. PURCHASE ORDER SUMMARY</h2>
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: '1fr 1fr',
                          gap: '10px 24px',
                          background: '#f8fafc',
                          padding: '12px 16px',
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px'
                        }}>
                          <div>
                            <span style={{ color: '#64748b' }}>PO Number: </span>
                            <strong style={{ color: '#0f2b6e' }}>
                              <EditableText value={proposal.poNumber} fallback="PO-ibunify-2026-001" onChange={onUpdateField ? (val) => onUpdateField('poNumber', val) : undefined} singleLine={true} style={{ display: 'inline-block' }} />
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: '#64748b' }}>Payment Terms: </span>
                            <strong style={{ color: '#0f2b6e' }}>
                              <EditableText value={proposal.paymentTerms} fallback="NET 30" onChange={onUpdateField ? (val) => onUpdateField('paymentTerms', val) : undefined} singleLine={true} style={{ display: 'inline-block' }} />
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: '#64748b' }}>PO Date: </span>
                            <strong style={{ color: '#1e293b' }}>
                              <EditableText value={proposal.poDate || proposal.date} fallback={onUpdateField ? '' : '________________________'} placeholder="[Enter PO Date]" onChange={onUpdateField ? (val) => onUpdateField('poDate', val) : undefined} singleLine={true} style={{ display: 'inline-block' }} />
                            </strong>
                          </div>
                          <div>
                            <span style={{ color: '#64748b' }}>Currency: </span>
                            <strong style={{ color: '#1e293b' }}>
                              <EditableText value={proposal.currency} fallback="INR (₹)" onChange={onUpdateField ? (val) => onUpdateField('currency', val) : undefined} singleLine={true} style={{ display: 'inline-block' }} />
                            </strong>
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="discovery-section-block" style={{ marginTop: pageChunk.isFirst ? '14px' : '0' }}>
                      <h2 className="discovery-section-title">
                        {pageChunk.isFirst ? '2. ITEMIZED ORDER SCHEDULE' : '2. ITEMIZED ORDER SCHEDULE (CONTINUED)'}
                      </h2>
                      <table className="discovery-pipeline-table" style={{ tableLayout: (proposal.customTableColumns || []).length > 0 ? 'auto' : 'fixed' }}>
                        <thead>
                          <tr>
                            <th style={(proposal.customTableColumns || []).length > 0 ? undefined : { width: '42%' }}>ITEM DESCRIPTION</th>
                            <th style={(proposal.customTableColumns || []).length > 0 ? { textAlign: 'center' } : { width: '18%', textAlign: 'center' }}>QTY / UNIT</th>
                            <th style={(proposal.customTableColumns || []).length > 0 ? { textAlign: 'right' } : { width: '20%', textAlign: 'right' }}>UNIT PRICE (₹)</th>
                            <th style={(proposal.customTableColumns || []).length > 0 ? { textAlign: 'right' } : { width: '20%', textAlign: 'right' }}>TOTAL AMOUNT (₹)</th>
                            {(proposal.customTableColumns || []).map((col, cIdx) => (
                              <th key={col.key}>
                                <EditableText
                                  value={col.label}
                                  onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => ({
                                    ...prev,
                                    customTableColumns: (prev.customTableColumns || []).map((c, i) => i === cIdx ? { ...c, label: stripHtml(val) } : c)
                                  })) : undefined}
                                  singleLine={true}
                                />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pageChunk.items.map((item, localIdx) => {
                            const globalIdx = pageChunk.startIndex + localIdx;
                            return (
                              <tr key={item.id || globalIdx} className="interactive-inv-row">
                                <td style={{ fontWeight: '600', color: '#1e293b' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {onUpdateProposal && (
                                      <button type="button" onClick={() => deletePoItem(globalIdx)} title="Delete item" style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: '11px', padding: 0 }}>✕</button>
                                    )}
                                    <EditableText value={item.description} onChange={onUpdateProposal ? (val) => updatePoItem(globalIdx, 'description', val) : undefined} singleLine={true} />
                                  </div>
                                </td>
                                <td style={{ textAlign: 'center', color: '#475569' }}>
                                  <EditableText value={item.qtyUnit} onChange={onUpdateProposal ? (val) => updatePoItem(globalIdx, 'qtyUnit', val) : undefined} singleLine={true} />
                                </td>
                                <td style={{ textAlign: 'right', color: '#334155' }}>
                                  <EditableText value={item.unitPrice} onChange={onUpdateProposal ? (val) => updatePoItem(globalIdx, 'unitPrice', val) : undefined} singleLine={true} />
                                </td>
                                <td style={{ textAlign: 'right', fontWeight: '700', color: '#0f2b6e' }}>
                                  <EditableText value={item.totalAmount} onChange={onUpdateProposal ? (val) => updatePoItem(globalIdx, 'totalAmount', val) : undefined} singleLine={true} />
                                </td>
                                {(proposal.customTableColumns || []).map((col) => (
                                  <td key={col.key}>
                                    <EditableText value={item[col.key] || ''} placeholder="Enter value" onChange={onUpdateProposal ? (val) => updatePoItem(globalIdx, col.key, val) : undefined} singleLine={true} />
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                          {pageChunk.isLast && (
                            <tr style={{ background: '#f0f7ff', borderTop: '2px solid #38b6ff' }}>
                              <td colSpan="3" style={{ fontWeight: '800', color: '#0f2b6e', fontSize: '11.5px' }}>
                                Total Initial Purchase Order Value (Excl. Taxes)
                              </td>
                              <td style={{ textAlign: 'right', fontWeight: '800', color: '#0f2b6e', fontSize: '12px' }}>
                                <EditableText value={proposal.totalInitialPoValue} fallback="₹75,000 + Users" onChange={onUpdateField ? (val) => onUpdateField('totalInitialPoValue', val) : undefined} singleLine={true} />
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                      {onUpdateProposal && pageChunk.isLast && (
                        <div style={{ marginTop: '8px' }}>
                          <button type="button" onClick={addPoItem} style={{ padding: '4px 10px', fontSize: '11.5px', fontWeight: 600, color: '#0284c7', background: '#f0f9ff', border: '1px dashed #0284c7', borderRadius: '4px', cursor: 'pointer' }}>
                            + Add Order Item
                          </button>
                        </div>
                      )}
                    </div>

                    {pageChunk.isLast && (
                      <div className="discovery-section-block" style={{ marginTop: '14px' }}>
                        <h2 className="discovery-section-title">3. AUTHORIZATION & APPROVAL</h2>
                        <EditableSignoffGrid
                          proposal={proposal}
                          onUpdateField={onUpdateField}
                          clientNameField="issuedByAuthorized"
                          clientTitleField="issuedByDesignation"
                          clientDateField="issuedByDate"
                          providerNameField="acceptedByAuthorized"
                          providerTitleField="acceptedByDesignation"
                          providerDateField="acceptedByDate"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>
          );
        })}
      </div>
    );
  }

  const isCommercialProposal = proposal.documentType === 'commercial_proposal';

  if (isCommercialProposal) {
    const metrics = proposal.metrics || [
      { value: '< 1 Min', label: 'FIRST RESPONSE SPEED' },
      { value: '100%', label: 'LEAD ATTRIBUTION' },
      { value: '3x', label: 'FOLLOW-UP VELOCITY' },
      { value: '24/7', label: 'AI VOICE & CHAT' }
    ];

    const rawServiceBreakdown = proposal.serviceBreakdown !== undefined
      ? proposal.serviceBreakdown
      : [
          {
            id: 'sb-a',
            key: 'A',
            title: 'Centralized Real Estate CRM & Pipeline Platform',
            features:
              '360-degree lead view, pipeline stage management (Inquiry → Site Visit → Negotiation → Booking), multi-project inventory mapping, automated round-robin lead assignment, Meta CAPI and Google Offline Conversions sync, real-time agent activity tracking, and executive dashboards.',
            costing: '₹2,500 / user / month (Platform License) | ₹50,000 One-Time Setup (Pipeline mapping, integrations & onboarding).'
          },
          {
            id: 'sb-b',
            key: 'B',
            title: 'Conversational AI Agent Calling Service',
            features:
              'Natural human-like conversational voice agent, instant automated outbound dialer for new digital leads, budget and timeline qualification (2BHK/3BHK preferences), re-engagement dialer for unresponsive leads, live agent transfer, and automated conversation summaries synced directly to lead cards.',
            costing: '₹7 / connected conversational call (Voice Engine included in base setup).'
          },
          {
            id: 'sb-c',
            key: 'C',
            title: 'Integrated Cloud Telephony & Virtual Numbers',
            features:
              'Intelligent Call-to-Lead automated CRM record generation upon answering, dedicated campaign tracking virtual numbers (Meta, Google, Portals, Hoardings), after-hours hybrid mobile forwarding, IVR routing, secure cloud call recordings, and comprehensive CDR analytics.',
            costing: '₹1,500 / virtual number / month (Call-to-Lead routing engine included in base setup).'
          },
          {
            id: 'sb-d',
            key: 'D',
            title: 'Official WhatsApp Business Platform Automation',
            features:
              'Official Meta WhatsApp Business API integration, automated brochure and price-sheet dispatch on lead capture, site-visit reminder sequences, location pins, unified multi-agent shared team inbox, and interactive quick-reply FAQ bot.',
            costing: '₹15,000 for 6 Months (API Engine & Setup) | ₹10,000 Prepaid Message Wallet (Utility: ₹0.18/msg | Marketing: ₹0.87/msg).'
          }
        ];
    const serviceBreakdown = rawServiceBreakdown.filter(sb => sb && (sb.title?.trim() || sb.features?.trim() || sb.costing?.trim()));

    const rawCommercialItems = proposal.commercialScheduleItems || [
      {
        id: 'cs-1',
        component: 'One-Time Setup & Implementation',
        scope: DEFAULT_COMMERCIAL_SCOPES[0],
        investment: '₹50,000 (One-Time)'
      },
      {
        id: 'cs-2',
        component: 'ibunify CRM User License',
        scope: DEFAULT_COMMERCIAL_SCOPES[1],
        investment: '₹2,500 / user / month'
      },
      {
        id: 'cs-3',
        component: 'WhatsApp Business Platform',
        scope: DEFAULT_COMMERCIAL_SCOPES[2],
        investment: '₹15,000 for 6 Months'
      },
      {
        id: 'cs-4',
        component: 'WhatsApp Message Wallet',
        scope: DEFAULT_COMMERCIAL_SCOPES[3],
        investment: '₹10,000 Prepaid'
      },
      {
        id: 'cs-5',
        component: 'Cloud Telephony Virtual Numbers',
        scope: DEFAULT_COMMERCIAL_SCOPES[4],
        investment: '₹1,500 / Number / mo'
      },
      {
        id: 'cs-6',
        component: 'AI Agent Calling',
        scope: DEFAULT_COMMERCIAL_SCOPES[5],
        investment: '₹7 / call'
      }
    ];

    const commercialScheduleItems = rawCommercialItems
      .filter(item => item && (item.component?.trim() || item.scope?.trim() || item.deliverables?.trim() || item.investment?.trim()))
      .map((item, idx) => ({
        ...item,
        component: item.component === 'One-Time Setup & Onboarding' ? 'One-Time Setup & Implementation' : item.component,
        scope: (item.scope && item.scope.trim()) ? item.scope : ((item.deliverables && item.deliverables.trim()) ? item.deliverables : (DEFAULT_COMMERCIAL_SCOPES[idx] || ''))
      }));

    const rawSowScopeActivities = proposal.sowScopeActivities || [
      'Requirement Discovery & Pipeline Architecture: Define project inventory structures, custom pipeline stages, lead scoring benchmarks, and sales role authorization tiers.',
      'Omnichannel Campaign Ingestion: Connect Meta Ads (CAPI API), Google Offline Conversion tracking, website webhooks, and portal lead connectors.',
      'Telephony & AI Calling Configuration: Provision dedicated virtual numbers, configure Call-to-Lead auto record triggers, and program conversational voice scripts.',
      'WhatsApp API Integration: Register official Business API templates, design automated brochure auto-responders, and configure multi-agent shared inboxes.',
      'UAT, Training & Rollout: Conduct sandbox functional testing, administrator runbook handover, and end-user sales executive onboarding sessions.'
    ];
    const sowScopeActivities = rawSowScopeActivities.filter(act => typeof act === 'string' && act.trim() !== '');

    const rawSowDeliverables = proposal.sowDeliverables || [
      'Deliverable 1: System Architecture Blueprint & Lead Flow Process Mapping Document.',
      'Deliverable 2: Fully configured ibunify instance integrated with Meta CAPI, Google Ads, and WhatsApp API.',
      'Deliverable 3: Operational Cloud Telephony & AI Calling Engine with real-time CDR analytics.',
      'Deliverable 4: User Acceptance Testing (UAT) Sign-off Certificate & Admin Runbooks.'
    ];
    const sowDeliverables = rawSowDeliverables.filter(del => typeof del === 'string' && del.trim() !== '');

    const rawSowTimelineMilestones = proposal.sowTimelineMilestones || [
      { activity: 'Discovery, Role Hierarchy & Lead Ingestion Setup', activeWeek: 1 },
      { activity: 'Cloud Telephony & WhatsApp Business API Deployment', activeWeek: 2 },
      { activity: 'AI Agent Calling Configuration & Integration Testing', activeWeek: 3 },
      { activity: 'User Acceptance Testing (UAT), Training & Production Go-Live', activeWeek: 4 }
    ];
    const sowTimelineMilestones = rawSowTimelineMilestones.filter(m => m && m.activity?.trim());

    const rawSowInvoicingMilestones = proposal.sowInvoicingMilestones || [
      {
        deliverable: 'Milestone 1: Contract Signing / Project Kick-off & Mobilization',
        percentage: '50%',
        amount: '₹25,000'
      },
      {
        deliverable: 'Milestone 2: Deployment, Integrations (Meta/WhatsApp/Telephony) & UAT Sign-off',
        percentage: '50%',
        amount: '₹25,000'
      }
    ];
    const sowInvoicingMilestones = rawSowInvoicingMilestones.filter(inv => inv && (inv.deliverable?.trim() || inv.percentage?.trim() || inv.amount?.trim()));

    const rawSowAssumptions = proposal.sowAssumptions || [
      'Client will designate a Project Manager to provide timely feedback/approvals within 48 hours.',
      'Client will provide necessary API access keys (Meta Business Manager, WhatsApp Business Account, Google Ads) before configuration commences.',
      'Standard support SLA guarantees Priority 1 response within < 30 minutes. Invoices are payable NET 30.'
    ];
    const sowAssumptions = rawSowAssumptions.filter(ass => typeof ass === 'string' && ass.trim() !== '');

    const headerLeft = proposal.headerLeft || 'ibunify CRM by iGLOBUS | Commercial Proposal & SOW';
    const headerRight = proposal.headerRight || 'Standard Master Template';
    const pageFootnote = proposal.pageFootnote || 'ibunify (iGLOBUS Corporate Consulting Pvt. Ltd.) | www.ibunify.com';

    return (
      <div className="proposal-pages-container commercial-proposal-pages-container">
        <EditableCoverPage
          proposal={proposal}
          onUpdateField={onUpdateField}
          pageNumber={1}
          totalPages={4}
          paperClass="discovery-cover-paper custom-proposal-cover-paper"
          defaultTitle="Unified CRM, Communication & AI Sales Automation"
          defaultRef="IGC-ibunify-PROP-2026"
          showBadge={true}
          defaultBadge="STANDARD COMMERCIAL PROPOSAL & STATEMENT OF WORK"
          showProposalMeta={true}
          showFooterBrand={false}
        />
        {/* PAGE 2: PART 1 - ABOUT PRODUCT & GRANULAR SERVICE BREAKDOWN */}
        <div className="preview-page-card">
          <div className="preview-page-card-header">
            <span>Page 2 of 4 · Commercial & Technical Proposal (Part 1)</span>
          </div>
          <section className="custom-proposal-page-paper">
            <img
              src={SAMPLE_LETTERHEAD_BASE64}
              className="letterhead-bg-img"
              alt="Letterhead Background"
            />
            <div className="letterhead-content-wrap">
              <div className="custom-proposal-watermark">ibunify CRM</div>
              <div className="custom-proposal-inner">
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Part 1 Header & Section 1 */}
                <div className="discovery-section-block">
                  <div style={{ background: '#0f2b6e', color: '#ffffff', padding: '6px 12px', borderRadius: '4px', fontWeight: '800', fontSize: '13px', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '8px' }}>
                    <EditableText value={proposal.part1Badge} fallback="PART 1: COMMERCIAL & TECHNICAL PROPOSAL" onChange={onUpdateField ? (val) => onUpdateField('part1Badge', val) : undefined} singleLine={true} />
                  </div>
                  <EditableText
                    as="h2"
                    value={proposal.part1Title}
                    fallback="1. ABOUT PRODUCT & SERVICES: THE POWER OF UNIFICATION"
                    onChange={onUpdateField ? (val) => onUpdateField('part1Title', val) : undefined}
                    className="discovery-section-title"
                    style={{ fontSize: '13px', marginBottom: '4px' }}
                    singleLine={true}
                  />
                  <div className="discovery-section-text" style={{ marginBottom: '6px', fontSize: '11.5px', lineHeight: '1.45' }}>
                    <EditableText
                      value={proposal.part1Description}
                      fallback="ibunify is an enterprise-grade CRM, communication, and sales automation platform engineered by iGLOBUS Corporate Consulting. Built specifically for high-velocity sales and real estate operations, ibunify unifies multi-channel lead ingestion, cloud telephony, WhatsApp Business messaging, and AI conversational calling into a single operating rhythm."
                      onChange={onUpdateField ? (val) => onUpdateField('part1Description', val) : undefined}
                    />
                  </div>

                  <div className="ctp-callout-box" style={{ margin: '6px 0', padding: '6px 10px', fontSize: '11.5px' }}>
                    <strong>
                      <EditableText value={proposal.designPrincipleLabel} fallback="Design Principle:" onChange={onUpdateField ? (val) => onUpdateField('designPrincipleLabel', val) : undefined} singleLine={true} style={{ display: 'inline-block' }} />
                    </strong>{' '}
                    <EditableText
                      value={proposal.designPrincipleText}
                      fallback="Connect the core before adding complexity. Ingest every lead, route every conversation instantly, automate follow-ups, and track conversions end-to-end."
                      onChange={onUpdateField ? (val) => onUpdateField('designPrincipleText', val) : undefined}
                      style={{ display: 'inline-block' }}
                    />
                  </div>

                  <div className="ctp-metrics-grid" style={{ margin: '8px 0', gap: '8px' }}>
                    {metrics.map((m, idx) => (
                      <div key={idx} className="ctp-metric-card" style={{ padding: '8px 4px' }}>
                        <div className="ctp-metric-val" style={{ fontSize: '17px' }}>{m.value}</div>
                        <div className="ctp-metric-lbl" style={{ fontSize: '9.5px' }}>{m.label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 2: Granular Service Breakdown */}
                <div className="discovery-section-block">
                  <h2 className="discovery-section-title" style={{ fontSize: '14px', marginBottom: '6px' }}>2. GRANULAR SERVICE BREAKDOWN, FEATURES & COSTING</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {serviceBreakdown.map((item, idx) => (
                      <div key={item.id || item.key || idx} style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: '6px', padding: '8px 12px' }}>
                        <div style={{ fontWeight: '700', color: '#1e3a8a', fontSize: '13px', marginBottom: '3px' }}>
                          {item.key || (['A','B','C','D','E','F','G','H','I','J'][idx] || (idx + 1))}. {item.title}
                        </div>
                        <div style={{ fontSize: '12px', color: '#334155', lineHeight: '1.4' }}>
                          <strong>Core Features:</strong> {item.features}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        </div>

        {/* PAGE 3: PART 2 SCOPE OF WORK & COMMERCIAL SCHEDULE */}
        <div className="preview-page-card">
          <div className="preview-page-card-header">
            <span>Page 3 of 4 · Commercial Schedule & Statement of Work (Part 2)</span>
          </div>
          <section className="custom-proposal-page-paper">
            <img
              src={SAMPLE_LETTERHEAD_BASE64}
              className="letterhead-bg-img"
              alt="Letterhead Background"
            />
            <div className="letterhead-content-wrap">
              <div className="custom-proposal-watermark">ibunify CRM</div>
              <div className="custom-proposal-inner">
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {/* Section 3: Overall Costing & Commercial Schedule */}
                <div className="discovery-section-block">
                  <h2 className="discovery-section-title" style={{ fontSize: '14px', marginBottom: '6px' }}>3. OVERALL COSTING & COMMERCIAL SCHEDULE</h2>
                  <table className="discovery-pipeline-table" style={{ tableLayout: (proposal.customTableColumns || []).length > 0 ? 'auto' : 'fixed' }}>
                    <thead>
                      <tr>
                        <th style={(proposal.customTableColumns || []).length > 0 ? { fontSize: '12px' } : { width: '32%', fontSize: '12px' }}>SERVICE COMPONENT</th>
                        <th style={(proposal.customTableColumns || []).length > 0 ? { fontSize: '12px' } : { width: '44%', fontSize: '12px' }}>SCOPE & DELIVERABLES</th>
                        <th style={(proposal.customTableColumns || []).length > 0 ? { textAlign: 'right', fontSize: '12px' } : { width: '24%', textAlign: 'right', fontSize: '12px' }}>INVESTMENT (INR / ₹)</th>
                        {(proposal.customTableColumns || []).map((col, cIdx) => (
                          <th key={col.key} style={{ fontSize: '12px' }}>
                            <EditableText
                              value={col.label}
                              onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => ({
                                ...prev,
                                customTableColumns: (prev.customTableColumns || []).map((c, i) => i === cIdx ? { ...c, label: stripHtml(val) } : c)
                              })) : undefined}
                              singleLine={true}
                            />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {commercialScheduleItems.map((item, cRowIdx) => (
                        <tr key={item.id} className="interactive-inv-row">
                          <td style={{ fontSize: '12px' }}>
                            <strong>
                              <EditableText
                                value={item.component}
                                onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => {
                                  const list = [...(prev.commercialScheduleItems || rawCommercialItems)];
                                  if (!list[cRowIdx]) return prev;
                                  list[cRowIdx] = { ...list[cRowIdx], component: stripHtml(val) };
                                  return { ...prev, commercialScheduleItems: list };
                                }) : undefined}
                                singleLine={true}
                              />
                            </strong>
                          </td>
                          <td style={{ fontSize: '12px', color: '#475569' }}>
                            <EditableText
                              value={item.scope}
                              onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => {
                                const list = [...(prev.commercialScheduleItems || rawCommercialItems)];
                                if (!list[cRowIdx]) return prev;
                                list[cRowIdx] = { ...list[cRowIdx], scope: stripHtml(val) };
                                return { ...prev, commercialScheduleItems: list };
                              }) : undefined}
                            />
                          </td>
                          <td style={{ textAlign: 'right', fontWeight: '700', color: '#1e3a8a', fontSize: '12px' }}>
                            <EditableText
                              value={item.investment}
                              onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => {
                                const list = [...(prev.commercialScheduleItems || rawCommercialItems)];
                                if (!list[cRowIdx]) return prev;
                                list[cRowIdx] = { ...list[cRowIdx], investment: stripHtml(val) };
                                return { ...prev, commercialScheduleItems: list };
                              }) : undefined}
                              singleLine={true}
                            />
                          </td>
                          {(proposal.customTableColumns || []).map((col) => (
                            <td key={col.key} style={{ fontSize: '12px' }}>
                              <EditableText
                                value={item[col.key] || ''}
                                placeholder="Enter value"
                                onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => {
                                  const list = [...(prev.commercialScheduleItems || rawCommercialItems)];
                                  if (!list[cRowIdx]) return prev;
                                  list[cRowIdx] = { ...list[cRowIdx], [col.key]: stripHtml(val) };
                                  return { ...prev, commercialScheduleItems: list };
                                }) : undefined}
                                singleLine={true}
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr style={{ background: '#f0f7ff', borderTop: '2px solid #2563eb' }}>
                        <td colSpan={2 + (proposal.customTableColumns || []).length} style={{ fontWeight: '800', color: '#1e3a8a', padding: '6px 8px', fontSize: '12.5px' }}>
                          Base Activation Package Total (Excl. Consumption & Lic.)
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: '800', color: '#1e3a8a', padding: '6px 8px', fontSize: '13px' }}>
                          <EditableText value={proposal.basePackageTotal} fallback="₹75,000 + Wallet / Lic." onChange={onUpdateField ? (val) => onUpdateField('basePackageTotal', val) : undefined} singleLine={true} />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Part 2 Header & Scope */}
                <div className="discovery-section-block">
                  <div style={{ background: '#0f2b6e', color: '#ffffff', padding: '6px 12px', borderRadius: '4px', fontWeight: '800', fontSize: '14px', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: '6px' }}>
                    PART 2: STATEMENT OF WORK (SOW)
                  </div>
                  <div className="ctp-callout-box" style={{ margin: '0 0 6px 0', padding: '6px 10px', fontSize: '12.5px', background: '#f8fafc', borderColor: '#cbd5e1', borderLeftColor: '#0f2b6e' }}>
                    <EditableText
                      value={proposal.sowPreamble}
                      fallback='THIS STATEMENT OF WORK ("SOW") is effective as of [Effective Date], by and between iGLOBUS Corporate Consulting Private Limited ("Service Provider") and [Client Company Name] ("Client"), and defines the delivery terms and execution milestones for the ibunify platform.'
                      onChange={onUpdateField ? (val) => onUpdateField('sowPreamble', val) : undefined}
                    />
                  </div>

                  <h2 className="discovery-section-title" style={{ fontSize: '14px', marginBottom: '3px' }}>1. DESCRIPTION OF ASSIGNMENT & SCOPE OF WORK</h2>
                  <div className="discovery-section-text" style={{ marginBottom: '3px', fontSize: '12.5px' }}>
                    This engagement operates under a Fixed-Price Phase-I Delivery Model. The following scope activities will be executed:
                  </div>
                  <div className="discovery-bullet-list" style={{ marginBottom: '6px', gap: '2px' }}>
                    {sowScopeActivities.map((act, idx) => (
                      <div key={idx} className="discovery-bullet-item" style={{ fontSize: '12px' }}>• {act}</div>
                    ))}
                  </div>

                  <h2 className="discovery-section-title" style={{ fontSize: '14px', marginBottom: '3px' }}>2. DELIVERABLES MATRIX</h2>
                  <div className="discovery-bullet-list" style={{ marginBottom: '6px', gap: '2px' }}>
                    {sowDeliverables.map((del, idx) => (
                      <div key={idx} className="discovery-bullet-item" style={{ fontSize: '12px' }}>• {del}</div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
        </div>

        {/* PAGE 4: INVOICING, ASSUMPTIONS & SIGN-OFF */}
        <div className="preview-page-card">
          <div className="preview-page-card-header">
            <span>Page 4 of 4 · Timeline, Invoicing & Dual Authorization</span>
          </div>
          <section className="custom-proposal-page-paper">
            <img
              src={SAMPLE_LETTERHEAD_BASE64}
              className="letterhead-bg-img"
              alt="Letterhead Background"
            />
            <div className="letterhead-content-wrap">
              <div className="custom-proposal-watermark">ibunify CRM</div>
              <div className="custom-proposal-inner">
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {/* Section 3: Project Schedule & Execution Timeline */}
                <div className="discovery-section-block">
                  <h2 className="discovery-section-title" style={{ fontSize: '14px', marginBottom: '3px' }}>3. PROJECT SCHEDULE & EXECUTION TIMELINE</h2>
                  <table className="discovery-pipeline-table">
                    <thead>
                      <tr>
                        <th style={{ width: '52%', fontSize: '12px' }}>MILESTONE ACTIVITY</th>
                        <th style={{ width: '12%', textAlign: 'center', fontSize: '12px' }}>WEEK 1</th>
                        <th style={{ width: '12%', textAlign: 'center', fontSize: '12px' }}>WEEK 2</th>
                        <th style={{ width: '12%', textAlign: 'center', fontSize: '12px' }}>WEEK 3</th>
                        <th style={{ width: '12%', textAlign: 'center', fontSize: '12px' }}>WEEK 4</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sowTimelineMilestones.map((m, idx) => (
                        <tr key={idx}>
                          <td style={{ fontSize: '12px' }}><strong>{m.activity}</strong></td>
                          <td style={{ textAlign: 'center' }}>{m.activeWeek === 1 ? <span style={{ background: '#0284c7', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>Active</span> : ''}</td>
                          <td style={{ textAlign: 'center' }}>{m.activeWeek === 2 ? <span style={{ background: '#0284c7', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>Active</span> : ''}</td>
                          <td style={{ textAlign: 'center' }}>{m.activeWeek === 3 ? <span style={{ background: '#0284c7', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>Active</span> : ''}</td>
                          <td style={{ textAlign: 'center' }}>{m.activeWeek === 4 ? <span style={{ background: '#0284c7', color: '#fff', padding: '2px 8px', borderRadius: '4px', fontSize: '11px', fontWeight: '700' }}>Active</span> : ''}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Section 4: SOW Milestone Invoicing Schedule */}
                <div className="discovery-section-block">
                  <h2 className="discovery-section-title" style={{ fontSize: '14px', marginBottom: '6px' }}>4. SOW MILESTONE INVOICING SCHEDULE</h2>
                  <table className="discovery-pipeline-table">
                    <thead>
                      <tr>
                        <th style={{ width: '56%', fontSize: '12px' }}>MILESTONE DELIVERABLE</th>
                        <th style={{ width: '20%', textAlign: 'center', fontSize: '12px' }}>MILESTONE %</th>
                        <th style={{ width: '24%', textAlign: 'right', fontSize: '12px' }}>AMOUNT (INR / ₹)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sowInvoicingMilestones.map((inv, idx) => (
                        <tr key={idx}>
                          <td style={{ fontSize: '12px' }}><strong>{inv.deliverable}</strong></td>
                          <td style={{ textAlign: 'center', fontWeight: '600', fontSize: '12px' }}>{inv.percentage}</td>
                          <td style={{ textAlign: 'right', fontWeight: '700', color: '#1e3a8a', fontSize: '12px' }}>{inv.amount}</td>
                        </tr>
                      ))}
                      <tr style={{ background: '#f0f7ff', borderTop: '2px solid #2563eb' }}>
                        <td style={{ fontWeight: '800', color: '#1e3a8a', padding: '5px 8px', fontSize: '12.5px' }}>
                          Total Base Fixed Implementation Fee
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: '800', color: '#1e3a8a', padding: '5px 8px', fontSize: '12.5px' }}>
                          100%
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: '800', color: '#1e3a8a', padding: '5px 8px', fontSize: '13px' }}>
                          {proposal.totalImplementationFee || '₹50,000'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Section 5: Engagement Assumptions & SLAs */}
                <div className="discovery-section-block">
                  <h2 className="discovery-section-title" style={{ fontSize: '13.5px', marginBottom: '4px' }}>5. ENGAGEMENT ASSUMPTIONS & SLAS</h2>
                  <div className="discovery-bullet-list" style={{ gap: '4px' }}>
                    {sowAssumptions.map((ass, idx) => (
                      <div key={idx} className="discovery-bullet-item" style={{ fontSize: '11.5px' }}>• {ass}</div>
                    ))}
                  </div>
                </div>

                {/* Section 6: Authorization & Sign-Off */}
                <div className="discovery-section-block" style={{ marginTop: '4px' }}>
                  <h2 className="discovery-section-title" style={{ fontSize: '13.5px', marginBottom: '6px' }}>6. AUTHORIZATION & SIGN-OFF</h2>
                  <EditableSignoffGrid
                    proposal={proposal}
                    onUpdateField={onUpdateField}
                    compact={true}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
        </div>
      </div>
    );
  }

  const isHandover = proposal.documentType === 'handover';

  if (isHandover) {
    const defaultChecklistItems = [
      {
        id: 'ho-item-1',
        component: 'CRM Pipeline',
        deliveredFeature: 'Custom stages, multi-project inventory, lead scoring',
        status: 'Verified & Active'
      },
      {
        id: 'ho-item-2',
        component: 'Omnichannel Ingestion',
        deliveredFeature: 'Meta CAPI, Google Ads, portal webhooks integrated',
        status: 'Verified & Active'
      },
      {
        id: 'ho-item-3',
        component: 'Cloud Telephony',
        deliveredFeature: 'Virtual numbers configured, Call-to-Lead auto record enabled',
        status: 'Verified & Active'
      },
      {
        id: 'ho-item-4',
        component: 'WhatsApp Business',
        deliveredFeature: 'Meta API live, brochure triggers, multi-agent inbox setup',
        status: 'Verified & Active'
      },
      {
        id: 'ho-item-5',
        component: 'AI Voice Agent',
        deliveredFeature: 'Outbound dialer configured, budget qualification active',
        status: 'Verified & Active'
      },
      {
        id: 'ho-item-6',
        component: 'Documentation',
        deliveredFeature: 'Admin runbooks and user guides handed over',
        status: 'Delivered'
      }
    ];
    const rawChecklistItems = proposal.handoverChecklistItems || defaultChecklistItems;
    const checklistItems = rawChecklistItems.filter(item => item && (item.component?.trim() || item.deliveredFeature?.trim() || item.feature?.trim()));
    const hoPages = chunkArray(checklistItems, 6, 8);
    const totalHoPages = 1 + hoPages.length;

    const updateChecklistItem = (idx, field, val) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const list = [...(prev.handoverChecklistItems || defaultChecklistItems)];
        if (!list[idx]) return prev;
        list[idx] = { ...list[idx], [field]: stripHtml(val) };
        return { ...prev, handoverChecklistItems: list };
      });
    };

    const addChecklistItem = () => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const list = [...(prev.handoverChecklistItems || defaultChecklistItems)];
        list.push({
          id: `ho-item-${Date.now()}`,
          component: 'New Module',
          deliveredFeature: 'Describe delivered feature',
          status: 'Verified & Active'
        });
        return { ...prev, handoverChecklistItems: list };
      });
    };

    const deleteChecklistItem = (idx) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => ({
        ...prev,
        handoverChecklistItems: (prev.handoverChecklistItems || defaultChecklistItems).filter((_, i) => i !== idx)
      }));
    };

    return (
      <div className="handover-pages-container po-pages-container">
        <EditableCoverPage
          proposal={proposal}
          onUpdateField={onUpdateField}
          pageNumber={1}
          totalPages={totalHoPages}
          paperClass="discovery-cover-paper po-cover-paper"
          defaultTitle="Project Delivery & Handover Sign-off"
          defaultRef="IGC-ibunify-08-2026"
          dateField="handoverDate"
        />

        {hoPages.map((pageChunk, pIdx) => {
          const pageNum = 2 + pIdx;
          return (
            <div key={`ho-page-${pageNum}`} className="preview-page-card">
              <div className="preview-page-card-header">
                <span>Page {pageNum} of {totalHoPages} · {pageChunk.isFirst ? 'Handover Checklist & Acceptance' : 'Handover Checklist (Continued)'}</span>
              </div>
              <section className="discovery-content-paper po-content-paper">
                <img
                  src={SAMPLE_LETTERHEAD_BASE64}
                  className="letterhead-bg-img"
                  alt="Letterhead Background"
                />
                <div className="letterhead-content-wrap">
                  <div className="discovery-p2-body">
                    {!pageChunk.isFirst && (
                      <div className="discovery-section-block" style={{ marginBottom: '10px', borderBottom: '1px solid #e2e8f0', paddingBottom: '6px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <h3 style={{ margin: 0, fontSize: '13px', fontWeight: '800', color: '#0f2b6e' }}>
                            {stripHtml(proposal.proposalTitle || 'Project Delivery & Handover Sign-off')} (Continued)
                          </h3>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            Doc Ref: {stripHtml(proposal.proposalNumber || 'IGC-ibunify-08-2026')}
                          </span>
                        </div>
                      </div>
                    )}

                    {pageChunk.isFirst && (
                      <div className="discovery-section-block">
                        <h2 className="discovery-section-title">1. DELIVERY SCOPE VERIFICATION</h2>
                        <div style={{
                          background: '#f8fafc',
                          padding: '12px 16px',
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                          lineHeight: '1.6',
                          color: '#334155'
                        }}>
                          <EditableText
                            value={proposal.handoverScopeText || proposal.scopeVerificationText}
                            fallback="This Delivery & Handover Document certifies that the implementation, configuration, user acceptance testing (UAT), and operational enablement of the ibunify CRM Enterprise Suite have been completed in accordance with the agreed Statement of Work (SOW)."
                            onChange={onUpdateField ? (val) => onUpdateField('handoverScopeText', val) : undefined}
                          />
                        </div>
                      </div>
                    )}

                    <div className="discovery-section-block" style={{ marginTop: pageChunk.isFirst ? '14px' : '0' }}>
                      <h2 className="discovery-section-title">
                        {pageChunk.isFirst ? '2. HANDOVER CHECKLIST & VERIFICATION' : '2. HANDOVER CHECKLIST & VERIFICATION (CONTINUED)'}
                      </h2>
                      <table className="discovery-pipeline-table" style={{ tableLayout: (proposal.customTableColumns || []).length > 0 ? 'auto' : 'fixed' }}>
                        <thead>
                          <tr>
                            <th style={(proposal.customTableColumns || []).length > 0 ? undefined : { width: '28%' }}>COMPONENT</th>
                            <th style={(proposal.customTableColumns || []).length > 0 ? undefined : { width: '52%' }}>DELIVERED FEATURE</th>
                            <th style={(proposal.customTableColumns || []).length > 0 ? { textAlign: 'center' } : { width: '20%', textAlign: 'center' }}>STATUS</th>
                            {(proposal.customTableColumns || []).map((col, cIdx) => (
                              <th key={col.key}>
                                <EditableText
                                  value={col.label}
                                  onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => ({
                                    ...prev,
                                    customTableColumns: (prev.customTableColumns || []).map((c, i) => i === cIdx ? { ...c, label: stripHtml(val) } : c)
                                  })) : undefined}
                                  singleLine={true}
                                />
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {pageChunk.items.map((item, localIdx) => {
                            const globalIdx = pageChunk.startIndex + localIdx;
                            return (
                              <tr key={item.id || globalIdx} className="interactive-inv-row">
                                <td style={{ fontWeight: '700', color: '#0f2b6e', verticalAlign: 'top' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                    {onUpdateProposal && (
                                      <button type="button" onClick={() => deleteChecklistItem(globalIdx)} title="Delete item" style={{ border: 'none', background: 'transparent', color: '#ef4444', cursor: 'pointer', fontSize: '11px', padding: 0 }}>✕</button>
                                    )}
                                    <EditableText value={item.component} onChange={onUpdateProposal ? (val) => updateChecklistItem(globalIdx, 'component', val) : undefined} singleLine={true} />
                                  </div>
                                </td>
                                <td style={{ color: '#334155', verticalAlign: 'top' }}>
                                  <EditableText value={item.deliveredFeature || item.feature} onChange={onUpdateProposal ? (val) => updateChecklistItem(globalIdx, 'deliveredFeature', val) : undefined} />
                                </td>
                                <td style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                                  <span style={{
                                    display: 'inline-block',
                                    background: '#dcfce7',
                                    color: '#15803d',
                                    padding: '3px 8px',
                                    borderRadius: '4px',
                                    fontWeight: '700',
                                    fontSize: '10.5px'
                                  }}>
                                    <EditableText value={item.status} fallback="Verified & Active" onChange={onUpdateProposal ? (val) => updateChecklistItem(globalIdx, 'status', val) : undefined} singleLine={true} />
                                  </span>
                                </td>
                                {(proposal.customTableColumns || []).map((col) => (
                                  <td key={col.key}>
                                    <EditableText value={item[col.key] || ''} placeholder="Enter value" onChange={onUpdateProposal ? (val) => updateChecklistItem(globalIdx, col.key, val) : undefined} singleLine={true} />
                                  </td>
                                ))}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                      {onUpdateProposal && pageChunk.isLast && (
                        <div style={{ marginTop: '8px' }}>
                          <button type="button" onClick={addChecklistItem} style={{ padding: '4px 10px', fontSize: '11.5px', fontWeight: 600, color: '#0284c7', background: '#f0f9ff', border: '1px dashed #0284c7', borderRadius: '4px', cursor: 'pointer' }}>
                            + Add Checklist Item
                          </button>
                        </div>
                      )}
                    </div>

                    {pageChunk.isLast && (
                      <div className="discovery-section-block" style={{ marginTop: '14px' }}>
                        <h2 className="discovery-section-title">3. FORMAL DELIVERY ACCEPTANCE</h2>
                        <EditableSignoffGrid
                          proposal={proposal}
                          onUpdateField={onUpdateField}
                          clientNameField="handoverAcceptClientName"
                          clientTitleField="handoverAcceptClientTitle"
                          clientDateField="handoverAcceptClientDate"
                          providerNameField="handoverDeliveredLeadName"
                          providerTitleField="handoverDeliveredLeadTitle"
                          providerDateField="handoverDeliveredLeadDate"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </section>
            </div>
          );
        })}
      </div>
    );
  }

  const isClosure = proposal.documentType === 'closure';

  if (isClosure) {
    const defaultMetrics = [
      { id: 'm1', value: '100%', label: 'REQUIREMENTS DELIVERED' },
      { id: 'm2', value: '100%', label: 'UAT SIGN-OFF' },
      { id: 'm3', value: '< 1 Min', label: 'AVG. RESPONSE TIME' },
      { id: 'm4', value: '24/7', label: 'SUPPORT ACTIVE' }
    ];
    const rawMetrics = proposal.operationalMetrics || defaultMetrics;
    const metrics = rawMetrics.filter(m => m && (m.value?.trim() || m.label?.trim()));

    const updateMetric = (idx, field, val) => {
      if (!onUpdateProposal) return;
      onUpdateProposal((prev) => {
        const list = [...(prev.operationalMetrics || defaultMetrics)];
        if (!list[idx]) return prev;
        list[idx] = { ...list[idx], [field]: stripHtml(val) };
        return { ...prev, operationalMetrics: list };
      });
    };

    return (
      <div className="closure-pages-container po-pages-container">
        <EditableCoverPage
          proposal={proposal}
          onUpdateField={onUpdateField}
          pageNumber={1}
          totalPages={2}
          paperClass="discovery-cover-paper po-cover-paper"
          defaultTitle="Project Closure & Hypercare Transition"
          defaultRef="IGC-ibunify-09-2026"
        />

        {/* PAGE 2: Metrics, Transition & Mutual Sign-Off */}
        <div className="preview-page-card">
          <div className="preview-page-card-header">
            <span>Page 2 of 2 · Closure & Hypercare Details</span>
          </div>
          <section className="discovery-content-paper po-content-paper">
            <img
              src={SAMPLE_LETTERHEAD_BASE64}
              className="letterhead-bg-img"
              alt="Letterhead Background"
            />
            <div className="letterhead-content-wrap">
              <div className="discovery-p2-body">
                {/* Section 1: Formal Project Closure Statement */}
                <div className="discovery-section-block">
                  <h2 className="discovery-section-title">1. FORMAL PROJECT CLOSURE STATEMENT</h2>
                  <div style={{
                    background: '#f8fafc',
                    padding: '12px 16px',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                    lineHeight: '1.6',
                    color: '#334155'
                  }}>
                    <EditableText
                      value={proposal.formalClosureStatement}
                      fallback={`This Project Closure Certificate formally confirms that the Phase-I deployment of the ibunify CRM Platform for ${proposal.preparedFor || '[Client Company Name]'} is complete and operational.`}
                      onChange={onUpdateField ? (val) => onUpdateField('formalClosureStatement', val) : undefined}
                    />
                  </div>
                </div>

                {/* Section 2: Operational Metrics Achieved */}
                <div className="discovery-section-block" style={{ marginTop: '14px' }}>
                  <h2 className="discovery-section-title">2. OPERATIONAL METRICS ACHIEVED</h2>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: '8px',
                    background: '#f8fafc',
                    padding: '16px 10px',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    textAlign: 'center'
                  }}>
                    {metrics.map((m, idx) => (
                      <div key={m.id || idx} style={{
                        borderRight: idx < metrics.length - 1 ? '1px solid #cbd5e1' : 'none',
                        padding: '0 6px'
                      }}>
                        <div style={{ fontSize: '24px', fontWeight: '800', color: '#0284c7', marginBottom: '4px', letterSpacing: '-0.02em' }}>
                          <EditableText value={m.value} onChange={onUpdateProposal ? (val) => updateMetric(idx, 'value', val) : undefined} singleLine={true} />
                        </div>
                        <div style={{ fontSize: '10px', fontWeight: '700', color: '#475569', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
                          <EditableText value={m.label} onChange={onUpdateProposal ? (val) => updateMetric(idx, 'label', val) : undefined} singleLine={true} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Section 3: Transition to Ongoing Support & Customer Success */}
                <div className="discovery-section-block" style={{ marginTop: '14px' }}>
                  <h2 className="discovery-section-title">3. TRANSITION TO ONGOING SUPPORT & CUSTOMER SUCCESS</h2>
                  <div style={{
                    background: '#f8fafc',
                    padding: '12px 16px',
                    borderRadius: '6px',
                    border: '1px solid #e2e8f0',
                    fontSize: '12px',
                    lineHeight: '1.6',
                    color: '#334155'
                  }}>
                    <p style={{ margin: '0 0 8px 0' }}>
                      <EditableText
                        value={proposal.supportTransitionText}
                        fallback="The project is transitioned from the Implementation Engineering Team to the Customer Success & Managed Support Practice under the SLA terms."
                        onChange={onUpdateField ? (val) => onUpdateField('supportTransitionText', val) : undefined}
                      />
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11.5px', color: '#1e293b' }}>
                      <div>
                        • <strong>Support Email:</strong>{' '}
                        <EditableText
                          value={proposal.supportEmail}
                          fallback="support@ibunify.com | Contact@iglobuscc.com"
                          onChange={onUpdateField ? (val) => onUpdateField('supportEmail', val) : undefined}
                          singleLine={true}
                          style={{ display: 'inline-block' }}
                        />
                      </div>
                      <div>
                        • <strong>Dedicated Success Manager:</strong>{' '}
                        <EditableText
                          value={proposal.dedicatedSuccessManager}
                          fallback="Ramyasree (ramyasree@iglobuscc.com)"
                          onChange={onUpdateField ? (val) => onUpdateField('dedicatedSuccessManager', val) : undefined}
                          singleLine={true}
                          style={{ display: 'inline-block' }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 4: Mutual Final Project Sign-off */}
                <div className="discovery-section-block" style={{ marginTop: '14px' }}>
                  <h2 className="discovery-section-title">4. MUTUAL FINAL PROJECT SIGN-OFF</h2>
                  <EditableSignoffGrid
                    proposal={proposal}
                    onUpdateField={onUpdateField}
                  />
                </div>
              </div>
            </div>

          </section>
        </div>
      </div>
    );
  }

  // 3-Page Custom Proposal Renderer
  const metrics = proposal.metrics || [
    { value: '< 1 Min', label: 'FIRST RESPONSE SPEED' },
    { value: '100%', label: 'LEAD ATTRIBUTION' },
    { value: '3x', label: 'FOLLOW-UP VELOCITY' },
    { value: '24/7', label: 'AI VOICE & CHAT' }
  ];

  const rawServicesOverview = proposal.servicesOverview !== undefined
    ? proposal.servicesOverview
    : [
        {
          id: 'so-a',
          key: 'A',
          title: 'Centralized Real Estate CRM',
          desc: 'Complete lead lifecycle tracking from Inquiry → Qualification → Site Visit → Negotiation → Booking & Closure.'
        },
        {
          id: 'so-b',
          key: 'B',
          title: 'Omnichannel Lead Ingestion',
          desc: 'Direct API ingestion from Meta Ads (CAPI), Google Ads, property portals (99acres/Housing), website forms, and walk-ins.'
        },
        {
          id: 'so-c',
          key: 'C',
          title: 'Closed-Loop Marketing Attribution',
          desc: 'Syncs qualified offline leads and site visits back to Google & Meta to continuously optimize ad spend and lower acquisition costs.'
        },
        {
          id: 'so-d',
          key: 'D',
          title: 'Executive CDR & Conversion Analytics',
          desc: 'Real-time team dashboards, call recordings, agent talk-time metrics, and pipeline conversion velocity reports.'
        }
      ];
  const servicesOverview = rawServicesOverview.filter(s => s && (s.title?.trim() || s.desc?.trim()));

  const aiCallingBullets = proposal.aiCallingBullets || [
    'Instant Inbound & Outbound Follow-up: Automatically dials new digital inquiries within seconds or follows up on missed calls.',
    'Intelligent Agent Handoff: Transfers hot, qualified prospects directly to human sales executives with full conversation transcripts.',
    '24/7 Availability & Multi-lingual Support: Ensures no inquiry goes unattended during late evenings, weekends, or holidays.'
  ];

  const aiCallingItems = proposal.aiCallingItems || [
    {
      id: 'ai-1',
      component: 'AI Voice Agent Engine',
      scope: 'Natural conversational voice agent, intent detection & CRM transcript sync',
      investment: 'Included in Setup'
    },
    {
      id: 'ai-2',
      component: 'AI Calling Usage',
      scope: 'Per completed incoming or outgoing conversational call',
      investment: '₹7 / call'
    }
  ];

  const cloudTelephonyBullets = proposal.cloudTelephonyBullets || [
    'Intelligent Call-to-Lead System: Inbound calls route to available agents first. Answering instantly triggers a lead profile in CRM.',
    'Dedicated Project Virtual Numbers: Assign unique tracking numbers for Meta Ads, Google Ads, hoardings, and portals.',
    'Hybrid After-Hours Routing: Automatically switches calls from the web system to sales agents\' mobile phones during non-office hours.',
    'Call Recording & CDR Analytics: Complete audit trail with secure storage, agent talk-time analytics, and disposition tagging.'
  ];

  const cloudTelephonyItems = proposal.cloudTelephonyItems || [
    {
      id: 'ct-1',
      component: 'Virtual Cloud Telephony Numbers',
      scope: 'Dedicated inbound/outbound virtual number with IVR and call recording',
      investment: '₹1,500 / Number / month'
    },
    {
      id: 'ct-2',
      component: 'Call-to-Lead Auto Ingestion Engine',
      scope: 'Real-time automatic lead record creation upon call connection',
      investment: 'Included in Setup'
    }
  ];

  const whatsappBullets = proposal.whatsappBullets || [
    'Instant Brochure & Price Sheet Dispatch: Automatically triggers WhatsApp brochures when leads submit inquiry forms.',
    'Automated Nurture Sequences: Triggers site-visit reminders, location pins, video walkthroughs, and payment milestone alerts.',
    'Unified Multi-Agent Inbox: Enables sales teams to chat with prospects from a single verified business number with full audit logs.',
    'Interactive Chatbot & Quick Replies: Pre-configured menus for instant responses to common buyer FAQs and project details.'
  ];

  const whatsappItems = proposal.whatsappItems || [
    {
      id: 'wa-1',
      component: 'WhatsApp Business Platform (API Engine)',
      scope: 'Official Meta Business API setup, template approvals & workflow engine',
      investment: '₹15,000 for 6 Months'
    },
    {
      id: 'wa-2',
      component: 'WhatsApp Message Wallet (Prepaid)',
      scope: 'Utility Message: ₹0.18 / message\nMarketing Message: ₹0.87 / message',
      investment: '₹10,000 Prepaid\n(Usage-based)'
    }
  ];

  const rawCommercialItemsProposal = proposal.commercialScheduleItems || [
    {
      id: 'cs-1',
      component: 'One-Time Setup & Implementation',
      scope: DEFAULT_COMMERCIAL_SCOPES[0],
      investment: '₹50,000 (One-Time)'
    },
    {
      id: 'cs-2',
      component: 'ibunify CRM User License',
      scope: DEFAULT_COMMERCIAL_SCOPES[1],
      investment: '₹2,500 / user / month'
    },
    {
      id: 'cs-3',
      component: 'WhatsApp Business Platform',
      scope: DEFAULT_COMMERCIAL_SCOPES[2],
      investment: '₹15,000 for 6 Months'
    },
    {
      id: 'cs-4',
      component: 'WhatsApp Message Wallet',
      scope: DEFAULT_COMMERCIAL_SCOPES[3],
      investment: '₹10,000 Prepaid'
    },
    {
      id: 'cs-5',
      component: 'Cloud Telephony Virtual Numbers',
      scope: DEFAULT_COMMERCIAL_SCOPES[4],
      investment: '₹1,500 / Number / mo'
    },
    {
      id: 'cs-6',
      component: 'AI Agent Calling',
      scope: DEFAULT_COMMERCIAL_SCOPES[5],
      investment: '₹7 / call'
    }
  ];

  const commercialScheduleItems = rawCommercialItemsProposal.map((item, idx) => ({
    ...item,
    component: item.component === 'One-Time Setup & Onboarding' ? 'One-Time Setup & Implementation' : item.component,
    scope: (item.scope && item.scope.trim()) ? item.scope : ((item.deliverables && item.deliverables.trim()) ? item.deliverables : (DEFAULT_COMMERCIAL_SCOPES[idx] || ''))
  }));

  const roadmapBullets = proposal.roadmapBullets || [
    'Week 1 (Kick-off & Ingestion): Account creation, role hierarchy setup, Meta CAPI & Google Ads integration.',
    'Week 2 (Telephony & WhatsApp): Virtual numbers provisioning, WhatsApp Business API templates, and routing logic.',
    'Week 3 (AI Agent & Testing): AI conversational script configuration, call-to-lead testing, and sandbox validation.',
    'Week 4 (Training & Go-Live): Sales team enablement, admin runbooks, UAT sign-off, and live production rollout.',
    'Support & SLA Commitment: Priority 1 (Critical) incidents resolved in < 30 minutes; dedicated Customer Success Lead.'
  ];

  const termsBullets = proposal.termsBullets || [
    'All prices are exclusive of applicable statutory GST / taxes (18%).',
    'Third-party usage (telephony minutes, WhatsApp message costs, AI calling) billed against actual wallet consumption.',
    'Invoices are payable within 30 days from date of submission (NET 30).'
  ];

  const headerLeft = proposal.headerLeft || 'ibunify CRM by iGLOBUS | Commercial & Services Proposal';
  const headerRight = proposal.headerRight || 'www.ibunify.com';
  const pageFootnote = proposal.pageFootnote || 'Confidential - ibunify (iGLOBUS Corporate Consulting)';

  return (
    <div className="proposal-pages-container custom-proposal-pages-container">
      <EditableCoverPage
        proposal={proposal}
        onUpdateField={onUpdateField}
        pageNumber={1}
        totalPages={3}
        paperClass="discovery-cover-paper custom-proposal-cover-paper"
        defaultTitle="Unified CRM, Communication & AI Sales Automation"
        defaultRef="IGC-ibunify-2026-088"
        showBadge={true}
        defaultBadge="SPECIALIZED COMMERCIAL & TECHNICAL PROPOSAL"
        showProposalMeta={true}
        showFooterBrand={false}
        preparedForHeading="PROPOSAL PREPARED FOR"
      />

      {/* PAGE 2: SCOPE & COSTING */}
      <div className="preview-page-card">
        <div className="preview-page-card-header">
          <span>Page 2 of 3 · Scope & Costing</span>
        </div>
        <section className="custom-proposal-page-paper">
          <img
            src={SAMPLE_LETTERHEAD_BASE64}
            className="letterhead-bg-img"
            alt="Letterhead Background"
          />
          <div className="letterhead-content-wrap">
            <div className="custom-proposal-watermark">ibunify CRM</div>
            <div className="custom-proposal-inner">
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {/* Section 1 */}
              <div className="discovery-section-block">
                <h2 className="discovery-section-title" style={{ fontSize: '12px', marginBottom: '2px' }}>
                  {proposal.part1Title || '1. ABOUT PRODUCT & SERVICES: THE POWER OF UNIFICATION'}
                </h2>
                <div className="discovery-section-text" style={{ marginBottom: '4px', fontSize: '11px', lineHeight: '1.38' }}>
                  {proposal.part1Description !== undefined
                    ? proposal.part1Description
                    : 'ibunify is an enterprise-grade CRM, communication, and sales automation platform engineered by iGLOBUS Corporate Consulting. Built specifically for high-velocity sales and real estate operations, ibunify solves the fragmentation between disparate marketing channels, delayed lead responses, and lack of follow-up ownership.'}
                </div>

                <div className="ctp-callout-box" style={{ margin: '4px 0', padding: '5px 8px', fontSize: '11px' }}>
                  <strong>{proposal.designPrincipleLabel || 'Design Principle:'}</strong>{' '}
                  {proposal.designPrincipleText !== undefined
                    ? proposal.designPrincipleText
                    : 'Connect the core before adding complexity. Ingest every lead, route every conversation instantly, automate follow-ups, and track conversions end-to-end.'}
                </div>

                <div className="ctp-metrics-grid" style={{ margin: '4px 0', gap: '5px' }}>
                  {metrics.map((m, idx) => (
                    <div key={idx} className="ctp-metric-card" style={{ padding: '5px 4px' }}>
                      <div className="ctp-metric-val" style={{ fontSize: '15px' }}>{m.value}</div>
                      <div className="ctp-metric-lbl" style={{ fontSize: '9px' }}>{m.label}</div>
                    </div>
                  ))}
                </div>

                <div style={{ fontWeight: '700', fontSize: '11.5px', color: '#0f2b6e', margin: '4px 0 2px 0' }}>
                  Integrated Platform Services Overview:
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '5px' }}>
                  {servicesOverview.map((item, idx) => (
                    <div key={item.id || item.key || idx} className="ctp-breakdown-card" style={{ padding: '4px 6px', margin: 0 }}>
                      <div className="ctp-breakdown-title" style={{ fontSize: '11px' }}>
                        {item.key || (['A','B','C','D','E','F','G','H','I','J'][idx] || (idx + 1))}. {item.title}
                      </div>
                      <div className="ctp-breakdown-features" style={{ fontSize: '10px', lineHeight: '1.3' }}>
                        {item.desc}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Section 2 */}
              <div className="discovery-section-block" style={{ marginTop: '2px' }}>
                <h2 className="discovery-section-title" style={{ fontSize: '12px', marginBottom: '2px' }}>2. AI CALLING SERVICES & COSTING</h2>
                <div className="discovery-section-text" style={{ marginBottom: '2px', fontSize: '10.5px' }}>
                  ibunify AI Agent Calling delivers automated, natural human-like voice conversations to qualify prospects, re-engage cold leads, and eliminate call latency:
                </div>
                <div className="discovery-bullet-list" style={{ marginBottom: '3px', gap: '1.5px' }}>
                  {aiCallingBullets.map((b, idx) => (
                    <div key={idx} className="discovery-bullet-item" style={{ fontSize: '10.5px', lineHeight: '1.3' }}>• {b}</div>
                  ))}
                </div>
                <table className="discovery-pipeline-table">
                  <thead>
                    <tr>
                      <th style={{ width: '32%', padding: '3px 6px', fontSize: '10.5px' }}>SERVICE COMPONENT</th>
                      <th style={{ width: '44%', padding: '3px 6px', fontSize: '10.5px' }}>SCOPE & DELIVERABLES</th>
                      <th style={{ width: '24%', padding: '3px 6px', fontSize: '10.5px', textAlign: 'right' }}>INVESTMENT (INR / ₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {aiCallingItems.map((item) => (
                      <tr key={item.id}>
                        <td style={{ padding: '3px 6px', fontSize: '10.5px' }}><strong>{item.component}</strong></td>
                        <td style={{ padding: '3px 6px', fontSize: '10.5px', color: '#475569' }}>{item.scope}</td>
                        <td style={{ padding: '3px 6px', fontSize: '10.5px', textAlign: 'right', fontWeight: '700', color: '#1e3a8a' }}>{item.investment}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Section 3 */}
              <div className="discovery-section-block" style={{ marginTop: '2px' }}>
                <h2 className="discovery-section-title" style={{ fontSize: '12px', marginBottom: '2px' }}>3. CLOUD TELEPHONY SERVICES & COSTING</h2>
                <div className="discovery-section-text" style={{ marginBottom: '2px', fontSize: '10.5px' }}>
                  Enterprise cloud telephony infrastructure integrated directly into the CRM to give complete control over lead communication:
                </div>
                <div className="discovery-bullet-list" style={{ marginBottom: '3px', gap: '1.5px' }}>
                  {cloudTelephonyBullets.map((b, idx) => (
                    <div key={idx} className="discovery-bullet-item" style={{ fontSize: '10.5px', lineHeight: '1.3' }}>• {b}</div>
                  ))}
                </div>
                <table className="discovery-pipeline-table">
                  <thead>
                    <tr>
                      <th style={{ width: '32%', padding: '3px 6px', fontSize: '10.5px' }}>SERVICE COMPONENT</th>
                      <th style={{ width: '44%', padding: '3px 6px', fontSize: '10.5px' }}>SCOPE & DELIVERABLES</th>
                      <th style={{ width: '24%', padding: '3px 6px', fontSize: '10.5px', textAlign: 'right' }}>INVESTMENT (INR / ₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cloudTelephonyItems.map((item) => (
                      <tr key={item.id}>
                        <td style={{ padding: '3px 6px', fontSize: '10.5px' }}><strong>{item.component}</strong></td>
                        <td style={{ padding: '3px 6px', fontSize: '10.5px', color: '#475569' }}>{item.scope}</td>
                        <td style={{ padding: '3px 6px', fontSize: '10.5px', textAlign: 'right', fontWeight: '700', color: '#1e3a8a' }}>{item.investment}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>
      </div>

      {/* PAGE 3: COMMERCIAL SCHEDULE, ROADMAP, TERMS & SIGN-OFF */}
      <div className="preview-page-card">
        <div className="preview-page-card-header">
          <span>Page 3 of 3 · Commercial Schedule, Terms & Sign-off</span>
        </div>
        <section className="custom-proposal-page-paper">
          <img
            src={SAMPLE_LETTERHEAD_BASE64}
            className="letterhead-bg-img"
            alt="Letterhead Background"
          />
          <div className="letterhead-content-wrap">
            <div className="custom-proposal-watermark">ibunify CRM</div>
            <div className="custom-proposal-inner">
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {/* Section 4 */}
              <div className="discovery-section-block">
                <h2 className="discovery-section-title" style={{ fontSize: '12px', marginBottom: '2px' }}>4. WHATSAPP AUTOMATION SERVICES & COSTING</h2>
                <div className="discovery-section-text" style={{ marginBottom: '2px', fontSize: '10.5px' }}>
                  Official Meta WhatsApp Business Platform integration turning chat conversations into high-converting customer journeys:
                </div>
                <div className="discovery-bullet-list" style={{ marginBottom: '2px', gap: '1.5px' }}>
                  {whatsappBullets.map((b, idx) => (
                    <div key={idx} className="discovery-bullet-item" style={{ fontSize: '10.5px', lineHeight: '1.3' }}>• {b}</div>
                  ))}
                </div>
                <table className="discovery-pipeline-table">
                  <thead>
                    <tr>
                      <th style={{ width: '32%', padding: '2.5px 5px', fontSize: '10.5px' }}>SERVICE COMPONENT</th>
                      <th style={{ width: '44%', padding: '2.5px 5px', fontSize: '10.5px' }}>SCOPE & DELIVERABLES</th>
                      <th style={{ width: '24%', padding: '2.5px 5px', fontSize: '10.5px', textAlign: 'right' }}>INVESTMENT (INR / ₹)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {whatsappItems.map((item) => (
                      <tr key={item.id}>
                        <td style={{ padding: '2.5px 5px', fontSize: '10.5px' }}><strong>{item.component}</strong></td>
                        <td style={{ padding: '2.5px 5px', fontSize: '10.5px', color: '#475569', whiteSpace: 'pre-line' }}>{item.scope}</td>
                        <td style={{ padding: '2.5px 5px', fontSize: '10.5px', textAlign: 'right', fontWeight: '700', color: '#1e3a8a', whiteSpace: 'pre-line' }}>{item.investment}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Section 5: Overall Commercial Investment Schedule */}
              <div className="discovery-section-block">
                <h2 className="discovery-section-title" style={{ fontSize: '12px', marginBottom: '2px' }}>5. OVERALL COMMERCIAL INVESTMENT SCHEDULE</h2>
                <table className="discovery-pipeline-table" style={{ tableLayout: (proposal.customTableColumns || []).length > 0 ? 'auto' : 'fixed' }}>
                  <thead>
                    <tr>
                      <th style={(proposal.customTableColumns || []).length > 0 ? { padding: '3px 5px', fontSize: '11px' } : { width: '34%', padding: '3px 5px', fontSize: '11px' }}>INVESTMENT COMPONENT</th>
                      <th style={(proposal.customTableColumns || []).length > 0 ? { padding: '3px 5px', fontSize: '11px' } : { width: '42%', padding: '3px 5px', fontSize: '11px' }}>COMMERCIAL MODEL & INCLUSIONS</th>
                      <th style={(proposal.customTableColumns || []).length > 0 ? { padding: '3px 5px', fontSize: '11px', textAlign: 'right' } : { width: '24%', padding: '3px 5px', fontSize: '11px', textAlign: 'right' }}>INVESTMENT (INR / ₹)</th>
                      {(proposal.customTableColumns || []).map((col, cIdx) => (
                        <th key={col.key} style={{ padding: '3px 5px', fontSize: '11px' }}>
                          <EditableText
                            value={col.label}
                            onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => ({
                              ...prev,
                              customTableColumns: (prev.customTableColumns || []).map((c, i) => i === cIdx ? { ...c, label: stripHtml(val) } : c)
                            })) : undefined}
                            singleLine={true}
                          />
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {commercialScheduleItems.map((item, cRowIdx) => (
                      <tr key={item.id}>
                        <td style={{ padding: '3px 5px', fontSize: '11px' }}>
                          <strong>
                            <EditableText
                              value={item.component}
                              onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => {
                                const list = [...(prev.commercialScheduleItems || rawCommercialItemsProposal)];
                                if (!list[cRowIdx]) return prev;
                                list[cRowIdx] = { ...list[cRowIdx], component: stripHtml(val) };
                                return { ...prev, commercialScheduleItems: list };
                              }) : undefined}
                              singleLine={true}
                            />
                          </strong>
                        </td>
                        <td style={{ padding: '3px 5px', fontSize: '11px', color: '#475569' }}>
                          <EditableText
                            value={item.scope}
                            onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => {
                              const list = [...(prev.commercialScheduleItems || rawCommercialItemsProposal)];
                              if (!list[cRowIdx]) return prev;
                              list[cRowIdx] = { ...list[cRowIdx], scope: stripHtml(val) };
                              return { ...prev, commercialScheduleItems: list };
                            }) : undefined}
                          />
                        </td>
                        <td style={{ padding: '3px 5px', fontSize: '11px', textAlign: 'right', fontWeight: '700', color: '#1e3a8a' }}>
                          <EditableText
                            value={item.investment}
                            onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => {
                              const list = [...(prev.commercialScheduleItems || rawCommercialItemsProposal)];
                              if (!list[cRowIdx]) return prev;
                              list[cRowIdx] = { ...list[cRowIdx], investment: stripHtml(val) };
                              return { ...prev, commercialScheduleItems: list };
                            }) : undefined}
                            singleLine={true}
                          />
                        </td>
                        {(proposal.customTableColumns || []).map((col) => (
                          <td key={col.key} style={{ padding: '3px 5px', fontSize: '11px' }}>
                            <EditableText
                              value={item[col.key] || ''}
                              placeholder="Enter value"
                              onChange={onUpdateProposal ? (val) => onUpdateProposal((prev) => {
                                const list = [...(prev.commercialScheduleItems || rawCommercialItemsProposal)];
                                if (!list[cRowIdx]) return prev;
                                list[cRowIdx] = { ...list[cRowIdx], [col.key]: stripHtml(val) };
                                return { ...prev, commercialScheduleItems: list };
                              }) : undefined}
                              singleLine={true}
                            />
                          </td>
                        ))}
                      </tr>
                    ))}
                    <tr style={{ background: '#f0f7ff', borderTop: '2px solid #2563eb' }}>
                      <td colSpan={2 + (proposal.customTableColumns || []).length} style={{ fontWeight: '800', color: '#1e3a8a', padding: '4px 5px', fontSize: '11px' }}>
                        Base Activation Package Total (Excl. Consumption & Lic.)
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '800', color: '#1e3a8a', padding: '4px 5px', fontSize: '11.5px' }}>
                        <EditableText value={proposal.baseActivationPackageTotal || proposal.basePackageTotal} fallback="₹75,000 + Wallet / Lic." onChange={onUpdateField ? (val) => onUpdateField('baseActivationPackageTotal', val) : undefined} singleLine={true} />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Section 6: Implementation Roadmap & SLA */}
              <div className="discovery-section-block" style={{ marginTop: '1px' }}>
                <h2 className="discovery-section-title" style={{ fontSize: '12px', marginBottom: '2px' }}>6. IMPLEMENTATION ROADMAP & SLA</h2>
                <div className="discovery-bullet-list" style={{ gap: '1.5px' }}>
                  {roadmapBullets.map((b, idx) => (
                    <div key={idx} className="discovery-bullet-item" style={{ fontSize: '11px', lineHeight: '1.3' }}>• {b}</div>
                  ))}
                </div>
              </div>

              {/* Section 7: Terms & Conditions */}
              <div className="discovery-section-block" style={{ marginTop: '1px' }}>
                <h2 className="discovery-section-title" style={{ fontSize: '12px', marginBottom: '2px' }}>7. TERMS & CONDITIONS</h2>
                <div className="discovery-bullet-list" style={{ gap: '1.5px' }}>
                  {termsBullets.map((b, idx) => (
                    <div key={idx} className="discovery-bullet-item" style={{ fontSize: '11px', lineHeight: '1.3' }}>• {b}</div>
                  ))}
                </div>
              </div>

              {/* Section 8: Acceptance & Signatures */}
              <div className="discovery-section-block" style={{ marginTop: '1px' }}>
                <h2 className="discovery-section-title" style={{ fontSize: '12px', marginBottom: '4px', borderBottom: '2px solid #0f2b6e', paddingBottom: '1px', display: 'inline-block' }}>
                  8. AUTHORIZATION & SIGN-OFF
                </h2>

                <EditableSignoffGrid
                  proposal={proposal}
                  onUpdateField={onUpdateField}
                  compact={true}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
      </div>
    </div>
  );
}

