import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { formatArea, formatLen, formatMoney, getRoomPaint } from './calculations';

function buildRoomInventorySummary(r) {
  const fx = r.fixtures || {};
  const parts = [];
  const doorCount = fx.doors ? fx.doors.length : ['balcony', 'parking', 'pool', 'shed', 'veranda'].includes(r.type) ? 0 : 1;
  const winCount = fx.windows ? fx.windows.length : ['balcony', 'parking', 'pool', 'shed', 'veranda'].includes(r.type) ? 0 : 1;
  if (doorCount > 0) parts.push(`${doorCount} Door${doorCount > 1 ? 's' : ''}`);
  if (winCount > 0) parts.push(`${winCount} Win${winCount > 1 ? 's' : ''}`);
  const wbCount = (fx.wardrobes || []).length + (r.type === 'bedroom' ? (fx.wardrobeCount ?? 1) : 0);
  if (wbCount > 0) parts.push(`${wbCount} Wardrobe${wbCount > 1 ? 's' : ''}`);
  if ((fx.bedCount ?? (r.type === 'bedroom' ? 1 : 0)) > 0) parts.push(`${fx.bedCount ?? 1} ${fx.bedSize || 'King'} Bed`);
  if ((fx.tvSizeInch || 0) > 0) parts.push(`${fx.tvSizeInch}" TV`);
  if (fx.showcaseStyle && fx.showcaseStyle !== 'none') parts.push(`Showcase(${fx.showcaseStyle})`);
  if ((fx.sofaCount ?? (r.type === 'living' || r.type === 'hall' ? 1 : 0)) > 0) parts.push(`${fx.sofaCount ?? 1} Sofa`);
  if ((fx.diningSeats ?? (r.type === 'dining' ? 6 : 0)) > 0) parts.push(`${fx.diningSeats ?? 6}P Dining`);
  if (fx.fridge) parts.push('Fridge');
  if (fx.washingMachine) parts.push('Washer');
  if (fx.aquarium) parts.push('Aquarium');
  if (fx.birdCage) parts.push('Bird Cage');
  return parts.length > 0 ? parts.join(', ') : 'Basic Empty Space';
}

async function svgToPngDataUrl(svgElement) {
  if (!svgElement) return null;
  try {
    const clone = svgElement.cloneNode(true);
    const serializer = new XMLSerializer();
    const svgStr = serializer.serializeToString(clone);
    const blob = new Blob([svgStr], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = reject;
      img.src = url;
    });

    const canvas = document.createElement('canvas');
    canvas.width = 1400;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#061224';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const scale = Math.min(canvas.width / (img.width || 1200), canvas.height / (img.height || 800));
    const dw = (img.width || 1200) * scale;
    const dh = (img.height || 800) * scale;
    ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);

    URL.revokeObjectURL(url);
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

