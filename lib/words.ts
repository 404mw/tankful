// All text, in English and Urdu. Numbers are filled in by code from dose.ts, never by AI.
// {name} marks a value that code fills in.

import type { Dose, Refusal } from './dose.ts';

const en = {
  app: 'Tankful',
  langName: 'اردو',
  back: 'Back',
  yes: 'Yes', no: 'No', unsure: 'Not sure',
  listen: 'Listen in Urdu', stop: 'Stop',
  noVoice: 'No Urdu voice is available on this phone right now. The Urdu text is below.',

  homeTitle: 'The right chlorine for your tank',
  homeWhy: 'Karachi is told to use one tablet per 1,000 gallons. But the two common tablets differ about five times in strength.',
  welcome: 'Choose your language',
  tabHome: 'Home', tabGuide: 'Guide',
  noTank: 'Add each tank once. After that, treating new water takes a few taps.',
  addTank: 'Add a tank', oneTank: 'Tank', newTank: 'New',
  whichTank: 'Which tank is this?',
  tankNames: { roof: 'Roof', under: 'Underground', kitchen: 'Kitchen' },
  typeName: 'Type a name, or pick one',
  deleteTank: 'Delete this tank',
  myTanks: 'My tanks',
  newWater: 'Count only the water that came in since the last dose.',
  toDose: 'See the amount',
  needs: 'For {litres} litres or more',
  needWater: 'One of these tablets needs at least {litres} litres of new water.',
  useElse: 'Use something else',
  flagsTitle: 'Is any of this true?',
  flagScented: 'Scent or cleaner added', flagScentedNote: 'Colour-safe formulas count too',
  flagOld: 'Old, or past its date', flagOldNote: 'Over a year counts as old',
  flagPurpose: 'Not for drinking water', flagPurposeNote: 'The pack must say it is',
  flagUnsure: 'I am not sure',
  noneOf: 'None of these',
  worksBleach: 'Plain, marked 4% to 9%', worksTablet: 'Marked for drinking water',
  demoPhoto: 'Demo photo',
  edit: 'Change', save: 'Save tank', next: 'Next',
  newCame: 'New water came',
  neverDosed: 'No dose recorded yet',
  pastDoses: 'Past doses',
  pastDose: '{amount} for {litres} litres',
  working: 'Chlorine is working',
  timeUp: 'Time to check the water',
  sizeTitle: 'How big is your tank?',
  fullDepth: 'Depth (ft)',
  levelTitle: 'How much new water?',
  levelHint: 'Drag the water up or down.',
  full: 'Full',
  sameAgain: 'Same as last time',
  aiFacts: 'AI read the label',
  notRight: 'Not right?',
  noScent: 'no scent', forDrinking: 'for drinking water',
  strengthTitle: 'Strength on the label',
  mgTitle: 'Chlorine in one tablet',
  sizeOfTablet: 'Which tablet size?',
  guideTitle: 'Guide',
  guideStrip: 'Use a test strip', guideWhat: 'What you can add', guideRules: 'Where the rules come from',
  settings: 'Settings', language: 'Language',
  install: 'Add Tankful to your phone',
  installIos: 'In Safari, tap Share, then Add to Home Screen.',
  erase: 'Delete all tanks and doses', eraseSure: 'Tap again to delete',
  erased: 'Deleted',
  saved: 'Tank saved',
  leaveOk: 'You can leave this screen. The time keeps counting.',
  more: 'Show more or less',
  tabs: 'Main menu',
  steps: 'Step {n} of {total}',
  switchTo: 'Switch to Urdu',

  gallonsTab: 'Gallons', litresTab: 'Litres', measureTab: 'Measure it',
  box: 'Box shape', round: 'Round',
  length: 'Length (ft)', width: 'Width (ft)', across: 'Across (ft)',
  depthHint: 'Water depth when full. Never climb or lean into an underground tank.',
  volumeMissing: 'Enter the amount of water to continue.',
  volumeSmall: 'This app is for tanks of 200 litres or more. For a bucket, follow the tablet pack.',
  volumeLarge: 'Over 50,000 litres is a building supply. Ask a water professional.',

  productTitle: 'What will you add?',
  productIntro: 'Photograph the label. AI reads it, and you check it.',
  camera: 'Photograph the label',
  byHand: 'Type it in myself',
  reading: 'Reading the label',
  readFailed: 'The label could not be read. Take a closer photo, or type it in.',
  readOffline: 'Reading a photo needs the internet. Type the details in instead.',

  aiStored: 'AI did not answer, so this reading was saved earlier.',
  mismatchTablet: 'AI read {ai} mg of chlorine per tablet and you chose {typed} mg. Look at the label again and choose once more.',
  kind: 'What is it?', bleach: 'Liquid bleach', tablet: 'Tablets', other: 'Something else', cleaner: 'cleaner',
  pct: 'Sodium hypochlorite on the label (%)',
  pctNone: 'The label gives no strength',
  mismatch: 'AI read {ai}% and you typed {typed}%. Look at the label again and type it once more.',
  old: 'Is it over a year old, or past its date?',
  sizeOther: 'Other',
  tabletMg: 'Available chlorine in one tablet (mg)',
  answerAll: 'Answer every question to continue.',

  waterTitle: 'Check the water first',
  bySmell: 'By smell', byStrip: 'Test strip',
  smellAsk: 'Smell a glass of your tank water.',
  smellIntro: 'Does it already smell strongly of chlorine, like a swimming pool?',
  smellStrong: 'Yes, strongly', smellFaint: 'Faint or no smell',

  doseTitle: 'Add this much',
  doseAgainTitle: 'Add the same amount once more',
  ml: '{n} mL', tabletOne: '1 tablet', tabletMany: '{n} tablets',
  doseInto: 'to {litres} litres of water',
  spoons: 'About {n} tablespoons of 15 mL each.',
  jug: 'Measure it with a kitchen measuring jug.',
  lastDose: 'This is the last dose. Do not add more after it.',
  before: [
    'Never mix it with any other cleaner.',
    'Keep it away from children, and off your skin and eyes.',
    'Do not let anyone use the water until the 30 minutes are over.',
  ],
  never: 'Safety first',
  howTitle: 'How this was worked out',
  howNeed: '{litres} litres × 1 mg of chlorine per litre = {mg} mg',
  howBleach: '{pct}% bleach holds {per} mg in each mL',
  howTablet: 'Each tablet holds {per} mg',
  howDivide: '{mg} ÷ {per} = {exact}, rounded to {amount}',
  howExact: '{mg} ÷ {per} = {amount}',
  howLimit: 'This adds about {conc} mg per litre. The WHO limit is 5.',
  added: 'Added. Start 30 minutes',

  waitTitle: 'Let it work',
  waitIntro: 'Do not use the water until the time is up.',
  skip: 'Skip the wait (demo only)',

  stripSteps: [
    'Dip the strip in a glass of tank water, for as long as the pack says.',
    'Find the free chlorine pad, not the total chlorine pad.',
    'Match it to the chart on your pack, then pick that number here.',
  ],
  stripPick: 'Free chlorine (ppm or mg/L)',
  stripBetween: 'Between two colours? Pick the lower number.',
  stripGuide: 'The colours here are only an example. Every brand has its own chart.',
  stripNone: 'Pick a number to continue.',
  stripMore: '{n} or more',
  stripLow: 'Low. The target is at least 0.5.',
  stripEnough: 'Good. This meets the 0.5 target.',
  stripHigh: 'Too high. The limit is 5.',
  stripUse: 'Use this reading',

  testTitle: 'Check the water again',
  testAsk: 'Smell a fresh glass.',
  testIntro: 'Is there a faint smell of chlorine?',
  testYes: 'Yes, a faint smell', testNo: 'No smell',

  doneTitle: 'Your tank is treated',
  doneIntro: 'When new water comes in, treat only the new water.',
  doneRough: 'Smell is a rough check. A chlorine test strip is more reliable.',
  stripRead: 'Your strip read {n} mg/L of free chlorine. The target is at least 0.5.',
  nothingTitle: 'Add nothing today',
  nothingIntro: 'The water already has enough chlorine. Check again when new water comes in.',
  cleanTitle: 'Stop here. Do not add more',
  cleanIntro: 'Two doses left no smell, so the tank probably needs cleaning. Have it emptied and cleaned, then start again.',
  cleanStrip: 'After two doses the strip still reads low, so the tank probably needs cleaning. Have it emptied and cleaned, then start again.',
  highTitle: 'Too much chlorine',
  highIntro: 'This is at or over the WHO limit of 5 mg/L. Add nothing, and do not use the water yet. Let fresh water in, then test again.',
  testAgain: 'Test again',
  stillTitle: 'Still important',
  still: [
    'Boil water for drinking. Chlorine does not kill every germ.',
    'For rinsing the nose in wudu, use water that has been boiled and cooled.',
    'Chlorine does not remove metals, chemicals or dirt.',
  ],
  tellArea: 'Tell my area',

  noTitle: 'Do not put this in your tank',
  why: {
    scented: 'It has a scent or an added cleaner. Only plain chlorine bleach is suitable.',
    noStrength: 'The label gives no strength, so a safe amount cannot be worked out.',
    weak: 'It is weaker than 4%. This app only works with plain bleach of 4% to 9%.',
    strong: 'It is stronger than 9%. That is pool or industrial strength.',
    old: 'It is too old. Bleach and tablets lose strength, so the amount would be wrong.',
    purpose: 'These tablets are not marked for drinking water. Pool and toilet tablets can hold other chemicals.',
    tabletSmall: 'These tablets are made for buckets, not tanks.',
    tankSmall: 'One of these tablets is too much for this little water. Use a smaller tablet or plain bleach.',
    notChlorine: 'The label does not show plain chlorine bleach or a drinking water tablet.',
    unsure: 'You were not sure about something on the label. Do not guess with chlorine.',
  },
  insteadTitle: 'What to use instead',
  instead: 'Plain, unscented bleach marked 4% to 9% sodium hypochlorite, or tablets marked for drinking water.',
  another: 'Try another product',

  areaTitle: 'New water near you',
  areaCard: '{n} of 5 homes near you report new water',
  areaIntro: 'New water needs new chlorine. When five homes in an area report it within 24 hours, everyone there is alerted.',
  areaSample: 'Sample reports for the demo',
  areaYours: 'Your area',
  areaAlert: 'New water has arrived. Treat your tank.',
  areaNeed: '{n} more needed for an alert',
  areaHomes: '{n} of 5 homes',
  report: 'New water reached my home',
  reported: 'Reported. Thank you.',
  openArea: 'Area alerts',
  sources: 'Rules based on WHO, US EPA and CDC guidance. Not yet checked by a health professional.',
};

