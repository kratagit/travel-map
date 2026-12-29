// Oryginalne nazwy miejsc: takie, jakich używa się na miejscu.
// Źródło: etykiety Wikidanych (CC0) po identyfikatorach z Natural Earth; regiony złożone z kilku jednostek są opisane ręcznie.
import fs from 'node:fs';

/** Język nazw w danym kraju. Kraje spoza listy: angielski, także Mjanma i Bhutan, bo ich pism mapa nie umie poprawnie złożyć. */
const BY_LANG = {
  pl: 'POL', de: 'DEU AUT CHE LIE', nl: 'NLD BEL SUR ABW CUW BES', da: 'DNK', fo: 'FRO', kl: 'GRL', nb: 'NOR SJM BVT', sv: 'SWE ALD', fi: 'FIN', is: 'ISL', et: 'EST', lv: 'LVA', lt: 'LTU',
  fr: 'FRA MCO LUX BEN BFA CIV GIN MLI NER SEN TGO TCD CAF CMR COD COG GAB DJI COM BDI HTI GUF MTQ GLP REU MYT NCL PYF WLF SPM BLM MAF ATF CLP',
  es: 'ESP ARG BOL CHL COL CRI CUB DOM ECU GNQ GTM HND MEX NIC PAN PER PRI PRY SLV URY VEN', ca: 'AND', pt: 'PRT BRA AGO MOZ GNB CPV STP TLS', it: 'ITA SMR VAT',
  cs: 'CZE', sk: 'SVK', hu: 'HUN', sl: 'SVN', hr: 'HRV', bs: 'BIH MNE', sr: 'SRB', mk: 'MKD', sq: 'ALB KOS', bg: 'BGR', ro: 'ROU MDA', el: 'GRC CYP', tr: 'TUR CYN', mt: 'MLT',
  uk: 'UKR', be: 'BLR', ru: 'RUS', ka: 'GEO', hy: 'ARM', az: 'AZE', kk: 'KAZ', ky: 'KGZ', uz: 'UZB', tg: 'TJK', tk: 'TKM', mn: 'MNG',
  ar: 'ARE BHR DZA EGY IRQ JOR KWT LBN LBY MAR MRT OMN PSX QAT SAH SAU SDN SYR TUN YEM', he: 'ISR', fa: 'IRN AFG', ur: 'PAK', hi: 'IND', ne: 'NPL', bn: 'BGD', si: 'LKA', dv: 'MDV',
  zh: 'CHN', 'zh-hant': 'TWN HKG MAC', ja: 'JPN', ko: 'KOR PRK', th: 'THA', lo: 'LAO', km: 'KHM', vi: 'VNM', id: 'IDN', ms: 'MYS BRN',
  am: 'ETH', ti: 'ERI', so: 'SOM SOL', sw: 'TZA', mg: 'MDG'
};
const LANG = Object.fromEntries(Object.entries(BY_LANG).flatMap(([l, cs]) => cs.split(' ').map((c) => [c, l])));

/** Części krajów, w których mówi się inaczej niż w reszcie (początek id regionu albo nazwa jednostki). */
const PART = {
  CHE: { fr: 'geneve vaud neuchatel jura fribourg valais', it: 'ticino' }, BEL: { fr: 'hainaut liege luxembourg namur walloon-brabant brabant-wallon brussels bruxelles' }, CAN: { fr: 'quebec' },
  FIN: { sv: 'aland' }, ESP: { ca: 'cataluna barcelona gerona lerida tarragona valenciana islas-baleares baleares', eu: 'pais-vasco', gl: 'galicia' },
  IND: { te: 'andhra-pradesh telangana', ta: 'tamil-nadu puducherry', ml: 'kerala lakshadweep', kn: 'karnataka', mr: 'maharashtra', gu: 'gujarat dadra-and-nagar-haveli daman-and-diu', pa: 'punjab', bn: 'west-bengal tripura', as: 'assam', or: 'odisha orissa', ur: 'jammu-and-kashmir', en: 'goa meghalaya nagaland mizoram arunachal-pradesh manipur sikkim' }
};
const SPOKEN = Object.fromEntries(Object.entries(PART).map(([c, m]) => [c, Object.fromEntries(Object.entries(m).flatMap(([l, s]) => s.split(' ').map((x) => [x, l])))]));
export const langOf = (c, part = '') => SPOKEN[c]?.[part] ?? LANG[c] ?? 'en';

