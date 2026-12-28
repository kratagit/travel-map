// Zasady łączenia jednostek administracyjnych Natural Earth w regiony.
// Cel: podobna ziarnistość na całym świecie, nazwy zrozumiałe dla podróżnika.

/** Kraje traktowane jako jeden region (mikropaństwa i małe terytoria). */
export const SINGLE = new Set(
  ('SYC BHS PLW AIA NRU LIE BRB LCA BMU ALD COK WSM DMA SMR AND GRD VCT TCA SGP ASM BHR MNP MSR VIR ' +
   'WLF TON SPM KIR MHL MDV HKG QAT KWT LUX ATF UMI ATA MAC').split(' '));

/** Pomijane: niezamieszkane rafy i sporne skały bez znaczenia dla podróżnika. */
export const DROP = new Set(['CSI', 'ATC', 'PGA']);

/** Kraje łączone po polu `region`; wartości to polskie nazwy. */
export const BY_REGION = {
  GBR: {
    'Northern Ireland': 'Irlandia Północna', 'West Wales and the Valleys': 'Walia Zachodnia', 'East Wales': 'Walia Wschodnia',
    'North West': 'Anglia Północno-Zachodnia', 'North East': 'Anglia Północno-Wschodnia', 'Yorkshire and the Humber': 'Yorkshire i Humber',
    'West Midlands': 'West Midlands', 'East Midlands': 'East Midlands', East: 'Anglia Wschodnia', 'South East': 'Anglia Południowo-Wschodnia',
    'South West': 'Anglia Południowo-Zachodnia', 'Greater London': 'Londyn', Eastern: 'Szkocja Wschodnia (Edynburg)',
    'South Western': 'Szkocja Południowo-Zachodnia (Glasgow)', 'North Eastern': 'Szkocja Północno-Wschodnia (Aberdeen)',
    'Highlands and Islands': 'Highlands i wyspy'
  },
  SVN: {
    'Obalno-kraška': 'Istria i Kras', Pomurska: 'Pomurje', Gorenjska: 'Gorenjska', 'Goriška': 'Goriška', Podravska: 'Podrawie',
    'Koroška': 'Karyntia', Savinjska: 'Savinjska', Spodnjeposavska: 'Dolna Sawa', 'Jugovzhodna Slovenija': 'Słowenia Południowo-Wschodnia',
    'Notranjsko-kraška': 'Notranjska', Osrednjeslovenska: 'Lublana i okolice', Zasavska: 'Zasavje'
  },
  LVA: { Vidzeme: 'Liwonia (Vidzeme)', Riga: 'Ryga i okolice', Latgale: 'Łatgalia', Zemgale: 'Semigalia', Kurzeme: 'Kurlandia' },
  PHL: {
    'Autonomous Region in Muslim Mindanao (ARMM)': 'Muzułmańskie Mindanao', 'Davao (Region XI)': 'Davao', 'Zamboanga Peninsula (Region IX)': 'Półwysep Zamboanga',
    'MIMAROPA (Region IV-B)': 'Mimaropa (Palawan)', 'Dinagat Islands (Region XIII)': 'Caraga (Siargao)', 'Northern Mindanao (Region X)': 'Mindanao Północne',
    'SOCCSKSARGEN (Region XII)': 'Soccsksargen', 'Eastern Visayas (Region VIII)': 'Visayas Wschodnie', 'Central Luzon (Region III)': 'Luzon Środkowy',
    'CALABARZON (Region IV-A)': 'Calabarzon', 'Bicol (Region V)': 'Bicol', 'National Capital Region': 'Manila', 'Ilocos (Region I)': 'Ilocos',
    'Cagayan Valley (Region II)': 'Dolina Cagayan', 'Central Visayas (Region VII)': 'Visayas Środkowe (Cebu, Bohol)',
    'Western Visayas (Region VI)': 'Visayas Zachodnie', 'Cordillera Administrative Region (CAR)': 'Kordyliera'
  },
  UGA: { Western: 'Zachodni', Central: 'Centralny', Eastern: 'Wschodni', Northern: 'Północny' },
  ITA: {
    "Valle d'Aosta": 'Dolina Aosty', Piemonte: 'Piemont', Lombardia: 'Lombardia', 'Trentino-Alto Adige': 'Trydent-Górna Adyga', Liguria: 'Liguria',
    'Emilia-Romagna': 'Emilia-Romania', Marche: 'Marche', Veneto: 'Wenecja Euganejska', 'Friuli-Venezia Giulia': 'Friuli-Wenecja Julijska',
    Abruzzo: 'Abruzja', Molise: 'Molise', Apulia: 'Apulia', Basilicata: 'Basilicata', Calabria: 'Kalabria', Campania: 'Kampania', Lazio: 'Lacjum',
    Toscana: 'Toskania', Sicily: 'Sycylia', Sardegna: 'Sardynia', Umbria: 'Umbria'
  },
  FRA: {
    'Hauts-de-France': 'Hauts-de-France', 'Grand Est': 'Grand Est (Alzacja, Lotaryngia)', "Provence-Alpes-Côte-d'Azur": 'Prowansja-Alpy-Lazurowe Wybrzeże',
    'Auvergne-Rhône-Alpes': 'Owernia-Rodan-Alpy', 'Nouvelle-Aquitaine': 'Nowa Akwitania', Occitanie: 'Oksytania', 'Bourgogne-Franche-Comté': 'Burgundia-Franche-Comté',
    'Pays de la Loire': 'Kraj Loary', Bretagne: 'Bretania', Normandie: 'Normandia', Corse: 'Korsyka', 'Centre-Val de Loire': 'Region Centralny-Dolina Loary',
    'Île-de-France': 'Île-de-France (Paryż)'
  },
  MKD: {
    Southwestern: 'Południowo-Zachodni (Ochryda)', Polog: 'Połóg', Southeastern: 'Południowo-Wschodni', Vardar: 'Wardarski', Pelagonia: 'Pelagonia',
    Skopje: 'Skopje', Northeastern: 'Północno-Wschodni', Eastern: 'Wschodni'
  },
  AZE: {
    'Ganja-Gazakh Economic Region': 'Gandża-Gazach', 'Kalbajar-Lachin Economic Region': 'Kelbadżar-Laczin', 'Naxçıvan Autonomous Republic': 'Nachiczewan',
    'Shaki-Zaqatala Economic Region': 'Szeki-Zakatała', 'Guba-Khachmaz Economic Region': 'Quba-Xaçmaz', 'Aran Economic Region': 'Aran',
    'Lankaran Economic Region': 'Lenkoran', 'Yukhari Garabakh Economic Region': 'Górski Karabach', 'Absheron Economic Region': 'Baku i Abszeron',
    'Daghlig Shirvan Economic Region': 'Górski Szyrwan'
  },
  THA: { Northeastern: 'Isan (Północny Wschód)', Eastern: 'Wschód (Pattaya)', Southern: 'Południe (Phuket, Samui)', Northern: 'Północ (Chiang Mai)', Western: 'Zachód (Kanchanaburi)', Central: 'Centrum (Bangkok)' },
  MLT: { Malta: 'Malta', Gozo: 'Gozo i Comino' },
  VNM: {
    'Nam Trung Bộ': 'Wybrzeże Południowe (Da Nang)', 'Tây Nguyên': 'Płaskowyż Centralny (Da Lat)', 'Đông Nam Bộ': 'Południowy Wschód (Ho Chi Minh)',
    'đồng bằng sông Cửu Long': 'Delta Mekongu', 'Tây Bắc': 'Północny Zachód (Sa Pa)', 'Bắc Trung Bộ': 'Wybrzeże Północne (Hue)',
    'Đông Bắc': 'Północny Wschód (Ha Long)', 'Đồng Bằng Sông Hồng': 'Delta Rzeki Czerwonej (Hanoi)'
  },
  ESP: {
    Ceuta: 'Ceuta', Melilla: 'Melilla', 'Foral de Navarra': 'Nawarra', 'País Vasco': 'Kraj Basków', 'Aragón': 'Aragonia', 'Cataluña': 'Katalonia',
    Extremadura: 'Estremadura', 'Andalucía': 'Andaluzja', Galicia: 'Galicja', 'Castilla y León': 'Kastylia i León', Valenciana: 'Walencja', Murcia: 'Murcja',
    Asturias: 'Asturia', Cantabria: 'Kantabria', 'Canary Is.': 'Wyspy Kanaryjskie', 'Islas Baleares': 'Baleary', 'La Rioja': 'La Rioja',
    'Castilla-La Mancha': 'Kastylia-La Mancha', Madrid: 'Madryt'
  },
  JPN: {
    Kyushu: 'Kiusiu', Shikoku: 'Sikoku', Chugoku: 'Chūgoku (Hiroszima)', Kinki: 'Kansai (Kioto, Osaka)', Chubu: 'Chūbu (Fudżi, Nagoja)', Tohoku: 'Tōhoku',
    Kanto: 'Kantō (Tokio)', Hokkaido: 'Hokkaido', Okinawa: 'Okinawa'
  },
  BFA: null,
  HUN: {
    'Northern Great Plain': 'Wielka Nizina Północna', 'Great Southern Plain': 'Wielka Nizina Południowa', 'Western Transdanubia': 'Zadunaj Zachodni',
    'Southern Transdanubia': 'Zadunaj Południowy', 'Northern Hungary': 'Węgry Północne', 'Central Transdanubia': 'Zadunaj Środkowy (Balaton)',
    'Central Hungary': 'Budapeszt i okolice'
  },
  IRL: {
    Border: 'Pogranicze (Donegal)', Dublin: 'Dublin', 'Mid-East': 'Środkowy Wschód', 'South-East': 'Południowy Wschód', 'South-West': 'Południowy Zachód (Cork, Kerry)',
    'Mid-West': 'Środkowy Zachód (Limerick)', West: 'Zachód (Galway)', Midlands: 'Midlands'
  },
  GIN: null,
  KOS: { 'Đakovica': 'Gjakova', Prizren: 'Prizren', Gnjilane: 'Gjilan', 'Uroševac': 'Ferizaj', 'Kosovska Mitrovica': 'Mitrowica', Pristina: 'Prisztina', 'Peć': 'Peja' },
  MWI: { Northern: 'Północny', Central: 'Centralny', Southern: 'Południowy' },
  LKA: {
    'Næ̆gĕnahira paḷāta': 'Wschodnia', 'Uturu paḷāta': 'Północna', 'Vayamba paḷāta': 'Północno-Zachodnia', 'Basnāhira paḷāta': 'Zachodnia (Kolombo)',
    'Dakuṇu paḷāta': 'Południowa (Galle)', 'Sabaragamuva paḷāta': 'Sabaragamuwa', 'Ūva paḷāta': 'Uwa (Ella)', 'Madhyama paḷāta': 'Centralna (Kandy)',
    'Uturumæ̆da paḷāta': 'Północno-Centralna (Anuradhapura)'
  },
  CPV: { 'Ilhas de Sotavento': 'Wyspy Zawietrzne (Santiago)', 'Ilhas de Barlavento': 'Wyspy Podwietrzne (Sal)' },
  BTN: { Eastern: 'Wschodni', Southern: 'Południowy', Western: 'Zachodni (Paro, Thimphu)', Central: 'Centralny' },
  BIH: { 'Federacija Bosna i Hercegovina': 'Federacja Bośni i Hercegowiny', 'Repuplika Srpska': 'Republika Serbska' },
  KNA: { Nevis: 'Nevis', 'Saint Kitts': 'Saint Kitts' },
  NPL: { 'Mid-Western': 'Środkowo-Zachodni', 'Far-Western': 'Daleki Zachód', West: 'Zachodni (Pokhara, Annapurna)', Central: 'Centralny (Katmandu)', East: 'Wschodni (Everest)' },
  PRT: { Alentejo: 'Alentejo', Norte: 'Północ (Porto)', Centro: 'Centrum (Coimbra)', Algarve: 'Algarve', Lisbon: 'Lizbona', Madeira: 'Madera', Azores: 'Azory' },
  TUR: null, DZA: null, ROU: null, MDA: null, NGA: null, BGR: null, DOM: null, JAM: null, SLV: null, MNE: null, TWN: null, ATG: null, TTO: null, MUS: null
};

