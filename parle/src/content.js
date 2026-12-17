// Lesson content, ported verbatim from the v0.1.0 prototype (parle-quebec-french.html).
// UNITS: [{ name, items: [[french, soundsLike, english, tip], ...] }]
// PAIRS: minimal pairs for ear training, [[wordA, wordB], ...]
// Meanings and tips are English only for now; the UI around them is EN/TH.
//
// APPEND-ONLY: saved scores are keyed by position ("unitIndex-itemIndex", in
// localStorage and Firestore userParle). Never reorder, remove or insert units
// or items; add new ones at the END. The screen order comes from ORDER below
// (easy → hard by CEFR level), not from the position in this array.
// level = CEFR (A1 beginner, A2 elementary, B1 intermediate, B2 upper
// intermediate): how hard the phrases are to say and understand.
export const UNITS = [
 {name:"Tu & di → tsu & dzi",level:"A1",items:[
  ["Tu dis toujours la vérité","tsu dzi too-zhoor lah vé-ri-té","You always tell the truth","The Québec signature: before i and u, t becomes 'ts' and d becomes 'dz'. tu = tsu, dis = dzi."],
  ["Lundi, mardi, mercredi","lun-dzi mar-dzi mer-cre-dzi","Monday, Tuesday, Wednesday","Every di becomes dzi. Keep it light, a quick hiss after the d, not a full English 'j'."],
  ["Ma tuque est rouge","mah tsuk eh roozh","My winter hat is red","tuque: tsuk, with a short, relaxed u. Round your lips but don't hold the sound."],
  ["Il fait du soleil aujourd'hui","ee feh dzu so-lay oh-zhoor-dzwi","It's sunny today","du → dzu and d'hui → dzwi. Native speakers often drop the l in il: 'i fait'."],
  ["Ton thé t'a-t-il ôté ta toux ?","ton té tah-tsi oh-té tah too","Did your tea take away your cough?","A classic t drill. Only t-il gets the ts; the t before é, a, ô and ou stays a clean t."]]},
 {name:"Short i, u, ou",level:"A1",items:[
  ["Une petite fille","ün p'tsitt fiy","A little girl","In closed syllables Québec relaxes i: petite sounds like 'p'tsitt', close to English 'it'. Drop the first e."],
  ["Attends une minute","ah-tahn ün mi-nütt","Wait a minute","minute ends in a short, relaxed u, almost like 'nœtt'. Keep une rounded and tight."],
  ["J'aime la musique","zhem lah mü-zikk","I love music","musique: the final i is short and lax, like the i in 'sick'."],
  ["Tu es où ?","tsu eh oo","Where are you?","Two lip shapes: tu (ts + tight ü, lips pushed forward) and où (the 'oo' of food)."],
  ["La soupe est bonne","lah soopp eh bonn","The soup is good","soupe has a short, lax ou in Québec, close to the vowel in 'book'."]]},
 {name:"Long vowels: paère, maère",level:"A2",items:[
  ["Mon père et ma mère","mon paèr ay mah maèr","My father and my mother","Before r, long è stretches into a glide: père ≈ 'paèr'. Make it relaxed; don't overdo it."],
  ["Bonne fête !","bunn faètt","Happy birthday!","fête glides like père. Bonne is short and open."],
  ["Il fait frette en hiver","ee feh frett ahn ee-vaèr","It's freezing in winter","frette is everyday Québec for very cold. hiver also stretches its è before r."],
  ["Une pâte et une patte","ün pawt ay ün patt","A dough and a paw","Québec keeps the two a's apart: â is long and back ('aw'), a is short and front."],
  ["Je m'en vais à Montréal","zhuh mahn vay ah mon-ré-al","I'm going to Montréal","Locals say 'm'en vais' and often 'chu' for je suis. Montréal: three clear syllables."]]},
 {name:"Nasal vowels",level:"A2",items:[
  ["Un bon vin blanc","un bon vẽ blã","A good white wine","Québec keeps un distinct from in. an is fronted and brighter than in France, close to the vowel in 'bin' nasalized."],
  ["En tout cas","ã too kaw","Anyway","A very common filler. en is bright; cas ends in the long back 'aw'."],
  ["Maintenant, on part","mẽt-nã on par","Now, we're leaving","maintenant usually loses its middle e: 'maint'nant'. Never pronounce the n of the nasal vowels."],
  ["Il fait vraiment beau","ee feh vrè-mã boh","The weather is really nice","vraiment: the an at the end is nasal and fronted. Say il as a light 'i'."],
  ["Le temps passe vite","luh tã pass vitt","Time flies","temps: the m and p are silent. vite has the short lax i."]]},
 {name:"Everyday Québécois",level:"B1",items:[
  ["Ça va ben ?","sah vah bẽ","Doing well?","ben is the casual Québec bien. A friendly greeting with family and friends."],
  ["Qu'est-ce que tu fais en fin de semaine ?","kess-keu tsu feh ahn fẽ d'smenn","What are you doing this weekend?","Québec says fin de semaine, not le weekend. qu'est-ce que melts into 'kess-keu'."],
  ["Je m'en vais au dépanneur","zhuh mahn vay oh dé-pa-neur","I'm heading to the corner store","The dépanneur (or dep) is the neighbourhood store. Liaison-free and quick."],
  ["Veux-tu un café ?","vö-tsu un ka-fé","Do you want a coffee?","tu becomes tsu even inside veux-tu. Locals also say 'Tu veux-tu un café?'."],
  ["C'est plate","say platt","That's boring","plate means boring in Québec. Short a, final e silent."],
  ["On se parle tantôt","on s'parl tahn-toh","Talk to you later","tantôt means later today. The e of se disappears."],
  ["Bienvenue !","byẽ-vnü","You're welcome!","In Québec bienvenue also answers merci. The middle e disappears: 'bienv'nue'."]]},
 {name:"The R",level:"A2",items:[
  ["Rouge","roozh","Red","Most Québec speakers use a back-of-the-throat R, like a soft gargle. Some older and rural speakers roll it. Both are fine."],
  ["Le dépanneur est à droite","luh dé-pa-neur eh tah drwatt","The corner store is on the right","Final r in dépanneur is clear. droite ends in a short a, not 'wah'."],
  ["Merci beaucoup, c'est très gentil","mèr-si bo-koo say trè zhã-tsi","Thanks a lot, that's very kind","gentil → zhã-tsi with the Québec ts. Keep the R in merci and très light."],
  ["Trois gros rats gris","trwaw groh raw gri","Three big grey rats","Québec often makes trois and rats long and back: 'trwaw', 'raw'."]]},
 {name:"Tongue twisters",level:"B2",items:[
  ["Un chasseur sachant chasser sait chasser sans son chien","un sha-seur sa-shã sha-sé say sha-sé sã son shyẽ","A hunter who knows how to hunt can hunt without his dog","The classic s / ch contrast. Go slowly and land every ch."],
  ["Tu t'entêtes à tout tenter, tu t'uses et tu te tues à t'entêter","tsu tã-taètt ah too tã-té, tsu tsüz ay tsu t' tsü ah tã-taè-té","You insist on trying everything, you wear yourself out","A Québec favourite: every tu becomes tsu, every t before a or e stays clean."],
  ["Les chaussettes de l'archiduchesse sont-elles sèches ?","lay sho-saètt d'lar-shi-dzu-shaèss son taèl saèsh","Are the archduchess's socks dry?","s and ch again, with dzu in archiduchesse and long glides on the è's."]]},
 // ---- added in v1.1: topic units (Numbers, Café, Travel), two levels each ----
 {name:"Numbers 1–100",level:"A1",items:[
  ["Un, deux, trois, quatre, cinq","un, deu, trwa, katr', sẽk","One, two, three, four, five","Québec keeps un as its own rounded nasal, not 'in'. In fast speech quatre loses its r: 'katt'."],
  ["Six, sept, huit, neuf, dix","siss, sett, wit, nœf, dziss","Six, seven, eight, nine, ten","dix gets the Québec dz before i: 'dziss'. huit starts with a quick glide, close to 'wit'."],
  ["Vingt et un, vingt-deux","vẽ-té-un, vẽnt-deu","Twenty-one, twenty-two","vingt et un links the t: 'vẽ-té-un'. In vingt-deux the t is usually heard too."],
  ["J'ai trente ans","zhé trãn-tã","I'm thirty years old","The t of trente links into ans. Both are nasal: don't say the n."],
  ["Soixante-dix, quatre-vingts, quatre-vingt-dix","swa-sãnt-dziss, katr'-vẽ, katr'-vẽ-dziss","Seventy, eighty, ninety","Québec counts like France here (septante and nonante are Belgian and Swiss). Both dix get the dz."]]},
 {name:"Numbers in daily life",level:"A2",items:[
  ["Ça coûte vingt piasses","sa koot vẽ pyass","It costs twenty bucks","piasse is everyday Québec for dollar (from piastre). Use dollars with strangers, piasses with friends."],
  ["Le spectacle commence à huit heures trente","l'spèk-takl ko-mãnss a wi-tœr trãnt","The show starts at eight thirty","huit heures links with a t: 'wi-tœr'. Québec usually gives times as numbers, not 'et demie'."],
  ["J'habite au deux cent cinquante, rue Saint-Denis","zha-bitt o deu sã sẽ-kãnt, rü sẽ-d'ni","I live at 250 Saint-Denis Street","cent stays silent-t before cinquante. In Saint-Denis the e is dropped: 'sẽ-d'ni'."],
  ["Mon anniversaire, c'est le vingt-quatre juin","mo-na-ni-vèr-saèr, sé l'vẽnt-katr' zhwẽ","My birthday is June 24th","June 24 is the Fête nationale du Québec (la Saint-Jean). anniversaire glides on its è before r."],
  ["Il fait moins vingt dehors","i fé mwẽ vẽ d'orr","It's minus twenty outside","A normal Québec winter day. il becomes 'i', and dehors loses its e: 'd'orr'."]]},
 {name:"At the café",level:"A1",items:[
  ["Bonjour, un café, s'il vous plaît","bon-zhoor, un ka-fé, si voo plé","Hello, a coffee, please","s'il vous plaît is often said fast: 'si voo plé'. Keep un rounded, different from in."],
  ["Un café régulier, s'il vous plaît","un ka-fé ré-gu-lyé, si voo plé","A regular filter coffee, please","régulier means plain filter coffee in Québec. Ask for crème or sucre if you want them."],
  ["C'est pour apporter","sé poor a-por-té","It's to go","Québec says pour apporter where France says à emporter. Pour ici means to eat in."],
  ["Je vais prendre un croissant aussi","zh'vé prãndr' un krwa-sã o-si","I'll have a croissant too","Casual Québec shortens je vais to 'm'as' (m'as prendre…). Je vais is always fine."],
  ["C'est combien ?","sé kom-byẽ","How much is it?","Two nasals: com and bien. Don't pronounce the m or the n."],
  ["Merci, bonne journée !","mèr-si, bunn zhoor-né","Thanks, have a good day!","Cashiers say Bonne journée! You can answer Vous aussi! or, casually, Toi aussi!"]]},
 {name:"Café conversation",level:"B1",items:[
  ["Est-ce que je pourrais avoir du lait d'avoine à la place ?","ess-keu zh'poo-ré a-vwar dzu lé da-vwann a la plass","Could I have oat milk instead?","est-ce que melts into 'ess-keu'. du gets the Québec dz: 'dzu'."],
  ["Excusez, c'est pas ce que j'ai commandé","èk-skü-zé, sé pa s'keu zhé ko-mãn-dé","Sorry, that's not what I ordered","In speech the ne disappears: c'est pas, not ce n'est pas. ce que shrinks to 's'keu'."],
  ["La facture, s'il vous plaît","la fak-tsür, si voo plé","The bill, please","Québec restaurants say la facture (casually le bill). In facture the t before u becomes 'ts'."],
  ["Est-ce que le pourboire est inclus ?","ess-keu l'poor-bwar é ẽ-klü","Is the tip included?","In Québec the tip is usually not included: 15 to 20% is normal. inclus: the s is silent."],
  ["On peut-tu s'asseoir sur la terrasse ?","on pö-tsu sa-swar su la té-rass","Can we sit on the patio?","-tu turns a sentence into a yes/no question in casual Québec, even with on: On peut-tu…? sur often becomes 'su'."]]},
 {name:"Getting around",level:"A2",items:[
  ["Où est la station de métro ?","oo é la sta-syon d'mé-tro","Where is the metro station?","Montréal has a métro. The e of de is light or dropped: 'd'mé-tro'."],
  ["Un billet pour Québec, s'il vous plaît","un bi-yé poor ké-bèk, si voo plé","A ticket to Québec City, please","Québec ends with a clear k sound. In billet the ll is a 'y'."],
  ["C'est loin d'ici ?","sé lwẽ dzi-si","Is it far from here?","d'ici gets the Québec dz: 'dzi-si'. loin is nasal: no n at the end."],
  ["À quelle heure part le prochain autobus ?","a kè lœr par l'pro-shẽ o-to-büss","When does the next bus leave?","Québec says autobus (or just bus) for city buses. quelle heure links: 'kè-lœr'."],
  ["Tournez à droite, puis continuez tout droit","toor-né a drwatt, pwi kon-ti-nwé too drwa","Turn right, then keep going straight","droite (right) ends with a t sound; droit (straight) doesn't. That's the whole difference."]]},
 {name:"Travel problems",level:"B1",items:[
  ["Je pense que j'ai manqué mon arrêt","zh'pãnss keu zhé mãn-ké mo-na-rè","I think I missed my stop","manquer means to miss (a bus, a stop). Québec stop signs say ARRÊT."],
  ["Mon vol a été annulé, qu'est-ce que je fais ?","mon vol a é-té a-nü-lé, kess-keu zh'fé","My flight was cancelled, what do I do?","qu'est-ce que je melts into 'kess-keu zh''. Keep the four syllables of a été annulé clear."],
  ["Il faut prendre le traversier pour aller à Lévis","i fo prãndr' l'tra-vèr-syé poor a-lé a lé-vi","We have to take the ferry to Lévis","Québec says traversier for ferry. In Lévis the s is silent: 'lé-vi'."],
  ["On va louer un char pour la fin de semaine","on va lwé un shar poor la fẽ d'smènn","We're renting a car for the weekend","char is everyday Québec for car (France says voiture). Use voiture in formal settings."],
  ["Pouvez-vous me le montrer sur la carte ?","poo-vé-voo m'leu mon-tré su la kart","Can you show me on the map?","me le melts into 'm'leu'. sur often becomes 'su' in casual speech."]]},
];
export const PAIRS = [["tu","tout"],["vu","vous"],["rue","roue"],["dessus","dessous"],["bon","banc"],["vin","vent"],["pain","pont"],["patte","pâte"],["tache","tâche"],["mettre","maître"],["le","les"],["deux","des"],["sang","son"],["lu","loup"],["brin","brun"],["cœur","corps"]];

// CEFR levels in order, and the screen order of units: easy → hard, keeping
// the array order inside a level.
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
export const ORDER = UNITS.map((u, k) => k)
  .sort((a, b) => LEVELS.indexOf(UNITS[a].level) - LEVELS.indexOf(UNITS[b].level) || a - b)
