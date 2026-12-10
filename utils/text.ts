// Words and emojis.

const EN = `a about above after again all also am an and any are aren as at be because been before being below between both but by
can cant cannot could couldn did didn didnt do does doesn doesnt doing don dont done down during each even few for from further get got
had has hasn have haven having he her here hers him his how i if im in into is isn isnt it its itll ive just know like ll lol me more most
my no nor not now of off ok okay okk on once only or other our out over own re really same say said see she should so some still such
than that thats the their them then there these they thing think this those through to too under until up us very want was wasn we were
what when where which while who whom why will with would yeah yes yep yup you your youre yours ya also oh ohh hmm hmmm hm umm uh
hey hi hello haha hehe omg pm am message deleted edited media omitted null http https www com gonna wanna gotta cuz coz bcoz bcz u r ur
ill im id one two go going come back well good much many time day today tomorrow tmrw kal aaj
wont wouldnt shouldnt couldnt mustnt wasnt werent arent hadnt hasnt havent aint whats theyre theyll theyve lets hes shes weve youve youll youd
theres heres wheres whos hows shouldve couldve wouldve`;

const HINGLISH = `hai hain h he ho hu hun hoon hona hota hoti hote tha thi the thay kya kyaa kyu kyun kyon kaise kaisa kaisi kab kaha kahan kidhar idhar udhar
kon kaun koi kuch kuchh kch nahi nhi nahin nai na naa nah haan han haa hanji ji acha accha achha acchha achaa theek thik thk tik
yaar yar yr bhai bro bhi to toh tho mein me mai main mujhe mujhko muje mera meri mere mere tera teri tere tu tum tumhe tumhara tumhari
tumko aap ap apna apni apne hum hm hamara humara humko woh wo vo voh ye yeh yah is us iss uss isko usko unko inko unka inka uska iska
ka ki ke ko se par pe tak aur or ya lekin magar kar karo karna kare kiya kiye karte karta karti karke raha rahi rahe rha rhi rhe
gaya gya gayi gyi gaye gye hoga hogi honge hogaya hogya chal chalo chalega jaa ja jao jana jaana aa aaja aaya aayi aao abhi ab phir fir
bas sab sabko sabhi bol bolo bola boli bata batao bta btao dekh dekho de do dena dedo le lo lena wala wali wale vala vali bahut bohot bht bahot
bhut kitna kitni kitne itna itni utna jab tab jo jaisa waise aise vaise sahi matlab mtlb bilkul hmmm arre are arey abe oye ok`;

const HINDI = `है हैं हो था थी थे क्या क्यों कैसे कैसा नहीं ना हाँ हां जी तो भी में मैं मुझे मेरा मेरी मेरे तुम तू तुझे तेरा आप हम वो वह यह ये
का की के को से पर और या लेकिन कर करो किया रहा रही रहे गया गई गए अब फिर बस सब कुछ कोई एक इस उस जब तब जो भाई यार अच्छा ठीक`;

// Marathi, in Devanagari and typed in English letters.
const MARATHI = `आहे आहेत आहोत आहेस नाही नको काय का कसा कशी कसे कुठे कधी केव्हा आणि पण मी तू तुम्ही आम्ही आपण मला तुला त्याला तिला
माझा माझी माझे तुझा तुझी तुझे होय हो होता होती होते झाला झाली झाले ते ती तो हे हा ही आता मग तर ना च चा ची चे ला ने खूप एक बरं बर अरे अगं
ahe aahe ahes aahes ahet nahi nai nako kay kasa kashi kase kuthe kadhi ani aani pan mi tu tumhi amhi aapan mala tula tyala tila majha mazha
tujha tuza hoy hota hoti hote zala jhala zali jhali zale te ti to he ha hi ata aata mag tar khup ek bara bar aga ga re`;

export const STOP = new Set(`${EN} ${HINGLISH} ${HINDI} ${MARATHI}`.split(/\s+/).filter(Boolean));

const URL_RE = /https?:\/\/\S+|www\.\S+/gi;
// Letters plus vowel signs (matras) and the joiners Marathi uses (र्‍य), so Indian-script words stay whole.
const NOT_WORD = /[^\p{L}\p{M}\p{N}'’\u200c\u200d\s]/gu;

/** Lower-case words of a message, links and punctuation removed. iPhone's curly ’ becomes a plain ', so "don’t" and "don't" are one word. */
export const tokenize = (text: string): string[] =>
  text.toLowerCase().replace(/[‘’]/g, "'").replace(URL_RE, ' ').replace(NOT_WORD, ' ').split(/\s+/).map(w => w.replace(/^['’\u200c\u200d]+|['’\u200c\u200d]+$/g, '')).filter(Boolean);

const LATIN = /^[\p{Script=Latin}\p{N}'’]+$/u;

/** A filler word. The list spells contractions without the apostrophe ("dont", "im"), so "don't" counts as filler too. */
export const isStop = (w: string): boolean => STOP.has(w) || STOP.has(w.replace(/'/g, ''));

/** A word worth counting: not filler, not a number, long enough. */
export const isContentWord = (w: string): boolean => {
  if (isStop(w) || /^\p{N}+$/u.test(w)) return false;
  if (/^(?:a?(?:ha|he|hu|hi)+h?|lo+l+|lmf?ao+|x+d+|hm+)$/.test(w)) return false; // laughs and hmms aren't words
  if (LATIN.test(w)) return w.length >= 3;
  return [...w].length >= 2;
};

// Pictographs, plus flags (two regional-indicator letters, 🇮🇳) and keycaps (1️⃣), which are not pictographs.
const PICTO = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;
const WHOLE = /^(?:.*\p{Extended_Pictographic}.*|\p{Regional_Indicator}{2}|[#*0-9]\ufe0f?\u20e3)$/su;
const segmenter = typeof Intl !== 'undefined' && 'Segmenter' in Intl
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : null;

/** Every emoji in the text, whole (👍🏽 stays one emoji, ❤️ counts). */
export const emojisIn = (text: string): string[] => {
  if (!PICTO.test(text)) return [];
  const out: string[] = [];
  if (segmenter) {
    for (const { segment } of segmenter.segment(text)) if (PICTO.test(segment) && WHOLE.test(segment)) out.push(segment);
  } else {
    const re = /\p{Regional_Indicator}{2}|[#*0-9]\ufe0f?\u20e3|\p{Extended_Pictographic}(\ufe0f|\p{Emoji_Modifier})?(\u200d\p{Extended_Pictographic}(\ufe0f|\p{Emoji_Modifier})?)*/gu;
    for (const m of text.match(re) || []) out.push(m);
  }
  return out;
};

/** ❤ and ❤️ are the same emoji. */
export const emojiKey = (e: string): string => e.replace(/️/g, '');

export const GM = /\b(gm|good\s*morning|gud\s*m(or)?n(in)?g|good\s*mrng|morning|mrng|subh\s*prabhat|suprabhat|shubh\s*prabhat)\b/i;
export const GN = /\b(gn|gn8|good\s*night|gud\s*n(i|y)(gh)?t|good\s*nyt|shubh\s*ratri|night\s*night|nite)\b/i;
export const LAUGH_TEXT = /\b(?:a?(?:ha){2,}h?|(?:he){2,}|(?:hu){2,}|lo+l+|lmf?ao+|rofl|xd)\b/i;
export const LAUGH_EMOJI = /[😂🤣😹😆😁]/u;
export const LONG_LAUGH = /(?:ha|ah|he|hu){3,}h?/gi;