/** Kraje, w których polskie nazwy regionów są po prostu miejscowe. */
export const SAME = new Set(['POL', 'EST', 'MDG']);

/** Nazwy podane ręcznie: kraje (gdy etykieta jest zbyt urzędowa) i regiony złożone z kilku jednostek. */
const list = (c, s) => Object.fromEntries(s.split(';').map((x) => x.split('=').map((t) => t.trim())).map(([k, v]) => [k ? `${c}-${k}` : c, v]));
export const NAMES = {
  CHN: '中国', TWN: '臺灣', HKG: '香港', MAC: '澳門', PRK: '조선', KOR: '한국', BEL: 'België / Belgique', CHE: 'Schweiz / Suisse', KOS: 'Kosova', CYN: 'Kuzey Kıbrıs', PSX: 'فلسطين', IRL: 'Ireland', SAH: 'الصحراء الغربية', SOL: 'Somaliland',
  GUF: 'Guyane', MTQ: 'Martinique', GLP: 'Guadeloupe', REU: 'La Réunion', MYT: 'Mayotte', CXR: 'Christmas Island', CCK: 'Cocos (Keeling) Islands', MDA: 'Moldova', MMR: 'Myanmar', COG: 'Congo', OMN: 'عمان', THA: 'ไทย', LAO: 'ລາວ', FSM: 'Micronesia', ATA: 'Antarktyda', ATF: 'Terres australes françaises', SRB: 'Србија',
  USA: 'United States', GBR: 'United Kingdom', BES: 'Bonaire, Saba, Sint Eustatius', WSB: 'Akrotiri and Dhekelia', SJM: 'Svalbard', CZE: 'Česko', COD: 'République démocratique du Congo', SYR: 'سوريا', LBY: 'ليبيا', MCO: 'Monaco', NLD: 'Nederland', VAT: 'Città del Vaticano', BVT: 'Bouvetøya', ALD: 'Åland',
  ...list('GBR', 'northern-ireland=Northern Ireland; west-wales-and-the-valleys=West Wales; east-wales=East Wales; north-west=North West England; north-east=North East England; yorkshire-and-the-humber=Yorkshire and the Humber; west-midlands=West Midlands; east-midlands=East Midlands; east=East of England; south-east=South East England; south-west=South West England; greater-london=London; eastern=Eastern Scotland; south-western=South Western Scotland; north-eastern=North Eastern Scotland; highlands-and-islands=Highlands and Islands'),
  ...list('IRL', 'border=Border; dublin=Dublin; mid-east=Mid-East; south-east=South-East; south-west=South-West; mid-west=Mid-West; west=West; midlands=Midlands'),
  ...list('SVN', 'obalno-kraska=Obalno-kraška; pomurska=Pomurska; gorenjska=Gorenjska; goriska=Goriška; podravska=Podravska; koroska=Koroška; savinjska=Savinjska; spodnjeposavska=Posavska; jugovzhodna-slovenija=Jugovzhodna Slovenija; notranjsko-kraska=Notranjska; osrednjeslovenska=Osrednjeslovenska; zasavska=Zasavska'),
  ...list('LVA', 'vidzeme=Vidzeme; riga=Rīga un Pierīga; latgale=Latgale; zemgale=Zemgale; kurzeme=Kurzeme'),
  ...list('PHL', 'autonomous-region-in-muslim-mindanao=Bangsamoro; davao=Davao; zamboanga-peninsula=Zamboanga Peninsula; mimaropa=Mimaropa; dinagat-islands=Caraga; northern-mindanao=Northern Mindanao; soccsksargen=Soccsksargen; eastern-visayas=Eastern Visayas; central-luzon=Central Luzon; calabarzon=Calabarzon; bicol=Bicol; national-capital-region=Metro Manila; ilocos=Ilocos; cagayan-valley=Cagayan Valley; central-visayas=Central Visayas; western-visayas=Western Visayas; cordillera-administrative-region=Cordillera'),
  ...list('ITA', "valle-d-aosta=Valle d'Aosta; piemonte=Piemonte; lombardia=Lombardia; trentino-alto-adige=Trentino-Alto Adige; liguria=Liguria; emilia-romagna=Emilia-Romagna; marche=Marche; veneto=Veneto; friuli-venezia-giulia=Friuli-Venezia Giulia; abruzzo=Abruzzo; molise=Molise; apulia=Puglia; basilicata=Basilicata; calabria=Calabria; campania=Campania; lazio=Lazio; toscana=Toscana; sicily=Sicilia; sardegna=Sardegna; umbria=Umbria"),
  ...list('FRA', "hauts-de-france=Hauts-de-France; grand-est=Grand Est; provence-alpes-cote-d-azur=Provence-Alpes-Côte d'Azur; auvergne-rhone-alpes=Auvergne-Rhône-Alpes; nouvelle-aquitaine=Nouvelle-Aquitaine; occitanie=Occitanie; bourgogne-franche-comte=Bourgogne-Franche-Comté; pays-de-la-loire=Pays de la Loire; bretagne=Bretagne; normandie=Normandie; corse=Corse; centre-val-de-loire=Centre-Val de Loire; ile-de-france=Île-de-France"),
  ...list('MKD', 'southwestern=Југозападен регион; polog=Полошки регион; southeastern=Југоисточен регион; vardar=Вардарски регион; pelagonia=Пелагониски регион; skopje=Скопски регион; northeastern=Североисточен регион; eastern=Источен регион'),
  ...list('AZE', 'ganja-gazakh-economic-region=Gəncə-Qazax; kalbajar-lachin-economic-region=Kəlbəcər-Laçın; naxcivan-autonomous-republic=Naxçıvan; shaki-zaqatala-economic-region=Şəki-Zaqatala; guba-khachmaz-economic-region=Quba-Xaçmaz; aran-economic-region=Aran; lankaran-economic-region=Lənkəran; yukhari-garabakh-economic-region=Yuxarı Qarabağ; absheron-economic-region=Bakı və Abşeron; daghlig-shirvan-economic-region=Dağlıq Şirvan'),
  ...list('THA', 'northeastern=ภาคอีสาน; eastern=ภาคตะวันออก; southern=ภาคใต้; northern=ภาคเหนือ; western=ภาคตะวันตก; central=ภาคกลาง'),
  ...list('MLT', 'malta=Malta; gozo=Għawdex u Kemmuna'),
  ...list('VNM', 'nam-trung-bo=Nam Trung Bộ; tay-nguyen=Tây Nguyên; dong-nam-bo=Đông Nam Bộ; dong-bang-song-cuu-long=Đồng bằng sông Cửu Long; tay-bac=Tây Bắc Bộ; bac-trung-bo=Bắc Trung Bộ; dong-bac=Đông Bắc Bộ; dong-bang-song-hong=Đồng bằng sông Hồng'),
  ...list('ESP', 'ceuta=Ceuta; melilla=Melilla; foral-de-navarra=Navarra; pais-vasco=Euskadi; aragon=Aragón; cataluna=Catalunya; extremadura=Extremadura; andalucia=Andalucía; galicia=Galicia; castilla-y-leon=Castilla y León; valenciana=Comunitat Valenciana; murcia=Murcia; asturias=Asturias; cantabria=Cantabria; canary-is=Canarias; islas-baleares=Illes Balears; la-rioja=La Rioja; castilla-la-mancha=Castilla-La Mancha; madrid=Madrid'),
  ...list('PRT', 'alentejo=Alentejo; norte=Norte; centro=Centro; algarve=Algarve; lisbon=Lisboa; madeira=Madeira; azores=Açores'),
  ...list('JPN', 'kyushu=九州; shikoku=四国; chugoku=中国地方; kinki=関西; chubu=中部; tohoku=東北; kanto=関東; hokkaido=北海道; okinawa=沖縄'),
  ...list('HUN', 'northern-great-plain=Észak-Alföld; great-southern-plain=Dél-Alföld; western-transdanubia=Nyugat-Dunántúl; southern-transdanubia=Dél-Dunántúl; northern-hungary=Észak-Magyarország; central-transdanubia=Közép-Dunántúl; central-hungary=Közép-Magyarország'),
  ...list('KOS', 'dakovica=Gjakovë; prizren=Prizren; gnjilane=Gjilan; urosevac=Ferizaj; kosovska-mitrovica=Mitrovicë; pristina=Prishtinë; pec=Pejë'),
  ...list('LKA', 'naegenahira-palata=නැගෙනහිර පළාත; uturu-palata=උතුරු පළාත; vayamba-palata=වයඹ පළාත; basnahira-palata=බස්නාහිර පළාත; dakunu-palata=දකුණු පළාත; sabaragamuva-palata=සබරගමුව පළාත; uva-palata=ඌව පළාත; madhyama-palata=මධ්‍යම පළාත; uturumaeda-palata=උතුරු මැද පළාත'),
  ...list('NPL', 'mid-western=मध्यपश्चिमाञ्चल; far-western=सुदूरपश्चिमाञ्चल; west=पश्चिमाञ्चल; central=मध्यमाञ्चल; east=पूर्वाञ्चल'),
  ...list('UGA', 'western=Western Region; central=Central Region; eastern=Eastern Region; northern=Northern Region'), ...list('MWI', 'northern=Northern Region; central=Central Region; southern=Southern Region'),
  ...list('NGA', 'polnocny-zachod=North West; polnocny-wschod=North East; centrum=North Central; poludniowy-zachod=South West; poludniowy-wschod=South East; delta-nigru=South South'),
  ...list('CPV', 'ilhas-de-sotavento=Ilhas de Sotavento; ilhas-de-barlavento=Ilhas de Barlavento'), ...list('BIH', 'federacija-bosna-i-hercegovina=Federacija Bosne i Hercegovine; repuplika-srpska=Republika Srpska'),
  ...list('TUR', 'region-marmara=Marmara Bölgesi; region-egejski=Ege Bölgesi; region-srodziemnomorski=Akdeniz Bölgesi; anatolia-srodkowa=İç Anadolu; region-czarnomorski=Karadeniz Bölgesi; anatolia-wschodnia=Doğu Anadolu; anatolia-poludniowo-wschodnia=Güneydoğu Anadolu'),
  ...list('DZA', 'polnocny-zachod=الشمال الغربي; polnoc=الشمال; polnocny-wschod=الشمال الشرقي; sahara-zachodnia=الجنوب الغربي; sahara-polnocna=الصحراء الشمالية; hoggar=الهقار; tasili=طاسيلي ناجر'),
  ...list('ROU', 'siedmiogrod=Transilvania; marmarosz=Maramureș; kriszana=Crișana; banat=Banat; oltenia=Oltenia; muntenia=Muntenia; bukareszt=București; dobrudza=Dobrogea; moldawia-zachodnia=Moldova; bukowina=Bucovina'),
  ...list('MDA', 'polnoc=Nord; centrum=Centru; poludnie=Sud; kiszyniow=Chișinău; gagauzja=Găgăuzia; naddniestrze=Transnistria'),
  ...list('BGR', 'polnocny-zachod=Северозападен район; polnoc=Северен централен район; polnocny-wschod=Североизточен район; poludniowy-wschod=Югоизточен район; poludniowy-zachod=Югозападен район; poludnie=Южен централен район'),
  ...list('DOM', 'cibao=Cibao; poludnie=Sur; wschod=Este; santo-domingo=Santo Domingo'), ...list('SLV', 'zachod=Zona Occidental; centrum=Zona Central; wschod=Zona Oriental'), ...list('JAM', 'kornwalia=Cornwall; middlesex=Middlesex; surrey=Surrey'),
  ...list('TWN', 'polnoc=北臺灣; srodek=中臺灣; poludnie=南臺灣; wschod=東臺灣; peskadory=澎湖; kinmen=金門'), ...list('TTO', 'trynidad=Trinidad; tobago=Tobago'), ...list('MNE', 'wybrzeze=Primorje; srodek=Središnja regija; polnoc=Sjeverna regija'),
  ...list('LBY', 'ghadamis=غدامس; ash-shati=وادي الشاطئ; tajura-wa-an-nawahi-al-arba=تاجوراء والنواحي الأربع; al-qubbah=القبة; mizdah=مزدة'), ...list('AFG', 'uruzgan=ارزگان; parwan=پروان'),
  ...list('PYF', "tuamotu-gambier=Tuamotu-Gambier; windward-islands=Îles du Vent; leeward-islands=Îles Sous-le-Vent; austral-islands=Îles Australes; marquesas-islands=Îles Marquises"),
  // Błędne powiązania w źródle, formy w dopełniaczu i nazwy zbyt długie na mapę.
  ...list('ALB', 'diber=Dibër; kukes=Kukës; korce=Korçë; elbasan=Elbasan; gjirokaster=Gjirokastër; vlore=Vlorë; shkoder=Shkodër; fier=Fier; tirane=Tiranë; durres=Durrës; lezhe=Lezhë; berat=Berat'),
  ...list('CYP', 'larnaca=Λάρνακα; famagusta=Αμμόχωστος; nicosia=Λευκωσία; limassol=Λεμεσός; paphos=Πάφος'),
  ...list('FIN', 'lapland=Lappi; northern-ostrobothnia=Pohjois-Pohjanmaa; kainuu=Kainuu; north-karelia=Pohjois-Karjala; south-karelia=Etelä-Karjala; kymenlaakso=Kymenlaakso; uusimaa=Uusimaa; finland-proper=Varsinais-Suomi; satakunta=Satakunta; ostrobothnia=Pohjanmaa; central-ostrobothnia=Keski-Pohjanmaa; northern-savonia=Pohjois-Savo; southern-savonia=Etelä-Savo; central-finland=Keski-Suomi; southern-ostrobothnia=Etelä-Pohjanmaa; pirkanmaa=Pirkanmaa; tavastia-proper=Kanta-Häme; paijat-hame=Päijät-Häme'),
  ...list('GEO', 'samegrelo-zemo-svaneti=სამეგრელო-ზემო სვანეთი; shida-kartli=შიდა ქართლი; racha-lechkhumi-kvemo-svaneti=რაჭა-ლეჩხუმი და ქვემო სვანეთი; mtskheta-mtianeti=მცხეთა-მთიანეთი; kakheti=კახეთი; samtskhe-javakheti=სამცხე-ჯავახეთი; ajaria=აჭარა; kvemo-kartli=ქვემო ქართლი; guria=გურია; imereti=იმერეთი'),
  ...list('ARM', 'tavush=Տավուշ; shirak=Շիրակ; gegharkunik=Գեղարքունիք; vayots-dzor=Վայոց ձոր; syunik=Սյունիք; ararat=Արարատ; aragatsotn=Արագածոտն; armavir=Արմավիր; kotayk=Կոտայք'),
  ...list('GRC', 'dytiki-makedonia=Δυτική Μακεδονία; ipeiros=Ήπειρος; kentriki-makedonia=Κεντρική Μακεδονία; anatoliki-makedonia-kai-thraki=Ανατολική Μακεδονία και Θράκη; ayion-oros=Άγιον Όρος; sterea-ellada=Στερεά Ελλάδα; attiki=Αττική; peloponnisos=Πελοπόννησος; dytiki-ellada=Δυτική Ελλάδα; notio-aigaio=Νότιο Αιγαίο; voreio-aigaio=Βόρειο Αιγαίο; ionioi-nisoi=Ιόνια Νησιά'),
  ...list('BEL', 'luxembourg=Luxembourg; brussels=Bruxelles / Brussel'), ...list('CHL', 'region-metropolitana-de-santiago=Santiago; aisen-del-general-carlos-ibanez-del-campo=Aysén; magallanes-y-antartica-chilena=Magallanes'), ...list('CZE', 'plzensky=Plzeňský kraj; zlinsky=Zlínský kraj'),
  ...list('ETH', 'gambela-peoples=ጋምቤላ; harari-people=ሐረሪ'), ...list('FSM', 'pohnpei=Pohnpei; yap=Yap'), ...list('MAR', 'meknes-tafilalet=مكناس تافيلالت; souss-massa-draa=سوس ماسة درعة; taza-al-hoceima-taounate=تازة الحسيمة تاونات'), ...list('NIC', 'atlantico-norte=Costa Caribe Norte; atlantico-sur=Costa Caribe Sur'),
  ...list('TGO', 'centre=Centrale; maritime=Maritime'), ...list('UKR', 'kiev=Київська область; crimea=Крим'), 'ARG-tierra-del-fuego': 'Tierra del Fuego', 'BFA-centre': 'Centre', 'COL-san-andres-y-providencia': 'San Andrés y Providencia', 'DEU-bremen': 'Bremen', 'GUY-essequibo-islands-west-demerara': 'Essequibo Islands-West Demerara',
  'LBY-al-jifarah': 'الجفارة', 'LTU-alytaus': 'Alytaus apskritis', 'MEX-coahuila': 'Coahuila', 'OMN-ash-sharqiyah-south': 'جنوب الشرقية', 'PER-callao': 'Callao', 'PRY-central': 'Central', 'PNG-north-solomons': 'Bougainville', 'RUS-altay': 'Алтайский край', 'SDN-sennar': 'سنار', 'STP-principe': 'Príncipe', 'VEN-vargas': 'La Guaira',
  'NZL-wyspy-subantarktyczne-i-kermadec': 'Subantarctic Islands and Kermadec', 'IND-ladakh': 'लद्दाख', 'PSX-west-bank': 'الضفة الغربية', 'SYR-quneitra': 'القنيطرة', 'ARE-fujayrah': 'الفجيرة', 'UZB-tashkent': 'Toshkent', 'KAZ-qyzylorda': 'Қызылорда облысы', 'YEM-sa-dah': 'صعدة',
  'OMN-al-batnah-north': 'شمال الباطنة', 'CUB-guantanamo': 'Guantánamo', 'SRB-pomoravski': 'Поморавски и Расински округ', 'MOZ-maputo': 'Maputo', 'HRV-brodsko-posavska': 'Brodsko-posavska', 'CHN-paracel-islands': '西沙群岛', 'GIN-boke': 'Boké', 'COM-andjazidja': 'Ngazidja', 'MEX-mexico': 'Estado de México'
};

