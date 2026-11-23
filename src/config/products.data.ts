export interface StoreCategory {
  id: string;
  nameEn: string;
  nameHi: string;
  itemCount: number;
}

export interface StoreProduct {
  id: string;
  name: string;
  category: 'wiring' | 'lighting' | 'appliances' | 'other';
  pricePaise: number;
  unit: string;
  inStock: boolean;
  warranty: string;
}

export const STORE_CATEGORIES: StoreCategory[] = [
  { id: 'wiring', nameEn: 'Wiring & Accessories', nameHi: 'वायरिंग एवं फिटिंग', itemCount: 11 },
  { id: 'lighting', nameEn: 'Lighting Items', nameHi: 'लाइटिंग आइटम्स', itemCount: 11 },
  { id: 'appliances', nameEn: 'Electrical Appliances', nameHi: 'घरेलू उपकरण', itemCount: 8 },
  { id: 'other', nameEn: 'Other & Tools', nameHi: 'अन्य सामान व टूल्स', itemCount: 10 },
];

export const STORE_PRODUCTS: StoreProduct[] = [
  // Wiring & Accessories
  { id: 'p1', name: 'Electric Wire (FR 90m)', category: 'wiring', pricePaise: 145000, unit: 'Coil', inStock: true, warranty: 'ISI Certified' },
  { id: 'p2', name: 'Modular Switches (6A/16A)', category: 'wiring', pricePaise: 4500, unit: 'Piece', inStock: true, warranty: '2 Years' },
  { id: 'p3', name: 'Modular Sockets (6A/16A)', category: 'wiring', pricePaise: 8500, unit: 'Piece', inStock: true, warranty: '2 Years' },
  { id: 'p4', name: 'Switch Boards (Modular)', category: 'wiring', pricePaise: 12000, unit: 'Piece', inStock: true, warranty: 'Standard' },
  { id: 'p5', name: 'MCB (Single/Double Pole)', category: 'wiring', pricePaise: 18000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p6', name: 'Distribution Board (DB)', category: 'wiring', pricePaise: 65000, unit: 'Piece', inStock: true, warranty: 'Standard' },
  { id: 'p7', name: '3-Pin Plug & Top (16A)', category: 'wiring', pricePaise: 6000, unit: 'Piece', inStock: true, warranty: 'Standard' },
  { id: 'p8', name: 'Extension Board (Spike Guard)', category: 'wiring', pricePaise: 35000, unit: 'Piece', inStock: true, warranty: '6 Months' },
  { id: 'p9', name: 'Batten / Angle Holders', category: 'wiring', pricePaise: 3500, unit: 'Piece', inStock: true, warranty: 'Standard' },
  { id: 'p10', name: 'Insulation Electric Tape', category: 'wiring', pricePaise: 1500, unit: 'Piece', inStock: true, warranty: 'High Grip' },
  { id: 'p11', name: 'PVC Pipe & Casing-Capping', category: 'wiring', pricePaise: 7000, unit: 'Length', inStock: true, warranty: 'Standard' },

  // Lighting Items
  { id: 'p12', name: 'LED Bulb 9W / 12W', category: 'lighting', pricePaise: 9000, unit: 'Piece', inStock: true, warranty: '1 Year Replacement' },
  { id: 'p13', name: 'LED Tube Light 20W/24W', category: 'lighting', pricePaise: 24000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p14', name: 'LED Panel Light (Round/Square)', category: 'lighting', pricePaise: 32000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p15', name: 'LED Downlight (Concealed)', category: 'lighting', pricePaise: 18000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p16', name: 'LED Strip Light (5m Roll)', category: 'lighting', pricePaise: 28000, unit: 'Roll', inStock: true, warranty: '6 Months' },
  { id: 'p17', name: 'Fancy & Chandelier Lights', category: 'lighting', pricePaise: 125000, unit: 'Piece', inStock: true, warranty: 'Standard' },
  { id: 'p18', name: 'Decorative / Festival Lights', category: 'lighting', pricePaise: 15000, unit: 'Set', inStock: true, warranty: 'Check on Purchase' },
  { id: 'p19', name: 'LED Flood Light (50W/100W)', category: 'lighting', pricePaise: 85000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p20', name: 'Solar / LED Street Light', category: 'lighting', pricePaise: 145000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p21', name: 'Emergency Rechargeable Light', category: 'lighting', pricePaise: 45000, unit: 'Piece', inStock: true, warranty: '6 Months' },
  { id: 'p22', name: 'Night Lamp (Automatic Sensor)', category: 'lighting', pricePaise: 12000, unit: 'Piece', inStock: true, warranty: 'Standard' },

  // Electrical Appliances
  { id: 'p23', name: 'Ceiling Fan (1200mm High Speed)', category: 'appliances', pricePaise: 185000, unit: 'Piece', inStock: true, warranty: '2 Years' },
  { id: 'p24', name: 'Table / Wall Mounting Fan', category: 'appliances', pricePaise: 165000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p25', name: 'Exhaust Fan (Kitchen/Bathroom)', category: 'appliances', pricePaise: 110000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p26', name: 'Dry / Steam Electric Iron', category: 'appliances', pricePaise: 75000, unit: 'Piece', inStock: true, warranty: '2 Years' },
  { id: 'p27', name: 'Electric Kettle (1.5L SS)', category: 'appliances', pricePaise: 65000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p28', name: 'Induction Cooktop (2000W)', category: 'appliances', pricePaise: 265000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p29', name: 'Room Heater / Blower', category: 'appliances', pricePaise: 145000, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p30', name: 'Water Geyser (Instant / Storage)', category: 'appliances', pricePaise: 385000, unit: 'Piece', inStock: true, warranty: '2 Years' },

  // Other Electrical & Tools
  { id: 'p31', name: 'Wireless / Corded Door Bell', category: 'other', pricePaise: 25000, unit: 'Piece', inStock: true, warranty: '6 Months' },
  { id: 'p32', name: 'Voltage Stabilizer (Mainline/Fridge)', category: 'other', pricePaise: 215000, unit: 'Piece', inStock: true, warranty: '3 Years' },
  { id: 'p33', name: 'Pure Sine Wave Inverter', category: 'other', pricePaise: 585000, unit: 'Piece', inStock: true, warranty: '2 Years' },
  { id: 'p34', name: 'Inverter Tubular Battery', category: 'other', pricePaise: 1250000, unit: 'Piece', inStock: true, warranty: '36+24 Months' },
  { id: 'p35', name: 'Fast Battery Charger / Adapter', category: 'other', pricePaise: 45000, unit: 'Piece', inStock: true, warranty: '6 Months' },
  { id: 'p36', name: 'Multiplug Adapter (Universal)', category: 'other', pricePaise: 9500, unit: 'Piece', inStock: true, warranty: 'Standard' },
  { id: 'p37', name: 'Heavy Duty Line Tester', category: 'other', pricePaise: 4000, unit: 'Piece', inStock: true, warranty: 'Standard' },
  { id: 'p38', name: 'Electrician Tool Kit (Pliers/Cutter)', category: 'other', pricePaise: 65000, unit: 'Set', inStock: true, warranty: 'Standard' },
  { id: 'p39', name: 'Fan Capacitor (2.5mfd / 3.15mfd)', category: 'other', pricePaise: 4500, unit: 'Piece', inStock: true, warranty: '1 Year' },
  { id: 'p40', name: 'Electronic Fan Regulator', category: 'other', pricePaise: 14000, unit: 'Piece', inStock: true, warranty: '1 Year' },
];