export async function exportToPDF({
  activePart,
  project,
  siteMetrics,
  structural,
  mep,
  boq,
  welding,
  weldingCalc,
  canvas3DDataUrl,
  blueprintSvgElement,
}) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const cur = project.currency || 'USD';
  const unit = project.unit || 'ft';

  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, 210, 34, 'F');
  doc.setFillColor(245, 158, 11);
  doc.rect(0, 33, 210, 1.5, 'F');

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('ARCHISTEEL CAD PRO', 14, 15);

  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.setFont('helvetica', 'normal');
  doc.text(
    activePart === 'construction'
      ? 'Architectural 3D/2D CAD Blueprint, Structural & Construction Quotation'
      : 'Welding & Steel Fabrication Shop Drawing, Hardware & Quotation',
    14,
    22
  );
  doc.text(`Date: ${new Date().toLocaleDateString()}`, 165, 15);
  doc.text(`Currency: ${cur}`, 165, 22);

  let y = 42;

  if (activePart === 'construction') {
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(`${project.projectName} (${project.clientName})`, 14, y);
    y += 7;

    autoTable(doc, {
      startY: y,
      head: [['Site & Structural Parameter', 'Value', 'MEP & Tanks', 'Value']],
      body: [
        ['Plot Dimensions', `${formatLen(project.plot.width, unit)} × ${formatLen(project.plot.depth, unit)}`, 'Levels', `${project.structure.hasBasement ? 'Basement + ' : ''}${project.structure.floors} Story`],
        ['Plot Area', formatArea(siteMetrics.plotAreaSqFt, unit), 'RCC Pillars Required', `${structural.pillarCount} Columns (${project.structure.pillarSizeInch}"×${project.structure.pillarSizeInch}")`],
        ['Total Built-Up Area', formatArea(siteMetrics.totalBuiltUpSqFt, unit), 'Total Concrete / Rods', `${structural.totalConcreteM3.toFixed(1)} m³ / ${Math.round(structural.totalRebarKg)} kg`],
        ['Ground Coverage / FAR', `${siteMetrics.groundCoveragePct.toFixed(1)}% / ${siteMetrics.achievedFAR.toFixed(2)}`, 'Roof / UG Tanks', `${project.structure.rooftopTank?.enabled ? `${project.structure.rooftopTank.capacityLiters}L` : 'No'} / ${project.structure.undergroundTank?.enabled ? `${project.structure.undergroundTank.capacityLiters}L` : 'No'}`],
        ['Electrical Load & Conduits', `${mep.estimatedLoadKW} kW • ${mep.electricalConduitFt} ft PVC (${mep.totalElectricalPoints} pts)`, 'Electrician Total', formatMoney(boq.electricianCostUSD, cur)],
        ['Water / Sewer / Gutter Pipes', `${mep.waterSupplyPipeFt}ft / ${mep.drainagePipeFt}ft / ${mep.gutterPipeFt}ft`, 'Plumber & Gutter Total', formatMoney(boq.plumberCostUSD, cur)],
        ['Carpenter Woodwork & Doors', `${(project.rooms || []).reduce((s, r) => s + (r.fixtures?.wardrobes?.length || 0), 0)} Custom Wardrobes`, 'Carpenter Work Total', formatMoney(boq.carpenterCostUSD || 0, cur)],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [245, 158, 11], fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 2.5 },
    });

    y = doc.lastAutoTable.finalY + 8;

    if (canvas3DDataUrl) {
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('3D Architectural CAD Perspective Render', 14, y);
      y += 3;
      doc.addImage(canvas3DDataUrl, 'PNG', 14, y, 182, 88);
      y += 93;
    }

    const svgPng = await svgToPngDataUrl(blueprintSvgElement);
    if (svgPng) {
      if (y > 195) {
        doc.addPage();
        y = 16;
      }
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('2D Dimensioned CAD Floorplan & Structural Grid', 14, y);
      y += 3;
      doc.addImage(svgPng, 'PNG', 14, y, 182, 92);
    }

    doc.addPage();
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text('Itemized Construction Quotation (Bill of Quantities)', 14, 16);

    autoTable(doc, {
      startY: 22,
      head: [['Category', 'Work Description', 'Qty', 'Unit', 'Rate', 'Amount']],
      body: [
        ...boq.items.map((item) => [
          item.category,
          item.item,
          item.qty.toLocaleString(),
          item.unit,
          formatMoney(item.rateUSD, cur),
          formatMoney(item.totalUSD, cur),
        ]),
        ['', 'Subtotal', '', '', '', formatMoney(boq.subtotalUSD, cur)],
        ['', `Tax / Contingency (${boq.taxPct}%)`, '', '', '', formatMoney(boq.taxUSD, cur)],
        ['', 'GRAND TOTAL ESTIMATE', '', '', '', formatMoney(boq.grandTotalUSD, cur)],
      ],
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: [245, 158, 11], fontSize: 8.5 },
      styles: { fontSize: 8, cellPadding: 2.3 },
    });

    let y2 = doc.lastAutoTable.finalY + 10;
    if (y2 > 205) {
      doc.addPage();
      y2 = 16;
    }
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Small Construction Materials Takeoff (Cement, Rods, Sand, Wire, Putty)', 14, y2);

    autoTable(doc, {
      startY: y2 + 4,
      head: [['Group', 'Material Item', 'Qty', 'Unit', 'Unit Rate', 'Est. Cost']],
      body: boq.smallMaterials.map((sm) => [
        sm.group,
        sm.name,
        sm.qty.toLocaleString(),
        sm.unit,
        formatMoney(sm.rateUSD || 0, cur),
        formatMoney(sm.totalUSD || 0, cur),
      ]),
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
      styles: { fontSize: 7.5, cellPadding: 2 },
    });

    doc.autoTable && null;
    let yRooms = doc.lastAutoTable.finalY + 10;
    if (yRooms > 205) {
      doc.addPage();
      yRooms = 16;
    }
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Complete Room-by-Room Plan Schedule (Dimensions, Paint, Carpenter & Fixtures)', 14, yRooms);

    autoTable(doc, {
      startY: yRooms + 4,
      head: [['Floor', 'Room', 'Size (L×W×H)', 'Wall Paint', 'Doors, Wardrobes, Fixtures & MEP']],
      body: project.rooms.map((r) => [
        r.floor === -1 ? 'B1' : r.floor === 0 ? 'G' : `F${r.floor}`,
        r.name,
        `${formatLen(r.width, unit)} × ${formatLen(r.depth, unit)} × ${formatLen(r.height || 10, unit)}`,
        getRoomPaint(r, project.paintConfig).name,
        `${buildRoomInventorySummary(r)} • ${r.electrical?.lights || 0}L/${r.electrical?.fans || 0}F/${r.electrical?.ac || 0}AC`,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [245, 158, 11], fontSize: 7.5 },
      styles: { fontSize: 7, cellPadding: 1.8 },
    });

    doc.save(`${project.projectName.replace(/\s+/g, '_')}_CAD_Quotation.pdf`);
  } else {
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.text(`Welding & Metal Fabrication: ${welding.name}`, 14, y);
    y += 7;

    autoTable(doc, {
      startY: y,
      head: [['Specification', 'Value', 'Engineering Metric', 'Value']],
      body: [
        ['Dimensions (W × H)', `${welding.widthFt} ft × ${welding.heightFt} ft`, 'Total Steel Weight', `${weldingCalc.totalWeightKg.toFixed(1)} kg`],
        ['Frame Section', weldingCalc.frameProfile.name, 'Total Steel Length', `${weldingCalc.totalSteelLengthFt.toFixed(1)} ft`],
        ['Infill Section', weldingCalc.infillProfile.name, 'Welding Electrodes', `${weldingCalc.weldingRodsKg} kg`],
        ['Grill Pattern & Spacing', `${(welding.grillPattern || 'vertical').toUpperCase()} @ ${welding.barSpacingIn}"`, 'Grand Total Quote', formatMoney(weldingCalc.grandTotalUSD, cur)],
        ['Finish Coating', weldingCalc.paint.name, 'Install + Hardware', formatMoney((weldingCalc.hardwareCostUSD || 0) + (weldingCalc.installFeeUSD || 0), cur)],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], textColor: [56, 189, 248], fontSize: 8.5 },
      styles: { fontSize: 8.5, cellPadding: 2.5 },
    });

    y = doc.lastAutoTable.finalY + 8;

    if (canvas3DDataUrl) {
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('3D Welding Fabrication Model Preview', 14, y);
      y += 3;
      doc.addImage(canvas3DDataUrl, 'PNG', 14, y, 182, 85);
      y += 90;
    }

    const weldSvgPng = await svgToPngDataUrl(blueprintSvgElement);
    if (weldSvgPng) {
      if (y > 190) {
        doc.addPage();
        y = 16;
      }
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text('2D Front View Fabrication & Grill Shop Drawing', 14, y);
      y += 3;
      doc.addImage(weldSvgPng, 'PNG', 14, y, 182, 85);
    }

    doc.addPage();
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Steel Cut-List & Welding Quotation', 14, 16);

    autoTable(doc, {
      startY: 22,
      head: [['Component', 'Profile', 'Cut Length', 'Qty', 'Total Wt (kg)', 'Material Cost']],
      body: [
        ...weldingCalc.cutList.map((c) => [
          c.part,
          c.profile,
          `${c.lengthFt} ft`,
          c.qty,
          c.totalWeightKg.toFixed(1),
          formatMoney(c.materialCostUSD, cur),
        ]),
        ['Hardware (Gear Box / Rollers / Hinges / Bolts)', '-', '-', '-', '-', formatMoney(weldingCalc.hardwareCostUSD, cur)],
        ['Roof / Glass / Laser Panel', welding.roofSheetType || '-', '-', '-', '-', formatMoney(weldingCalc.sheetCostUSD + weldingCalc.laserPanelCostUSD, cur)],
        ['Rods, Discs, Primer, Paint & Thinner', `${weldingCalc.weldingRodsKg} kg rods`, '-', '-', '-', formatMoney(weldingCalc.consumablesCostUSD + weldingCalc.paintCostUSD, cur)],
        ['Fabrication Labor & Site Installation', `${weldingCalc.totalWeightKg.toFixed(1)} kg`, '-', '-', '-', formatMoney(weldingCalc.fabricationLaborUSD + weldingCalc.installFeeUSD, cur)],
        ['', 'GRAND TOTAL WELDING QUOTE', '', '', `${weldingCalc.totalWeightKg.toFixed(1)} kg`, formatMoney(weldingCalc.grandTotalUSD, cur)],
      ],
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: [56, 189, 248], fontSize: 8.5 },
      styles: { fontSize: 8, cellPadding: 2.3 },
    });

    const yWeld2 = doc.lastAutoTable.finalY + 8;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Small Fabrication Hardware & Consumables Takeoff', 14, yWeld2);

    autoTable(doc, {
      startY: yWeld2 + 4,
      head: [['Consumable / Hardware Item', 'Qty', 'Unit']],
      body: weldingCalc.smallMaterials.map((sm) => [sm.name, sm.qty, sm.unit]),
      theme: 'grid',
      headStyles: { fillColor: [30, 41, 59], fontSize: 8 },
      styles: { fontSize: 8, cellPadding: 2 },
    });

    doc.save(`${welding.name.replace(/\s+/g, '_')}_Welding_Quote.pdf`);
  }
}

