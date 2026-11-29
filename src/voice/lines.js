// lines.js – Every Hindi sentence the app speaks

const lines = {
  reminder: 'अब आपकी {med} की दवाई का टाइम है। {qty} गोली {foodText} पानी के साथ ले लीजिए।',
  askTaken: 'क्या आपने गोली ले ली?',
  taken: 'बहुत अच्छा, धन्यवाद।',
  notTaken: 'ठीक है, मैं 10 मिनट बाद फिर याद दिलाऊंगी।',
  later: 'ठीक है, मैं 15 मिनट बाद फिर याद दिलाऊंगी।',
  confirmCritical: 'पक्का? आपने {med} की गोली ले ली? हाँ या नहीं बोलिए।',
  retry: 'मुझे ठीक से सुनाई नहीं दिया। क्या आप फिर से बोल सकते हैं?',
  useButtons: 'नीचे का बटन दबाइए।',
  already: 'यह दवाई आप ले चुके हैं। दोबारा न लें।',
  nothingDue: 'अभी किसी दवाई का टाइम नहीं है।',
  unrelated: 'मैं सिर्फ़ दवाई के बारे में बता सकती हूँ।',
  doctor: 'कृपया अभी डॉक्टर को फ़ोन करें। मैं आपके परिवार को बता रही हूँ।',
  askDoctor: 'यह डॉक्टर से पूछिए। अपने मन से दवाई बंद या दोगुनी मत कीजिए।',
  whichMedicine: 'कौन सी दवाई? दोबारा बोलिए।',
  whichOne: 'आप कौन सी गोली पूछ रहे हैं? {list}',
  unknown: 'इसकी जानकारी मेरे पास नहीं है। डॉक्टर या दवा वाले से पूछिए।',
  confirmSetup: '{schedule}। सही है?',
  saved: 'दवाई सेव हो गई।',
  alert: '{patient}: {time} बजे की {med} की दवाई नहीं ली गई (पुष्टि नहीं हुई)।',
  disclaimer: 'यह ऐप डॉक्टर की जगह नहीं है।',
  noInternet: 'बोलने के लिए इंटरनेट चाहिए। नीचे का बटन दबाइए।',
  noHindiVoice: 'इस ब्राउज़र में हिंदी आवाज़ उपलब्ध नहीं है। कृपया स्क्रीन पर पढ़ें।',
};

export default lines;

export function foodText(food) {
  if (food === 'before') return 'खाने से पहले';
  if (food === 'after') return 'खाने के बाद';
  if (food === 'empty') return 'खाली पेट';
  return '';
}

export function formatReminder(med) {
  const qtyText = med.qty === 0.5 ? 'आधी' : String(med.qty || 1);
  return lines.reminder
    .replace('{med}', med.nameHi || med.key)
    .replace('{qty}', qtyText)
    .replace('{foodText}', foodText(med.food));
}