/** Poprawki błędnych lub pustych wartości `region`: kraj -> region -> nazwy jednostek. */
export const FIX_REGION = {
  MKD: {
    Southeastern: ['Strumitsa', 'Gevgelija', 'Bosilovo'], Polog: ['Jegunovce', 'Tearce', 'Tetovo', 'Vrapcište'], Northeastern: ['Staro Nagoričane'],
    Southwestern: ['Oslomej', 'Drugovo', 'Plasnica'], Pelagonia: ['Mogila'], Vardar: ['Rosoman'], Skopje: ['Skopje', '*Greater Skopje'], Eastern: ['Zrnovci']
  },
  VNM: {
    'Nam Trung Bộ': ['Quàng Nam'], 'đồng bằng sông Cửu Long': ['Hau Giang', 'Can Tho'], 'Đông Nam Bộ': ['Đông Nam Bộ'],
    'Đông Bắc': ['Đông Bắc', 'Thái Nguyên'], 'Đồng Bằng Sông Hồng': ['Đồng Bằng Sông Hồng']
  },
  JPN: { Kyushu: ['Saga', 'Nagasaki'] },
  MWI: { Northern: ['Chitipa'], Southern: ['Machinga'] },
  MLT: { Malta: ['*Malta Xlokk', '*Malta Majjistral'] },
  PRT: { Centro: ['Aveiro'], Madeira: ['Madeira'], Azores: ['Azores'] },
  TUR: {
    'Region Marmara (Stambuł)': 'Istanbul Edirne Kirklareli Tekirdag Çanakkale Kocaeli Yalova Sakarya Bilecik Bursa Balikesir'.split(' '),
    'Region Egejski (Izmir)': 'Izmir Aydin Mugla Manisa Denizli Usak Kütahya Afyonkarahisar'.split(' '),
    'Region Śródziemnomorski (Antalya)': ['Antalya', 'Mersin', 'Adana', 'Hatay', 'Osmaniye', 'K. Maras', 'Isparta', 'Burdur'],
    'Anatolia Środkowa (Kapadocja, Ankara)': 'Ankara Konya Karaman Aksaray Nevsehir Nigde Kayseri Sivas Yozgat Kirsehir Kinkkale Eskisehir Çankiri'.split(' '),
    'Region Czarnomorski (Trabzon)': 'Trabzon Rize Artvin Giresun Ordu Samsun Sinop Kastamonu Bartın Zinguldak Düzce Bolu Karabük Tokat Çorum Amasya Bayburt Gümüshane'.split(' '),
    'Anatolia Wschodnia (Wan, Erzurum)': 'Ardahan Kars Iğdir Agri Van Hakkari Mus Bitlis Bingöl Erzurum Erzincan Tunceli Malatya Elazig'.split(' '),
    'Anatolia Południowo-Wschodnia (Mardin)': 'Mardin Sanliurfa Kilis Gaziantep Adiyaman Diyarbakir Batman Siirt Sirnak'.split(' ')
  },
  DZA: {
    'Północny Zachód (Oran)': ['Tlemcen', 'Aïn Témouchent', 'Oran', 'Mostaganem', 'Mascara', 'Sidi Bel Abbès', 'Saïda', 'Relizane', 'Tiaret', 'Tissemsilt'],
    'Północ (Algier)': ['Alger', 'Tipaza', 'Blida', 'Boumerdès', 'Médéa', 'Aïn Defla', 'Chlef', 'Bouira', 'Tizi Ouzou', 'Béjaïa', 'Djelfa', "M'Sila", 'Bordj Bou Arréridj'],
    'Północny Wschód (Konstantyna)': ['El Tarf', 'Tébessa', 'Souk Ahras', 'Annaba', 'Skikda', 'Jijel', 'Sétif', 'Batna', 'Khenchela', 'Guelma', 'Constantine', 'Mila', 'Oum el Bouaghi'],
    'Sahara Zachodnia (Taghit, Timimoun)': ['Adrar', 'Tindouf', 'Béchar', 'Naâma', 'El Bayadh'],
    'Sahara Północna (Ghardaja, Biskra)': ['Ouargla', 'El Oued', 'Ghardaïa', 'Laghouat', 'Biskra'],
    'Hoggar (Tamanrasset)': ['Tamanghasset'], 'Tasili (Djanet)': ['Illizi']
  },
  ROU: {
    'Siedmiogród': ['Alba', 'Bistrita-Nasaud', 'Brasov', 'Cluj', 'Covasna', 'Harghita', 'Hunedoara', 'Mures', 'Salaj', 'Sibiu'],
    Marmarosz: ['Maramures', 'Satu Mare'], Kriszana: ['Bihor', 'Arad'], Banat: ['Timis', 'Caras-Severin'], Oltenia: ['Dolj', 'Gorj', 'Mehedinti', 'Olt', 'Vâlcea'],
    Muntenia: ['Arges', 'Braila', 'Buzau', 'Calarasi', 'Dâmbovita', 'Giurgiu', 'Ialomita', 'Prahova', 'Teleorman', 'Ilfov'], Bukareszt: ['Bucharest'],
    'Dobrudża': ['Constanta', 'Tulcea'], 'Mołdawia Zachodnia': ['Bacau', 'Botosani', 'Galati', 'Iasi', 'Neamt', 'Vaslui', 'Vrancea'], Bukowina: ['Suceava']
  },
  MDA: {
    'Północ (Bielce)': ['Briceni', 'Edineţ', 'Rîşcani', 'Glodeni', 'Făleşti', 'Ocniţa', 'Donduseni', 'Soroca', 'Drochia', 'Sîngerei', 'Bălţi', 'Floreşti'],
    'Centrum (Orhei)': ['Ungheni', 'Nisporeni', 'Hîncesti', 'Rezina', 'Criuleni', 'Străşeni', 'Anenii Noi', 'Orhei', 'Teleneşti', 'Şoldăneşti', 'Ialoveni', 'Călărași'],
    'Południe (Cahul)': ['Leova', 'Cantemir', 'Cahul', 'Ștefan Vodă', 'Causeni', 'Cimişlia', 'Basarabeasca', 'Taraclia'], 'Kiszyniów': ['Chişinău'], Gagauzja: ['Comrat'],
    Naddniestrze: ['Camenca', 'Stîngă Nistrului', 'Grigoriopol', 'Bender', 'Transnistria']
  },
  NGA: {
    'Północny Zachód (Kano)': ['Kebbi', 'Sokoto', 'Zamfara', 'Katsina', 'Jigawa', 'Kaduna', 'Kano'], 'Północny Wschód': ['Borno', 'Adamawa', 'Taraba', 'Yobe', 'Bauchi', 'Gombe'],
    'Centrum (Abudża)': ['Niger', 'Kwara', 'Benue', 'Plateau', 'Nassarawa', 'Kogi', 'Federal Capital Territory'], 'Południowy Zachód (Lagos)': ['Ogun', 'Oyo', 'Lagos', 'Ondo', 'Osun', 'Ekiti'],
    'Południowy Wschód': ['Abia', 'Ebonyi', 'Anambra', 'Enugu', 'Imo'], 'Delta Nigru (Port Harcourt)': ['Cross River', 'Delta', 'Bayelsa', 'Rivers', 'Akwa Ibom', 'Edo']
  },
  BGR: {
    'Północny Zachód (Widin)': ['Vidin', 'Vratsa', 'Lovech', 'Montana', 'Pleven'], 'Północ (Wielkie Tyrnowo)': ['Veliko Tarnovo', 'Gabrovo', 'Razgrad', 'Ruse', 'Silistra'],
    'Północny Wschód (Warna)': ['Varna', 'Dobrich', 'Targovishte', 'Shumen'], 'Południowy Wschód (Burgas)': ['Burgas', 'Sliven', 'Stara Zagora', 'Yambol'],
    'Południowy Zachód (Sofia)': ['Blagoevgrad', 'Kyustendil', 'Pernik', 'Sofia', 'Grad Sofiya'], 'Południe (Płowdiw)': ['Kardzhali', 'Pazardzhik', 'Plovdiv', 'Smolyan', 'Haskovo']
  },
  DOM: {
    'Cibao (Puerto Plata, Samaná)': ['Monte Cristi', 'Dajabón', 'Valverde', 'Santiago Rodríguez', 'Santiago', 'La Vega', 'Hermanas', 'Duarte', 'Espaillat', 'Puerto Plata', 'María Trinidad Sánchez', 'Samaná', 'Monseñor Nouel', 'Sánchez Ramírez'],
    'Południe (Barahona)': ['La Estrelleta', 'Independencia', 'Pedernales', 'Barahona', 'Azua', 'Peravia', 'San Cristóbal', 'Bahoruco', 'San Juan', 'San José de Ocoa'],
    'Wschód (Punta Cana)': ['La Altagracia', 'El Seybo', 'Hato Mayor', 'San Pedro de Macorís', 'La Romana', 'Monte Plata'], 'Santo Domingo': ['Santo Domingo', 'Distrito Nacional']
  },
  JAM: {
    'Kornwalia (Montego Bay)': ['Hanover', 'Saint Elizabeth', 'Saint James', 'Trelawny', 'Westmoreland'], 'Middlesex (Ocho Rios)': ['Clarendon', 'Manchester', 'Saint Ann', 'Saint Catherine', 'Saint Mary'],
    'Surrey (Kingston)': ['Kingston', 'Portland', 'Saint Andrew', 'Saint Thomas']
  },
  TWN: {
    'Północ (Tajpej)': ['Taipei City', 'New Taipei City', 'Keelung City', 'Taoyuan', 'Hsinchu', 'Hsinchu City', 'Yilan'], 'Środek (Taichung)': ['Miaoli', 'Taichung City', 'Changhua', 'Nantou', 'Yunlin'],
    'Południe (Kaohsiung)': ['Chiayi', 'Chiayi City', 'Tainan City', 'Kaohsiung City', 'Pingtung'], 'Wschód (Hualien, Taroko)': ['Hualien', 'Taitung'], Peskadory: ['Penghu'], Kinmen: ['Kinmen']
  },
  ATG: { Antigua: ['Saint Paul', 'Saint Philip', 'Saint Peter', 'Saint George', 'Saint John', 'Saint Mary', 'Redonda'], Barbuda: ['Barbuda'] },
  TTO: {
    Trynidad: ['Tunapuna/Piarco', 'San Juan-Laventille', 'Diego Martin', 'Port of Spain', 'Chaguanas', 'Couva-Tabaquite-Talparo', 'San Fernando', 'Penal-Debe', 'Siparia', 'Point Fortin', 'Princes Town', 'Rio Claro-Mayaro', 'Sangre Grande', 'Arima'],
    Tobago: ['Eastern Tobago', 'Western Tobago']
  },
  MUS: {
    Mauritius: ['Rivière du Rempart', 'Pamplemousses', 'Port Louis city', 'Rivière Noire', 'Savanne', 'Grand Port', 'Flacq', 'Moka', 'Plaines Wilhems', 'Beau Bassin-Rose Hill', 'Port Louis', 'Quatre Bornes', 'Vacoas-Phoenix', 'Curepipe'],
    Rodrigues: ['Rodrigues'], 'Agaléga': ['Agaléga']
  },
  NZL: { 'Wyspy Subantarktyczne i Kermadec': ['Auckland Islands', 'Campbell Islands', 'Antipodes Islands', 'Kermadec Islands', 'The Snares', 'Three Kings Islands'] },
  SLV: {
    'Zachód (Santa Ana)': ['Ahuachapán', 'Santa Ana', 'Sonsonate'], 'Centrum (San Salvador)': ['Chalatenango', 'La Libertad', 'San Salvador', 'Cuscatlán', 'La Paz', 'Cabañas', 'San Vicente'],
    'Wschód (San Miguel)': ['Usulután', 'San Miguel', 'Morazán', 'La Unión']
  },
  MNE: {
    'Wybrzeże (Kotor, Budva)': ['Herceg Novi', 'Kotor', 'Tivat', 'Budva', 'Bar', 'Ulcinj'], 'Środek (Podgorica)': ['Podgorica', 'Nikšic', 'Cetinje', 'Danilovgrad'],
    'Północ (Durmitor)': ['Rožaje', 'Berane', 'Plav', 'Pljevlja', 'Bijelo Polje', 'Žabljak', 'Plužine', 'Andrijevica', 'Mojkovac', 'Šavnik', 'Kolašin']
  }
};

