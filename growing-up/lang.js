// Growing up in English, Thai and French. The English text is the key, so index.html and app.js stay readable:
// tx('Edit {0}', 2026) gives the text in the chosen language. test/lang.test.js fails when a text has no translation.
// Column names in the pasted sheet stay English: calc.js matches them, and this file only changes what the page shows.
export const LANGS = ['en', 'th', 'fr'];
export const WORDS = {
  // sign-in and account
  'Checking sign-in…': ['กำลังตรวจสอบการเข้าสู่ระบบ…', 'Vérification de la connexion…'],
  'Sign in with Google': ['เข้าสู่ระบบด้วย Google', 'Se connecter avec Google'],
  'Sign in to open your page. Each account only sees its own figures.': ['เข้าสู่ระบบเพื่อเปิดหน้าของคุณ แต่ละบัญชีเห็นเฉพาะตัวเลขของตัวเอง', 'Connectez-vous pour ouvrir votre page. Chaque compte ne voit que ses propres chiffres.'],
  'Sign out': ['ออกจากระบบ', 'Se déconnecter'],
  'Signed in as': ['เข้าสู่ระบบด้วยบัญชี', 'Connecté en tant que'],
  'Sign-in failed: {0}': ['เข้าสู่ระบบไม่สำเร็จ: {0}', 'Échec de la connexion : {0}'],
  'Your account': ['บัญชีของคุณ', 'Votre compte'],
  'No email on this account': ['บัญชีนี้ไม่มีอีเมล', 'Aucun e-mail sur ce compte'],
  'Loading…': ['กำลังโหลด…', 'Chargement…'],
  "You're offline. Your figures are safe in your account and will show once you're connected.": ['คุณออฟไลน์อยู่ ตัวเลขของคุณยังปลอดภัยในบัญชี และจะแสดงเมื่อเชื่อมต่ออินเทอร์เน็ต', 'Vous êtes hors ligne. Vos chiffres sont en sécurité dans votre compte et s’afficheront une fois connecté.'],
  'Could not load your data: {0}': ['โหลดข้อมูลไม่สำเร็จ: {0}', 'Impossible de charger vos données : {0}'],
  Language: ['ภาษา', 'Langue'],
  'App version': ['เวอร์ชันของแอป', 'Version de l’application'],
  // figures at the top
  'Latest yearly income': ['รายได้ต่อปีล่าสุด', 'Dernier revenu annuel'],
  'Income in {0}, {1}': ['รายได้ปี {0}, {1}', 'Revenu en {0}, {1}'],
  'Average growth per year': ['เติบโตเฉลี่ยต่อปี', 'Hausse moyenne par an'],
  'Total earned so far': ['รายได้รวมทั้งหมด', 'Total gagné à ce jour'],
  'Total earned so far, {0}': ['รายได้รวมทั้งหมด, {0}', 'Total gagné à ce jour, {0}'],
  'Tax about {0} ›': ['ภาษีประมาณ {0} ›', 'Impôt : environ {0} ›'],
  // buttons
  'Add a year': ['เพิ่มปี', 'Ajouter une année'],
  'Add a bonus': ['เพิ่มโบนัส', 'Ajouter un bonus'],
  'Paste from Excel': ['วางจาก Excel', 'Coller depuis Excel'],
  Settings: ['ตั้งค่า', 'Réglages'],
  'Filter by company': ['กรองตามบริษัท', 'Filtrer par entreprise'],
  'All companies': ['ทุกบริษัท', 'Toutes les entreprises'],
  'Show amounts in': ['แสดงจำนวนเงินเป็น', 'Afficher les montants en'],
  'Hide amounts': ['ซ่อนจำนวนเงิน', 'Masquer montants'],
  'Hide details': ['ซ่อนรายละเอียด', 'Masquer détails'],
  'Wage/H, Incentive, Bonus H1, Bonus H2 and Bonus(M)': ['ค่าจ้าง/ชม., เงินจูงใจ, โบนัส H1, โบนัส H2 และโบนัส (เดือน)', 'Salaire/h, Prime, Bonus H1, Bonus H2 et Bonus (mois)'],
  Cancel: ['ยกเลิก', 'Annuler'],
  Close: ['ปิด', 'Fermer'],
  Save: ['บันทึก', 'Enregistrer'],
  'Saving…': ['กำลังบันทึก…', 'Enregistrement…'],
  Saved: ['บันทึกแล้ว', 'Enregistré'],
  'Not saved: {0}': ['บันทึกไม่สำเร็จ: {0}', 'Non enregistré : {0}'],
  // columns
  Year: ['ปี', 'Année'],
  Position: ['ตำแหน่ง', 'Poste'],
  Base: ['เงินเดือนฐาน', 'Base'],
  'Wage/H': ['ค่าจ้าง/ชม.', 'Salaire/h'],
  Incentive: ['เงินจูงใจ', 'Prime'],
  'B.Growth %': ['ฐานโต %', 'Hausse base %'],
  Monthly: ['รวมต่อเดือน', 'Mensuel'],
  'Bonus H1': ['โบนัส H1', 'Bonus H1'],
  'Bonus H2': ['โบนัส H2', 'Bonus H2'],
  'Bonus(M)': ['โบนัส (เดือน)', 'Bonus (mois)'],
  'A.Salary': ['เงินเดือนทั้งปี', 'Salaire annuel'],
  'A.In': ['รายได้ทั้งปี', 'Revenu annuel'],
  'Growth %': ['เติบโต %', 'Hausse %'],
  Age: ['อายุ', 'Âge'],
  Company: ['บริษัท', 'Entreprise'],
  Note: ['หมายเหตุ', 'Note'],
  Ratio: ['สัดส่วน', 'Ratio'],
  'Click a year to edit it and its bonuses. Monthly = base + incentive. A.Salary = monthly × 12. A.In = A.Salary + bonus months × base. Wage/H = base ÷ working hours per month. The current year is green. Years still ahead are yellow.': [
    'กดที่ปีเพื่อแก้ไขปีนั้นและโบนัส รวมต่อเดือน = เงินเดือนฐาน + เงินจูงใจ · เงินเดือนทั้งปี = รวมต่อเดือน × 12 · รายได้ทั้งปี = เงินเดือนทั้งปี + โบนัส (เดือน) × เงินเดือนฐาน · ค่าจ้าง/ชม. = เงินเดือนฐาน ÷ ชั่วโมงทำงานต่อเดือน · ปีปัจจุบันเป็นสีเขียว ปีที่ยังมาไม่ถึงเป็นสีเหลือง',
    'Cliquez sur une année pour la modifier, ainsi que ses bonus. Mensuel = base + prime. Salaire annuel = mensuel × 12. Revenu annuel = salaire annuel + mois de bonus × base. Salaire/h = base ÷ heures de travail par mois. L’année en cours est en vert. Les années à venir sont en jaune.'],
  'Edit {0}': ['แก้ไข {0}', 'Modifier {0}'],
  'Open {0} on LinkedIn': ['เปิด {0} บน LinkedIn', 'Ouvrir {0} sur LinkedIn'],
  'No years yet. Paste your Excel sheet to bring them all in at once, or add them one by one.': ['ยังไม่มีข้อมูล วางตารางจาก Excel เพื่อเพิ่มทุกปีในครั้งเดียว หรือเพิ่มทีละปี', 'Aucune année pour l’instant. Collez votre feuille Excel pour tout ajouter d’un coup, ou ajoutez-les une par une.'],
  // exchange rate
  "Couldn't get today's {0} rate. Enter one in Settings.": ['ดึงอัตราแลกเปลี่ยน {0} ของวันนี้ไม่ได้ ใส่เองได้ในตั้งค่า', 'Impossible d’obtenir le taux {0} du jour. Saisissez-en un dans les réglages.'],
  "Couldn't get today's {0} rate. Try again later.": ['ดึงอัตราแลกเปลี่ยน {0} ของวันนี้ไม่ได้ ลองใหม่ภายหลัง', 'Impossible d’obtenir le taux {0} du jour. Réessayez plus tard.'],
  'from Settings': ['จากตั้งค่า', 'des réglages'],
  "today's rate": ['อัตราวันนี้', 'taux du jour'],
  ', used for every year': [' ใช้กับทุกปี', ', utilisé pour toutes les années'],
  ', except years with their own rate': [' ยกเว้นปีที่ใส่อัตราไว้เอง', ', sauf les années ayant leur propre taux'],
  'Growth stays based on {0}.': ['การเติบโตยังคำนวณจาก {0}', 'La hausse reste calculée en {0}.'],
  // one year
  'Base per month,': ['เงินเดือนฐานต่อเดือน,', 'Base par mois,'],
  'Incentive per month,': ['เงินจูงใจต่อเดือน,', 'Prime par mois,'],
  'Bonus, in months of base': ['โบนัส (กี่เดือนของเงินเดือนฐาน)', 'Bonus, en mois de base'],
  '1 USD that year': ['1 USD ในปีนั้น', '1 USD cette année-là'],
  '1 USD that year, in {0}': ['1 USD ในปีนั้น เป็น {0}', '1 USD cette année-là, en {0}'],
  '{0} (from Settings)': ['{0} (จากตั้งค่า)', '{0} (des réglages)'],
  "Today's rate": ['อัตราวันนี้', 'Taux du jour'],
  Bonuses: ['โบนัส', 'Bonus'],
  'Bonus months are added up from the bonuses below.': ['จำนวนเดือนโบนัสรวมจากโบนัสด้านล่าง', 'Les mois de bonus sont additionnés à partir des bonus ci-dessous.'],
  'None yet.': ['ยังไม่มี', 'Aucun pour l’instant.'],
  'Delete year': ['ลบปีนี้', 'Supprimer l’année'],
  'Enter a year such as 2020.': ['ใส่ปี ค.ศ. เช่น 2020', 'Entrez une année, par exemple 2020.'],
  '{0} is already in the table. Click it there to edit it.': ['มีปี {0} ในตารางแล้ว กดที่ปีนั้นเพื่อแก้ไข', '{0} est déjà dans le tableau. Cliquez dessus pour la modifier.'],
  Bonus: ['โบนัส', 'Bonus'],
  'The exchange rate': ['อัตราแลกเปลี่ยน', 'Taux de change'],
  '{0} must be a number.': ['{0} ต้องเป็นตัวเลข', '« {0} » doit être un nombre.'],
  'The exchange rate must be above 0.': ['อัตราแลกเปลี่ยนต้องมากกว่า 0', 'Le taux de change doit être supérieur à 0.'],
  'Enter the base too: income is worked out from it.': ['ใส่เงินเดือนฐานด้วย เพราะใช้คำนวณรายได้', 'Entrez aussi la base : le revenu est calculé à partir d’elle.'],
  "Delete {0}? This can't be undone.": ['ลบปี {0} ไหม เรียกคืนไม่ได้', 'Supprimer {0} ? Cette action est irréversible.'],
  "Delete {0} and its bonus? This can't be undone.": ['ลบปี {0} และโบนัสของปีนั้นไหม เรียกคืนไม่ได้', 'Supprimer {0} et son bonus ? Cette action est irréversible.'],
  "Delete {0} and its {1} bonuses? This can't be undone.": ['ลบปี {0} และโบนัส {1} รายการไหม เรียกคืนไม่ได้', 'Supprimer {0} et ses {1} bonus ? Cette action est irréversible.'],
  // one bonus
  Half: ['ครึ่งปี', 'Semestre'],
  'H1 or H2. Other labels, such as M2, are fine.': ['H1 หรือ H2 จะใช้ชื่ออื่น เช่น M2 ก็ได้', 'H1 ou H2. D’autres libellés, comme M2, conviennent aussi.'],
  'B.Salary per month,': ['เงินเดือนที่ใช้คิดโบนัส ต่อเดือน,', 'Salaire de base par mois,'],
  'B.Salary': ['เงินเดือนที่ใช้คิดโบนัส', 'Salaire de base'],
  'Bonus amount,': ['จำนวนโบนัส,', 'Montant du bonus,'],
  'Edit {0} {1} bonus': ['แก้ไขโบนัส {0} {1}', 'Modifier le bonus {0} {1}'],
  'Delete bonus': ['ลบโบนัส', 'Supprimer le bonus'],
  'Enter the half, such as H1.': ['ใส่ครึ่งปี เช่น H1', 'Entrez le semestre, par exemple H1.'],
  'B.Salary must be a number above 0.': ['เงินเดือนที่ใช้คิดโบนัสต้องเป็นตัวเลขมากกว่า 0', 'Le salaire de base doit être un nombre supérieur à 0.'],
  "Delete the {0} {1} bonus? This can't be undone.": ['ลบโบนัส {0} {1} ไหม เรียกคืนไม่ได้', 'Supprimer le bonus {0} {1} ? Cette action est irréversible.'],
  // settings
  'Birth year': ['ปีเกิด (ค.ศ.)', 'Année de naissance'],
  'Used for the Age column.': ['ใช้กับคอลัมน์อายุ', 'Pour la colonne Âge.'],
  Currency: ['สกุลเงิน', 'Devise'],
  'Three letters, such as THB.': ['ตัวอักษรสามตัว เช่น THB', 'Trois lettres, par exemple THB.'],
  '1 USD equals': ['1 USD เท่ากับ', '1 USD vaut'],
  "For USD amounts in years without their own rate. Leave empty to use today's rate.": ['ใช้แสดงเป็น USD ในปีที่ไม่ได้ใส่อัตราไว้ เว้นว่างเพื่อใช้อัตราวันนี้', 'Pour les montants en USD des années sans taux propre. Laissez vide pour utiliser le taux du jour.'],
  'Working hours per month': ['ชั่วโมงทำงานต่อเดือน', 'Heures de travail par mois'],
  'Used for the Wage/H column.': ['ใช้กับคอลัมน์ค่าจ้าง/ชม.', 'Pour la colonne Salaire/h.'],
  'LinkedIn pages': ['หน้า LinkedIn', 'Pages LinkedIn'],
  "Paste a company's LinkedIn address to turn its name into a link.": ['วางลิงก์ LinkedIn ของบริษัท เพื่อให้ชื่อบริษัทกดเปิดได้', 'Collez l’adresse LinkedIn d’une entreprise pour faire de son nom un lien.'],
  'Enter a birth year such as 1990.': ['ใส่ปีเกิด ค.ศ. เช่น 1990', 'Entrez une année de naissance, par exemple 1990.'],
  'Currency is three letters, such as THB.': ['สกุลเงินเป็นตัวอักษรสามตัว เช่น THB', 'La devise s’écrit en trois lettres, par exemple THB.'],
  'The exchange rate must be a number above 0.': ['อัตราแลกเปลี่ยนต้องเป็นตัวเลขมากกว่า 0', 'Le taux de change doit être un nombre supérieur à 0.'],
  'Working hours must be a number above 0.': ['ชั่วโมงทำงานต้องเป็นตัวเลขมากกว่า 0', 'Les heures de travail doivent être un nombre supérieur à 0.'],
  "That isn't a LinkedIn address for {0}. It should look like linkedin.com/company/name.": ['ลิงก์ของ {0} ไม่ใช่ลิงก์ LinkedIn ควรเป็นแบบ linkedin.com/company/name', 'Ce n’est pas une adresse LinkedIn pour {0}. Elle doit ressembler à linkedin.com/company/nom.'],
  // tax
  'Income tax': ['ภาษีเงินได้', 'Impôt sur le revenu'],
  'Income tax for {0}, THB': ['ภาษีเงินได้ปี {0}, THB', 'Impôt sur le revenu {0}, THB'],
  Income: ['รายได้', 'Revenu'],
  Expenses: ['ค่าใช้จ่าย', 'Frais'],
  'Personal allowance': ['ค่าลดหย่อนส่วนตัว', 'Abattement personnel'],
  'Your deductions': ['ค่าลดหย่อนของคุณ', 'Vos déductions'],
  'Taxable income': ['เงินได้สุทธิ', 'Revenu imposable'],
  'Tax for the year': ['ภาษีทั้งปี', 'Impôt de l’année'],
  'Share of your income': ['คิดเป็นสัดส่วนของรายได้', 'Part de votre revenu'],
  'Left after tax': ['เหลือหลังหักภาษี', 'Reste après impôt'],
  'Left per month, on average': ['เหลือเฉลี่ยต่อเดือน', 'Reste par mois, en moyenne'],
  'What does this mean? {0}': ['คำอธิบาย: {0}', 'Explication : {0}'],
  'Every employee can take off half their income, up to 100,000 THB, for expenses.': ['พนักงานทุกคนหักค่าใช้จ่ายได้ครึ่งหนึ่งของรายได้ สูงสุด 100,000 บาท', 'Chaque salarié peut déduire la moitié de son revenu, jusqu’à 100 000 THB, pour ses frais.'],
  'A fixed 60,000 THB that every taxpayer can take off.': ['ผู้เสียภาษีทุกคนหักได้คนละ 60,000 บาท', 'Un montant fixe de 60 000 THB que chaque contribuable peut déduire.'],
  'Your income minus expenses, the personal allowance and your own deductions. Only this part is taxed.': ['รายได้หลังหักค่าใช้จ่าย ค่าลดหย่อนส่วนตัว และค่าลดหย่อนของคุณ ภาษีคิดจากส่วนนี้เท่านั้น', 'Votre revenu moins les frais, l’abattement personnel et vos déductions. Seule cette partie est imposée.'],
  'How much of your whole income goes to tax: {0} ÷ {1} = {2}. It is lower than your top rate because each rate only applies to its own part of your income.': ['รายได้ทั้งหมดของคุณเสียภาษีไปเท่าไร: {0} ÷ {1} = {2} ตัวเลขนี้ต่ำกว่าอัตราภาษีสูงสุดของคุณ เพราะแต่ละอัตราใช้กับรายได้เฉพาะช่วงของมัน', 'La part de votre revenu total qui part en impôt : {0} ÷ {1} = {2}. Elle est inférieure à votre taux le plus élevé, car chaque taux ne s’applique qu’à sa propre tranche de revenu.'],
  Rate: ['อัตรา', 'Taux'],
  'Your tax': ['ภาษีของคุณ', 'Votre impôt'],
  'Over {0}': ['เกิน {0}', 'Plus de {0}'],
  "Amounts for the whole year, in THB. Enter only what you are allowed to deduct: legal limits aren't checked here.": ['ใส่ยอดทั้งปีเป็นบาท ใส่เฉพาะที่คุณมีสิทธิ์ลดหย่อน เพราะแอปไม่ได้ตรวจเพดานตามกฎหมาย', 'Montants pour toute l’année, en THB. N’entrez que ce que vous avez le droit de déduire : les plafonds légaux ne sont pas vérifiés ici.'],
  'Social security': ['ประกันสังคม', 'Sécurité sociale'],
  'At most 10,500 in 2026.': ['ไม่เกิน 10,500 ในปี 2026', '10 500 au maximum en 2026.'],
  'Provident fund': ['กองทุนสำรองเลี้ยงชีพ', 'Fonds de prévoyance'],
  'Life and health insurance': ['ประกันชีวิตและประกันสุขภาพ', 'Assurances vie et santé'],
  Family: ['ครอบครัว', 'Famille'],
  'Spouse, children, parents.': ['คู่สมรส บุตร พ่อแม่', 'Conjoint, enfants, parents.'],
  Other: ['อื่น ๆ', 'Autres'],
  'RMF, Thai ESG, home loan interest, donations and so on, added together.': ['RMF, Thai ESG, ดอกเบี้ยบ้าน, เงินบริจาค ฯลฯ รวมกัน', 'RMF, Thai ESG, intérêts du prêt immobilier, dons, etc., additionnés.'],
  "An estimate with Thailand's 2026 rates. Every employee gets 50% of income, up to 100,000, for expenses and a 60,000 personal allowance. Income is taken as the amount before tax.": ['เป็นการประมาณด้วยอัตราภาษีไทยปี 2026 พนักงานทุกคนหักค่าใช้จ่ายได้ 50% ของรายได้ สูงสุด 100,000 และค่าลดหย่อนส่วนตัว 60,000 โดยถือว่ารายได้เป็นยอดก่อนหักภาษี', 'Estimation selon les taux thaïlandais de 2026. Chaque salarié déduit 50 % de son revenu, jusqu’à 100 000, pour ses frais, plus un abattement personnel de 60 000. Le revenu est considéré avant impôt.'],
  'Deductions must be numbers, 0 or more.': ['ค่าลดหย่อนต้องเป็นตัวเลขตั้งแต่ 0 ขึ้นไป', 'Les déductions doivent être des nombres, 0 ou plus.'],
  // paste
  'In your sheet, select one table from its Year title down to the last row, copy, then paste here': ['ในไฟล์ของคุณ เลือกหนึ่งตารางตั้งแต่หัวคอลัมน์ Year ถึงแถวสุดท้าย คัดลอก แล้ววางที่นี่', 'Dans votre feuille, sélectionnez un tableau, du titre Year jusqu’à la dernière ligne, copiez, puis collez ici'],
  'Add to my page': ['เพิ่มลงในหน้าของฉัน', 'Ajouter à ma page'],
  '1 bonus found:': ['พบโบนัส 1 รายการ:', '1 bonus trouvé :'],
  '{0} bonuses found:': ['พบโบนัส {0} รายการ:', '{0} bonus trouvés :'],
  '1 year found:': ['พบ 1 ปี:', '1 année trouvée :'],
  '{0} years found:': ['พบ {0} ปี:', '{0} années trouvées :'],
  'Replaces all the bonuses you have for {0}.': ['จะแทนที่โบนัสทั้งหมดของปี {0}', 'Remplace tous vos bonus pour {0}.'],
  'Replaces what you have for {0}.': ['จะแทนที่ข้อมูลเดิมของปี {0}', 'Remplace vos données pour {0}.'],
  'Working hours per month: {0}, from the Wage/H column.': ['ชั่วโมงทำงานต่อเดือน: {0} จากคอลัมน์ Wage/H', 'Heures de travail par mois : {0}, d’après la colonne Wage/H.'],
  'Birth year {0}, from the Age column.': ['ปีเกิด {0} จากคอลัมน์ Age', 'Année de naissance {0}, d’après la colonne Age.'],
  '{0} is calculated differently in your sheet. In {1} it says {2}; here it will be {3}.': ['{0} ในไฟล์ของคุณคำนวณต่างจากที่นี่ ปี {1} ในไฟล์เป็น {2} แต่ที่นี่จะเป็น {3}', '« {0} » est calculé autrement dans votre feuille. En {1}, elle indique {2} ; ici, ce sera {3}.'],
  '{0} rows differ.': ['ต่างกัน {0} แถว', '{0} lignes diffèrent.'],
  'No filled-in bonuses found. Copy the rows with their B.Salary and Bonus figures.': ['ไม่พบโบนัสที่กรอกไว้ คัดลอกแถวที่มีตัวเลข B.Salary และ Bonus มาด้วย', 'Aucun bonus rempli trouvé. Copiez les lignes avec leurs chiffres B.Salary et Bonus.'],
  'No filled-in years found. Copy the rows with the Year column included.': ['ไม่พบปีที่กรอกไว้ คัดลอกแถวโดยรวมคอลัมน์ Year มาด้วย', 'Aucune année remplie trouvée. Copiez les lignes avec la colonne Year.'],
};

