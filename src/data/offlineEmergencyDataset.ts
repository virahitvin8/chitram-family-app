export interface OfflineWaypointPreset {
  id: string;
  name: string;
  nameTe: string;
  region: string;
  lat: number;
  lng: number;
  kind: 'city' | 'disaster_hub';
}

export interface OfflineKnowledgeEntry {
  id: string;
  category: 'first_aid' | 'disaster' | 'power_grid' | 'telugu_phrase' | 'comms';
  titleEn: string;
  titleTe: string;
  keywords: string[];
  bodyEn: string;
  bodyTe: string;
  verifiedNotice: string;
  sourceOrg?: string;
  revisionDate?: string;
  packVersion?: string;
  staleWarning?: string;
}

export interface EmergencyHelpline {
  code: string;
  labelEn: string;
  labelTe: string;
  note: string;
}

export const INDIA_EMERGENCY_HELPLINES: EmergencyHelpline[] = [
  { code: '112', labelEn: 'National Emergency (ERSS)', labelTe: 'జాతీయ అత్యవసర నంబర్ (ERSS)', note: 'Police, Fire & Ambulance unified SOS' },
  { code: '108', labelEn: 'Medical Ambulance', labelTe: 'అంబులెన్స్ సేవ', note: 'Free 24x7 emergency medical response' },
  { code: '1070', labelEn: 'State Disaster Relief', labelTe: 'రాష్ట్ర విపత్తు సహాయం', note: 'Flood, cyclone & evacuation desk' },
  { code: '1077', labelEn: 'District Control Room', labelTe: 'జిల్లా కంట్రోల్ రూమ్', note: 'Local collectorate relief & shelter' },
  { code: '101', labelEn: 'Fire & Rescue', labelTe: 'అగ్నిమాపక సేవ', note: 'Fire & trapped-person rescue' },
  { code: '1098', labelEn: 'Childline Helpline', labelTe: 'చైల్డ్ హెల్ప్‌లైన్', note: 'Emergency help for children' },
];

export const OFFLINE_REGIONAL_WAYPOINTS: OfflineWaypointPreset[] = [
  { id: 'hyd', name: 'Hyderabad', nameTe: 'హైదరాబాద్', region: 'Telangana', lat: 17.385, lng: 78.4867, kind: 'city' },
  { id: 'vja', name: 'Vijayawada', nameTe: 'విజయవాడ', region: 'Andhra Pradesh', lat: 16.5062, lng: 80.648, kind: 'city' },
  { id: 'nlr', name: 'Nellore', nameTe: 'నెల్లూరు', region: 'Andhra Pradesh', lat: 14.4426, lng: 79.9865, kind: 'disaster_hub' },
  { id: 'vtz', name: 'Visakhapatnam', nameTe: 'విశాఖపట్నం', region: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185, kind: 'disaster_hub' },
  { id: 'tpt', name: 'Tirupati', nameTe: 'తిరుపతి', region: 'Andhra Pradesh', lat: 13.6288, lng: 79.4192, kind: 'city' },
  { id: 'gnt', name: 'Guntur', nameTe: 'గుంటూరు', region: 'Andhra Pradesh', lat: 16.3067, lng: 80.4365, kind: 'city' },
  { id: 'wgl', name: 'Warangal', nameTe: 'వరంగల్', region: 'Telangana', lat: 17.9689, lng: 79.5941, kind: 'city' },
  { id: 'blr', name: 'Bengaluru', nameTe: 'బెంగళూరు', region: 'Karnataka', lat: 12.9716, lng: 77.5946, kind: 'city' },
  { id: 'maa', name: 'Chennai', nameTe: 'చెన్నై', region: 'Tamil Nadu', lat: 13.0827, lng: 80.2707, kind: 'city' },
  { id: 'bom', name: 'Mumbai', nameTe: 'ముంబై', region: 'Maharashtra', lat: 19.076, lng: 72.8777, kind: 'city' },
  { id: 'del', name: 'New Delhi', nameTe: 'న్యూఢిల్లీ', region: 'Delhi NCR', lat: 28.6139, lng: 77.209, kind: 'city' },
];