/** Miasta z błędnym powiązaniem w źródle. */
export const CITIES = { Invernes: 'Inverness', 'Santa Cruz de Lorica': '', 'Bużumbura': 'Bujumbura', Waszyngton: 'Washington', 'Nowy Jork': 'New York' };

/** Skraca urzędowe nazwy tak samo jak polskie: „Departamento de Potosí” -> „Potosí”. */
const TYPES = {
  es: [/^(?:departamento|provincia|región|estado|municipio)(?: autónoma)? (?:del |de (?=\S))/i, /^(?:Estado|Comarca) /], pt: [/^(?:município|província|distrito|departamento|estado|região) (?:d[ao]s? |de )/i],
  fr: [/^canton (?:du |de |d['’])/i, /^(?:district|département|région|province|préfecture|collectivité) (?:de la |de l['’]|des |du |de |d['’])/i], en: [/^(?:Province|Region|State|County|Parish|Division|District) of (?:the )?/, /(?<!^(?:(?:North|South|East|West|Upper|Lower|Middle|Central|Northern|Southern|Eastern|Western|North-?western|North-?eastern|South-?western|South-?eastern|Capital|National|Federal)[ -]?)+) (?:Province|Region|County|District|Governorate|Department|Prefecture|Parish|Division)$/i],
  de: [/^Kanton /], it: [/^Canton /], da: [/^Region /], kl: [/ Kommunia$/, /^Kommuneqarfik /], ms: [/^Daerah /], ti: [/^ዞባ /], ar: [/\u0640/g, /^(?:بلدية|محافظة|ولاية|منطقة|إمارة|شعبية|إقليم|جهة) /], fa: [/^(?:استان|ولایت) /], he: [/^מחוז (?!ה)/], id: [/^Provinsi /], hr: [/ županija$/], et: [/ maakond$/], sr: [/ управни(?= округ$)/], uz: [/ viloyati$/], tg: [/^Вилояти /i], tk: [/ welaýaty$/], mn: [/ аймаг$/],
  km: [/^ខេត្ត/], lo: [/^ແຂວງ/], bn: [/ (?:বিভাগ|জেলা)$/], am: [/ ክልል$/], sw: [/^Mkoa wa /], mg: [/^Faritra[n']* ?/], sq: [/^Qarku (?:i |e )?/], sv: [/s? län$/]
};
const SERB = { lj: 'љ', nj: 'њ', dž: 'џ', a: 'а', b: 'б', c: 'ц', č: 'ч', ć: 'ћ', d: 'д', đ: 'ђ', e: 'е', f: 'ф', g: 'г', h: 'х', i: 'и', j: 'ј', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', r: 'р', s: 'с', š: 'ш', t: 'т', u: 'у', v: 'в', z: 'з', ž: 'ж' };
/** Serbskie etykiety bywają zapisane łacinką; na mapie OpenStreetMap są cyrylicą, więc ujednolicamy. */
const cyrillic = (t) => t.replace(/lj|nj|dž|[a-zčćđšž]/gi, (x) => { const y = SERB[x.toLowerCase()] ?? x; return x[0] === x[0].toLowerCase() ? y : y.toUpperCase(); });
/** Dopiski przy miastach, których nie ma na zwykłych mapach. */
const TOWN = { es: /^(?:Heroica )?(?:Ciudad de (?!México|Guatemala|Panamá))?(?:Heroica )?/, id: /^(?:Kota|Pulau) /, ms: /^(?:Bandaraya|Bandar) /, sw: /^Wilaya ya /, ru: /^Городск(?:ое поселение|ой округ) /, th: /^เทศบาล(?:เมือง|นคร|ตำบล)/, vi: /^Thành phố / };
export const town = (lang, name) => short(lang, TOWN[lang] ? name.replace(TOWN[lang], '') : name);
export function short(lang, name) {
  let s = (lang === 'sr' ? cyrillic(name) : name).replace(/\s*[(（].*$/, '').trim(); for (const re of TYPES[lang] ?? []) s = s.replace(re, '').trim();
  return !s ? name : lang === 'ka' ? s : s.charAt(0).toUpperCase() + s.slice(1); // gruzińskie pismo nie ma wielkich liter
}

/**
 * Etykiety Wikidanych dla par [identyfikator, język]. Wynik zostaje w pliku, więc kolejne budowanie nie pyta ponownie.
 * Pytamy zbiorczo i tylko o potrzebne języki: zwykłe API po kilkudziesięciu zapytaniach każe czekać.
 */
export async function labels(pairs, file) {
  const have = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, key = ([q, l]) => `${q} ${l}`;
  const todo = [...new Map(pairs.filter(([q]) => /^Q\d+$/.test(q)).map((x) => [key(x), x])).values()].filter((x) => !(key(x) in have));
  const packs = Array.from({ length: Math.ceil(todo.length / 400) }, (_, i) => todo.slice(400 * i, 400 * i + 400));
  const ask = async (pack, tries = 3) => {
    const query = `SELECT ?i ?g ?l WHERE { VALUES (?i ?g) { ${pack.map(([q, l]) => `(wd:${q} "${l}")`).join(' ')} } ?i rdfs:label ?l FILTER(LANG(?l) = ?g) }`;
    try {
      const r = await fetch('https://query.wikidata.org/sparql', { method: 'POST', headers: { accept: 'application/sparql-results+json', 'user-agent': 'travel-map-data-build/1.0' }, body: new URLSearchParams({ query }), signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}, spróbuj ponownie za ${r.headers.get('retry-after') ?? 60} s`);
      return (await r.json()).results.bindings;
    } catch (e) { if (!tries || /HTTP 429/.test(e.message)) throw new Error(`Wikidata: ${e.message}`); return ask(pack, tries - 1); }
  };
  await Promise.all([0, 1].map(async () => {
    while (packs.length) {
      const pack = packs.shift(), found = await ask(pack); for (const x of pack) have[key(x)] = '';
      for (const b of found) have[`${b.i.value.split('/').at(-1)} ${b.g.value}`] = b.l.value;
      fs.writeFileSync(file, JSON.stringify(have));
    }
  }));
  return have;
}