/** Jednostki przenoszone do innego kraju lub wydzielane jako osobne terytorium (po nazwie). */
export const REASSIGN = [
  { from: 'RUS', names: ['Crimea', 'Sevastopol'], to: 'UKR' },
  { from: 'KAS', to: 'IND', as: 'Ladakh' },
  { from: 'KAB', to: 'KAZ', as: 'Qyzylorda' },
  { from: 'USG', to: 'CUB', as: 'Guantánamo' },
  { from: 'ESB', to: 'WSB' },
  { from: 'FRA', names: ['Guyane française'], to: 'GUF' },
  { from: 'FRA', names: ['Martinique'], to: 'MTQ' },
  { from: 'FRA', names: ['Guadeloupe'], to: 'GLP' },
  { from: 'FRA', names: ['La Réunion'], to: 'REU' },
  { from: 'FRA', names: ['Mayotte'], to: 'MYT' },
  { from: 'NLD', names: ['Bonaire', 'Saba', 'St. Eustatius', 'Sint Eustatius'], to: 'BES' },
  { from: 'NOR', names: ['Svalbard'], to: 'SJM' },
  { from: 'NOR', names: ['Bouvet Island'], to: 'BVT' },
  { from: 'NZL', names: ['Tokelau'], to: 'TKL' },
  { from: 'IOA', names: ['Christmas Island'], to: 'CXR' },
  { from: 'IOA', to: 'CCK' },
  { from: 'SYR', names: ['UNDOF'], to: 'SYR', as: 'Quneitra' },
  { from: 'ARE', names: ['Neutral Zone'], to: 'ARE', as: 'Fujayrah' }
];

