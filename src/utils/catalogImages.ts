export type ProductCategoryKey = 'wiring' | 'lighting' | 'appliances' | 'other';

export const ELECTRICAL_40_CATEGORIES = {
  wiringAndAccessories: [
    'Electric Wire',
    'Switches',
    'Sockets',
    'Switch Boards',
    'MCB',
    'Distribution Board (DB)',
    'Plug & Top',
    'Extension Board',
    'Holders',
    'Electric Tape',
    'PVC Pipe & Casing',
  ],
  lightingItems: [
    'LED Bulb',
    'LED Tube Light',
    'LED Panel Light',
    'LED Downlight',
    'LED Strip Light',
    'Fancy Lights',
    'Decorative Lights',
    'Flood Light',
    'Street Light',
    'Emergency Light',
    'Night Lamp',
  ],
  electricalAppliances: [
    'Ceiling Fan',
    'Table Fan',
    'Exhaust Fan',
    'Electric Iron',
    'Electric Kettle',
    'Induction Cooktop',
    'Room Heater',
    'Geyser',
  ],
  otherElectricalItems: [
    'Door Bell',
    'Voltage Stabilizer',
    'Inverter',
    'Battery',
    'Charger',
    'Multiplug',
    'Tester',
    'Electrical Tools',
    'Capacitor',
    'Regulator',
  ],
} as const;

const makeSvgDataUri = (
  label: string,
  accentHex: string,
  bgHex = '#0B1220'
): string => {
  const safeLabel = label.slice(0, 18);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="200" viewBox="0 0 240 200">
    <rect width="240" height="200" fill="${bgHex}"/>
    <rect x="20" y="20" width="200" height="160" rx="14" fill="#111C2E" stroke="${accentHex}" stroke-width="2.5"/>
    <circle cx="120" cy="84" r="28" fill="${accentHex}" fill-opacity="0.22" stroke="${accentHex}" stroke-width="2"/>
    <circle cx="120" cy="84" r="10" fill="${accentHex}"/>
    <rect x="44" y="128" width="152" height="24" rx="6" fill="#0B1220"/>
    <text x="120" y="144" text-anchor="middle" fill="#F8FAFC" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="bold">${safeLabel}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
};

const KEYWORD_IMAGE_MAP: { keys: string[]; uri: string }[] = [
  { keys: ['wire', 'cable', 'coil'], uri: makeSvgDataUri('ELECTRIC WIRE', '#2563EB') },
  { keys: ['switch'], uri: makeSvgDataUri('SWITCHES', '#2563EB') },
  { keys: ['socket'], uri: makeSvgDataUri('SOCKETS', '#2563EB') },
  { keys: ['board'], uri: makeSvgDataUri('SWITCH BOARD', '#2563EB') },
  { keys: ['mcb'], uri: makeSvgDataUri('MCB BREAKER', '#D97706') },
  { keys: ['distribution', 'db'], uri: makeSvgDataUri('DB BOX', '#D97706') },
  { keys: ['plug', 'top'], uri: makeSvgDataUri('PLUG & TOP', '#2563EB') },
  { keys: ['extension'], uri: makeSvgDataUri('EXTENSION BOARD', '#2563EB') },
  { keys: ['holder'], uri: makeSvgDataUri('LAMP HOLDER', '#16A34A') },
  { keys: ['tape'], uri: makeSvgDataUri('ELECTRIC TAPE', '#D97706') },
  { keys: ['pvc', 'pipe', 'casing'], uri: makeSvgDataUri('PVC PIPE / CASING', '#0EA5E9') },
  { keys: ['bulb'], uri: makeSvgDataUri('LED BULB', '#D97706') },
  { keys: ['tube'], uri: makeSvgDataUri('LED TUBE LIGHT', '#0EA5E9') },
  { keys: ['panel'], uri: makeSvgDataUri('LED PANEL LIGHT', '#0EA5E9') },
  { keys: ['downlight'], uri: makeSvgDataUri('LED DOWNLIGHT', '#D97706') },
  { keys: ['strip'], uri: makeSvgDataUri('LED STRIP LIGHT', '#16A34A') },
  { keys: ['fancy'], uri: makeSvgDataUri('FANCY LIGHTS', '#0EA5E9') },
  { keys: ['decorative'], uri: makeSvgDataUri('DECORATIVE LIGHTS', '#D97706') },
  { keys: ['flood'], uri: makeSvgDataUri('FLOOD LIGHT', '#0EA5E9') },
  { keys: ['street'], uri: makeSvgDataUri('STREET LIGHT', '#0EA5E9') },
  { keys: ['emergency', 'torch'], uri: makeSvgDataUri('EMERGENCY LIGHT', '#16A34A') },
  { keys: ['night', 'lamp'], uri: makeSvgDataUri('NIGHT LAMP', '#D97706') },
  { keys: ['ceiling fan'], uri: makeSvgDataUri('CEILING FAN', '#2563EB') },
  { keys: ['table fan'], uri: makeSvgDataUri('TABLE FAN', '#2563EB') },
  { keys: ['exhaust'], uri: makeSvgDataUri('EXHAUST FAN', '#2563EB') },
  { keys: ['iron'], uri: makeSvgDataUri('ELECTRIC IRON', '#DC2626') },
  { keys: ['kettle'], uri: makeSvgDataUri('ELECTRIC KETTLE', '#2563EB') },
  { keys: ['induction'], uri: makeSvgDataUri('INDUCTION COOKTOP', '#DC2626') },
  { keys: ['heater'], uri: makeSvgDataUri('ROOM HEATER', '#DC2626') },
  { keys: ['geyser'], uri: makeSvgDataUri('GEYSER', '#2563EB') },
  { keys: ['bell'], uri: makeSvgDataUri('DOOR BELL', '#16A34A') },
  { keys: ['stabilizer'], uri: makeSvgDataUri('VOLTAGE STABILIZER', '#D97706') },
  { keys: ['inverter'], uri: makeSvgDataUri('INVERTER', '#2563EB') },
  { keys: ['battery', 'cell'], uri: makeSvgDataUri('BATTERY', '#16A34A') },
  { keys: ['charger'], uri: makeSvgDataUri('CHARGER', '#2563EB') },
  { keys: ['multiplug'], uri: makeSvgDataUri('MULTIPLUG', '#2563EB') },
  { keys: ['tester'], uri: makeSvgDataUri('TESTER', '#DC2626') },
  { keys: ['tool'], uri: makeSvgDataUri('ELECTRICAL TOOLS', '#D97706') },
  { keys: ['capacitor'], uri: makeSvgDataUri('CAPACITOR', '#16A34A') },
  { keys: ['regulator'], uri: makeSvgDataUri('REGULATOR', '#2563EB') },
];

const CATEGORY_DEFAULT_PHOTO: Record<ProductCategoryKey, string> = {
  wiring: makeSvgDataUri('WIRING ITEM', '#2563EB'),
  lighting: makeSvgDataUri('LIGHTING ITEM', '#D97706'),
  appliances: makeSvgDataUri('APPLIANCE ITEM', '#16A34A'),
  other: makeSvgDataUri('ELECTRICAL ITEM', '#0EA5E9'),
};

export const getAutoProductPhoto = (
  productName: string,
  category: ProductCategoryKey
): string => {
  const lower = (productName || '').toLowerCase();
  for (const entry of KEYWORD_IMAGE_MAP) {
    if (entry.keys.some((k) => lower.includes(k))) {
      return entry.uri;
    }
  }
  return CATEGORY_DEFAULT_PHOTO[category] || CATEGORY_DEFAULT_PHOTO.other;
};