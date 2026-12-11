import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  Document,
  Packer,
  Paragraph,
  Table,
  TableRow,
  TableCell,
  TextRun,
  WidthType,
  AlignmentType,
  BorderStyle,
  Header,
  Footer,
  PageNumber,
} from 'docx';

/**
 * Universal Dataset Exporter
 * Supports:
 * 1. Excel (.xlsx)
 * 2. Word (.docx) - Preserving tabular structure, borders, padding, and visibility
 * 3. PDF (.pdf) - Preserving landscape/portrait proportions, header, footer, and page numbers
 */

// Helper: trigger file download from Blob
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Export to Excel (.xlsx)
 */
export function exportToExcel({
  data = [],
  headers = [],
  sheetName = 'Registry Data',
  filename = 'BPUT_Export.xlsx',
}) {
  const ws = XLSX.utils.json_to_sheet(data, { header: headers.length ? headers : undefined });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, filename);
}

/**
 * Export to PDF (.pdf)
 */
export function exportToPDF({
  title = 'Biju Patnaik University of Technology (BPUT), Odisha',
  subtitle = 'Training & Placement Cell — Official Academic Registry',
  headers = [],
  rows = [], // Array of arrays matching headers: [ ['2101105', 'Aarav Sharma', 'CSE', ...], ... ]
  filename = 'BPUT_Document.pdf',
  orientation = null,
}) {
  const isLandscape = orientation ? orientation === 'landscape' : headers.length > 5;
  const doc = new jsPDF({
    orientation: isLandscape ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(135, 55, 49); // #873731 Konark Terracotta
  doc.rect(0, 0, pageWidth, 42, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(255, 255, 255);
  doc.text(title.toUpperCase(), pageWidth / 2, 22, { align: 'center' });

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(251, 191, 36); // #fbbf24 Gold
  doc.text(subtitle, pageWidth / 2, 34, { align: 'center' });

  // Metadata Row
  doc.setFontSize(8.5);
  doc.setTextColor(100, 80, 75);
  const dateStr = `Generated on: ${new Date().toLocaleString('en-IN')} | Directorate of Training & Placement`;
  doc.text(dateStr, 36, 58);

  // AutoTable
  autoTable(doc, {
    head: [headers],
    body: rows,
    startY: 68,
    margin: { left: 30, right: 30, bottom: 40 },
    theme: 'grid',
    headStyles: {
      fillColor: [135, 55, 49],
      textColor: [255, 255, 255],
      fontSize: 8.5,
      fontStyle: 'bold',
      halign: 'left',
      cellPadding: 5,
    },
    bodyStyles: {
      fontSize: 8,
      textColor: [43, 27, 23],
      cellPadding: 4.5,
      valign: 'middle',
    },
    alternateRowStyles: {
      fillColor: [255, 252, 242], // #fffcf2 Konark Ivory
    },
    tableLineColor: [200, 150, 62],
    tableLineWidth: 0.5,
    didDrawPage: data => {
      // Page Footer
      const str = `Page ${data.pageNumber} of ${doc.internal.getNumberOfPages()}`;
      doc.setFontSize(8);
      doc.setTextColor(135, 55, 49);
      doc.text(
        str,
        pageWidth - 36,
        doc.internal.pageSize.getHeight() - 16,
        { align: 'right' }
      );
      doc.text(
        'BPUT T&P Secretariat — Official Confidential Institutional Record',
        36,
        doc.internal.pageSize.getHeight() - 16
      );
    },
  });

  doc.save(filename);
}

/**
 * Export to Word (.docx)
 */
export async function exportToWord({
  title = 'Biju Patnaik University of Technology (BPUT)',
  subtitle = 'Training & Placement Cell — Institutional Roster',
  headers = [],
  rows = [], // Array of arrays matching headers
  filename = 'BPUT_Document.docx',
}) {
  const tableRows = [
    // Header Row
    new TableRow({
      tableHeader: true,
      children: headers.map(
        h =>
          new TableCell({
            shading: { fill: '873731' },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 1, color: '873731' },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: '873731' },
              left: { style: BorderStyle.SINGLE, size: 1, color: 'C8963E' },
              right: { style: BorderStyle.SINGLE, size: 1, color: 'C8963E' },
            },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    text: String(h),
                    bold: true,
                    color: 'FFFFFF',
                    size: 18, // 9pt
                  }),
                ],
              }),
            ],
          })
      ),
    }),
    // Data Rows
    ...rows.map(
      (r, rIdx) =>
        new TableRow({
          children: r.map(
            c =>
              new TableCell({
                shading: { fill: rIdx % 2 === 0 ? 'FFFFFF' : 'FFFCF2' },
                borders: {
                  top: { style: BorderStyle.SINGLE, size: 1, color: 'E5DCD3' },
                  bottom: { style: BorderStyle.SINGLE, size: 1, color: 'E5DCD3' },
                  left: { style: BorderStyle.SINGLE, size: 1, color: 'E5DCD3' },
                  right: { style: BorderStyle.SINGLE, size: 1, color: 'E5DCD3' },
                },
                children: [
                  new Paragraph({
                    children: [
                      new TextRun({
                        text: String(c ?? '—'),
                        size: 17, // 8.5pt
                        color: '2B1B17',
                      }),
                    ],
                  }),
                ],
              })
          ),
        })
    ),
  ];

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: 720, // 0.5 in
              right: 720,
              bottom: 720,
              left: 720,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: 'BPUT Training & Placement Cell — Institutional Document',
                    size: 15,
                    color: '873731',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'Page ' }),
                  new TextRun({ children: [PageNumber.CURRENT] }),
                  new TextRun({ text: ' of ' }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES] }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: title.toUpperCase(),
                bold: true,
                size: 26, // 13pt
                color: '873731',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [
              new TextRun({
                text: subtitle,
                bold: true,
                size: 20, // 10pt
                color: 'C8963E',
              }),
            ],
          }),
          new Paragraph({
            alignment: AlignmentType.LEFT,
            children: [
              new TextRun({
                text: `Generated on: ${new Date().toLocaleString('en-IN')} | Official University Record`,
                size: 16,
                color: '6B554E',
              }),
            ],
          }),
          new Paragraph({ text: '' }), // Spacing
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: tableRows,
          }),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  downloadBlob(blob, filename);
}

