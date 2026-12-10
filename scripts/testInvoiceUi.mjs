import { chromium } from 'playwright';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.js';
import { readFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', error => {
    // html2pdf's isolated document can reject sessionStorage access in headless Chrome;
    // it does not indicate an invoice rendering or editing failure.
    if (!String(error?.message || '').includes('Failed to read the \'sessionStorage\' property')) errors.push(error.stack);
  });
  await page.addInitScript(() => window.sessionStorage?.setItem('ibunify-sales-auth-v1', 'authenticated'));
  await page.goto(process.env.INVOICE_TEST_URL || 'http://127.0.0.1:5173/', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'Invoices' }).click();
  await page.locator('.invoice-workspace > .editor.panel').waitFor();
  const fixedToolbar = await page.evaluate(() => {
    const toolbar = document.querySelector('.invoice-form-toolbar');
    const fields = document.querySelector('.invoice-form-scroll');
    const before = toolbar.getBoundingClientRect().top;
    fields.scrollTop = fields.scrollHeight;
    return { movement: Math.abs(toolbar.getBoundingClientRect().top - before), fieldsScrolled: fields.scrollTop > 0 };
  });
  const editableLabel = page.locator('.invoice-editable-label .ProseMirror').first();
  await editableLabel.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Invoice reference');
  const directLabelText = await editableLabel.innerText();
  const descriptionCell = page.locator('.std-inv-table tbody td').nth(1);
  await descriptionCell.scrollIntoViewIfNeeded();
  const descriptionBox = await descriptionCell.boundingBox();
  await page.mouse.click(descriptionBox.x + descriptionBox.width / 2, descriptionBox.y + descriptionBox.height / 2);
  const blankCellFocused = await page.evaluate(() => ({ className: document.activeElement?.className || '', tag: document.activeElement?.tagName || '' }));
  const amountInput = page.locator('.invoice-amount-cell').first();
  await amountInput.click();
  await amountInput.fill('7777');
  const editedAmount = await amountInput.inputValue();
  await page.locator('.std-inv-table tbody td').first().click();
  await page.getByRole('button', { name: '＋ Column right' }).click();
  const columnCount = await page.locator('.std-inv-table').first().locator('thead th').count();
  await page.getByRole('button', { name: '↶ Undo' }).click();
  const undoCount = await page.locator('.std-inv-table').first().locator('thead th').count();
  await page.getByRole('button', { name: '↷ Redo' }).click();
  const redoCount = await page.locator('.std-inv-table').first().locator('thead th').count();
  const customColumn = await page.locator('.invoice-tool-select select[aria-label="Select invoice column"] option[value^="custom_"]').first().getAttribute('value');
  await page.getByLabel('Select invoice column').selectOption(customColumn);
  await page.getByRole('button', { name: '− Delete column' }).click();
  const deletedColumnCount = await page.locator('.std-inv-table').first().locator('thead th').count();
  await page.getByRole('button', { name: '↶ Undo' }).click();
  const restoredColumnCount = await page.locator('.std-inv-table').first().locator('thead th').count();
  await page.getByRole('button', { name: '＋ Row below' }).click();
  const newRowEditor = page.locator('.std-inv-item-desc .ProseMirror').nth(1);
  await newRowEditor.click();
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Typed directly in new row');
  const directRowText = await newRowEditor.innerText();
  const layouts = await page.locator('.standard-invoice-paper').evaluateAll(pages => pages.map(page => ({ rows: page.querySelectorAll('tbody tr').length, bottom: Math.round(page.querySelector('.std-inv-items-section').getBoundingClientRect().bottom - page.getBoundingClientRect().top), limit: Math.round(page.getBoundingClientRect().height - 160) })));
  const downloadPromise = page.waitForEvent('download', { timeout: 30000 });
  await page.getByRole('button', { name: 'Download PDF' }).click();
  const download = await downloadPromise;
  const pdfBytes = new Uint8Array(await readFile(await download.path()));
  const pdf = await pdfjsLib.getDocument({ data: pdfBytes }).promise;
  for (let index = 0; index < 16; index++) await page.getByRole('button', { name: '＋ Row below' }).click();
  await page.waitForFunction(() => {
    const pages = [...document.querySelectorAll('.standard-invoice-paper')];
    return pages.length > 1 && pages.every(page => {
      const body = page.querySelector('.letterhead-content-wrap');
      return body.scrollHeight <= body.clientHeight + 1;
    });
  }, { timeout: 20000 });
  const longLayout = await page.locator('.standard-invoice-paper').evaluateAll(pages => pages.map(page => ({
    rows: page.querySelectorAll('tbody tr').length,
    overflow: page.querySelector('.letterhead-content-wrap').scrollHeight > page.querySelector('.letterhead-content-wrap').clientHeight + 1
  })));
  await page.getByRole('button', { name: 'Preview', exact: true }).click();
  const previewState = { editorCount: await page.locator('.invoice-workspace > .editor.panel').count(), editableCount: await page.locator('.standard-invoice-paper input, .standard-invoice-paper .ProseMirror').count(), editButtonCount: await page.getByRole('button', { name: 'Edit mode' }).count() };
  await page.getByRole('button', { name: 'Edit mode' }).click();
  console.log(JSON.stringify({ fixedToolbar, previewState, columnCount, undoCount, redoCount, deletedColumnCount, restoredColumnCount, directLabelText, blankCellFocused, editedAmount, directRowText, pages: layouts, pdfPages: pdf.numPages, longLayout, errors }));
  if (!fixedToolbar.fieldsScrolled || fixedToolbar.movement > 1 || previewState.editorCount !== 0 || previewState.editableCount !== 0 || previewState.editButtonCount !== 1 || columnCount !== 6 || undoCount !== 5 || redoCount !== 6 || deletedColumnCount !== 5 || restoredColumnCount !== 6 || directLabelText.toLowerCase() !== 'invoice reference' || !String(blankCellFocused.className).includes('ProseMirror') || editedAmount !== '7777' || directRowText !== 'Typed directly in new row' || pdf.numPages !== layouts.length || longLayout.some(page => page.overflow) || errors.length) process.exitCode = 1;
} finally {
  await browser.close();
}