export function exportToExcel({
  project,
  siteMetrics,
  structural,
  mep,
  boq,
  welding,
  weldingCalc,
}) {
  const wb = XLSX.utils.book_new();
  const cur = project.currency || 'USD';

  const summaryRows = [
    ['ArchiSteel CAD Pro — Master Engineering & Quotation Workbook'],
    ['Project Name', project.projectName],
    ['Client', project.clientName],
    ['Currency', cur],
    ['Plot Size (ft)', `${project.plot.width} × ${project.plot.depth}`],
    ['Plot Area (sq.ft)', siteMetrics.plotAreaSqFt],
    ['Total Built-Up Area (sq.ft)', siteMetrics.totalBuiltUpSqFt],
    ['Has Basement', project.structure.hasBasement ? 'Yes' : 'No'],
    ['Ground Coverage (%)', Number(siteMetrics.groundCoveragePct.toFixed(1))],
    ['Achieved FAR / FSI', Number(siteMetrics.achievedFAR.toFixed(2))],
    ['Total Above-Ground Floors', project.structure.floors],
    ['RCC Pillars Count', structural.pillarCount],
    ['Total Concrete (m³)', Number(structural.totalConcreteM3.toFixed(2))],
    ['Total Steel Rebar (kg)', Math.round(structural.totalRebarKg)],
    ['Parking Capacity (Cars)', siteMetrics.parkingCars],
    ['Washrooms Count', siteMetrics.washroomsCount],
    ['Estimated Electrical Load (kW)', mep.estimatedLoadKW],
    ['Carpenter Woodwork Total', formatMoney(boq.carpenterCostUSD || 0, cur)],
    ['Grand Total Construction Estimate', formatMoney(boq.grandTotalUSD, cur)],
    ['Grand Total Welding Estimate', formatMoney(weldingCalc.grandTotalUSD, cur)],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Summary');

  const boqRows = [
    ['Category', 'Description', 'Qty', 'Unit', `Unit Rate (${cur})`, `Total (${cur})`],
    ...boq.items.map((i) => [i.category, i.item, i.qty, i.unit, formatMoney(i.rateUSD, cur), formatMoney(i.totalUSD, cur)]),
    ['', 'Subtotal', '', '', '', formatMoney(boq.subtotalUSD, cur)],
    ['', `Tax (${boq.taxPct}%)`, '', '', '', formatMoney(boq.taxUSD, cur)],
    ['', 'GRAND TOTAL', '', '', '', formatMoney(boq.grandTotalUSD, cur)],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(boqRows), 'Construction BOQ');

  const smallMatRows = [
    ['Group', 'Material Description', 'Qty', 'Unit', `Exact Rate (${cur})`, `Total (${cur})`],
    ...boq.smallMaterials.map((sm) => [
      sm.group,
      sm.name,
      sm.qty,
      sm.unit,
      formatMoney(sm.rateUSD || 0, cur),
      formatMoney(sm.totalUSD || 0, cur),
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(smallMatRows), 'Small Materials Takeoff');

  const roomRows = [
    ['Floor', 'Room Name', 'Type', 'X (ft)', 'Z (ft)', 'Width (ft)', 'Depth (ft)', 'Height (ft)', 'Area (sq.ft)', 'Paint', 'Doors/Wardrobes/Fixtures', 'Lights', 'Sockets', 'AC Units'],
    ...project.rooms.map((r) => [
      r.floor === -1 ? 'Basement (-1)' : r.floor === 0 ? 'Ground' : `Floor ${r.floor}`,
      r.name,
      r.type,
      r.x,
      r.z,
      r.width,
      r.depth,
      r.height,
      r.width * r.depth,
      getRoomPaint(r, project.paintConfig).name,
      buildRoomInventorySummary(r),
      r.electrical?.lights || 0,
      r.electrical?.sockets || 0,
      r.electrical?.ac || 0,
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(roomRows), 'Rooms & Electrical');

  const pillarRows = [
    ['Column ID', 'Grid Axis', 'X (ft)', 'Z (ft)', 'Size (inch)', 'Top Floor'],
    ...structural.pillars.map((p) => [p.id, p.gridLabel, p.x, p.z, `${p.sizeInch}"×${p.sizeInch}"`, p.topFloor + 1]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(pillarRows), 'RCC Pillars');

  const weldRows = [
    ['Welding Project', welding.name],
    ['Dimensions', `${welding.widthFt} ft × ${welding.heightFt} ft`],
    ['Total Steel Weight (kg)', Number(weldingCalc.totalWeightKg.toFixed(2))],
    ['Finish Coating', weldingCalc.paint.name],
    [],
    ['Part', 'Steel Profile', 'Cut Length (ft)', 'Qty', 'Total Length (ft)', 'Weight (kg)', `Cost (${cur})`],
    ...weldingCalc.cutList.map((c) => [c.part, c.profile, c.lengthFt, c.qty, c.totalLengthFt, c.totalWeightKg, formatMoney(c.materialCostUSD, cur)]),
    [],
    ['Small Fabrication Hardware & Consumables', 'Qty', 'Unit'],
    ...weldingCalc.smallMaterials.map((sm) => [sm.name, sm.qty, sm.unit]),
    [],
    ['GRAND TOTAL WELDING QUOTE', '', '', '', '', '', formatMoney(weldingCalc.grandTotalUSD, cur)],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(weldRows), 'Welding & Hardware');

  XLSX.writeFile(wb, `${project.projectName.replace(/\s+/g, '_')}_CAD_BOQ.xlsx`);
}