export type Words = typeof en;
export type Lang = 'en' | 'ur';

const ur: Words = {
  app: 'ٹینک فل',
  langName: 'English',
  back: 'واپس',
  yes: 'جی ہاں', no: 'نہیں', unsure: 'معلوم نہیں',
  listen: 'اردو میں سنیں', stop: 'روکیں',
  noVoice: 'اس فون پر ابھی اردو آواز دستیاب نہیں۔ اردو تحریر نیچے موجود ہے۔',

  homeTitle: 'آپ کی ٹنکی کے لیے صحیح کلورین',
  homeWhy: 'کراچی والوں کو کہا جاتا ہے کہ ہر 1,000 گیلن میں ایک گولی ڈالیں۔ مگر عام ملنے والی دو گولیوں کی طاقت میں تقریباً پانچ گنا فرق ہے۔',
  welcome: 'اپنی زبان چنیں',
  tabHome: 'ہوم', tabGuide: 'رہنما',
  noTank: 'ہر ٹنکی ایک بار شامل کریں۔ پھر نئے پانی میں کلورین ڈالنا آسان ہو جائے گا۔',
  addTank: 'ٹنکی شامل کریں', oneTank: 'ٹنکی', newTank: 'نئی',
  whichTank: 'یہ کون سی ٹنکی ہے؟',
  tankNames: { roof: 'چھت', under: 'زیرِ زمین', kitchen: 'کچن' },
  typeName: 'نام لکھیں، یا نیچے سے چنیں',
  deleteTank: 'یہ ٹنکی مٹائیں',
  myTanks: 'میری ٹنکیاں',
  newWater: 'صرف وہ پانی گنیں جو پچھلی بار کے بعد آیا ہے۔',
  toDose: 'مقدار دیکھیں',
  needs: '{litres} لیٹر یا زیادہ پانی کے لیے',
  needWater: 'ایسی ایک گولی کے لیے کم از کم {litres} لیٹر نیا پانی چاہیے۔',
  useElse: 'کچھ اور استعمال کریں',
  flagsTitle: 'کیا ان میں سے کوئی بات درست ہے؟',
  flagScented: 'خوشبو یا کوئی اور کلینر ملا ہے', flagScentedNote: 'رنگ محفوظ رکھنے والا فارمولا بھی',
  flagOld: 'پرانی، یا تاریخ گزر چکی', flagOldNote: 'ایک سال سے زیادہ پرانی',
  flagPurpose: 'پینے کے پانی کے لیے نہیں', flagPurposeNote: 'پیکٹ پر لکھا ہونا چاہیے',
  flagUnsure: 'مجھے یقین نہیں',
  noneOf: 'ان میں سے کوئی نہیں',
  worksBleach: 'سادہ، 4% سے 9% والی', worksTablet: 'پینے کے پانی والی',
  demoPhoto: 'ڈیمو تصویر',
  edit: 'بدلیں', save: 'ٹنکی محفوظ کریں', next: 'آگے',
  newCame: 'نیا پانی آیا ہے',
  neverDosed: 'ابھی تک کوئی مقدار درج نہیں',
  pastDoses: 'پچھلی مقداریں',
  pastDose: '{litres} لیٹر کے لیے {amount}',
  working: 'کلورین اثر کر رہی ہے',
  timeUp: 'پانی جانچنے کا وقت ہو گیا',
  sizeTitle: 'آپ کی ٹنکی کتنی بڑی ہے؟',
  fullDepth: 'گہرائی (فٹ)',
  levelTitle: 'کتنا نیا پانی آیا ہے؟',
  levelHint: 'پانی کو اوپر یا نیچے کھینچیں۔',
  full: 'پوری',
  sameAgain: 'وہی جو پچھلی بار ڈالا',
  aiFacts: 'اے آئی نے لیبل پڑھا',
  notRight: 'غلط ہے؟',
  noScent: 'بغیر خوشبو', forDrinking: 'پینے کے پانی کے لیے',
  strengthTitle: 'لیبل پر لکھی طاقت',
  mgTitle: 'ایک گولی میں کلورین',
  sizeOfTablet: 'گولی کا سائز کیا ہے؟',
  guideTitle: 'رہنما',
  guideStrip: 'ٹیسٹ اسٹرپ کا استعمال', guideWhat: 'آپ کیا ڈال سکتے ہیں', guideRules: 'یہ اصول کہاں سے آئے',
  settings: 'سیٹنگز', language: 'زبان',
  install: 'ٹینک فل کو فون میں شامل کریں',
  installIos: 'سفاری میں Share دبائیں، پھر Add to Home Screen چنیں۔',
  erase: 'تمام ٹنکیاں اور مقداریں مٹائیں', eraseSure: 'مٹانے کے لیے دوبارہ دبائیں',
  erased: 'مٹا دیا گیا',
  saved: 'ٹنکی محفوظ ہو گئی',
  leaveOk: 'آپ یہ اسکرین چھوڑ سکتے ہیں۔ وقت چلتا رہے گا۔',
  more: 'زیادہ یا کم دکھائیں',
  tabs: 'مین مینو',
  steps: 'مرحلہ {n} از {total}',
  switchTo: 'انگریزی میں دیکھیں',

  gallonsTab: 'گیلن', litresTab: 'لیٹر', measureTab: 'ناپ کر',
  box: 'چوکور', round: 'گول',
  length: 'لمبائی (فٹ)', width: 'چوڑائی (فٹ)', across: 'آر پار (فٹ)',
  depthHint: 'بھری ٹنکی میں پانی کی گہرائی لکھیں، باہر کی اونچائی نہیں۔ زیرِ زمین ٹنکی میں کبھی نہ اتریں اور نہ جھکیں۔',
  volumeMissing: 'آگے بڑھنے کے لیے پانی کی مقدار لکھیں۔',
  volumeSmall: 'یہ ایپ 200 لیٹر یا اس سے بڑی ٹنکی کے لیے ہے۔ بالٹی کے لیے گولیوں کے پیکٹ کی ہدایت دیکھیں۔',
  volumeLarge: '50,000 لیٹر سے زیادہ پانی پوری عمارت کا ہوتا ہے۔ پانی کے ماہر سے پوچھیں۔',

  productTitle: 'آپ کیا ڈالیں گے؟',
  productIntro: 'لیبل کی تصویر لیں۔ اے آئی اسے پڑھے گا اور آپ جانچیں گے۔',
  camera: 'لیبل کی تصویر لیں',
  byHand: 'خود لکھیں',
  reading: 'لیبل پڑھا جا رہا ہے',
  readFailed: 'لیبل پڑھا نہیں جا سکا۔ قریب سے تصویر لیں یا خود لکھیں۔',
  readOffline: 'تصویر پڑھنے کے لیے انٹرنیٹ چاہیے۔ تفصیل خود لکھیں۔',

  aiStored: 'اے آئی نے جواب نہیں دیا، اس لیے یہ پہلے سے محفوظ ریڈنگ ہے۔',
  mismatchTablet: 'اے آئی نے ایک گولی میں {ai} ملی گرام کلورین پڑھی اور آپ نے {typed} چنی۔ لیبل دوبارہ دیکھ کر پھر چنیں۔',
  kind: 'یہ کیا ہے؟', bleach: 'مائع بلیچ', tablet: 'گولیاں', other: 'کچھ اور', cleaner: 'کلینر',
  pct: 'لیبل پر سوڈیم ہائپوکلورائٹ کتنے فیصد ہے؟',
  pctNone: 'لیبل پر فیصد نہیں لکھا',
  mismatch: 'اے آئی نے {ai}% پڑھا اور آپ نے {typed}% لکھا۔ لیبل دوبارہ دیکھیں اور ایک بار پھر لکھیں۔',
  old: 'کیا یہ ایک سال سے پرانا ہے یا اس کی تاریخ گزر چکی ہے؟',
  sizeOther: 'کوئی اور',
  tabletMg: 'ایک گولی میں دستیاب کلورین (ملی گرام)',
  answerAll: 'آگے بڑھنے کے لیے ہر سوال کا جواب دیں۔',

  waterTitle: 'پہلے پانی جانچیں',
  bySmell: 'سونگھ کر', byStrip: 'ٹیسٹ اسٹرپ سے',
  smellAsk: 'ٹنکی کے پانی کا ایک گلاس سونگھیں۔',
  smellIntro: 'کیا اس میں پہلے سے کلورین کی تیز بو ہے، جیسی سوئمنگ پول میں ہوتی ہے؟',
  smellStrong: 'جی، تیز بو ہے', smellFaint: 'ہلکی ہے یا بالکل نہیں',

  doseTitle: 'اتنی مقدار ڈالیں',
  doseAgainTitle: 'یہی مقدار ایک بار اور ڈالیں',
  ml: '{n} ملی لیٹر', tabletOne: '1 گولی', tabletMany: '{n} گولیاں',
  doseInto: '{litres} لیٹر پانی میں',
  spoons: 'تقریباً {n} کھانے کے چمچ، ہر چمچ 15 ملی لیٹر کا۔',
  jug: 'کچن کے ناپنے والے جگ سے ناپیں۔',
  lastDose: 'یہ آخری بار ہے۔ اس کے بعد مزید نہ ڈالیں۔',
  before: [
    'اسے کسی اور کلینر کے ساتھ کبھی نہ ملائیں۔',
    'بچوں سے دور رکھیں، اور جلد اور آنکھوں سے بچائیں۔',
    '30 منٹ پورے ہونے تک کوئی یہ پانی استعمال نہ کرے۔',
  ],
  never: 'پہلے احتیاط',
  howTitle: 'حساب کیسے ہوا',
  howNeed: '{litres} لیٹر × 1 ملی گرام کلورین فی لیٹر = {mg} ملی گرام',
  howBleach: '{pct}% بلیچ کے ہر ملی لیٹر میں {per} ملی گرام کلورین ہوتی ہے',
  howTablet: 'ہر گولی میں {per} ملی گرام کلورین ہے',
  howDivide: '{mg} ÷ {per} = {exact}، یعنی تقریباً {amount}',
  howExact: '{mg} ÷ {per} = {amount}',
  howLimit: 'اس سے فی لیٹر تقریباً {conc} ملی گرام کلورین بڑھے گی۔ عالمی ادارۂ صحت کی حد 5 ہے۔',
  added: 'ڈال دی۔ 30 منٹ شروع کریں',

  waitTitle: 'اثر ہونے دیں',
  waitIntro: 'وقت پورا ہونے تک پانی استعمال نہ کریں۔',
  skip: 'انتظار چھوڑیں (صرف ڈیمو)',

  stripSteps: [
    'اسٹرپ کو ٹنکی کے پانی کے گلاس میں اتنی دیر ڈبوئیں جتنی پیکٹ پر لکھی ہے۔',
    'فری کلورین والا خانہ دیکھیں، ٹوٹل کلورین والا نہیں۔',
    'اس کا رنگ پیکٹ کے چارٹ سے ملائیں، پھر وہی نمبر یہاں چنیں۔',
  ],
  stripPick: 'فری کلورین کا نمبر (ppm یا mg/L)',
  stripBetween: 'رنگ دو نمبروں کے درمیان ہے؟ کم والا نمبر چنیں۔',
  stripGuide: 'یہاں کے رنگ صرف مثال ہیں۔ ہر کمپنی کا اپنا چارٹ ہوتا ہے۔',
  stripNone: 'آگے بڑھنے کے لیے نمبر چنیں۔',
  stripMore: '{n} یا زیادہ',
  stripLow: 'کم ہے۔ کم از کم 0.5 ہونا چاہیے۔',
  stripEnough: 'ٹھیک ہے۔ 0.5 کا ہدف پورا ہے۔',
  stripHigh: 'بہت زیادہ ہے۔ حد 5 ہے۔',
  stripUse: 'یہی نمبر استعمال کریں',

  testTitle: 'پانی دوبارہ جانچیں',
  testAsk: 'نیا گلاس بھر کر سونگھیں۔',
  testIntro: 'کیا کلورین کی ہلکی سی بو آ رہی ہے؟',
  testYes: 'جی، ہلکی بو ہے', testNo: 'کوئی بو نہیں',

  doneTitle: 'ٹنکی میں کلورین ڈل گئی',
  doneIntro: 'جب نیا پانی آئے تو صرف نئے پانی کے حساب سے کلورین ڈالیں۔',
  doneRough: 'بو صرف ایک اندازہ ہے۔ کلورین کی ٹیسٹ اسٹرپ زیادہ قابلِ بھروسا ہے۔',
  stripRead: 'آپ کی اسٹرپ پر فی لیٹر {n} ملی گرام فری کلورین آئی۔ کم از کم 0.5 ہونی چاہیے۔',
  nothingTitle: 'آج کچھ نہ ڈالیں',
  nothingIntro: 'پانی میں پہلے سے کافی کلورین ہے۔ نیا پانی آنے پر دوبارہ دیکھیں۔',
  cleanTitle: 'یہیں رک جائیں، مزید نہ ڈالیں',
  cleanIntro: 'دو بار ڈالنے کے بعد بھی بو نہیں آئی، اس لیے شاید ٹنکی کو صفائی کی ضرورت ہے۔ ٹنکی خالی کروا کر صاف کروائیں، پھر دوبارہ شروع کریں۔',
  cleanStrip: 'دو بار ڈالنے کے بعد بھی اسٹرپ پر کلورین کم ہے، اس لیے شاید ٹنکی کو صفائی کی ضرورت ہے۔ ٹنکی خالی کروا کر صاف کروائیں، پھر دوبارہ شروع کریں۔',
  highTitle: 'کلورین بہت زیادہ ہے',
  highIntro: 'یہ عالمی ادارۂ صحت کی حد یعنی 5 ملی گرام فی لیٹر کے برابر یا اس سے زیادہ ہے۔ مزید کچھ نہ ڈالیں اور ابھی یہ پانی استعمال نہ کریں۔ ٹنکی میں تازہ پانی آنے دیں، پھر دوبارہ جانچیں۔',
  testAgain: 'دوبارہ جانچیں',
  stillTitle: 'یہ پھر بھی ضروری ہے',
  still: [
    'پینے کا پانی ابالیں۔ کلورین ہر جراثیم کو نہیں مارتی۔',
    'وضو میں ناک صاف کرنے کے لیے ابال کر ٹھنڈا کیا ہوا پانی استعمال کریں۔',
    'کلورین دھاتیں، کیمیکل یا مٹی دور نہیں کرتی۔',
  ],
  tellArea: 'علاقے کو بتائیں',

  noTitle: 'اسے ٹنکی میں نہ ڈالیں',
  why: {
    scented: 'اس میں خوشبو یا کوئی اور کلینر ملا ہے۔ صرف سادہ کلورین بلیچ ٹھیک ہے۔',
    noStrength: 'لیبل پر طاقت نہیں لکھی، اس لیے محفوظ مقدار نہیں نکالی جا سکتی۔',
    weak: 'یہ 4% سے کمزور ہے۔ یہ ایپ صرف 4% سے 9% والی سادہ بلیچ کے لیے ہے۔',
    strong: 'یہ 9% سے تیز ہے۔ یہ پول یا صنعت میں استعمال ہونے والی طاقت ہے۔',
    old: 'یہ بہت پرانی ہے۔ وقت کے ساتھ بلیچ اور گولیاں کمزور ہو جاتی ہیں، اس لیے مقدار غلط نکلے گی۔',
    purpose: 'ان گولیوں پر پینے کے پانی کا ذکر نہیں۔ پول اور ٹوائلٹ کی گولیوں میں دوسرے کیمیکل ہو سکتے ہیں۔',
    tabletSmall: 'یہ گولیاں بالٹی کے لیے ہیں، ٹنکی کے لیے نہیں۔',
    tankSmall: 'اتنے کم پانی کے لیے ایک گولی بھی زیادہ ہے۔ چھوٹی گولی یا سادہ بلیچ استعمال کریں۔',
    notChlorine: 'لیبل سے یہ سادہ کلورین بلیچ یا پینے کے پانی کی گولی نہیں لگتی۔',
    unsure: 'آپ کو لیبل کی کسی بات کا یقین نہیں تھا۔ کلورین میں اندازہ نہ لگائیں۔',
  },
  insteadTitle: 'اس کی جگہ کیا استعمال کریں',
  instead: 'سادہ، بغیر خوشبو کی بلیچ جس پر 4% سے 9% سوڈیم ہائپوکلورائٹ لکھا ہو، یا وہ گولیاں جن پر پینے کے پانی کا ذکر ہو۔',
  another: 'کوئی اور چیز آزمائیں',

  areaTitle: 'آپ کے قریب نیا پانی',
  areaCard: 'آپ کے قریب 5 میں سے {n} گھروں نے نیا پانی بتایا',
  areaIntro: 'نئے پانی کو نئی کلورین چاہیے۔ جب ایک علاقے کے پانچ گھر 24 گھنٹے میں نیا پانی بتائیں تو وہاں سب کو اطلاع ملتی ہے۔',
  areaSample: 'ڈیمو کے لیے فرضی اطلاعات',
  areaYours: 'آپ کا علاقہ',
  areaAlert: 'نیا پانی آ گیا ہے۔ اپنی ٹنکی میں کلورین ڈالیں۔',
  areaNeed: 'اطلاع کے لیے مزید {n} گھر چاہییں',
  areaHomes: '5 میں سے {n} گھر',
  report: 'میرے گھر نیا پانی آیا ہے',
  reported: 'درج ہو گیا۔ شکریہ۔',
  openArea: 'علاقے کی اطلاع',
  sources: 'اصول عالمی ادارۂ صحت، امریکی ای پی اے اور سی ڈی سی کی ہدایات پر مبنی ہیں۔ ابھی کسی ماہرِ صحت نے ان کی جانچ نہیں کی۔',
};