export const ASTRA_KNOWLEDGE_PACK_VERSION = 'FP-KNOW-2026.12';
export const ASTRA_KNOWLEDGE_PACK_UPDATED = '2026-12-19';

export const ASTRA_OFFLINE_KNOWLEDGE: OfflineKnowledgeEntry[] = [
  {
    id: 'cpr-first-aid',
    category: 'first_aid',
    titleEn: 'First Aid: Severe Bleeding, Choking & Unresponsive Person',
    titleTe: 'ప్రథమ చికిత్స: రక్తస్రావం & అత్యవసర సహాయం',
    keywords: ['first aid', 'cpr', 'bleeding', 'wound', 'heart', 'unconscious', 'choking', 'burn', 'snake', 'medical', 'injury', 'ambulance'],
    bodyEn: [
      '1. Call 108 / 112 immediately if reachable or assign one person to call.',
      '2. Severe bleeding: apply firm, continuous direct pressure with the cleanest cloth available; do not remove soaked gauze—add layers on top.',
      '3. Burns: cool under clean running/cool water for 20 minutes. Never apply ice, butter, toothpaste, or oil.',
      '4. Unresponsive & not breathing normally: start chest compressions on firm flat ground—push hard and fast in center of chest (~100–120/min, 5 cm depth).',
      '5. Suspected snakebite: keep victim calm and completely still, immobilize limb below heart level, remove rings/watches, do NOT cut wound or suck venom; reach hospital ASAP.',
    ].join('\n'),
    bodyTe: [
      '1. వెంటనే 108 లేదా 112 కు కాల్ చేయండి.',
      '2. తీవ్రమైన రక్తస్రావం: శుభ్రమైన గుడ్డతో గట్టిగా నిరంతర ఒత్తిడి ఉంచండి.',
      '3. కాలిన గాయాలు: 20 నిమిషాల పాటు చల్లని నీటితో కడగండి; మంచు లేదా పేస్ట్ రాయవద్దు.',
      '4. పాము కాటు అనుమానం: బాధితుడిని కదలకుండా ప్రశాంతంగా ఉంచి తక్షణమే ఆసుపత్రికి తీసుకెళ్లండి; గాయాన్ని కోయవద్దు.',
    ].join('\n'),
    verifiedNotice: 'Standard Red Cross / WHO first-aid summary (offline reference only; always seek clinical care).',
  },
  {
    id: 'ors-water',
    category: 'first_aid',
    titleEn: 'Emergency Safe Water & ORS Rehydration Formula',
    titleTe: 'శుభ్రమైన త్రాగునీరు & ORS తయారీ',
    keywords: ['water', 'purify', 'boil', 'ors', 'dehydration', 'diarrhea', 'drinking', 'chlorine', 'filter', 'fever', 'heatstroke'],
    bodyEn: [
      '• Boiling: bring clear (or cloth-filtered) water to a full rolling boil for at least 1 minute (3 minutes at high altitude) and cool covered.',
      '• WHO Homemade ORS (only if pharmacy ORS packet unavailable): 1 liter clean boiled/safe water + 6 level teaspoons sugar + 1/2 level teaspoon salt. Stir until completely dissolved; taste should be no saltier than tears.',
      '• Heatstroke signs (confusion, hot dry skin, high temp): move to shade, loosen clothes, wet skin & fan continuously, sip ORS if conscious.',
    ].join('\n'),
    bodyTe: [
      '• నీటిని శుభ్రమైన గుడ్డతో వడగట్టి కనీసం 1 నిమిషం పాటు బాగా మరిగించి చల్లార్చి తాగండి.',
      '• ఇంట్లో ORS: 1 లీటరు సురక్షిత నీటిలో 6 టీస్పూన్ల చక్కెర + అర టీస్పూన్ ఉప్పు పూర్తిగా కలిపి త్రాగించండి.',
    ].join('\n'),
    verifiedNotice: 'Derived from WHO emergency WASH & Oral Rehydration Salts guidelines.',
  },
  {
    id: 'blackout-power',
    category: 'power_grid',
    titleEn: 'Electricity & Telecom Shutdown Protocol (Max Battery Survival)',
    titleTe: 'విద్యుత్ & నెట్‌వర్క్ కట్ అయినప్పుడు ఫోన్ జాగ్రత్తలు',
    keywords: ['blackout', 'electricity', 'power', 'battery', 'shutdown', 'grid', 'charge', 'low battery', 'airplane', 'torch', 'flashlight'],
    bodyEn: [
      '1. Drop screen brightness to minimum (~15%), disable Bluetooth/auto-sync/unused radios, keep GPS only for 20-second hourly fixes.',
      '2. Cellular dead zones drain battery fast searching for towers: enable Airplane Mode between hourly GNSS checks or SMS retry windows.',
      '3. Generate your compact <160-byte FP-SOS packet once after getting a GNSS lock so you can copy/SMS/show QR without draining power keeping the map open.',
      '4. Agree on a pre-decided Family Rally Point (e.g., Home / Nearest Municipal School / Hospital) and check Astra GNSS Compass every 2 hours.',
    ].join('\n'),
    bodyTe: [
      '1. ఫోన్ బ్రైట్‌నెస్ తగ్గించి బ్యాటరీ సేవర్ ఆన్ చేయండి. ప్రతి గంటకు ఒకసారి మాత్రమే GPS ఆన్ చేసి లొకేషన్ నోట్ చేసుకోండి.',
      '2. టవర్లు లేనప్పుడు ఫ్లైట్ మోడ్ ఆన్ చేయడం వల్ల బ్యాటరీ ఎక్కువ సేపు వస్తుంది.',
      '3. ఫ్యామిలీ అంతా ముందుగా నిర్ణయించుకున్న మీటింగ్ పాయింట్ వైపు Astra దిక్సూచి (Compass) సహాయంతో వెళ్లండి.',
    ].join('\n'),
    verifiedNotice: 'Offline power-budget engineering checklist.',
  },
  {
    id: 'cyclone-flood-quake',
    category: 'disaster',
    titleEn: 'Cyclone, Flood & Earthquake Survival Actions',
    titleTe: 'తుఫాను, వరదలు & భూకంప సమయ సూచనలు',
    keywords: ['cyclone', 'flood', 'earthquake', 'storm', 'rain', 'calamity', 'disaster', 'rescue', 'evacuate', 'shelter', 'tsunami'],
    bodyEn: [
      '• Earthquake: DROP onto hands/knees, COVER head/neck under sturdy table away from glass/heavy shelves, HOLD ON until shaking stops. Do not use elevators.',
      '• Flood: Never walk or drive through moving floodwater (15 cm fast water can knock an adult off balance; 30–60 cm floats cars). Turn off main electrical breaker if water nears outlets.',
      '• Cyclone: Stay in an interior windowless room during high gusts; beware the calm eye of the storm—winds return from the opposite direction.',
      '• Signal rescuers offline: display your generated Astra QR SOS packet, whistle bursts (3 short blasts every minute = international distress), or torch flashes.',
    ].join('\n'),
    bodyTe: [
      '• భూకంపం: కిందకు వంగి, బలమైన టేబుల్ కింద తలను దాచుకొని, ఆగే వరకు పట్టుకోండి. లిఫ్టులు వాడవద్దు.',
      '• వరదలు: ప్రవహించే వరద నీటిలో నడవవద్దు, వాహనాలు నడపవద్దు. ఇంట్లోకి నీరు వస్తే మెయిన్ పవర్ స్విచ్ ఆఫ్ చేయండి.',
      '• తుఫాను: కిటికీలకు దూరంగా సురక్షిత గదిలో ఉండండి.',
    ].join('\n'),
    verifiedNotice: 'Standard NDMA / Ready.gov hazard response summary.',
  },
  {
    id: 'satellite-gnss-sms-mesh',
    category: 'comms',
    titleEn: 'How FamilyPlayer Works Offline (GNSS Satellites + SMS/QR + LAN Peer)',
    titleTe: 'ఇంటర్నెట్ లేకుండా ఫ్యామిలీ ప్లేయర్ ఎలా పనిచేస్తుంది?',
    keywords: ['satellite', 'gnss', 'gps', 'offline', 'serverless', 'mesh', 'webrtc', 'p2p', 'hotspot', 'sms', 'qr', 'map', 'connect'],
    bodyEn: [
      '1. Satellite GNSS (No Internet Needed): Your phone GPS/GLONASS/Galileo/NavIC receiver gets free timing signals straight from overhead navigation satellites—even with 0 SIM signal and 0 Wi-Fi.',
      '2. Satellite/2G SMS Relay: Standard Capacitor/web apps cannot access proprietary modem chips directly, but generating a tiny <160-byte FP-SOS packet lets your phone open its built-in Messages app (which routes over carrier SMS or iPhone/Pixel OS Satellite SOS automatically when supported).',
      '3. Serverless LAN / Hotspot Peer Mesh: If home Wi-Fi router or a mobile hotspot turns on WITHOUT internet, two nearby devices can trade Offer/Answer codes (or QR scans) in Astra Peer Mesh to chat over direct encrypted WebRTC.',
    ].join('\n'),
    bodyTe: [
      '1. GNSS శాటిలైట్ సిగ్నల్స్ (ఇంటర్నెట్ లేకపోయినా): మీ ఫోన్ GPS చిప్ సిమ్ లేదా ఇంటర్నెట్ లేకుండానే నేరుగా ఉపగ్రహాల నుండి అక్షాంశం/రేఖాంశం (Coordinates) తీసుకుంటుంది.',
      '2. చిన్న SOS ప్యాకెట్ & QR: మీ లొకేషన్‌ను 160 అక్షరాల SMS లేదా QR కోడ్‌గా పంపి కుటుంబ సభ్యుల ఆఫ్‌లైన్ రాడార్‌లో చూడవచ్చు.',
      '3. సర్వర్‌లెస్ హాట్‌స్పాట్ చాట్: ఇంటర్నెట్ లేని Wi-Fi లేదా హాట్‌స్పాట్ ద్వారా ఇద్దరు దగ్గరలో ఉన్నవారు నేరుగా WebRTC కోడ్‌తో చాట్ చేసుకోవచ్చు.',
    ].join('\n'),
    verifiedNotice: 'Accurate explanation of real hardware/browser API capabilities without false claims.',
  },
  {
    id: 'telugu-phrasebook',
    category: 'telugu_phrase',
    titleEn: 'Essential Emergency Telugu–English Bilingual Phrasebook',
    titleTe: 'అత్యవసర తెలుగు – ఇంగ్లీష్ మాటలు',
    keywords: ['telugu', 'translate', 'phrase', 'help', 'doctor', 'hospital', 'police', 'family', 'home', 'speak'],
    bodyEn: [
      '• Need urgent help: నాకు అత్యవసర సహాయం కావాలి (Naaku atyavasara sahayam kaavaali)',
      '• Call an ambulance: దయచేసి అంబులెన్స్ పిలవండి (Dayachesi ambulance pilavandi)',
      '• I am safe at GPS location: నేను సురక్షితంగా ఉన్నాను, నా లొకేషన్ ఇదే (Nenu surakshitanga unnaanu, naa location ide)',
      '• Drinking water needed: తాగడానికి మంచి నీరు కావాలి (Taagadaaniki manchi neeru kaavaali)',
      '• Do not touch power lines: కరెంటు తీగలను తాకవద్దు (Current teegalanu taakavaddu)',
    ].join('\n'),
    bodyTe: [
      '• Need urgent help -> నాకు అత్యవసర సహాయం కావాలి',
      '• Call ambulance -> దయచేసి 108 అంబులెన్స్ పిలవండి',
      '• I am safe here -> నేను సురక్షితంగా ఉన్నాను',
    ].join('\n'),
    verifiedNotice: 'Bundled offline family bilingual phrase reference.',
  },
];
