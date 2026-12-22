export interface CatalogCategory {
  id: string;
  nameBn: string;
  nameEn: string;
  icon: string;
}

export interface CatalogItem {
  id: string;
  categoryId: string;
  nameBn: string;
  nameEn: string;
  unitBn: string;
  unitEn: string;
  defaultRate: number;
}

export const CATALOG_CATEGORIES: CatalogCategory[] = [
  { id: 'all', nameBn: 'সবগুলো', nameEn: 'All Items', icon: 'apps' },
  { id: 'sanitary', nameBn: 'বেসিন, কমোড ও স্যানিটারি', nameEn: 'Basins & Sanitaryware', icon: 'bathroom' },
  { id: 'taps', nameBn: 'ট্যাপ, মিক্সার ও শাওয়ার', nameEn: 'Taps, Mixers & Showers', icon: 'water_drop' },
  { id: 'pipes', nameBn: 'পাইপ ও ফিটিংস', nameEn: 'Pipes & Fittings', icon: 'plumbing' },
  { id: 'kitchen', nameBn: 'রান্নাঘর ও ড্রেনেজ', nameEn: 'Kitchen & Drainage', icon: 'countertops' },
  { id: 'pumps', nameBn: 'পাম্প, ট্যাংক ও গিজার', nameEn: 'Pumps, Tanks & Geyser', icon: 'water_pump' },
  { id: 'valves', nameBn: 'ভালভ ও নিয়ন্ত্রণ', nameEn: 'Valves & Controls', icon: 'tune' },
  { id: 'labor', nameBn: 'কাজের মজুরি ও সেবা', nameEn: 'Labor & Work Items', icon: 'engineering' },
  { id: 'tools', nameBn: 'যন্ত্রপাতি ও আনুষাঙ্গিক', nameEn: 'Tools & Consumables', icon: 'handyman' },
];

