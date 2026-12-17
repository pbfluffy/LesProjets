// Lesson content, ported verbatim from the v0.1.0 prototype (parle-quebec-french.html).
// UNITS: [{ name, items: [[french, soundsLike, english, tip], ...] }]
// PAIRS: minimal pairs for ear training, [[wordA, wordB], ...]
// Meanings and tips are English only for now; the UI around them is EN/TH.
export const UNITS = [
 {name:"Tu & di → tsu & dzi",items:[
  ["Tu dis toujours la vérité","tsu dzi too-zhoor lah vé-ri-té","You always tell the truth","The Québec signature: before i and u, t becomes 'ts' and d becomes 'dz'. tu = tsu, dis = dzi."],
  ["Lundi, mardi, mercredi","lun-dzi mar-dzi mer-cre-dzi","Monday, Tuesday, Wednesday","Every di becomes dzi. Keep it light, a quick hiss after the d, not a full English 'j'."],
  ["Ma tuque est rouge","mah tsuk eh roozh","My winter hat is red","tuque: tsuk, with a short, relaxed u. Round your lips but don't hold the sound."],
  ["Il fait du soleil aujourd'hui","ee feh dzu so-lay oh-zhoor-dzwi","It's sunny today","du → dzu and d'hui → dzwi. Native speakers often drop the l in il: 'i fait'."],
  ["Ton thé t'a-t-il ôté ta toux ?","ton té tah-tsi oh-té tah too","Did your tea take away your cough?","A classic t drill. Only t-il gets the ts; the t before é, a, ô and ou stays a clean t."]]},
 {name:"Short i, u, ou",items:[
  ["Une petite fille","ün p'tsitt fiy","A little girl","In closed syllables Québec relaxes i: petite sounds like 'p'tsitt', close to English 'it'. Drop the first e."],
  ["Attends une minute","ah-tahn ün mi-nütt","Wait a minute","minute ends in a short, relaxed u, almost like 'nœtt'. Keep une rounded and tight."],
  ["J'aime la musique","zhem lah mü-zikk","I love music","musique: the final i is short and lax, like the i in 'sick'."],
  ["Tu es où ?","tsu eh oo","Where are you?","Two lip shapes: tu (ts + tight ü, lips pushed forward) and où (the 'oo' of food)."],
  ["La soupe est bonne","lah soopp eh bonn","The soup is good","soupe has a short, lax ou in Québec, close to the vowel in 'book'."]]},
 {name:"Long vowels: paère, maère",items:[
  ["Mon père et ma mère","mon paèr ay mah maèr","My father and my mother","Before r, long è stretches into a glide: père ≈ 'paèr'. Make it relaxed; don't overdo it."],
  ["Bonne fête !","bunn faètt","Happy birthday!","fête glides like père. Bonne is short and open."],
  ["Il fait frette en hiver","ee feh frett ahn ee-vaèr","It's freezing in winter","frette is everyday Québec for very cold. hiver also stretches its è before r."],
  ["Une pâte et une patte","ün pawt ay ün patt","A dough and a paw","Québec keeps the two a's apart: â is long and back ('aw'), a is short and front."],
  ["Je m'en vais à Montréal","zhuh mahn vay ah mon-ré-al","I'm going to Montréal","Locals say 'm'en vais' and often 'chu' for je suis. Montréal: three clear syllables."]]},
 {name:"Nasal vowels",items:[
  ["Un bon vin blanc","un bon vẽ blã","A good white wine","Québec keeps un distinct from in. an is fronted and brighter than in France, close to the vowel in 'bin' nasalized."],
  ["En tout cas","ã too kaw","Anyway","A very common filler. en is bright; cas ends in the long back 'aw'."],
  ["Maintenant, on part","mẽt-nã on par","Now, we're leaving","maintenant usually loses its middle e: 'maint'nant'. Never pronounce the n of the nasal vowels."],
  ["Il fait vraiment beau","ee feh vrè-mã boh","The weather is really nice","vraiment: the an at the end is nasal and fronted. Say il as a light 'i'."],
  ["Le temps passe vite","luh tã pass vitt","Time flies","temps: the m and p are silent. vite has the short lax i."]]},
 {name:"Everyday Québécois",items:[
  ["Ça va ben ?","sah vah bẽ","Doing well?","ben is the casual Québec bien. A friendly greeting with family and friends."],
  ["Qu'est-ce que tu fais en fin de semaine ?","kess-keu tsu feh ahn fẽ d'smenn","What are you doing this weekend?","Québec says fin de semaine, not le weekend. qu'est-ce que melts into 'kess-keu'."],
  ["Je m'en vais au dépanneur","zhuh mahn vay oh dé-pa-neur","I'm heading to the corner store","The dépanneur (or dep) is the neighbourhood store. Liaison-free and quick."],
  ["Veux-tu un café ?","vö-tsu un ka-fé","Do you want a coffee?","tu becomes tsu even inside veux-tu. Locals also say 'Tu veux-tu un café?'."],
  ["C'est plate","say platt","That's boring","plate means boring in Québec. Short a, final e silent."],
  ["On se parle tantôt","on s'parl tahn-toh","Talk to you later","tantôt means later today. The e of se disappears."],
  ["Bienvenue !","byẽ-vnü","You're welcome!","In Québec bienvenue also answers merci. The middle e disappears: 'bienv'nue'."]]},
 {name:"The R",items:[
  ["Rouge","roozh","Red","Most Québec speakers use a back-of-the-throat R, like a soft gargle. Some older and rural speakers roll it. Both are fine."],
  ["Le dépanneur est à droite","luh dé-pa-neur eh tah drwatt","The corner store is on the right","Final r in dépanneur is clear. droite ends in a short a, not 'wah'."],
  ["Merci beaucoup, c'est très gentil","mèr-si bo-koo say trè zhã-tsi","Thanks a lot, that's very kind","gentil → zhã-tsi with the Québec ts. Keep the R in merci and très light."],
  ["Trois gros rats gris","trwaw groh raw gri","Three big grey rats","Québec often makes trois and rats long and back: 'trwaw', 'raw'."]]},
 {name:"Tongue twisters",items:[
  ["Un chasseur sachant chasser sait chasser sans son chien","un sha-seur sa-shã sha-sé say sha-sé sã son shyẽ","A hunter who knows how to hunt can hunt without his dog","The classic s / ch contrast. Go slowly and land every ch."],
  ["Tu t'entêtes à tout tenter, tu t'uses et tu te tues à t'entêter","tsu tã-taètt ah too tã-té, tsu tsüz ay tsu t' tsü ah tã-taè-té","You insist on trying everything, you wear yourself out","A Québec favourite: every tu becomes tsu, every t before a or e stays clean."],
  ["Les chaussettes de l'archiduchesse sont-elles sèches ?","lay sho-saètt d'lar-shi-dzu-shaèss son taèl saèsh","Are the archduchess's socks dry?","s and ch again, with dzu in archiduchesse and long glides on the è's."]]}
];
export const PAIRS = [["tu","tout"],["vu","vous"],["rue","roue"],["dessus","dessous"],["bon","banc"],["vin","vent"],["pain","pont"],["patte","pâte"],["tache","tâche"],["mettre","maître"],["le","les"],["deux","des"],["sang","son"],["lu","loup"],["brin","brun"],["cœur","corps"]];
