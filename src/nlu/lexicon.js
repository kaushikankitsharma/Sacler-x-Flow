// lexicon.js – All Hindi keywords and synonym lists used by the NLU layer

export const MEDICINE_SYNONYMS = {
  bp: ['बीपी', 'बी पी', 'bp', 'ब्लड प्रेशर', 'blood pressure'],
  sugar: ['शुगर', 'सुगर', 'sugar', 'डायबिटीज', 'मधुमेह', 'diabetes'],
  thyroid: ['थायराइड', 'थायरॉइड', 'थाइरॉइड', 'thyroid'],
  heart: ['दिल', 'हार्ट', 'heart', 'हर्ट'],
};

export const PERIOD_WORDS = {
  सुबह: 'morning', subah: 'morning', morning: 'morning',
  दोपहर: 'afternoon', dopahar: 'afternoon', dophar: 'afternoon',
  शाम: 'evening', shaam: 'evening', sham: 'evening',
  रात: 'night', raat: 'night', rat: 'night',
};

export const NUMBER_WORDS = {
  एक: 1, ek: 1, दो: 2, do: 2, तीन: 3, teen: 3,
  चार: 4, char: 4, पांच: 5, panch: 5,
  छह: 6, 'छः': 6, chah: 6, सात: 7, saat: 7,
  आठ: 8, aath: 8, नौ: 9, nau: 9, दस: 10, das: 10,
  ग्यारह: 11, gyarah: 11, बारह: 12, barah: 12,
};

export const HALF_HOUR_WORDS = {
  'साढ़े': 'saadhe', 'सवा': 'sava', 'पौने': 'paune',
  'डेढ़': 'dedh', 'ढाई': 'dhai',
  saadhe: 'saadhe', sadhe: 'saadhe',
  sava: 'sava', paune: 'paune',
  dedh: 'dedh', dhai: 'dhai',
};

export const FOOD_PHRASES = {
  before: ['खाने से पहले', 'khane se pehle', 'khane se pahle', 'before food'],
  after: ['खाने के बाद', 'खाना खाकर', 'khane ke baad', 'khana khakar', 'after food'],
  empty: ['खाली पेट', 'khaali pet', 'khali pet', 'empty stomach'],
};

export const COLOUR_WORDS = {
  लाल: 'लाल', सफेद: 'सफ़ेद', 'सफ़ेद': 'सफ़ेद', पीली: 'पीली', नीली: 'नीली', हरी: 'हरी', गुलाबी: 'गुलाबी',
  lal: 'लाल', safed: 'सफ़ेद', peeli: 'पीली', neeli: 'नीली', hari: 'हरी', gulabi: 'गुलाबी',
  red: 'लाल', white: 'सफ़ेद', yellow: 'पीली', blue: 'नीली', green: 'हरी', pink: 'गुलाबी',
};

export const UNIT_WORDS = ['गोली', 'टैबलेट', 'कैप्सूल', 'चम्मच', 'goli', 'tablet', 'capsule', 'chamach'];

export const EMERGENCY_PHRASES = [
  'सीने में दर्द', 'छाती में दर्द', 'चक्कर', 'सांस', 'बेहोश',
  'घबराहट', 'उल्टी', 'खुजली', 'सूजन', 'तबीयत खराब',
  'साइड इफेक्ट', 'side effect', 'chakkar', 'seene mein dard',
  'chest pain', 'dizzy',
];

export const QUESTION_PHRASES = ['किस', 'किसलिए', 'क्या', 'कब', 'कैसे', 'कौन', 'kis', 'kya', 'kab', 'kaise'];

export const LATER_PHRASES = [
  'बाद में', 'थोड़ी देर', 'ले लूंगा', 'ले लूंगी',
  'खा लूंगा', 'खा लूंगी', 'baad mein', 'baad me',
];

export const NO_PHRASES = ['नहीं', 'नही', 'ना', 'भूल', 'nahi', 'nahin', 'na', 'not'];

export const TAKEN_PHRASES = [
  'ले ली', 'लेली', 'लिली', 'ले लि', 'ले लिया',
  'खा ली', 'खा लिया', 'खा लियो', 'खालियो',
  'खाय लिया', 'खाय लीन', 'हो गया', 'हो गयी',
  'le li', 'lily', 'le liya', 'kha li',
  'khaliyo', 'khaaliyo', 'ho gaya', 'has taken', 'taken',
];

export const YES_PHRASES = ['हाँ', 'हां', 'जी', 'सही है', 'haan', 'han', 'yes'];

export const DOSE_CHANGE_PHRASES = [
  'बंद', 'दो गोली', 'दोगुनी', 'भूल गया', 'छूट गई',
  'band', 'do goli', 'double', 'bhool gaya', 'chhut gayi',
];

// Words that disambiguate "खाली" / "khali" from TAKEN
export const KHALI_NOT_TAKEN = ['पेट', 'पत्ता', 'डिब्बा', 'शीशी', 'खत्म', 'pet', 'patta', 'dibba', 'khatam'];
