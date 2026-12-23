import { productName } from '@/design-system/brand';
import { profileApi } from '@/services';
import type { ManufacturerAnalytics } from '@/types';
import type jsPDF from 'jspdf';

type AnalyticsQueryParams = {
  range?: '7' | '30' | '90' | 'custom';
  startDate?: string;
  endDate?: string;
};

const BRAND = {
  primary: [47, 125, 255] as [number, number, number],
  primaryDark: [37, 99, 235] as [number, number, number],
  slate: [100, 116, 139] as [number, number, number],
  slateLight: [241, 245, 249] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  emerald: [16, 185, 129] as [number, number, number],
  rose: [244, 63, 94] as [number, number, number],
};

function formatRangeLabel(params: AnalyticsQueryParams): string {
  if (params.range === 'custom' && params.startDate && params.endDate) {
    return `${params.startDate} to ${params.endDate}`;
  }
  if (params.range === '7') return 'Last 7 days';
  if (params.range === '90') return 'Last 90 days';
  return 'Last 30 days';
}

function formatGrowth(value: number): string {
  return `${value >= 0 ? '+' : ''}${value}% vs previous period`;
}

async function fetchAnalyticsExportData(queryParams: AnalyticsQueryParams) {
  const retailersRes = await profileApi.getAnalyticsRetailers(queryParams);
  return { retailers: retailersRes.data.data };
}

function safeFilePeriod(start: string) {
  return start.replace(/[^\d-]/g, '');
}

function ensureSpace(doc: jsPDF, y: number, needed = 24): number {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (y + needed > pageHeight - 18) {
    doc.addPage();
    return 20;
  }
  return y;
}

function drawSectionTitle(doc: jsPDF, title: string, y: number): number {
  let cursor = ensureSpace(doc, y, 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(title, 14, cursor);
  doc.setDrawColor(...BRAND.primary);
  doc.setLineWidth(0.6);
  doc.line(14, cursor + 2, 196, cursor + 2);
  return cursor + 10;
}

function tableStyles() {
  return {
    headStyles: {
      fillColor: BRAND.primary,
      textColor: BRAND.white,
      fontStyle: 'bold' as const,
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59] as [number, number, number],
    },
    alternateRowStyles: {
      fillColor: BRAND.slateLight,
    },
    margin: { left: 14, right: 14 },
  };
}

