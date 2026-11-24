export const FALLBACK_UBIGEO: Record<string, Record<string, string[]>> = {
  Amazonas: {
    Chachapoyas: ['Chachapoyas', 'Asunción'],
    Bagua: ['Bagua', 'Aramango'],
  },
  Áncash: {
    Huaraz: ['Huaraz', 'Independencia'],
    Santa: ['Chimbote', 'Nuevo Chimbote'],
  },
  Apurímac: {
    Abancay: ['Abancay', 'Tamburco'],
    Andahuaylas: ['Andahuaylas', 'San Jerónimo'],
  },
  Arequipa: {
    Arequipa: ['Arequipa', 'Cayma', 'Cerro Colorado', 'Paucarpata', 'Socabaya', 'Hunter'],
    Camaná: ['Camaná', 'Samuel Pastor'],
  },
  Ayacucho: {
    Huamanga: ['Ayacucho', 'San Juan Bautista', 'Carmen Alto'],
  },
  Cajamarca: {
    Cajamarca: ['Cajamarca', 'Los Baños del Inca'],
    Jaén: ['Jaén'],
  },
  Callao: {
    Callao: ['Callao', 'Bellavista', 'La Perla', 'Ventanilla', 'La Punta', 'Carmen de la Legua'],
  },
  Cusco: {
    Cusco: ['Cusco', 'Santiago', 'Wanchaq', 'San Sebastián', 'San Jerónimo'],
  },
  Huancavelica: {
    Huancavelica: ['Huancavelica', 'Ascensión'],
  },
  Huánuco: {
    Huánuco: ['Huánuco', 'Amarilis'],
  },
  Ica: {
    Ica: ['Ica', 'Parcona', 'Los Aquijes'],
    Chincha: ['Chincha Alta', 'Pueblo Nuevo'],
  },
  Junín: {
    Huancayo: ['Huancayo', 'El Tambo', 'Chilca'],
    Tarma: ['Tarma'],
  },
  'La Libertad': {
    Trujillo: ['Trujillo', 'El Porvenir', 'La Esperanza', 'Florencia de Mora'],
    'Víctor Larco Herrera': ['Víctor Larco Herrera'],
  },
  Lambayeque: {
    Chiclayo: ['Chiclayo', 'José Leonardo Ortiz', 'La Victoria'],
    Ferreñafe: ['Ferreñafe'],
  },
  Lima: {
    Lima: [
      'Lima',
      'San Juan de Lurigancho',
      'El Agustino',
      'Villa El Salvador',
      'Comas',
      'Independencia',
      'Los Olivos',
      'San Martín de Porres',
      'Rímac',
      'Surquillo',
      'Chorrillos',
      'Ate',
      'San Juan de Miraflores',
      'Villa María del Triunfo',
      'Carabayllo',
      'Puente Piedra',
      'Breña',
      'Jesús María',
      'San Miguel',
      'Santiago de Surco',
    ],
    Huaral: ['Huaral', 'Chancay'],
    Cañete: ['San Vicente de Cañete', 'Imperial'],
  },
  Loreto: {
    Maynas: ['Iquitos', 'San Juan Bautista', 'Punchana'],
  },
  'Madre de Dios': {
    Tambopata: ['Tambopata', 'Las Piedras'],
  },
  Moquegua: {
    'Mariscal Nieto': ['Moquegua', 'Samegua'],
  },
  Pasco: {
    Pasco: ['Yanacancha', 'Chaupimarca'],
  },
  Piura: {
    Piura: ['Piura', 'Castilla', 'Catacaos'],
    Sullana: ['Sullana', 'Bellavista'],
  },
  Puno: {
    Puno: ['Puno', 'Acora'],
    'San Román': ['Juliaca'],
  },
  'San Martín': {
    'San Martín': ['Tarapoto', 'La Banda de Shilcayo'],
    Moyobamba: ['Moyobamba'],
  },
  Tacna: {
    Tacna: ['Tacna', 'Ciudad Nueva', 'Alto de la Alianza'],
  },
  Tumbes: {
    Tumbes: ['Tumbes', 'Corrales'],
  },
  Ucayali: {
    'Coronel Portillo': ['Callería', 'Yarinacocha', 'Manantay'],
  },
};

export function normGeo(value?: string | null): string {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .trim();
}

export function toTitleCaseGeo(str: string): string {
  if (!str) return '';
  if (str !== str.toUpperCase()) return str;
  const smallWords = new Set(['de', 'del', 'la', 'las', 'el', 'los', 'y']);
  return str
    .toLowerCase()
    .split(' ')
    .map((word, idx) =>
      idx > 0 && smallWords.has(word)
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
}

export function getCampaignAudienceLabel(camp: any): string {
  const mergedScreenings: Record<string, Set<string>> = {};
  const addScreenings = (scr: Record<string, string[]> | undefined) => {
    if (!scr) return;
    for (const [k, list] of Object.entries(scr)) {
      if (Array.isArray(list) && list.length > 0) {
        if (!mergedScreenings[k]) mergedScreenings[k] = new Set();
        list.forEach((item) => mergedScreenings[k].add(item));
      }
    }
  };
  addScreenings(camp?.screenings);
  if (camp?.tipo === 'Caravanas' && Array.isArray(camp?.actividades)) {
    camp.actividades.forEach((act: any) => addScreenings(act?.screenings));
  }

  const keys = Object.keys(mergedScreenings);
  const hasChild = keys.includes('INFANTIL');
  const hasAdult = keys.some((k) => k !== 'INFANTIL');

  if (hasAdult && hasChild) return 'Adulto y Pediátrico';
  if (hasChild) return 'Pediátrico';
  if (hasAdult) return 'Adulto';
  return 'Sensibilización';
}

export function getRecordFormLabel(form?: string): string {
  if (form === 'ADULT') return 'Adulto';
  if (form === 'CHILD') return 'Pediátrico';
  if (form === 'AWARENESS') return 'Sensibilización';
  return form || 'Adulto';
}

export function getInsuranceLabel(ins?: string | null): string {
  if (!ins) return '';
  if (ins === 'SIS') return 'SIS';
  if (ins === 'ESSALUD') return 'EsSalud';
  if (ins === 'OTHER') return 'Particular / Otro';
  return ins;
}
