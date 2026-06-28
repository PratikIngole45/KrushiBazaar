// Indian States, Districts, Talukas hierarchical data for cascading filters
// Focus on Maharashtra with comprehensive coverage, other major states included

const indianLocationsData = {
  "Maharashtra": {
    "Ahilyanagar": {
      talukas: ["Ahilyanagar", "Akole", "Jamkhed", "Karjat", "Kopargaon", "Nagar", "Nevasa", "Parner", "Pathardi", "Rahata", "Rahuri", "Sangamner", "Shevgaon", "Shrigonda", "Shrirampur"],
      markets: ["Ahilyanagar APMC", "Shrirampur APMC", "Rahuri APMC", "Sangamner APMC", "Kopargaon APMC"]
    },
    "Akola": {
      talukas: ["Akola", "Akot", "Telhara", "Balapur", "Patur", "Murtizapur", "Barshi Takli"],
      markets: ["Akola APMC", "Akot APMC", "Telhara APMC", "Balapur APMC", "Patur APMC", "Murtizapur APMC"]
    },
    "Amravati": {
      talukas: ["Amravati", "Achalpur", "Chandur Railway", "Morshi", "Warud", "Daryapur", "Anjangaon Surji", "Chikhaldara", "Nandgaon Khandeshwar", "Dharni", "Chandur Bazar", "Dhamangaon Railway", "Bhatkuli", "Tiosa"],
      markets: ["Amravati APMC", "Achalpur APMC", "Morshi APMC", "Warud APMC", "Daryapur APMC"]
    },
    "Beed": {
      talukas: ["Beed", "Ambejogai", "Ashti", "Dharur", "Georai", "Kaij", "Majalgaon", "Parli", "Patoda", "Shirur Kasar", "Wadwani"],
      markets: ["Beed APMC", "Majalgaon APMC", "Parli APMC"]
    },
    "Bhandara": {
      talukas: ["Bhandara", "Lakhani", "Mohadi", "Pauni", "Sakoli", "Tumsar"],
      markets: ["Bhandara APMC", "Tumsar APMC"]
    },
    "Buldhana": {
      talukas: ["Buldhana", "Chikhli", "Deulgaon Raja", "Jalgaon Jamod", "Khamgaon", "Lonar", "Malkapur", "Mehkar", "Motala", "Nandura", "Sangrampur", "Shegaon", "Sindkhed Raja"],
      markets: ["Buldhana APMC", "Khamgaon APMC", "Malkapur APMC", "Shegaon APMC", "Nandura APMC"]
    },
    "Chandrapur": {
      talukas: ["Chandrapur", "Ballarpur", "Bhadravati", "Brahmapuri", "Chimur", "Gondpipri", "Jivati", "Korpana", "Mul", "Nagbhid", "Pombhurna", "Rajura", "Saoli", "Sindewahi", "Warora"],
      markets: ["Chandrapur APMC", "Brahmapuri APMC"]
    },
    "Chhatrapati Sambhajinagar": {
      talukas: ["Chhatrapati Sambhajinagar", "Kannad", "Khuldabad", "Paithan", "Phulambri", "Sillod", "Soegaon", "Vaijapur", "Gangapur"],
      markets: ["Chhatrapati Sambhajinagar APMC", "Vaijapur APMC", "Paithan APMC", "Sillod APMC"]
    },
    "Dharashiv": {
      talukas: ["Dharashiv", "Bhum", "Kalamb", "Lohara", "Paranda", "Tuljapur", "Umarga", "Washi"],
      markets: ["Dharashiv APMC", "Tuljapur APMC", "Umarga APMC"]
    },
    "Dhule": {
      talukas: ["Dhule", "Sakri", "Shirpur", "Sindkheda"],
      markets: ["Dhule APMC", "Shirpur APMC"]
    },
    "Gadchiroli": {
      talukas: ["Gadchiroli", "Aheri", "Armori", "Bhamragad", "Chamorshi", "Desaiganj", "Dhanora", "Etapalli", "Korchi", "Kurkheda", "Mulchera", "Sironcha"],
      markets: ["Gadchiroli APMC"]
    },
    "Gondia": {
      talukas: ["Gondia", "Amgaon", "Arjuni Morgaon", "Deori", "Goregaon", "Sadak Arjuni", "Salekasa", "Tirora"],
      markets: ["Gondia APMC"]
    },
    "Hingoli": {
      talukas: ["Hingoli", "Aundha Nagnath", "Basmath", "Kalamnuri", "Sengaon"],
      markets: ["Hingoli APMC", "Basmath APMC"]
    },
    "Jalgaon": {
      talukas: ["Jalgaon", "Amalner", "Bhusawal", "Bodwad", "Chalisgaon", "Chopda", "Dharangaon", "Erandol", "Jamner", "Muktainagar", "Pachora", "Parola", "Raver", "Yawal"],
      markets: ["Jalgaon APMC", "Bhusawal APMC", "Chopda APMC", "Chalisgaon APMC"]
    },
    "Jalna": {
      talukas: ["Jalna", "Ambad", "Badnapur", "Bhokardan", "Ghansawangi", "Jafferabad", "Mantha", "Partur"],
      markets: ["Jalna APMC", "Ambad APMC"]
    },
    "Kolhapur": {
      talukas: ["Kolhapur", "Ajra", "Bavda", "Bhudargad", "Chandgad", "Gadhinglaj", "Hatkanangle", "Kagal", "Karvir", "Panhala", "Radhanagari", "Shahuwadi", "Shirol"],
      markets: ["Kolhapur APMC", "Hatkanangle APMC", "Gadhinglaj APMC", "Kagal APMC"]
    },
    "Latur": {
      talukas: ["Latur", "Ahmedpur", "Ausa", "Chakur", "Deoni", "Jalkot", "Nilanga", "Renapur", "Shirur Anantpal", "Udgir"],
      markets: ["Latur APMC", "Udgir APMC", "Ausa APMC", "Nilanga APMC"]
    },
    "Mumbai City": {
      talukas: ["Mumbai City"],
      markets: ["Mumbai APMC"]
    },
    "Mumbai Suburban": {
      talukas: ["Andheri", "Borivali", "Kurla"],
      markets: []
    },
    "Nagpur": {
      talukas: ["Nagpur City", "Nagpur Rural", "Hingna", "Kamptee", "Katol", "Narkhed", "Parsheoni", "Ramtek", "Saoner", "Umred", "Bhiwapur", "Kuhi", "Mouda", "Kalmeshwar"],
      markets: ["Nagpur APMC", "Katol APMC", "Kamptee APMC", "Umred APMC", "Saoner APMC"]
    },
    "Nanded": {
      talukas: ["Nanded", "Ardhapur", "Bhokar", "Biloli", "Deglur", "Dharmabad", "Hadgaon", "Himayatnagar", "Kandhar", "Kinwat", "Loha", "Mahur", "Mudkhed", "Mukhed", "Naigaon", "Umri"],
      markets: ["Nanded APMC", "Deglur APMC", "Mukhed APMC", "Kinwat APMC"]
    },
    "Nandurbar": {
      talukas: ["Nandurbar", "Akkalkuwa", "Akrani", "Navapur", "Shahada", "Talode"],
      markets: ["Nandurbar APMC", "Shahada APMC"]
    },
    "Nashik": {
      talukas: ["Nashik", "Baglan", "Chandwad", "Deola", "Dindori", "Igatpuri", "Kalwan", "Malegaon", "Nandgaon", "Niphad", "Peint", "Sinnar", "Surgana", "Trimbakeshwar", "Yeola"],
      markets: ["Nashik APMC", "Malegaon APMC", "Yeola APMC", "Niphad APMC", "Sinnar APMC"]
    },
    "Palghar": {
      talukas: ["Palghar", "Dahanu", "Jawhar", "Mokhada", "Talasari", "Vasai", "Vikramgad", "Wada"],
      markets: ["Palghar APMC", "Vasai APMC"]
    },
    "Parbhani": {
      talukas: ["Parbhani", "Gangakhed", "Jintur", "Manwath", "Palam", "Pathri", "Purna", "Sailu", "Sonpeth"],
      markets: ["Parbhani APMC", "Gangakhed APMC"]
    },
    "Pune": {
      talukas: ["Pune City", "Haveli", "Baramati", "Bhor", "Daund", "Indapur", "Junnar", "Khed", "Maval", "Mulshi", "Purandar", "Shirur", "Velhe", "Ambegaon"],
      markets: ["Pune APMC", "Baramati APMC", "Junnar APMC", "Shirur APMC", "Indapur APMC"]
    },
    "Raigad": {
      talukas: ["Alibag", "Karjat", "Khalapur", "Mahad", "Mangaon", "Mhasla", "Murud", "Panvel", "Pen", "Poladpur", "Roha", "Shrivardhan", "Sudhagad", "Tala", "Uran"],
      markets: ["Panvel APMC", "Pen APMC"]
    },
    "Ratnagiri": {
      talukas: ["Ratnagiri", "Chiplun", "Dapoli", "Guhagar", "Khed", "Lanja", "Mandangad", "Rajapur", "Sangameshwar"],
      markets: ["Ratnagiri APMC", "Chiplun APMC"]
    },
    "Sangli": {
      talukas: ["Miraj", "Tasgaon", "Khanapur Vita", "Atpadi", "Jat", "Kadegaon", "Kavathemahankal", "Palus", "Shirala", "Walwa"],
      markets: ["Sangli APMC", "Miraj APMC", "Tasgaon APMC", "Vita APMC"]
    },
    "Satara": {
      talukas: ["Satara", "Wai", "Khandala", "Phaltan", "Karad", "Koregaon", "Mahabaleshwar", "Man", "Patan", "Jaoli", "Khatav"],
      markets: ["Satara APMC", "Karad APMC", "Phaltan APMC", "Wai APMC"]
    },
    "Sindhudurg": {
      talukas: ["Oros", "Devgad", "Dodamarg", "Kankavli", "Kudal", "Malvan", "Sawantwadi", "Vaibhavwadi", "Vengurla"],
      markets: ["Kankavli APMC", "Kudal APMC"]
    },
    "Solapur": {
      talukas: ["Solapur North", "Solapur South", "Akkalkot", "Barshi", "Karmala", "Madha", "Malshiras", "Mangalvedhe", "Mohol", "Pandharpur", "Sangola"],
      markets: ["Solapur APMC", "Barshi APMC", "Pandharpur APMC", "Akkalkot APMC"]
    },
    "Thane": {
      talukas: ["Thane", "Ambernath", "Bhiwandi", "Kalyan", "Murbad", "Shahapur", "Ulhasnagar"],
      markets: ["Kalyan APMC", "Murbad APMC", "Shahapur APMC"]
    },
    "Wardha": {
      talukas: ["Wardha", "Arvi", "Ashti", "Deoli", "Hinganghat", "Karanja", "Samudrapur", "Seloo"],
      markets: ["Wardha APMC", "Hinganghat APMC", "Arvi APMC"]
    },
    "Washim": {
      talukas: ["Washim", "Malegaon", "Risod", "Mangrulpir", "Karanja", "Manora"],
      markets: ["Washim APMC", "Karanja APMC", "Mangrulpir APMC", "Risod APMC"]
    },
    "Yavatmal": {
      talukas: ["Yavatmal", "Arni", "Babhulgaon", "Darwha", "Digras", "Ghatanji", "Kalamb", "Kelapur", "Mahagaon", "Ner", "Pusad", "Ralegaon", "Umarkhed", "Wani", "Zari Jamani"],
      markets: ["Yavatmal APMC", "Pusad APMC", "Darwha APMC", "Wani APMC", "Digras APMC"]
    }
  },
  "Madhya Pradesh": {
    "Indore": {
      talukas: ["Indore", "Depalpur", "Mhow", "Sanwer"],
      markets: ["Indore APMC", "Mhow APMC"]
    },
    "Bhopal": {
      talukas: ["Bhopal", "Berasia", "Huzur"],
      markets: ["Bhopal APMC"]
    },
    "Ujjain": {
      talukas: ["Ujjain", "Nagda", "Barnagar", "Khachrod", "Mahidpur", "Tarana"],
      markets: ["Ujjain APMC", "Nagda APMC"]
    },
    "Jabalpur": {
      talukas: ["Jabalpur", "Sihora", "Patan", "Kundam", "Shahpura"],
      markets: ["Jabalpur APMC"]
    }
  },
  "Gujarat": {
    "Ahmedabad": {
      talukas: ["Ahmedabad City", "Daskroi", "Detroj-Rampura", "Dhandhuka", "Dholka", "Mandal", "Sanand", "Viramgam"],
      markets: ["Ahmedabad APMC"]
    },
    "Rajkot": {
      talukas: ["Rajkot", "Dhoraji", "Gondal", "Jasdan", "Jetpur", "Kotda Sangani", "Lodhika", "Paddhari", "Upleta", "Wankaner"],
      markets: ["Rajkot APMC", "Gondal APMC"]
    },
    "Surat": {
      talukas: ["Surat City", "Bardoli", "Kamrej", "Mandvi", "Mangrol", "Mahuva", "Olpad", "Palsana", "Umarpada"],
      markets: ["Surat APMC"]
    }
  },
  "Rajasthan": {
    "Jaipur": {
      talukas: ["Jaipur", "Amber", "Bassi", "Chaksu", "Chomu", "Jamwa Ramgarh", "Kotputli", "Phagi", "Sanganer", "Shahpura", "Viratnagar"],
      markets: ["Jaipur APMC", "Chomu APMC"]
    },
    "Jodhpur": {
      talukas: ["Jodhpur", "Bilara", "Bhopalgarh", "Luni", "Mandore", "Osian", "Phalodi", "Pipar City", "Shergarh"],
      markets: ["Jodhpur APMC"]
    }
  },
  "Karnataka": {
    "Bengaluru": {
      talukas: ["Bengaluru North", "Bengaluru South", "Anekal", "Devanahalli", "Doddaballapura", "Hosakote", "Nelamangala"],
      markets: ["Bengaluru APMC"]
    },
    "Belgaum": {
      talukas: ["Belgaum", "Athani", "Bailhongal", "Chikkodi", "Gokak", "Hukkeri", "Khanapur", "Raibag", "Ramdurg", "Saundatti"],
      markets: ["Belgaum APMC", "Gokak APMC"]
    }
  },
  "Telangana": {
    "Hyderabad": {
      talukas: ["Hyderabad"],
      markets: ["Hyderabad APMC"]
    },
    "Warangal": {
      talukas: ["Warangal", "Hanamkonda", "Jangaon", "Mahabubabad", "Narsampet"],
      markets: ["Warangal APMC"]
    }
  },
  "Uttar Pradesh": {
    "Lucknow": {
      talukas: ["Lucknow", "Bakshi Ka Talab", "Malihabad", "Mohanlalganj", "Sarojini Nagar"],
      markets: ["Lucknow APMC"]
    },
    "Kanpur": {
      talukas: ["Kanpur", "Bilhaur", "Ghatampur"],
      markets: ["Kanpur APMC"]
    }
  },
  "Punjab": {
    "Amritsar": {
      talukas: ["Amritsar", "Ajnala", "Baba Bakala", "Tarn Taran"],
      markets: ["Amritsar APMC"]
    },
    "Ludhiana": {
      talukas: ["Ludhiana", "Jagraon", "Khanna", "Raikot", "Samrala"],
      markets: ["Ludhiana APMC", "Khanna APMC"]
    }
  },
  "Andhra Pradesh": {},
  "Arunachal Pradesh": {},
  "Assam": {},
  "Bihar": {},
  "Chhattisgarh": {},
  "Goa": {},
  "Haryana": {},
  "Himachal Pradesh": {},
  "Jharkhand": {},
  "Kerala": {},
  "Manipur": {},
  "Meghalaya": {},
  "Mizoram": {},
  "Nagaland": {},
  "Odisha": {},
  "Sikkim": {},
  "Tamil Nadu": {},
  "Tripura": {},
  "Uttarakhand": {},
  "West Bengal": {},
  "Andaman and Nicobar Islands": {},
  "Chandigarh": {},
  "Dadra and Nagar Haveli and Daman and Diu": {},
  "Delhi": {},
  "Jammu and Kashmir": {},
  "Ladakh": {},
  "Lakshadweep": {},
  "Puducherry": {}
};

export const getStates = () => Object.keys(indianLocationsData);

export const getDistricts = (state) => {
  if (!state || !indianLocationsData[state]) return [];
  return Object.keys(indianLocationsData[state]);
};

export const getTalukas = (state, district) => {
  if (!state || !district || !indianLocationsData[state]?.[district]) return [];
  return indianLocationsData[state][district].talukas;
};

export const getMarkets = (state, district) => {
  if (!state || !district || !indianLocationsData[state]?.[district]) return [];
  return indianLocationsData[state][district].markets;
};

export default indianLocationsData;