/** Terytoria, których Natural Earth nie traktuje jako osobnych krajów. */
export const EXTRA = {
  GUF: ['Gujana Francuska', 'gf', 'SA'], MTQ: ['Martynika', 'mq', 'NA'], GLP: ['Gwadelupa', 'gp', 'NA'], REU: ['Reunion', 're', 'AF'], MYT: ['Majotta', 'yt', 'AF'],
  BES: ['Bonaire, Saba i Sint Eustatius', 'bq', 'NA'], SJM: ['Svalbard', 'sj', 'EU'], BVT: ['Wyspa Bouveta', 'bv', 'AN'], TKL: ['Tokelau', 'tk', 'OC'],
  CXR: ['Wyspa Bożego Narodzenia', 'cx', 'OC'], CCK: ['Wyspy Kokosowe', 'cc', 'OC'], WSB: ['Akrotiri i Dhekelia', 'gb', 'EU']
};

export const UN = new Set((
  'AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CR CI HR CU CY CZ KP CD DK DJ DM DO EC EG SV GQ ER EE SZ ET ' +
  'FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM ' +
  'NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA KR RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV ' +
  'UG UA AE GB US UY UZ VU VE VN YE ZM ZW').toLowerCase().split(' '));

/** Poprawki nazw krajów (po kodzie ISO2 lub własnym kodzie). */
export const COUNTRY_NAMES = {
  cn: 'Chiny', tw: 'Tajwan', za: 'RPA', um: 'Dalekie Wyspy Mniejsze USA', vi: 'Wyspy Dziewicze USA', sh: 'Święta Helena i Wyspa Wniebowstąpienia',
  tf: 'Francuskie Terytoria Południowe', gw: 'Gwinea Bissau', cd: 'Demokratyczna Republika Konga'
};