let lang = 'en';
export function translate(to, text, ...args) {
  let s = (Object.hasOwn(WORDS, text) && WORDS[text][LANGS.indexOf(to) - 1]) || text;
  // French keeps : ; ? ! » and « on the same line as their word.
  if (to === 'fr') s = s.replace(/ ([:;?!»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
  return s.replace(/\{(\d)\}/g, (_, i) => args[i]);
}
export const tx = (text, ...args) => translate(lang, text, ...args);
export const language = () => lang;

// The other apps only know "th" and "en" (shared/sharedLang.js). French is kept under a key of our own, so choosing it here
// doesn't change them; choosing Thai or English is shared as usual.
const SHARED = 'lang', OWN = 'growingup_lang';
function saved() {
  try {
    if (localStorage.getItem(OWN) === 'fr') return 'fr';
    return localStorage.getItem(SHARED) === 'th' ? 'th' : 'en';
  } catch { return 'en'; } // storage blocked
}

const spots = []; // the fixed texts of index.html: [node, attribute or null, English text]
function put() {
  document.documentElement.lang = lang;
  for (const [node, attr, en] of spots) {
    if (attr) node.setAttribute(attr, tx(en));
    else node.nodeValue = node.nodeValue.replace(/^(\s*).*?(\s*)$/s, (_, a, b) => a + tx(en) + b);
  }
}
export function setLanguage(to) {
  lang = LANGS.includes(to) ? to : 'en';
  try {
    if (lang === 'fr') localStorage.setItem(OWN, 'fr');
    else { localStorage.removeItem(OWN); localStorage.setItem(SHARED, lang); }
  } catch { /* storage blocked: applies until the page is reloaded */ }
  put();
}

if (typeof document !== 'undefined') {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const en = walk.currentNode.nodeValue.trim(); if (Object.hasOwn(WORDS, en)) spots.push([walk.currentNode, null, en]); }
  for (const attr of ['aria-label', 'title']) {
    for (const el of document.body.querySelectorAll(`[${attr}]`)) { const en = el.getAttribute(attr); if (Object.hasOwn(WORDS, en)) spots.push([el, attr, en]); }
  }
  lang = saved();
  put();
}