/**
 * Universal multi-format exporter
 */
export async function exportDataset({
  format = 'excel', // 'excel' | 'word' | 'pdf'
  data = [], // Array of row objects: [{ name: '...', ... }]
  fieldDefinitions = [], // [{ label: 'Full Name', key: 'name' }, ...]
  title = 'Biju Patnaik University of Technology (BPUT)',
  subtitle = 'Training & Placement Institutional Roster',
  filenamePrefix = 'BPUT_Export',
  sheetName = 'Students',
}) {
  const timestamp = Date.now();
  const headers = fieldDefinitions.map(f => f.label);

  const resolveFieldValue = (item, f) => {
    switch (f.key) {
      case 'regno':
        return item.regno || item.regNo || '—';
      case 'name':
        return item.name || '—';
      case 'pathway':
        return item.educationPathway || item.pathway || '12th Regular';
      case 'fatherName':
        return item.fatherName || '—';
      case 'gender':
        return item.gender || '—';
      case 'category':
        return item.category || '—';
      case 'dob':
        return item.dob ? String(item.dob).split('T')[0] : '—';
      case 'degree':
        return item.degree || 'B.Tech';
      case 'branch':
        return item.branch || '—';
      case 'passYear':
        return item.passYear || item.batch || '—';
      case 'graduationDate':
        if (item.graduationDate) return String(item.graduationDate).split('T')[0];
        if (item.passYear || item.batch) {
          const yr = Number(item.passYear || item.batch);
          const isDual = String(item.degree || '').toLowerCase().includes('dual');
          return `${isDual ? yr + 1 : yr}-06-30`;
        }
        return '—';
      case 'academicYear':
        return item.academicYear != null ? item.academicYear : '—';
      case 'specialization':
        return item.specialization || '—';
      case 'degreeStatus':
        return item.degreeStatus || '—';
      case 'tenthPercent':
        return item.tenthPercent != null ? item.tenthPercent : (item.tenth != null ? item.tenth : '—');
      case 'twelfthPercent':
        return item.twelfthPercent != null ? item.twelfthPercent : (item.twelfth != null ? item.twelfth : '—');
      case 'diplomaPercent':
        return item.diplomaPercent != null ? item.diplomaPercent : (item.diploma != null ? item.diploma : '—');
      case 'cgpa':
        return item.cgpa != null ? Number(item.cgpa).toFixed(2) : '—';
      case 'bputPercentage':
        if (item.bputPercentage != null) return `${Number(item.bputPercentage).toFixed(2)}%`;
        if (item.cgpa) return `${Math.max(0, Math.round((Number(item.cgpa) - 0.5) * 1000) / 100)}%`;
        return '—';
      case 'sem1Sgpa': return item.sem1Sgpa || '—';
      case 'sem2Sgpa': return item.sem2Sgpa || '—';
      case 'sem3Sgpa': return item.sem3Sgpa || '—';
      case 'sem4Sgpa': return item.sem4Sgpa || '—';
      case 'sem5Sgpa': return item.sem5Sgpa || '—';
      case 'sem6Sgpa': return item.sem6Sgpa || '—';
      case 'sem7Sgpa': return item.sem7Sgpa || '—';
      case 'sem8Sgpa': return item.sem8Sgpa || '—';
      case 'sem9Sgpa': return item.sem9Sgpa || '—';
      case 'sem10Sgpa': return item.sem10Sgpa || '—';
      case 'backlogs':
        return item.activeBacklogs ?? item.backlogs ?? item.backlog ?? 0;
      case 'historicalBacklogs':
        return item.historicalBacklogs ?? 0;
      case 'yearGap':
        return item.yearGap ?? item.gap ?? 0;
      case 'status':
        return item.status || item.placementStatus || 'Eligible';
      case 'selection':
        return item.selection || item.selectedCompany || '—';
      case 'pkg':
        return (item.pkg != null && item.pkg !== '') ? item.pkg : (item.offeredCTC ?? 0);
      case 'ctcTier':
        return item.ctcTier || (Number(item.pkg || item.offeredCTC) >= 10 ? 'Super Dream' : Number(item.pkg || item.offeredCTC) >= 6 ? 'Dream' : 'Regular');
      case 'baseFixedPay':
        return item.baseFixedPay ?? '—';
      case 'jobrole':
        return item.jobrole || item.jobRole || '—';
      case 'offerDate':
        return item.offerDate || item.pdate ? String(item.offerDate || item.pdate).split('T')[0] : '—';
      case 'offerLetterReleased':
        return item.offerLetterReleased || '—';
      case 'hostOrganisation':
        return item.hostOrganisation || '—';
      case 'placementRiskStatus':
        return item.placementRiskStatus || '—';
      case 'companiesApplied':
        return item.companiesApplied ?? '—';
      case 'gateQualified':
        return item.gateQualified || '—';
      case 'aictePgScholarship':
        if (item.aictePgScholarship) return item.aictePgScholarship;
        if (String(item.degree || '').toLowerCase().includes('m.tech')) {
          return item.gateQualified === 'Yes' || Number(item.gateQualified) > 0 ? 'Active (₹12,400/mo)' : 'Not Applicable';
        }
        return '—';
      case 'researchPaper':
        if (item.researchPublication && String(item.researchPublication).trim() !== '') return item.researchPublication;
        return item.researchPaper === true || item.researchPublication === 'Yes' || String(item.researchPaper).toLowerCase() === 'yes' ? 'Published' : 'No';
      case 'thesisTopic':
        return item.thesisTopic || '—';
      case 'facultyEvaluator':
        return item.facultyEvaluator || item.mentor || '—';
      case 'internshipsCompleted':
        return item.internshipsCompleted ?? 0;
      case 'trainingAttended':
        return item.trainingAttended || '—';
      case 'certifications':
        return item.certifications || '—';
      case 'skills':
        return item.skills || '—';
      case 'remarks':
        return item.remarks || '—';
      case 'mobile':
        return item.mobile || '—';
      case 'email':
        return item.email || '—';
      case 'whatsappOptIn':
        return item.whatsappOptIn !== false ? 'Yes' : 'No';
      default:
        return item[f.key] ?? '—';
    }
  };

  const rows = data.map(item => fieldDefinitions.map(f => resolveFieldValue(item, f)));

  if (format === 'excel') {
    const excelRows = data.map(item => {
      const obj = {};
      fieldDefinitions.forEach(f => {
        obj[f.label] = resolveFieldValue(item, f);
      });
      return obj;
    });
    exportToExcel({
      data: excelRows,
      headers,
      sheetName,
      filename: `${filenamePrefix}_${timestamp}.xlsx`,
    });
  } else if (format === 'pdf') {
    exportToPDF({
      title,
      subtitle,
      headers,
      rows,
      filename: `${filenamePrefix}_${timestamp}.pdf`,
    });
  } else if (format === 'word' || format === 'docx') {
    await exportToWord({
      title,
      subtitle,
      headers,
      rows,
      filename: `${filenamePrefix}_${timestamp}.docx`,
    });
  }
}