export const PLUMBING_MASTER_CATALOG: CatalogItem[] = [
  // বেসিন, কমোড ও স্যানিটারি (Sanitary Fixtures)
  { id: 'SAN-01', categoryId: 'sanitary', nameBn: 'ক্যাবিনেট বেসিন সেট (মিরর ও ড্রয়ারসহ)', nameEn: 'Cabinet Basin Set (with Mirror)', unitBn: 'সেট', unitEn: 'set', defaultRate: 12500 },
  { id: 'SAN-02', categoryId: 'sanitary', nameBn: 'দেয়াল-সংযুক্ত বেসিন (ওয়াল হাং)', nameEn: 'Wall-Hung Ceramic Basin', unitBn: 'টি', unitEn: 'pcs', defaultRate: 3200 },
  { id: 'SAN-03', categoryId: 'sanitary', nameBn: 'পেডেস্টাল বেসিন সেট', nameEn: 'Pedestal Basin Set', unitBn: 'সেট', unitEn: 'set', defaultRate: 4800 },
  { id: 'SAN-04', categoryId: 'sanitary', nameBn: 'কাউন্টার টপ বেসিন', nameEn: 'Counter Top Basin', unitBn: 'টি', unitEn: 'pcs', defaultRate: 4200 },
  { id: 'SAN-05', categoryId: 'sanitary', nameBn: 'এক খণ্ড সিরামিক কমোড (ওয়ান পিস)', nameEn: 'One-Piece Ceramic Commode', unitBn: 'সেট', unitEn: 'set', defaultRate: 14500 },
  { id: 'SAN-06', categoryId: 'sanitary', nameBn: 'দুই খণ্ড সিরামিক কমোড (টু পিস)', nameEn: 'Two-Piece Ceramic Commode', unitBn: 'সেট', unitEn: 'set', defaultRate: 9800 },
  { id: 'SAN-07', categoryId: 'sanitary', nameBn: 'দেয়াল-সংযুক্ত কমোড ও গোপন ফ্লাশ ট্যাংক', nameEn: 'Wall-Hung Commode with Concealed Cistern', unitBn: 'সেট', unitEn: 'set', defaultRate: 24500 },
  { id: 'SAN-08', categoryId: 'sanitary', nameBn: 'বাংলাদেশি প্যান (উন্নত মানের)', nameEn: 'Squat Pan / Bengali Pan', unitBn: 'টি', unitEn: 'pcs', defaultRate: 1850 },
  { id: 'SAN-09', categoryId: 'sanitary', nameBn: 'কমোডের ফ্লাশ ট্যাংক / সিস্টার্ন', nameEn: 'Flush Tank / Cistern', unitBn: 'সেট', unitEn: 'set', defaultRate: 2800 },
  { id: 'SAN-10', categoryId: 'sanitary', nameBn: 'ইউরিনাল সেট (ফ্লাশসহ)', nameEn: 'Urinal Set with Flush Valve', unitBn: 'সেট', unitEn: 'set', defaultRate: 5200 },
  { id: 'SAN-11', categoryId: 'sanitary', nameBn: 'আয়না / বেসিন মিরর', nameEn: 'Bathroom Mirror', unitBn: 'টি', unitEn: 'pcs', defaultRate: 1600 },
  { id: 'SAN-12', categoryId: 'sanitary', nameBn: 'সাবানদানি ও টুথব্রাশ হোল্ডার সেট', nameEn: 'Soap Dish & Brush Holder Set', unitBn: 'সেট', unitEn: 'set', defaultRate: 750 },
  { id: 'SAN-13', categoryId: 'sanitary', nameBn: 'মরিচারোধী তোয়ালে রেল / রড', nameEn: 'Stainless Steel Towel Rail', unitBn: 'টি', unitEn: 'pcs', defaultRate: 950 },
  { id: 'SAN-14', categoryId: 'sanitary', nameBn: 'টিস্যু পেপার হোল্ডার ও হুক সেট', nameEn: 'Tissue Holder & Robe Hook Set', unitBn: 'সেট', unitEn: 'set', defaultRate: 850 },
  { id: 'SAN-15', categoryId: 'sanitary', nameBn: 'কর্নার শেলফ (কাঁচ বা ইস্পাতের)', nameEn: 'Corner Bathroom Shelf', unitBn: 'টি', unitEn: 'pcs', defaultRate: 1100 },

  // ট্যাপ, মিক্সার ও শাওয়ার (Taps, Mixers & Showers)
  { id: 'TAP-01', categoryId: 'taps', nameBn: 'পিলার ট্যাপ (বেসিনের কল)', nameEn: 'Pillar Tap (Basin Cock)', unitBn: 'টি', unitEn: 'pcs', defaultRate: 1350 },
  { id: 'TAP-02', categoryId: 'taps', nameBn: 'বিব কক (সাধারণ পানির কল)', nameEn: 'Bib Cock (Wall Tap)', unitBn: 'টি', unitEn: 'pcs', defaultRate: 850 },
  { id: 'TAP-03', categoryId: 'taps', nameBn: 'অ্যাঙ্গেল স্টপ কক ও সংযোগ পাইপ', nameEn: 'Angle Stop Cock with Flexible Hose', unitBn: 'সেট', unitEn: 'set', defaultRate: 550 },
  { id: 'TAP-04', categoryId: 'taps', nameBn: 'দেয়ালের ভেতরের স্টপ কক (কনসিলড)', nameEn: 'Concealed Stop Cock', unitBn: 'টি', unitEn: 'pcs', defaultRate: 1250 },
  { id: 'TAP-05', categoryId: 'taps', nameBn: 'বেসিন মিক্সার কল (গরম ও ঠান্ডা পানি)', nameEn: 'Basin Mixer (Hot & Cold)', unitBn: 'সেট', unitEn: 'set', defaultRate: 3600 },
  { id: 'TAP-06', categoryId: 'taps', nameBn: 'রান্নাঘরের সিংক মিক্সার কল', nameEn: 'Kitchen Sink Mixer Tap', unitBn: 'সেট', unitEn: 'set', defaultRate: 3900 },
  { id: 'TAP-07', categoryId: 'taps', nameBn: 'দেয়াল মিক্সার কল (ওয়াল মিক্সার)', nameEn: 'Wall Mixer Tap (Bath & Shower)', unitBn: 'সেট', unitEn: 'set', defaultRate: 5800 },
  { id: 'TAP-08', categoryId: 'taps', nameBn: 'রেন শাওয়ার সেট ও ডাইভার্টার (কনসিলড)', nameEn: 'Rain Shower with Concealed Diverter', unitBn: 'সেট', unitEn: 'set', defaultRate: 7500 },
  { id: 'TAP-09', categoryId: 'taps', nameBn: 'সাধারণ ওভারহেড শাওয়ার হেড ও আর্ম', nameEn: 'Overhead Shower Head with Arm', unitBn: 'সেট', unitEn: 'set', defaultRate: 1450 },
  { id: 'TAP-10', categoryId: 'taps', nameBn: 'হ্যান্ড শাওয়ার সেট (নমনীয় নলসহ)', nameEn: 'Hand Shower Set with Flexible Hose', unitBn: 'সেট', unitEn: 'set', defaultRate: 1200 },
  { id: 'TAP-11', categoryId: 'taps', nameBn: 'পুশ শাওয়ার / বদনা স্প্রে সেট', nameEn: 'Health Faucet / Push Shower Set', unitBn: 'সেট', unitEn: 'set', defaultRate: 950 },
  { id: 'TAP-12', categoryId: 'taps', nameBn: 'দুই মুখবিশিষ্ট কল (টু-ওয়ে বিব কক)', nameEn: 'Two-Way Bib Cock', unitBn: 'টি', unitEn: 'pcs', defaultRate: 1450 },
  { id: 'TAP-13', categoryId: 'taps', nameBn: 'কাপড় ধোয়ার যন্ত্রের কল (ওয়াশিং মেশিন ট্যাপ)', nameEn: 'Washing Machine Inlet Tap', unitBn: 'টি', unitEn: 'pcs', defaultRate: 900 },

  // পাইপ ও ফিটিংস (Pipes & Fittings)
  { id: 'PIP-01', categoryId: 'pipes', nameBn: 'ইউপিভিসি চাপসহ পাইপ (১/২ ইঞ্চি)', nameEn: 'uPVC Pressure Pipe 1/2 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 65 },
  { id: 'PIP-02', categoryId: 'pipes', nameBn: 'ইউপিভিসি চাপসহ পাইপ (৩/৪ ইঞ্চি)', nameEn: 'uPVC Pressure Pipe 3/4 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 85 },
  { id: 'PIP-03', categoryId: 'pipes', nameBn: 'ইউপিভিসি চাপসহ পাইপ (১ ইঞ্চি)', nameEn: 'uPVC Pressure Pipe 1 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 120 },
  { id: 'PIP-04', categoryId: 'pipes', nameBn: 'সিপিভিসি গরম-ঠান্ডা পানির পাইপ (৩/৪ ইঞ্চি)', nameEn: 'CPVC Hot & Cold Pipe 3/4 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 105 },
  { id: 'PIP-05', categoryId: 'pipes', nameBn: 'সিপিভিসি গরম-ঠান্ডা পানির পাইপ (১ ইঞ্চি)', nameEn: 'CPVC Hot & Cold Pipe 1 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 150 },
  { id: 'PIP-06', categoryId: 'pipes', nameBn: 'পিপিআর পাইপ (১/২ ইঞ্চি ও ৩/৪ ইঞ্চি)', nameEn: 'PPR Fusion Pipe 1/2 & 3/4 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 95 },
  { id: 'PIP-07', categoryId: 'pipes', nameBn: 'এসডব্লিউআর ময়লা পানির পাইপ (৪ ইঞ্চি)', nameEn: 'SWR Drainage Pipe 4 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 215 },
  { id: 'PIP-08', categoryId: 'pipes', nameBn: 'এসডব্লিউআর ময়লা পানির পাইপ (২ ইঞ্চি)', nameEn: 'SWR Drainage Pipe 2 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 115 },
  { id: 'PIP-09', categoryId: 'pipes', nameBn: 'জিআই লোহার পাইপ (১ ইঞ্চি)', nameEn: 'GI Steel Pipe 1 inch', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 185 },
  { id: 'PIP-10', categoryId: 'pipes', nameBn: 'এলবো, টি ও সকেট ফিটিংস (প্যাকেজ)', nameEn: 'Elbow, Tee & Socket Fittings', unitBn: 'টি', unitEn: 'pcs', defaultRate: 60 },
  { id: 'PIP-11', categoryId: 'pipes', nameBn: 'পিতলের প্যাঁচযুক্ত এলবো ও টি', nameEn: 'Brass Threaded Elbow & Tee', unitBn: 'টি', unitEn: 'pcs', defaultRate: 260 },
  { id: 'PIP-12', categoryId: 'pipes', nameBn: 'ইউনিয়ন, রিডিউসার ও এন্ড ক্যাপ', nameEn: 'Union, Reducer & End Cap', unitBn: 'টি', unitEn: 'pcs', defaultRate: 95 },
  { id: 'PIP-13', categoryId: 'pipes', nameBn: 'পাইপের আঠা (সলভেন্ট সিমেন্ট বড় কৌটা)', nameEn: 'Solvent Cement Glue (Large)', unitBn: 'কৌটা', unitEn: 'can', defaultRate: 380 },
  { id: 'PIP-14', categoryId: 'pipes', nameBn: 'প্যাঁচ আটকানোর টেপ (টেফলন টেপ)', nameEn: 'Teflon Thread Seal Tape', unitBn: 'টি', unitEn: 'pcs', defaultRate: 40 },
  { id: 'PIP-15', categoryId: 'pipes', nameBn: 'পাইপ ক্ল্যাম্প ও দেয়াল হ্যাঙ্গার', nameEn: 'Pipe Clamp & Support Bracket', unitBn: 'টি', unitEn: 'pcs', defaultRate: 55 },

  // রান্নাঘর ও ড্রেনেজ (Kitchen & Drainage)
  { id: 'KIT-01', categoryId: 'kitchen', nameBn: 'মরিচারোধী ইস্পাতের সিংক (এক বাটি)', nameEn: 'SS Kitchen Sink (Single Bowl)', unitBn: 'টি', unitEn: 'pcs', defaultRate: 4200 },
  { id: 'KIT-02', categoryId: 'kitchen', nameBn: 'মরিচারোধী ইস্পাতের সিংক (দুই বাটি)', nameEn: 'SS Kitchen Sink (Double Bowl)', unitBn: 'টি', unitEn: 'pcs', defaultRate: 7800 },
  { id: 'KIT-03', categoryId: 'kitchen', nameBn: 'সিংকের ওয়েস্ট কাপলিং ও বটল ট্র্যাপ', nameEn: 'Sink Waste Coupling & Bottle Trap', unitBn: 'সেট', unitEn: 'set', defaultRate: 750 },
  { id: 'KIT-04', categoryId: 'kitchen', nameBn: 'নমনীয় ড্রেন পাইপ (বেসিন ও সিংক)', nameEn: 'Flexible Drain Hose Pipe', unitBn: 'টি', unitEn: 'pcs', defaultRate: 220 },
  { id: 'KIT-05', categoryId: 'kitchen', nameBn: 'মেঝের জালি ট্র্যাপ (মরিচারোধী জালিসহ)', nameEn: 'Floor Trap with SS Grating', unitBn: 'টি', unitEn: 'pcs', defaultRate: 420 },
  { id: 'KIT-06', categoryId: 'kitchen', nameBn: 'পরিদর্শন চেম্বার ঢাকনা ও ফ্রেম', nameEn: 'Inspection Chamber Cover & Frame', unitBn: 'সেট', unitEn: 'set', defaultRate: 1350 },
  { id: 'KIT-07', categoryId: 'kitchen', nameBn: 'ম্যানহোল ঢাকনা (ভারী লোহা / ঢালাই)', nameEn: 'Heavy Duty Manhole Cover', unitBn: 'সেট', unitEn: 'set', defaultRate: 2800 },
  { id: 'KIT-08', categoryId: 'kitchen', nameBn: 'পিভিসি গালি ট্র্যাপ ও গ্রিজ ট্র্যাপ', nameEn: 'PVC Gully Trap / Grease Trap', unitBn: 'টি', unitEn: 'pcs', defaultRate: 650 },

  // পাম্প, ট্যাংক ও গিজার (Pumps, Tanks & Geyser)
  { id: 'PMP-01', categoryId: 'pumps', nameBn: 'চাপ বৃদ্ধিকারী বুস্টার পাম্প (১.৫ অশ্বশক্তি)', nameEn: 'Booster Water Pump (1.5 HP)', unitBn: 'টি', unitEn: 'pcs', defaultRate: 18500 },
  { id: 'PMP-02', categoryId: 'pumps', nameBn: 'সেন্ট্রিফিউগাল পানির পাম্প (১ অশ্বশক্তি)', nameEn: 'Centrifugal Water Pump (1 HP)', unitBn: 'টি', unitEn: 'pcs', defaultRate: 9800 },
  { id: 'PMP-03', categoryId: 'pumps', nameBn: 'সাবমার্সিবল গভীর নলকূপের পাম্প', nameEn: 'Submersible Borehole Pump', unitBn: 'সেট', unitEn: 'set', defaultRate: 26500 },
  { id: 'PMP-04', categoryId: 'pumps', nameBn: 'ছাদের পানির ট্যাংক (৫০০ লিটার)', nameEn: 'Overhead Poly Water Tank 500L', unitBn: 'টি', unitEn: 'pcs', defaultRate: 5200 },
  { id: 'PMP-05', categoryId: 'pumps', nameBn: 'ছাদের পানির ট্যাংক (১০০০ লিটার)', nameEn: 'Overhead Poly Water Tank 1000L', unitBn: 'টি', unitEn: 'pcs', defaultRate: 9400 },
  { id: 'PMP-06', categoryId: 'pumps', nameBn: 'ছাদের পানির ট্যাংক (২০০০ লিটার)', nameEn: 'Overhead Poly Water Tank 2000L', unitBn: 'টি', unitEn: 'pcs', defaultRate: 18500 },
  { id: 'PMP-07', categoryId: 'pumps', nameBn: 'স্বয়ংক্রিয় পানির স্তর নিয়ন্ত্রক যন্ত্র', nameEn: 'Automatic Water Level Controller', unitBn: 'সেট', unitEn: 'set', defaultRate: 2600 },
  { id: 'PMP-08', categoryId: 'pumps', nameBn: 'বৈদ্যুতিক গিজার / পানির হিটার (৩০ লিটার)', nameEn: 'Electric Geyser Water Heater 30L', unitBn: 'টি', unitEn: 'pcs', defaultRate: 13800 },
  { id: 'PMP-09', categoryId: 'pumps', nameBn: 'বৈদ্যুতিক গিজার / পানির হিটার (৫০ লিটার)', nameEn: 'Electric Geyser Water Heater 50L', unitBn: 'টি', unitEn: 'pcs', defaultRate: 18200 },
  { id: 'PMP-10', categoryId: 'pumps', nameBn: 'ভাসমান ভালভ (ফ্লোট ভালভ)', nameEn: 'Brass Float Valve', unitBn: 'টি', unitEn: 'pcs', defaultRate: 680 },

  // ভালভ ও নিয়ন্ত্রণ সরঞ্জাম (Valves & Controls)
  { id: 'VLV-01', categoryId: 'valves', nameBn: 'পিতলের বল ভালভ (১ ইঞ্চি)', nameEn: 'Brass Ball Valve 1 inch', unitBn: 'টি', unitEn: 'pcs', defaultRate: 520 },
  { id: 'VLV-02', categoryId: 'valves', nameBn: 'পিতলের গেট ভালভ (১.৫ ইঞ্চি)', nameEn: 'Brass Gate Valve 1.5 inch', unitBn: 'টি', unitEn: 'pcs', defaultRate: 1450 },
  { id: 'VLV-03', categoryId: 'valves', nameBn: 'একমুখী চেক ভালভ / নন-রিটার্ন ভালভ', nameEn: 'Non-Return Check Valve', unitBn: 'টি', unitEn: 'pcs', defaultRate: 780 },
  { id: 'VLV-04', categoryId: 'valves', nameBn: 'পানির চাপ কমানোর ভালভ', nameEn: 'Pressure Reducing Valve (PRV)', unitBn: 'টি', unitEn: 'pcs', defaultRate: 2400 },
  { id: 'VLV-05', categoryId: 'valves', nameBn: 'পানি মাপার মিটার (ওয়াটার মিটার)', nameEn: 'Water Flow Meter', unitBn: 'টি', unitEn: 'pcs', defaultRate: 2900 },

  // কাজের মজুরি ও সেবা (Labor & Services)
  { id: 'LAB-01', categoryId: 'labor', nameBn: 'সম্পূর্ণ বাথরুম প্লাম্বিং ও পাইপ ফিটিং মজুরি', nameEn: 'Complete Bathroom Plumbing Work', unitBn: 'বাথরুম', unitEn: 'unit', defaultRate: 8500 },
  { id: 'LAB-02', categoryId: 'labor', nameBn: 'রান্নাঘরের পানি ও ড্রেনেজ লাইন স্থাপন মজুরি', nameEn: 'Kitchen Plumbing & Drainage Work', unitBn: 'কাজ', unitEn: 'job', defaultRate: 4500 },
  { id: 'LAB-03', categoryId: 'labor', nameBn: 'দেয়াল কাটা, পাইপ বসানো ও প্লাস্টার কাজ', nameEn: 'Wall Chiseling & Concealed Pipe Laying', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 65 },
  { id: 'LAB-04', categoryId: 'labor', nameBn: 'পানির লাইন চাপ পরীক্ষা (প্রেশার টেস্টিং)', nameEn: 'Water Pipeline Pressure Testing', unitBn: 'কাজ', unitEn: 'job', defaultRate: 2500 },
  { id: 'LAB-05', categoryId: 'labor', nameBn: 'স্যানিটারি ফিটিংস সংযোজন মজুরি (কমোড, বেসিন, কল)', nameEn: 'Sanitary Fixture Installation Charge', unitBn: 'সেট', unitEn: 'set', defaultRate: 1800 },
  { id: 'LAB-06', categoryId: 'labor', nameBn: 'পাম্প ও ছাদের ট্যাংক স্থাপন মজুরি', nameEn: 'Pump & Overhead Tank Installation', unitBn: 'কাজ', unitEn: 'job', defaultRate: 4000 },
  { id: 'LAB-07', categoryId: 'labor', nameBn: 'গিজার স্থাপন ও গরম পানির সংযোগ মজুরি', nameEn: 'Geyser Mounting & Hot Line Setup', unitBn: 'টি', unitEn: 'pcs', defaultRate: 1500 },
  { id: 'LAB-08', categoryId: 'labor', nameBn: 'মূল ড্রেনেজ ও পয়ঃনিষ্কাশন লাইন স্থাপন', nameEn: 'Main Sewerage & Drainage Laying', unitBn: 'ফুট', unitEn: 'ft', defaultRate: 110 },
  { id: 'LAB-09', categoryId: 'labor', nameBn: 'পুরোনো পাইপ খোলা ও জরুরি মেরামত কাজ', nameEn: 'Dismantling & Repair Maintenance', unitBn: 'দিন', unitEn: 'day', defaultRate: 1600 },

  // যন্ত্রপাতি ও আনুষাঙ্গিক (Tools & Consumables)
  { id: 'TOL-01', categoryId: 'tools', nameBn: 'পাইপ রেঞ্জ ও সাঁড়াশি ভাড়া / সরঞ্জাম', nameEn: 'Pipe Wrench & Plumbing Tool Set', unitBn: 'দিন', unitEn: 'day', defaultRate: 500 },
  { id: 'TOL-02', categoryId: 'tools', nameBn: 'পিপিআর হিট ফিউশন ওয়েল্ডিং মেশিন ব্যবহার', nameEn: 'PPR Fusion Welding Machine Charge', unitBn: 'দিন', unitEn: 'day', defaultRate: 700 },
  { id: 'TOL-03', categoryId: 'tools', nameBn: 'হ্যামার ড্রিল ও দেয়াল কাটার মেশিন ব্যবহার', nameEn: 'Hammer Drill & Wall Cutter Charge', unitBn: 'দিন', unitEn: 'day', defaultRate: 850 },
  { id: 'TOL-04', categoryId: 'tools', nameBn: 'সিলিকন সিল্যান্ট টিউব (পানিরোধী)', nameEn: 'Waterproof Silicone Sealant', unitBn: 'টি', unitEn: 'pcs', defaultRate: 320 },
  { id: 'TOL-05', categoryId: 'tools', nameBn: 'সাদা সিমেন্ট ও পুটিং (প্রতি কেজি)', nameEn: 'White Cement & Putty (per kg)', unitBn: 'কেজি', unitEn: 'kg', defaultRate: 85 },
  { id: 'TOL-06', categoryId: 'tools', nameBn: 'স্ক্রু, রয়েল প্লাগ ও ফাস্টেনার সেট', nameEn: 'SS Screws, Rawl Plugs & Fasteners', unitBn: 'সেট', unitEn: 'set', defaultRate: 350 },
  { id: 'TOL-07', categoryId: 'tools', nameBn: 'পানিরোধী রাবার গ্যাসকেট ও ফ্ল্যাঞ্জ প্যাকিং', nameEn: 'Rubber Gasket & Flange Packing', unitBn: 'টি', unitEn: 'pcs', defaultRate: 120 },
];

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toBengaliDigits(val: string | number): string {
  return String(val).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}

export function formatNumberBn(num: number): string {
  const rounded = Math.round(Number(num) || 0);
  const formatted = new Intl.NumberFormat('en-IN').format(rounded);
  return toBengaliDigits(formatted);
}

export function formatDateBn(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.slice(0, 10).split('-');
  if (parts.length !== 3) return toBengaliDigits(isoDate);
  const months = ['জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'];
  const monthIdx = Math.max(0, Math.min(11, Number(parts[1]) - 1));
  return `${toBengaliDigits(Number(parts[2]))} ${months[monthIdx]} ${toBengaliDigits(parts[0])}`;
}

const BN_ONES: string[] = [
  '', 'এক', 'দুই', 'তিন', 'চার', 'পাঁচ', 'ছয়', 'সাত', 'আট', 'নয়', 'দশ',
  'এগারো', 'বারো', 'তেরো', 'চৌদ্দ', 'পনেরো', 'ষোলো', 'সতেরো', 'আঠারো', 'উনিশ', 'বিশ',
  'একুশ', 'বাইশ', 'তেইশ', 'চব্বিশ', 'পঁচিশ', 'ছাব্বিশ', 'সাতাশ', 'আটাশ', 'উনত্রিশ', 'ত্রিশ',
  'একত্রিশ', 'বত্রিশ', 'তেত্রিশ', 'চৌত্রিশ', 'পঁয়ত্রিশ', 'ছত্রিশ', 'সাঁইত্রিশ', 'আটত্রিশ', 'উনচল্লিশ', 'চল্লিশ',
  'একচল্লিশ', 'বিয়াল্লিশ', 'তেতাল্লিশ', 'চুয়াল্লিশ', 'পঁয়তাল্লিশ', 'ছেচল্লিশ', 'সাতচল্লিশ', 'আটচল্লিশ', 'উনপঞ্চাশ', 'পঞ্চাশ',
  'একান্ন', 'বায়ান্ন', 'তিপ্পান্ন', 'চুয়ান্ন', 'পঞ্চান্ন', 'ছাপ্পান্ন', 'সাতান্ন', 'আটান্ন', 'উনষাট', 'ষাট',
  'একষট্টি', 'বাষট্টি', 'তেষট্টি', 'চৌষট্টি', 'পঁয়ষট্টি', 'ছেষট্টি', 'সাতষট্টি', 'আটষট্টি', 'উনসত্তর', 'সত্তর',
  'একাত্তর', 'বাহাত্তর', 'তিয়াত্তর', 'চুয়াত্তর', 'পঁচাত্তর', 'ছিয়াত্তর', 'সাতাত্তর', 'আটাত্তর', 'উনাশি', 'আশি',
  'একাশি', 'বিরাশি', 'তিরাশি', 'চুরাশি', 'পঁচাশি', 'ছিয়াশি', 'সাতাশি', 'আটাশি', 'উননব্বই', 'নব্বই',
  'একানব্বই', 'বিরানব্বই', 'তিরানব্বই', 'চুরানব্বই', 'পঁচানব্বই', 'ছিয়ানব্বই', 'সাতানব্বই', 'আটানব্বই', 'নিরানব্বই',
];

export function numberToWordsBengali(num: number): string {
  const n = Math.round(Math.max(0, Number(num) || 0));
  if (n === 0) return 'শূন্য টাকা মাত্র';

  const crore = Math.floor(n / 10000000);
  const lakh = Math.floor((n % 10000000) / 100000);
  const thousand = Math.floor((n % 100000) / 1000);
  const hundred = Math.floor((n % 1000) / 100);
  const rest = n % 100;

  const parts: string[] = [];
  if (crore > 0) parts.push(`${crore < 100 ? BN_ONES[crore] : formatNumberBn(crore)} কোটি`);
  if (lakh > 0) parts.push(`${BN_ONES[lakh]} লক্ষ`);
  if (thousand > 0) parts.push(`${BN_ONES[thousand]} হাজার`);
  if (hundred > 0) parts.push(`${BN_ONES[hundred]} শত`);
  if (rest > 0) parts.push(BN_ONES[rest]);

  return `${parts.join(' ').trim()} টাকা মাত্র`;
}

export function translateCategoryBn(cat: string): string {
  if (!cat) return 'সাধারণ';
  const low = cat.toLowerCase();
  const matchedCat = CATALOG_CATEGORIES.find((c) => c.id === low || c.nameEn.toLowerCase() === low || c.nameBn === cat);
  if (matchedCat) return matchedCat.nameBn;
  if (low.includes('sanitary') || low.includes('basin') || low.includes('fixture')) return 'বেসিন, কমোড ও স্যানিটারি';
  if (low.includes('tap') || low.includes('shower') || low.includes('mixer')) return 'ট্যাপ, মিক্সার ও শাওয়ার';
  if (low.includes('pipe') || low.includes('water supply')) return 'পাইপ ও ফিটিংস';
  if (low.includes('drain') || low.includes('kitchen') || low.includes('sewer')) return 'রান্নাঘর ও ড্রেনেজ';
  if (low.includes('pump') || low.includes('tank') || low.includes('geyser')) return 'পাম্প, ট্যাংক ও গিজার';
  if (low.includes('valve')) return 'ভালভ ও নিয়ন্ত্রণ';
  if (low.includes('labor') || low.includes('work') || low.includes('service')) return 'কাজের মজুরি ও সেবা';
  if (low.includes('tool')) return 'যন্ত্রপাতি ও আনুষাঙ্গিক';
  if (low.includes('plumb')) return 'প্লাম্বিং ও স্যানিটারি';
  return cat;
}

export function translateUnitBn(unit: string): string {
  if (!unit) return 'টি';
  const low = unit.toLowerCase().trim();
  const map: Record<string, string> = {
    pcs: 'টি', pc: 'টি', piece: 'টি', pieces: 'টি', nos: 'টি', no: 'টি',
    ft: 'ফুট', feet: 'ফুট', rft: 'ফুট', sqft: 'বর্গফুট',
    m: 'মিটার', meter: 'মিটার',
    set: 'সেট', sets: 'সেট',
    lot: 'লট', job: 'কাজ', work: 'কাজ',
    unit: 'ইউনিট', bathroom: 'বাথরুম',
    day: 'দিন', days: 'দিন',
    kg: 'কেজি', ltr: 'লিটার', l: 'লিটার', liter: 'লিটার',
    bag: 'ব্যাগ', can: 'কৌটা', box: 'বাক্স', roll: 'রোল', pair: 'জোড়া', doc: 'নথি',
  };
  return map[low] || unit;
}

export function translateItemNameToBn(label: string): string {
  if (!label) return '';
  const low = label.toLowerCase().trim();
  const found = PLUMBING_MASTER_CATALOG.find(
    (item) => item.nameEn.toLowerCase() === low || item.nameBn === label || label.includes(item.nameBn),
  );
  if (found) return found.nameBn;
  return label;
}

export function translateItemNameToEn(label: string): string {
  if (!label) return '';
  const found = PLUMBING_MASTER_CATALOG.find(
    (item) => item.nameBn === label || item.nameEn.toLowerCase() === label.toLowerCase().trim(),
  );
  if (found) return found.nameEn;
  return label;
}

export function translateStatusBn(status: string): string {
  const map: Record<string, string> = {
    Draft: 'খসড়া',
    Sent: 'প্রেরিত',
    Issued: 'জারিকৃত',
    Approved: 'অনুমোদিত',
    Revised: 'সংশোধিত',
    Rejected: 'বাতিলকৃত',
    Paid: 'পরিশোধিত',
    Revoked: 'স্থগিত',
  };
  return map[status] || status;
}

export function translateDocTypeBn(docType: string, isAgreement?: boolean): string {
  if (isAgreement) return 'কাজের চুক্তিনামা';
  const map: Record<string, string> = {
    Quotation: 'দরপত্র',
    Invoice: 'বিল ও চালান',
    'Payment Receipt': 'টাকা জমার রসিদ',
    'Work Order': 'কার্যাদেশ',
    'Worker Attendance Report': 'কর্মী হাজিরা প্রতিবেদন',
    'Material Purchase Order': 'মালামাল ক্রয়াদেশ',
    'Project Report': 'প্রকল্প প্রতিবেদন',
    'Completion Certificate': 'কাজ সমাপ্তির সনদপত্র',
  };
  return map[docType] || 'দরপত্র';
}

export const DEFAULT_PAYMENT_TERMS_BN = 'কাজ শুরুর পূর্বে ৫০% অগ্রিম, মধ্যবর্তী ধাপে ৩০% এবং কাজ সম্পূর্ণ বুঝিয়ে দেওয়ার পর অবশিষ্ট ২০% অর্থ পরিশোধযোগ্য।';
export const DEFAULT_PAYMENT_TERMS_EN = '50% advance on work order, 30% at mid-stage completion, and 20% upon final handover and pressure testing.';

export const DEFAULT_AGREEMENT_CLAUSES_BN: string[] = [
  'কাজের পরিধি ও মান: দ্বিতীয় পক্ষ (মেসার্স সোহেল এন্টারপ্রাইজ) সংযুক্ত তালিকা অনুযায়ী সকল প্লাম্বিং ও স্যানিটারি কাজ নির্ধারিত নকশা ও কারিগরি মানদণ্ড অনুসরণ করে সুচারুভাবে সম্পন্ন করবে।',
  'মালামালের গুণগত মান: ব্যবহৃত সকল পাইপ, ফিটিংস, বেসিন, কমোড, ট্যাপ ও অন্যান্য সামগ্রী ভালো মানের ও ত্রুটিমুক্ত হতে হবে; প্রথম পক্ষের অনুমোদন ছাড়া নিম্নমানের কোনো সামগ্রী ব্যবহার করা যাবে না।',
  'কাজের সময়সীমা: উভয় পক্ষের সম্মত তারিখ হতে নির্ধারিত কর্মদিবসের মধ্যে কাজ সম্পন্ন করতে হবে। তবে প্রাকৃতিক দুর্যোগ, সাইট প্রস্তুত না থাকা বা প্রথম পক্ষের মালামাল সরবরাহে বিলম্ব হলে সময়সীমা বর্ধিত বলে গণ্য হবে।',
  'অর্থ পরিশোধের নিয়ম: মোট চুক্তিমূল্যের ৫০% কাজ শুরুর পূর্বে অগ্রিম, ৩০% পাইপলাইন ও প্রাথমিক ফিটিংস সম্পন্ন হলে এবং অবশিষ্ট ২০% কাজ ও পানি চাপ পরীক্ষা শেষে হস্তান্তরের সময় পরিশোধ করতে হবে।',
  'চাপ পরীক্ষা ও ত্রুটিমুক্ত নিশ্চয়তা: কাজ হস্তান্তরের পূর্বে পানির সকল লাইনে চাপ পরীক্ষা করে লিকেজমুক্ত অবস্থা প্রথম পক্ষকে বুঝিয়ে দেওয়া হবে। হস্তান্তরের পর ৬ (ছয়) মাস পর্যন্ত কাজের কারিগরি ত্রুটি বিনামূল্যে মেরামত করা হবে।',
  'অতিরিক্ত কাজ: সংযুক্ত তালিকার বাইরে কোনো অতিরিক্ত কাজ বা মালামালের প্রয়োজন হলে উভয় পক্ষের লিখিত বা মৌখিক সম্মতিতে তার আলাদা হিসাব ও মূল্য যুক্ত করা হবে।',
  'নিরাপত্তা ও পরিচ্ছন্নতা: কর্মস্থলে কর্মীদের নিরাপত্তা নিশ্চিত করা দ্বিতীয় পক্ষের দায়িত্ব এবং কাজ শেষে অব্যবহৃত অংশ ও আবর্জনা যথাসম্ভব পরিষ্কার রাখা হবে।',
  'বিরোধ নিষ্পত্তি: এই চুক্তি সংক্রান্ত কোনো মতবিরোধ দেখা দিলে উভয় পক্ষ পারস্পরিক আলোচনা ও স্থানীয় গণ্যমান্য ব্যক্তিদের মাধ্যমে শান্তিপূর্ণভাবে মীমাংসা করবে।',
];

export const DEFAULT_AGREEMENT_CLAUSES_EN: string[] = [
  'Scope of Work: The Second Party (SOHEL ENTERPRISE) shall execute all plumbing and sanitary installation items listed in the attached schedule according to approved engineering standards.',
  'Material Quality: All pipes, fittings, basins, commodes, taps, valves, and fixtures shall be new, genuine, and defect-free as approved by the First Party prior to installation.',
  'Timeline: Work shall be completed within the mutually agreed schedule. Delays caused by force majeure, site readiness, or late client-supplied materials shall extend the completion date accordingly.',
  'Payment Terms: 50% advance upon signing this agreement, 30% upon completion of concealed piping and rough-in, and the final 20% upon successful pressure testing and handover.',
  'Testing & Warranty: All water supply lines will undergo pressure testing prior to final handover. Workmanship defects are covered under a 6-month free rectification warranty from handover.',
  'Variations & Extra Work: Any additional work or fixtures outside the attached schedule shall be billed separately with mutual approval from both parties.',
  'Safety & Site Hygiene: The Second Party shall ensure worker safety practices on site and keep the working zone reasonably cleared of plumbing debris after completion.',
  'Dispute Resolution: Any disagreement arising under this agreement shall be resolved amicably through mutual discussion between both parties.',
];

export const DEFAULT_REF_PREFIX_BN = 'দর';

export function formatRefNoBn(refNo: string): string {
  return toBengaliDigits(
    refNo
      .replace(/^SE-Q-/i, 'সোহেল-দর-')
      .replace(/^SE-WA-/i, 'সোহেল-চুক্তি-')
      .replace(/^SE-INV-/i, 'সোহেল-বিল-')
      .replace(/^SE-WO-/i, 'সোহেল-কার্য-'),
  );
}