/** Uzupełnia przymiotnikowe nazwy obwodów, np. „Charkowski” -> „Obwód charkowski”. */
export function tidy(country, name) {
  if ('RUS UKR BLR KAZ KGZ UZB TKM'.includes(country) && /^\S+(ski|cki|dzki)$/.test(name)) return 'Obwód ' + name.charAt(0).toLowerCase() + name.slice(1);
  return name;
}
export const CONTINENTS = { EU: 'Europa', AS: 'Azja', AF: 'Afryka', NA: 'Ameryka Północna', SA: 'Ameryka Południowa', OC: 'Oceania', AN: 'Antarktyka' };
export const CONTINENT_FIX = { cy: 'EU', xn: 'EU', mv: 'AS', sc: 'AF', mu: 'AF', sh: 'AF', io: 'AS', tf: 'AN', hm: 'AN', gs: 'AN', um: 'OC', tl: 'AS', cp: 'NA' };
/** Poprawki nazw regionów (po id). */
export const REGION_NAMES = {
  'GUY-essequibo-islands-west-demerara': 'Essequibo Islands-West Demerara', 'UKR-kiev': 'Obwód kijowski', 'RUS-altay': 'Kraj Ałtajski',
  'LAO-vientiane-prefecture': 'Wientian (miasto)', 'LAO-vientiane': 'Wientian (Vang Vieng)', 'USA-washington': 'Waszyngton (stan)', 'USA-district-of-columbia': 'Waszyngton D.C.',
  'ARG-buenos-aires': 'Buenos Aires (prowincja)', 'ARG-ciudad-de-buenos-aires': 'Buenos Aires (miasto)', 'MDG-analanjirofo': 'Analanjirofo', 'MDG-atsinanana': 'Atsinanana (Toamasina)',
  'MDG-alaotra-mangoro': 'Alaotra-Mangoro', 'MDG-analamanga': 'Analamanga (Antananarywa)', 'MDG-bongolava': 'Bongolava', 'MDG-vakinankaratra': 'Vakinankaratra', 'MDG-itasy': 'Itasy',
  'PER-lima': 'Lima (region)', 'PER-lima-province': 'Lima (miasto)', 'ISL-vesturland': 'Okręg Zachodni', 'ISL-austurland': 'Okręg Wschodni', 'YEM-sana-a': 'Sana (prowincja)',
  'YEM-amanat-al-asimah': 'Sana (miasto)', 'MEX-mexico': 'Meksyk (stan)', 'MEX-distrito-federal': 'Meksyk (miasto)', 'AUS-jervis-bay-territory': 'Jervis Bay',
  'AUS-australian-capital-territory': 'Canberra', 'BEL-brussels': 'Bruksela', 'BGD-chittagong': 'Ćottogram (Chittagong)', 'BGD-sylhet': 'Sylhet', 'BRA-distrito-federal': 'Dystrykt Federalny (Brasília)',
  'CAF-nana-grebizi': 'Nana-Grébizi', 'CAF-sangha-mbaere': 'Sangha-Mbaéré', 'CHL-libertador-general-bernardo-o-higgins': "O'Higgins", 'CHL-region-metropolitana-de-santiago': 'Santiago',
  'CHN-xizang': 'Tybet', 'CMR-extreme-nord': 'Daleka Północ', 'CUB-isla-de-la-juventud': 'Wyspa Młodości', 'CZE-plzensky': 'Kraj pilzneński', 'CZE-zlinsky': 'Kraj zliński',
  'DNK-hovedstaden': 'Region Stołeczny (Kopenhaga)', 'EGY-al-bahr-al-ahmar': 'Morze Czerwone (Hurghada)', 'ERI-debubawi-keyih-bahri': 'Południowe Morze Czerwone',
  'ERI-semenawi-keyih-bahri': 'Północne Morze Czerwone', 'ETH-gambela-peoples': 'Gambela', 'ETH-harari-people': 'Harer', 'ETH-southern-nations-nationalities-and-peoples': 'Etiopia Południowa',
  'FIN-southern-ostrobothnia': 'Ostrobotnia Południowa', 'FIN-southern-savonia': 'Sawonia Południowa', 'FIN-central-ostrobothnia': 'Ostrobotnia Środkowa',
  'FIN-northern-ostrobothnia': 'Ostrobotnia Północna', 'FIN-northern-savonia': 'Sawonia Północna', 'FIN-uusimaa': 'Uusimaa (Helsinki)', 'ISL-hofudborgarsvaedi': 'Okolice Reykjavíku',
  'ISR-haifa': 'Hajfa', 'ISR-jerusalem': 'Jerozolima', 'ISR-tel-aviv': 'Tel Awiw', 'KEN-rift-valley': 'Wielki Rów (Masai Mara)', 'LBN-mount-lebanon': 'Góry Liban', 'LTU-alytaus': 'Okręg olicki',
  'NIC-atlantico-norte': 'Atlántico Norte', 'NIC-atlantico-sur': 'Atlántico Sur', 'OMN-ad-dakhliyah': 'Ad-Dachilijja (Nizwa)', 'OMN-al-wusta': 'Al-Wusta', 'OMN-ash-sharqiyah-south': 'Asz-Szarkijja Południowa',
  'OMN-ash-sharqiyah-north': 'Asz-Szarkijja Północna', 'OMN-al-buraymi': 'Al-Burajmi', 'OMN-al-dhahira': 'Az-Zahira', 'OMN-muscat': 'Maskat', 'OMN-musandam': 'Musandam', 'OMN-dhofar': 'Zufar (Salala)',
  'OMN-al-batnah-north': 'Al-Batina Północna', 'OMN-al-batnah-south': 'Al-Batina Południowa', 'PSX-west-bank': 'Zachodni Brzeg', 'PYF-windward-islands': 'Wyspy Na Wietrze (Tahiti)',
  'RUS-chukchi-autonomous-okrug': 'Czukotka', 'RUS-nenets': 'Nieniecki Okręg Autonomiczny', 'RUS-yamal-nenets': 'Jamalsko-Nieniecki Okręg Autonomiczny', 'RUS-yevrey': 'Żydowski Obwód Autonomiczny',
  'SDN-red-sea': 'Morze Czerwone', 'SEN-diourbel': 'Diourbel', 'SWE-blekinge': 'Blekinge', 'SWE-halland': 'Halland', 'SWE-jamtland': 'Jämtland', 'SWE-jonkoping': 'Jönköping', 'SWE-kalmar': 'Kalmar',
  'SWE-sodermanland': 'Södermanland', 'SWE-uppsala': 'Uppsala', 'SWE-varmland': 'Värmland', 'SWE-vastra-gotaland': 'Västra Götaland (Göteborg)', 'UKR-crimea': 'Krym',
  'VEN-distrito-capital': 'Caracas', 'ZMB-copperbelt': 'Pas Miedzionośny'
};
