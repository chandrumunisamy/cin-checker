// Codes observed in company records. See README for sources and coverage.
export const states: Readonly<Record<string, string>> = {
  AN: 'Andaman and Nicobar Islands', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CH: 'Chandigarh', CT: 'Chhattisgarh',
  DD: 'Dadra and Nagar Haveli and Daman and Diu',
  DN: 'Dadra and Nagar Haveli and Daman and Diu',
  DL: 'Delhi', GA: 'Goa', GJ: 'Gujarat', HR: 'Haryana', HP: 'Himachal Pradesh',
  JK: 'Jammu and Kashmir', JH: 'Jharkhand', KA: 'Karnataka', KL: 'Kerala',
  LH: 'Ladakh', LD: 'Lakshadweep', MP: 'Madhya Pradesh',
  MH: 'Maharashtra', PN: 'Maharashtra', MN: 'Manipur', ML: 'Meghalaya',
  MZ: 'Mizoram', NL: 'Nagaland', OR: 'Odisha', OD: 'Odisha', PY: 'Puducherry',
  PB: 'Punjab', RJ: 'Rajasthan', SK: 'Sikkim', TN: 'Tamil Nadu', TZ: 'Tamil Nadu',
  TG: 'Telangana', TS: 'Telangana', TR: 'Tripura', UP: 'Uttar Pradesh',
  UR: 'Uttarakhand', UT: 'Uttarakhand', WB: 'West Bengal',
}

export const companyTypes: Readonly<Record<string, string>> = {
  PLC: 'Public limited',
  PTC: 'Private limited',
  OPC: 'One person company',
  GOI: 'Central government',
  SGC: 'State government',
  NPL: 'Not-for-profit',
  FLC: 'Foreign-owned public',
  FTC: 'Foreign-owned private',
  ULL: 'Public unlimited',
  ULT: 'Private unlimited',
  GAP: 'Public guarantee and association',
  GAT: 'Private guarantee and association',
}

export const privateTypes = new Set(['PTC', 'OPC', 'FTC', 'GAT', 'ULT'])

export const registrationNotes: Readonly<Record<string, string>> = {
  PN: 'PN indicates the Pune registration jurisdiction in Maharashtra.',
  TZ: 'TZ indicates the Coimbatore registration jurisdiction in Tamil Nadu.',
  JK: 'JK also appears on Ladakh records. Check the registered address on FileSure.',
  DD: 'DD refers to Daman and Diu within the merged union territory.',
  DN: 'DN refers to Dadra and Nagar Haveli within the merged union territory.',
}
