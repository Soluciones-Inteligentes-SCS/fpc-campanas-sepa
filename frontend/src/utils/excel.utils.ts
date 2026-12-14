import {label} from './sepa';
import * as XLSX from 'xlsx';
import { getRecordFormLabel } from './campana.utils';

export function downloadBeneficiariosTemplate(format: 'xlsx' | 'csv' = 'xlsx') {
  const rows = [
    [
      'documento_identidad',
      'nombres',
      'telefono',
      'resultado',
      'seguimiento',
      'consentimiento',
    ],
    ['45871236', 'María López', '987654321', 'Sospecha', 'Sí', 'Sí'],
    ['40112233', 'Rosa Quispe', '912345678', 'Negativo', 'No', 'Sí'],
    ['48912045', 'Jorge Mendoza', '984333444', 'Positivo', 'Sí', 'Sí'],
  ];

  if (format === 'csv') {
    const csvContent = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csvContent], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_beneficiarios_campana.csv';
    a.click();
    return;
  }

  const ws = XLSX.utils.aoa_to_sheet(rows);
  ws['!cols'] = [
    { wch: 22 },
    { wch: 26 },
    { wch: 16 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
  ];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Beneficiarios');
  XLSX.writeFile(wb, 'plantilla_beneficiarios_campana.xlsx');
}

export function normalizeResultadoCell(val: any): 'Sospecha' | 'Positivo' | 'Negativo' | '' {
  const t = String(val ?? '')
    .trim()
    .toLowerCase();
  if (t.startsWith('sosp')) return 'Sospecha';
  if (t.startsWith('pos')) return 'Positivo';
  if (t.startsWith('neg') || t === 'normal') return 'Negativo';
  return '';
}

export function normalizeSiNoCell(val: any): 'Sí' | 'No' {
  return /^(s[ií]|true|1|yes)$/i.test(String(val ?? '').trim()) ? 'Sí' : 'No';
}

export function exportBeneficiariosToExcel(
  filteredBeneficiarios: any[],
  campanas: any[],
  filtroCampanaBen: string
) {
  const rows = filteredBeneficiarios.map((r: any) => {
    const camp = campanas.find((c: any) => c.id === r.campaignId);
    const resText =
      r.screeningResult === 'POSITIVE'
        ? 'Positivo'
        : r.screeningResult === 'SUSPECTED'
        ? 'Sospecha'
        : r.screeningResult === 'NEGATIVE'
        ? 'Negativo'
        : 'Sin resultado';
    const sepaText=label(r.sepa?.status||r.delivery);
    return {
      documento_identidad: r.dni,
      nombres: r.fullName,
      telefono: r.phone || '',
      codigo_campana: r.campaignId,
      campana: camp?.nombre || r.campaignId,
      ceco: camp ? `${camp.cecoCodigo} · ${camp.cecoProyecto}` : '',
      ficha: getRecordFormLabel(r.form),
      resultado: resText,
      seguimiento: r.followUp ? 'Sí' : 'No',
      consentimiento: r.consentStatus === 'SIGNED' ? 'Sí' : 'No',
      estado_sepa: sepaText,
      motivo: label(r.sepa?.closureReason||''),
      intentos: r.sepa?.contactAttempts,
      actualizado: r.sepa?.updatedAt,
      paciente_activo:r.sepa?.activePatient,
    };
  });
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Beneficiarios');
  const suffix = filtroCampanaBen === 'ALL' ? 'todas_las_campanas' : filtroCampanaBen;
  XLSX.writeFile(wb, `beneficiarios_${suffix}.xlsx`);
}