export const WORDS: Record<Lang, Words> = { en, ur };

/** A tank's label: one of the ready names, in the person's language, or the name they typed. */
export const tankName = (lang: Lang, name: string): string =>
  (Object.hasOwn(WORDS[lang].tankNames, name) ? WORDS[lang].tankNames[name as keyof Words['tankNames']] : name) || WORDS[lang].oneTank;

export const fill = (text: string, values: Record<string, string | number> = {}) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));

export function amountWords(lang: Lang, dose: Pick<Dose, 'unit' | 'amount'>): string {
  const w = WORDS[lang];
  if (dose.unit === 'ml') return fill(w.ml, { n: dose.amount });
  return dose.amount === 1 ? w.tabletOne : fill(w.tabletMany, { n: dose.amount });
}

export interface Speech {
  key: 'dose' | 'refuse' | 'smell' | 'strip' | 'done' | 'nothing' | 'clean' | 'cleanStrip' | 'high' | 'area';
  amount?: number;
  unit?: 'ml' | 'tablet';
  litres?: number;
  last?: boolean;
  reason?: Refusal;
}

/**
 * What the Urdu voice may say. The server builds the sentence from these keys too,
 * so nobody can make it speak other text, and no AI writes the words or the numbers.
 */
export function spoken({ key, amount, unit, litres, last, reason }: Speech): string | null {
  const u = WORDS.ur;
  const whole = (n: unknown, max: number) => {
    const v = Math.round(Number(n));
    return Number.isFinite(v) && v > 0 && v <= max ? v : null;
  };
  switch (key) {
    case 'dose': {
      const n = whole(amount, 2000);
      const l = whole(litres, 50000);
      if (!n || !l || (unit !== 'ml' && unit !== 'tablet')) return null;
      const what = amountWords('ur', { unit, amount: n });
      return `${l} لیٹر پانی میں ${unit === 'ml' ? `${what} بلیچ` : what} ڈالیں۔ ${last ? `${u.lastDose} ` : ''}${u.before[0]} ${u.before[2]}`;
    }
    case 'refuse':
      return reason && Object.hasOwn(u.why, reason) ? `${u.noTitle}۔ ${u.why[reason]} ${u.insteadTitle}: ${u.instead}` : null;
    case 'smell': return `${u.testAsk} ${u.testIntro}`;
    case 'strip': return `${u.stripSteps.join(' ')} ${u.stripBetween}`;
    case 'done': return `${u.doneTitle}۔ ${u.doneIntro} ${u.still[0]} ${u.still[1]}`;
    case 'nothing': return `${u.nothingTitle}۔ ${u.nothingIntro}`;
    case 'clean': return `${u.cleanTitle}۔ ${u.cleanIntro}`;
    case 'cleanStrip': return `${u.cleanTitle}۔ ${u.cleanStrip}`;
    case 'high': return `${u.highTitle}۔ ${u.highIntro}`;
    case 'area': return u.areaAlert;
    default: return null;
  }
}