function drawReportHeader(doc: jsPDF, companyName: string, periodLabel: string) {
  doc.setFillColor(...BRAND.primary);
  doc.rect(0, 0, 210, 36, 'F');

  doc.setTextColor(...BRAND.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(productName, 14, 14);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'normal');
  doc.text('Analytics Report', 14, 22);

  doc.setFontSize(9);
  doc.text(companyName, 14, 29);

  doc.setFont('helvetica', 'bold');
  doc.text(periodLabel, 196, 14, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated ${new Date().toLocaleString()}`, 196, 22, { align: 'right' });
}

export async function exportAnalyticsReportPdf(
  analytics: ManufacturerAnalytics,
  queryParams: AnalyticsQueryParams,
  companyName = 'Manufacturer',
) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const { retailers } = await fetchAnalyticsExportData(queryParams);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const periodLabel = formatRangeLabel(queryParams);
  const rangeText = `${analytics.range.start} to ${analytics.range.end} (${analytics.range.days} days)`;

  drawReportHeader(doc, companyName, periodLabel);

  let y = 46;

  y = drawSectionTitle(doc, 'Executive Summary', y);
  autoTable(doc, {
    startY: y,
    ...tableStyles(),
    head: [['Metric', 'Value', 'Change vs previous period']],
    body: [
      ['Downloads', analytics.kpis.downloads.value.toLocaleString(), formatGrowth(analytics.kpis.downloads.growth)],
      ['Shares', analytics.kpis.shares.value.toLocaleString(), formatGrowth(analytics.kpis.shares.growth)],
      [
        'Active Retailers',
        analytics.kpis.activeRetailers.value.toLocaleString(),
        formatGrowth(analytics.kpis.activeRetailers.growth),
      ],
      [
        'Total Reach',
        analytics.kpis.campaignReach.value.toLocaleString(),
        formatGrowth(analytics.kpis.campaignReach.growth),
      ],
    ],
  });
  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  y = drawSectionTitle(doc, 'Engagement Funnel', y);
  autoTable(doc, {
    startY: y,
    ...tableStyles(),
    head: [['Stage', 'Count', 'Conversion']],
    body: [
      ['Templates Published', analytics.funnel.templatesPublished.toLocaleString(), '100%'],
      ['Retailers Assigned', analytics.funnel.retailersAssigned.toLocaleString(), '100%'],
      [
        'Downloads',
        analytics.funnel.downloads.toLocaleString(),
        `${analytics.funnel.conversions.downloadsFromAssigned}%`,
      ],
      ['Shares', analytics.funnel.shares.toLocaleString(), `${analytics.funnel.conversions.sharesFromDownloads}%`],
    ],
  });
  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  y = drawSectionTitle(doc, 'Daily Performance Trends', y);
  autoTable(doc, {
    startY: y,
    ...tableStyles(),
    head: [['Date', 'Downloads', 'Shares']],
    body: analytics.trends.map((row) => [
      row.date,
      row.downloads.toLocaleString(),
      row.shares.toLocaleString(),
    ]),
  });
  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  y = drawSectionTitle(doc, `All Retailers (${retailers.retailers.length})`, y);
  autoTable(doc, {
    startY: y,
    ...tableStyles(),
    head: [['Rank', 'Retailer', 'Downloads', 'Shares', 'Engagement']],
    body: retailers.retailers.map((r) => [
      String(r.rank),
      r.name,
      r.downloads.toLocaleString(),
      r.shares.toLocaleString(),
      String(r.engagementScore),
    ]),
  });
  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(...BRAND.slate);
    doc.text(`${productName} Analytics • ${rangeText}`, 14, 290);
    doc.text(`Page ${i} of ${pageCount}`, 196, 290, { align: 'right' });
  }

  const safePeriod = safeFilePeriod(analytics.range.start);
  doc.save(`mirror-analytics-${safePeriod}.pdf`);
}

export async function exportAnalyticsReportExcel(
  analytics: ManufacturerAnalytics,
  queryParams: AnalyticsQueryParams,
  companyName = 'Manufacturer',
) {
  const { retailers } = await fetchAnalyticsExportData(queryParams);
  const { utils, writeFile } = await import('xlsx');

  const periodLabel = formatRangeLabel(queryParams);
  const rangeText = `${analytics.range.start} to ${analytics.range.end} (${analytics.range.days} days)`;

  const overview = utils.aoa_to_sheet([
    [`${productName} Analytics Report`],
    ['Company', companyName],
    ['Period', periodLabel],
    ['Date range', rangeText],
    ['Generated', new Date().toLocaleString()],
    [],
    ['Metric', 'Value', 'Change vs previous period'],
    ['Downloads', analytics.kpis.downloads.value, formatGrowth(analytics.kpis.downloads.growth)],
    ['Shares', analytics.kpis.shares.value, formatGrowth(analytics.kpis.shares.growth)],
    ['Active Retailers', analytics.kpis.activeRetailers.value, formatGrowth(analytics.kpis.activeRetailers.growth)],
    ['Total Reach', analytics.kpis.campaignReach.value, formatGrowth(analytics.kpis.campaignReach.growth)],
  ]);

  const funnel = utils.aoa_to_sheet([
    ['Stage', 'Count', 'Conversion'],
    ['Templates Published', analytics.funnel.templatesPublished, '100%'],
    ['Retailers Assigned', analytics.funnel.retailersAssigned, '100%'],
    ['Downloads', analytics.funnel.downloads, `${analytics.funnel.conversions.downloadsFromAssigned}%`],
    ['Shares', analytics.funnel.shares, `${analytics.funnel.conversions.sharesFromDownloads}%`],
  ]);

  const trends = utils.json_to_sheet(
    analytics.trends.map((row) => ({
      Date: row.date,
      Downloads: row.downloads,
      Shares: row.shares,
    })),
  );

  const retailersSheet = utils.json_to_sheet(
    retailers.retailers.map((r) => ({
      Rank: r.rank,
      Retailer: r.name,
      Downloads: r.downloads,
      Shares: r.shares,
      Engagement: r.engagementScore,
    })),
  );

  const workbook = utils.book_new();
  utils.book_append_sheet(workbook, overview, 'Overview');
  utils.book_append_sheet(workbook, funnel, 'Funnel');
  utils.book_append_sheet(workbook, trends, 'Daily Trends');
  utils.book_append_sheet(workbook, retailersSheet, 'Retailers');

  writeFile(workbook, `mirror-analytics-${safeFilePeriod(analytics.range.start)}.xlsx`);
}
