/* World Academy — 200 Unique Facts & Sentences Generator per Country (stored in localStorage) */
(function () {
  "use strict";

  const FACT_STORAGE_PREFIX = "wa_country_facts_v1_";
  const CATEGORIES = [
    "Tarix",
    "Geografiya",
    "Madaniyat",
    "Tabiat",
    "Til va Muloqot",
    "Oshxona",
    "Sayohat",
    "Me'morchilik",
    "Iqtisodiyot",
    "Qiziqarli faktlar"
  ];

  function hashSeed(input) {
    const str = String(input || "wa");
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeFactsForCountry(country) {
    const name = country.uzName || country.name || "Bu davlat";
    const enName = country.name || name;
    const capital = country.capital || "markaziy shahri";
    const region = country.region || "dunyo";
    const lang = country.lang || "mahalliy til";
    const currency = country.currency || "milliy valyuta";
    const greeting = country.greeting || "Salom!";
    const thanks = country.thanks || "Rahmat";
    const bye = country.bye || "Xayr";
    const lat = Number(country.lat ?? 0).toFixed(1);
    const lon = Number(country.lon ?? 0).toFixed(1);
    const hemiNS = Number(country.lat ?? 0) >= 0 ? "shimoliy" : "janubiy";
    const hemiEW = Number(country.lon ?? 0) >= 0 ? "sharqiy" : "g'arbiy";
    const seed = hashSeed(`${country.id}-${enName}-${capital}`);

    const templates = {
      "Tarix": [
        `${name} tarixi ${region} mintaqasidagi muhim sivilizatsiyalar kesishmasida shakllangan.`,
        `${capital} shahri uzoq davrlar davomida ${name}ning siyosiy va madaniy markazi sifatida rivojlangan.`,
        `${name} (${enName}) hududidagi qadimiy yodgorliklar o'tmishdagi savdo va hunarmandchilikdan dalolat beradi.`,
        `${name}da milliy davlatchilik an'analari asrlar davomida bosqichma-bosqich boyib borgan.`,
        `Tarixiy manbalarda ${region} bo'ylab o'tgan yo'llar ${name} taraqqiyotiga kuchli ta'sir ko'rsatgani qayd etilgan.`,
        `${name} muzeylarida qadimiy tangalar, qo'lyozmalar va an'anaviy liboslar kolleksiyalari saqlanadi.`,
        `${capital} atrofidagi eski mahallalar shaharning tarixiy qiyofasini yaqqol aks ettiradi.`,
        `${name} xalqining og'zaki ijodi va dostonlari muhim tarixiy voqealarni avlodlarga yetkazgan.`,
        `${name}da ta'lim va ilm-fan tarixi ko'plab mashhur arboblar nomi bilan chambarchas bog'liq.`,
        `Zamonaviy ${name} tarixiy merosni asrash bilan birga innovatsion rivojlanishga intilmoqda.`,
        `${name}ning ${region}dagi qo'shni davlatlar bilan aloqalari madaniy almashinuvni kuchaytirgan.`,
        `Arxeologik topilmalar ${name} hududida qadimdan aholi yashab kelganini ko'rsatadi.`,
        `${name} milliy bayramlari ko'pincha tarixiy g'alabalar va muhim sanalarga bag'ishlanadi.`,
        `${capital}dagi markaziy maydonlar muhim tarixiy qarorlar va tantanalarga guvoh bo'lgan.`,
        `${name} adabiyoti o'z davrining ijtimoiy hayoti va qadriyatlarini chuqur tasvirlaydi.`,
        `${name}da qadimiy me'moriy maktablar va ustachilik sulolalari shakllangan.`,
        `${region} tarixini o'rganishda ${name}ning geografik o'rni hal qiluvchi ahamiyatga ega.`,
        `${name}ning davlat ramzlari mamlakat tarixi, tabiati va birlik g'oyasini ifodalaydi.`,
        `${name}da tarixiy arxivlar va kutubxonalar ilmiy tadqiqotchilar uchun muhim manba hisoblanadi.`,
        `Har bir tarixiy bosqich ${name}ning bugungi zamonaviy qiyofasida o'z izini qoldirgan.`
      ],
      "Geografiya": [
        `${name} ${region} mintaqasida joylashgan bo'lib, poytaxti ${capital} shahridir.`,
        `${name}ning geografik koordinatalari taxminan ${Math.abs(lat)}° ${hemiNS} kenglik va ${Math.abs(lon)}° ${hemiEW} uzunlikka to'g'ri keladi.`,
        `${name} (${enName}) ${hemiNS} yarimsharda joylashgani sababli fasllar almashinuvi o'ziga xos kechadi.`,
        `${capital} shahri mamlakatning asosiy transport va logistika tugunlaridan biri hisoblanadi.`,
        `${name} hududida tabiiy relyef shakllari mintaqaning geografik xususiyatlarini belgilaydi.`,
        `${name}ning iqlim sharoiti qishloq xo'jaligi va turizm mavsumlariga bevosita ta'sir qiladi.`,
        `Xaritada ${name}ni topishda uning ${region} qismidagi strategik joylashuviga e'tibor beriladi.`,
        `${name}da ichki hududlar o'rtasidagi masofalar transport tarmoqlari orqali bog'langan.`,
        `${name}ning vaqt mintaqasi ${capital} shahri bo'yicha belgilanadi.`,
        `${name} geografiyasi shaharsozlik va aholi joylashuvida muhim rol o'ynaydi.`,
        `${region} xaritasini o'rganuvchi o'quvchilar uchun ${name} asosiy tayanch davlatlardan biridir.`,
        `${name}da tog', tekislik yoki sohilbo'yi zonalarining uyg'unligi kuzatilishi mumkin.`,
        `${name}ning ma'muriy hududlari o'ziga xos mahalliy geografik xususiyatlarga ega.`,
        `${name} hududidagi suv resurslari ekologiya va kundalik hayot uchun muhim ahamiyatga ega.`,
        `${capital}dan boshqa yirik shaharlarga yo'nalishlar asosiy magistrallar orqali o'tadi.`,
        `${name}ning geografik joylashuvi xalqaro savdo aloqalarini osonlashtiradi.`,
        `Dunyoning 3D globusida ${name} nuqtasi (${lat}, ${lon}) koordinatalarida belgilanadi.`,
        `${name} tabiati va iqlimi kenglik bo'yicha o'zgarib borishi bilan diqqatga sazovor.`,
        `${name}da quyosh chiqishi va botishi vaqtlari yil fasllariga qarab sezilarli farq qiladi.`,
        `${name} hududini o'rganish ${region}ning umumiy geografiyasini tushunishga yordam beradi.`
      ],
      "Madaniyat": [
        `${name} madaniyatida mehmondo'stlik va kattalarga hurmat muhim qadriyat sanaladi.`,
        `${name}da ${lang} madaniy merosning asosiy ko'rinishlaridan biri hisoblanadi.`,
        `${name}ning an'anaviy musiqasi va raqslari milliy bayramlarda keng ijro etiladi.`,
        `${capital}dagi teatrlar, galereyalar va madaniyat markazlari san'at ixlosmandlarini birlashtiradi.`,
        `${name}da hunarmandchilik mahsulotlari sayyohlar uchun eng mashhur esdalik sovg'alaridandir.`,
        `An'anaviy naqshlar va ranglar ${name}ning milliy liboslarida alohida ma'no kasb etadi.`,
        `${name}da oilaviy qadriyatlar va jamoaviy birdamlik kundalik hayotda yaqqol seziladi.`,
        `${name} adabiyoti va she'riyati xalqning dunyoqarashini nozik tarzda ifodalaydi.`,
        `${region} madaniy xilma-xilligida ${name}ning o'ziga xos uslubi ajralib turadi.`,
        `${name}da kino va zamonaviy san'at sohalari yosh ijodkorlar tufayli rivojlanmoqda.`,
        `Milliy bayramlar va festivallar ${name} aholisini quvonchli muhitda birlashtiradi.`,
        `${name}da choyxona, qahvaxona yoki sayilgoh madaniyati muloqot maskani sifatida qadrlanadi.`,
        `${name}ning xalq ertaklari va maqollari hayotiy donishmandlikni o'rgatadi.`,
        `${capital}da xalqaro ko'rgazmalar va madaniy tadbirlar tez-tez tashkil etiladi.`,
        `${name}da zamonaviy turmush tarzi an'anaviy urf-odatlar bilan uyg'unlashgan.`,
        `${name} xalqining qo'shiqchilik san'ati turli marosimlarda o'zgacha ruh bag'ishlaydi.`,
        `${name}dagi sport turlari va o'yinlar milliy faxr tuyg'usini kuchaytiradi.`,
        `Mahalliy etiket qoidalarini bilish ${name}ga tashrif buyurganlar uchun katta hurmat belgisidir.`,
        `${name}da tasviriy san'at va fotografiya orqali milliy tabiat go'zalligi yoritiladi.`,
        `${name} madaniyatini chuqur anglash uchun mahalliy festival va bozorlarni ko'rish tavsiya etiladi.`
      ],
      "Tabiat": [
        `${name}ning tabiiy landshaftlari ${region} ekotizimining muhim qismini tashkil etadi.`,
        `${name}da o'simlik va hayvonot dunyosini asrash uchun qo'riqxonalar va milliy bog'lar faoliyat yuritadi.`,
        `${name}ning iqlim xususiyatlari sayohat uchun eng qulay faslni tanlashda yordam beradi.`,
        `${capital} atrofidagi yashil hududlar va bog'lar shahar aholisi uchun dam olish maskanidir.`,
        `${name}da bahor va kuz fasllari tabiat manzaralarini suratga olish uchun ayniqsa jozibador.`,
        `${name} hududidagi ekoturizm yo'nalishlari tabiatga zarar yetkazmasdan sayohat qilishga qaratilgan.`,
        `${name}ning toza havoli tabiiy maskanlari piyoda sayr qilishni sevuvchilar uchun qulay.`,
        `Qushlar va noyob jonivorlarni kuzatish ${name} tabiatining qiziqarli jihatlaridan biridir.`,
        `${name}da suv havzalari va yashil vodiylar mahalliy mikroiqlimni yumshatadi.`,
        `${name}ning fasllararo ob-havo o'zgarishi kiyim va sayohat rejasini oldindan tuzishni talab qiladi.`,
        `${region} bo'ylab biologik xilma-xillikni saqlashda ${name}ning ekologik loyihalari muhim.`,
        `${name}da quyosh botishi manzaralari ochiq maydonlar va baland nuqtalardan ajoyib ko'rinadi.`,
        `Mahalliy aholi tabiat boyliklaridan oqilona foydalanish va qayta tiklanuvchi energiyaga e'tibor bermoqda.`,
        `${name}dagi tabiat yodgorliklari geografiya darslarida alohida misol sifatida o'rganiladi.`,
        `${name} bo'ylab safar qilishda suv va quyoshdan himoya vositalarini olib yurish foydali.`,
        `${name}ning tabiiy resurslari qishloq xo'jaligi va ichki ishlab chiqarishni qo'llab-quvvatlaydi.`,
        `${name}da yulduzli osmonni shahardan uzoqroq hududlarda yanada tiniq ko'rish mumkin.`,
        `${name} ekotizimlari ilmiy tadqiqotchilar va sayyohlar e'tiborini tortib keladi.`,
        `Yashil shaharsozlik g'oyalari ${capital}dagi yangi loyihalarda tobora keng qo'llanilmoqda.`,
        `${name} tabiatini asrash kelajak avlodlar uchun eng muhim mas'uliyatlardan biridir.`
      ],
      "Til va Muloqot": [
        `${name}da asosiy muloqot tili sifatida ${lang} keng qo'llaniladi.`,
        `${name}da salomlashish uchun ko'pincha "${greeting}" iborasi ishlatiladi.`,
        `Minnatdorchilik bildirishda mahalliy tilda "${thanks}" so'zini aytish iliq taassurot qoldiradi.`,
        `Xayrlashish chog'ida "${bye}" deyish ${name}da xushmuomalalik belgisi sanaladi.`,
        `${name}ga sayohatdan oldin ${lang} bo'yicha 15–20 ta asosiy so'zni yodlash juda foydali.`,
        `${capital}dagi turizm hududlarida asosiy inglizcha so'zlar ham muloqotda yordam berishi mumkin.`,
        `${lang} talaffuzini to'g'ri o'rganish uchun so'zlarni baland ovozda takrorlash tavsiya etiladi.`,
        `${name}da raqamlar, narxlar va yo'nalish so'rash iboralarini bilish xaridda qulaylik beradi.`,
        `Suhbat boshlashda tabassum bilan "${greeting}" deyish ishonchni oshiradi.`,
        `${lang} tilidagi kundalik iboralar mamlakat madaniyatini chuqurroq tushunishga yo'l ochadi.`,
        `World Academy lug'atida ${name} bilan bog'liq talaffuz mashqlarini tinglash mumkin.`,
        `${name}da xat va rasmiy murojaatlarda odobli murojaat shakllari qo'llaniladi.`,
        `Muloqot paytida mahalliy tilni hurmat qilish mezbonlarning mehmondo'stligini oshiradi.`,
        `${lang} yozuvi va talaffuzi orasidagi farqlarni amaliyot orqali tez o'zlashtirish mumkin.`,
        `${name} bo'yicha yangi so'zlarni flashcards usulida takrorlash eslab qolishni tezlashtiradi.`,
        `${capital}da ko'cha belgilari va e'lonlarda asosan ${lang} ishlatiladi.`,
        `Restoran va mehmonxonada "${thanks}" iborasi minnatdorchilikni ifodalashning eng sodda usulidir.`,
        `${name} til muhitida qisqa dialoglar tuzib mashq qilish nutq ravonligini oshiradi.`,
        `Har kuni ${lang} bo'yicha 5 ta yangi so'z o'rganish bir oyda 150 ta so'z degani.`,
        `Til o'rganish ${name} aholisi bilan samimiy do'stlik o'rnatishga yordam beradi.`
      ],
      "Oshxona": [
        `${name} milliy oshxonasi ${region} mintaqasiga xos ziravor va masalliqlardan foydalanadi.`,
        `${capital}dagi mahalliy bozorlar yangi meva-sabzavot va ziravorlar bilan ajralib turadi.`,
        `${name}da oilaviy dasturxon atrofida yig'ilish muhim madaniy an'ana sanaladi.`,
        `Mahalliy non, sho'rva va issiq taomlar ${name} oshxonasining asosini tashkil etadi.`,
        `${name}ning an'anaviy ichimliklari mehmon kutishda alohida o'rin tutadi.`,
        `Milliy shirinliklar va pishiriqlar ${name} bayramlarining bezagidir.`,
        `${name}da ko'cha taomlari sayyohlar uchun mahalliy ta'mlarni tez sinab ko'rish imkonini beradi.`,
        `Mahalliy restoranlarda menyu tanlashda ${currency} valyutasidagi narxlarga e'tibor bering.`,
        `${name} oshxonasida mavsumiy mahsulotlardan tayyorlangan taomlar ayniqsa mazali bo'ladi.`,
        `${capital}da zamonaviy kafelar bilan birga an'anaviy taomxonalar ham juda mashhur.`,
        `Mehmon uchun dasturxon yozish ${name}da hurmat va saxovat ramzi hisoblanadi.`,
        `${name}da nonushta odati kunni quvvat bilan boshlashga moslashgan.`,
        `Ziravorlar muvozanati ${name} taomlariga o'ziga xos hid va ta'm bag'ishlaydi.`,
        `${name}ga sayohat qilganda mahalliy oshpazlar tayyorlagan milliy taomlarni tatib ko'rish tavsiya etiladi.`,
        `${name}dagi oziq-ovqat festivallari milliy taomlarni dunyoga tanitishga xizmat qiladi.`,
        `Ichimlik va taom buyurtma qilishda "${thanks}" so'zini ishlatish yoqimli odatdir.`,
        `${name}da choy yoki qahva damlash usullari avloddan avlodga o'tib keladi.`,
        `Mahalliy mahsulotlar asosida tayyorlangan uy taomlari ${name}ning haqiqiy ta'mini ko'rsatadi.`,
        `${name} oshxonasi tarixi savdo yo'llari orqali kirib kelgan masalliqlar bilan boyigan.`,
        `Sog'lom ovqatlanish va yangi sabzavotlar ${name} dasturxonida muhim o'rin tutadi.`
      ],
      "Sayohat": [
        `${name}ga sayohatni rejalashtirishda poytaxt ${capital} eng qulay boshlang'ich nuqta hisoblanadi.`,
        `${name}da hisob-kitoblar asosan ${currency} valyutasida amalga oshiriladi.`,
        `${name} bo'ylab sayohat qilishdan oldin ob-havo va mahalliy bayramlar taqvimini tekshirish foydali.`,
        `${capital}da jamoat transporti, taksi va piyoda sayr yo'nalishlari sayyohlarga qulaylik yaratadi.`,
        `${name}ning mashhur joylarini ertalabki soatlarda ziyorat qilish tinch va yoqimli bo'ladi.`,
        `Sayohat paytida pasport, sug'urta va zarur raqamlarni zaxira nusxada saqlash muhim.`,
        `${name}dagi mahalliy gidlar tarixiy joylar haqida ko'plab qiziqarli tafsilotlarni aytib beradi.`,
        `${name}ga tashrif buyurganlar uchun offline xarita va tarjimon ilovalari katta yordam beradi.`,
        `Xarid qilayotganda narxni ${currency}da aniqlashtirib olish tushunmovchiliklarning oldini oladi.`,
        `${name}da fotoapparat yoki telefon uchun zaryadlagich va adapter olib yurish tavsiya etiladi.`,
        `${capital} aeroporti va vokzali xalqaro hamda ichki yo'nalishlarni bog'laydi.`,
        `${name}dagi mehmonxona va hostellarni yuqori mavsumdan oldin band qilish foydaliroq.`,
        `Mahalliy urf-odatlarni hurmat qilish ${name}da yoqimli sayohat garovidir.`,
        `${name}da diqqatga sazovor joylarga kirish chiptalarini oldindan tekshirish vaqtni tejaydi.`,
        `Sayohat marshrutiga tarixiy joylar bilan birga tabiat maskanlarini ham qo'shing.`,
        `${name}dagi kichik shaharlar va qishloqlar haqiqiy milliy muhitni his qilish imkonini beradi.`,
        `${name}ga qisqa tashrifda ham asosiy muzey va markaziy maydonlarni ko'rib ulgurish mumkin.`,
        `Sayohat davomida mahalliy xavfsizlik qoidalariga amal qilish muhim.`,
        `Esdalik uchun ${name}da tayyorlangan hunarmandchilik buyumlarini tanlash yaxshi g'oya.`,
        `World Academy'ning "Joylar" sahifasida ${name} bo'yicha 200 ta fakt va matn jamlangan.`
      ],
      "Me'morchilik": [
        `${capital} shahrida zamonaviy binolar va tarixiy inshootlar bir-birini to'ldirib turadi.`,
        `${name} me'morchiligi ${region} iqlimi va mahalliy qurilish materiallariga moslashgan.`,
        `${name}dagi qadimiy ibodatxona, qal'a yoki saroylar ustalar mahoratini ko'rsatadi.`,
        `Milliy me'moriy bezaklar ${name} binolarining fasadlarida o'ziga xos uslub yaratadi.`,
        `${name}da markaziy maydonlar va keng xiyobonlar shahar rejasining muhim qismidir.`,
        `Ko'priklar, minoralar va zamonaviy majmualar ${capital}ning ko'rkini belgilaydi.`,
        `${name}dagi tarixiy binolarni ta'mirlash va saqlashga katta e'tibor qaratiladi.`,
        `Yangi turar-joy va ofis binolarida energiya tejamkor me'moriy yechimlar qo'llanilmoqda.`,
        `${name}ning eski shahar qismlarida tor ko'chalar va an'anaviy hovlilar saqlanib qolgan.`,
        `Kechki yoritish tizimlari ${capital}dagi mashhur obidalarni yanada jozibador ko'rsatadi.`,
        `${name} me'moriy yodgorliklari foto va video sayohatchilar uchun sevimli manzildir.`,
        `Mahalliy qurilish an'analari tabiiy shamollatish va yorug'likdan unumli foydalanadi.`,
        `${name}dagi kutubxona va muzey binolari o'ziga xos dizayni bilan ajralib turadi.`,
        `${region} me'morchilik tarixini o'rganishda ${name} namunalari muhim o'rin tutadi.`,
        `${name}da zamonaviy shahar transport bekatlari ham estetik ko'rinishda qurilmoqda.`,
        `An'anaviy yog'och, tosh yoki g'isht o'ymakorligi ${name} binolariga nafislik bag'ishlaydi.`,
        `${capital}dagi baland kuzatuv nuqtalari shahar me'morchiligini yaxlit ko'rish imkonini beradi.`,
        `${name}da jamoat parklari va me'moriy haykallar shahar muhitini boyitadi.`,
        `Me'morchilik ${name} xalqining estetik didi va texnik yutuqlarini aks ettiradi.`,
        `Har bir tarixiy inshoot ${name} o'tmishi haqida so'zsiz hikoya qilib beradi.`
      ],
      "Iqtisodiyot": [
        `${name}ning rasmiy pul birligi — ${currency}.`,
        `${capital} shahri ${name}ning moliyaviy, biznes va bank markazi sifatida muhim rol o'ynaydi.`,
        `${name} iqtisodiyotida savdo, xizmat ko'rsatish va mahalliy ishlab chiqarish muhim o'rin tutadi.`,
        `Turizm sohasi ${name}da yangi ish o'rinlari yaratish va xizmatlarni rivojlantirishga yordam beradi.`,
        `${name}ning geografik joylashuvi ${region} bo'ylab logistika va yuk tashishni qo'llab-quvvatlaydi.`,
        `Raqamli to'lovlar va elektron tijorat ${name}da tobora keng ommalashmoqda.`,
        `${name}da kichik biznes va hunarmandchilik mahalliy iqtisodiyotning barqaror qismidir.`,
        `Ta'lim va IT sohalariga investitsiyalar ${name}ning kelajakdagi raqobatbardoshligini oshiradi.`,
        `${name}ning tashqi savdo aloqalari ${region} va dunyoning boshqa mamlakatlari bilan yo'lga qo'yilgan.`,
        `${capital}dagi bozorlar va savdo markazlari iqtisodiy faollikning yaqqol ko'zgusidir.`,
        `Qayta tiklanuvchi energiya loyihalari ${name}da barqaror rivojlanish strategiyasiga kiradi.`,
        `Sayohatdan oldin ${currency} kursini tekshirish byudjetni aniq rejalashtirishga yordam beradi.`,
        `${name}da qishloq xo'jaligi mahsulotlari ichki bozor va eksportda muhim ahamiyatga ega.`,
        `Transport infratuzilmasini modernizatsiya qilish ${name} iqtisodiyotini tezlashtiradi.`,
        `${name}da yosh tadbirkorlar uchun startap muhiti asta-sekin kengayib bormoqda.`,
        `Bank kartalari ${capital}dagi yirik savdo nuqtalarida ishlatiladi, naqd pul ham foydali bo'ladi.`,
        `Xalqaro hamkorlik dasturlari ${name}da yangi texnologiyalarni joriy etishga ko'maklashadi.`,
        `${name} iqtisodiyoti mavsumiy savdo va xizmatlar talabi bilan chambarchas bog'liq.`,
        `Hududlararo savdo yo'llari ${name}ning ichki bozorini samarali birlashtiradi.`,
        `Barqaror iqtisodiy o'sish ${name}da ta'lim va infratuzilma sifatini yaxshilashga xizmat qiladi.`
      ],
      "Qiziqarli faktlar": [
        `${name} — World Academy katalogidagi #${country.id} raqamli davlat darsi.`,
        `${name}ning inglizcha nomi "${enName}" deb yoziladi va xalqaro xaritalarda shu nom bilan uchraydi.`,
        `${name}da "${greeting}" deb salom berish muloqotni do'stona boshlashning eng yaxshi usulidir.`,
        `${name}ning bayrog'i ${country.flag || "🌍"} xalqaro maydonda o'ziga xos ramz sifatida tanilgan.`,
        `${capital} nomi dunyo poytaxtlari bo'yicha viktorinalarda tez-tez uchraydigan savollardan biridir.`,
        `Agar 3D globusni (${lat}°, ${lon}°) nuqtasiga bursangiz, aynan ${name}ga yetib kelasiz.`,
        `${name} bo'yicha 200 ta faktning barchasi brauzerda tez ishlash uchun localStorage'da saqlanadi.`,
        `${name}ning asosiy valyutasi ${currency} kod bilan xalqaro moliyaviy tizimlarda belgilanadi.`,
        `${name}ni World Academy taqqoslash jadvalida boshqa 2 ta davlat bilan yonma-yon solishtirish mumkin.`,
        `${name} haqida bilimlaringizni sinash uchun bosh sahifadagi 7 savolli viktorinadan foydalaning.`,
        `${name}ning ${region} mintaqasidagi o'rni uni tarixiy va zamonaviy sayohatchilar uchun qiziqarli qiladi.`,
        `Har bir davlat singari ${name}da ham mahalliy hazil, maqol va mehmon kutish sirlari mavjud.`,
        `${name} bo'yicha ma'lumotlarni admin panel orqali istalgan vaqtda tahrirlash va boyitish mumkin.`,
        `${name}ning tabiiy go'zalliklari va shahar manzaralari turli fasllarda butunlay boshqacha ko'rinadi.`,
        `${lang} tilidagi qisqa iboralarni talaffuz tugmasi yordamida eshitib mashq qilish osonroq.`,
        `${name} haqida Telegram bot orqali tezkor ma'lumot olish uchun /start country_${country.id} deep-linkidan foydalaning.`,
        `${name}ning tarix, madaniyat va tabiat bo'limlarini o'qib chiqib qo'shimcha ball to'plash mumkin.`,
        `${name} haqidagi qisqa ta'rif: ${country.description || `${name} — o'ziga xos tarix va madaniyatga ega davlat.`}`,
        `${name}dagi sevimli joylaringizni yulduzcha (★) belgisi bilan saqlab qo'yishingiz mumkin.`,
        `World Academy foydalanuvchilari ${name}ni o'rganib, o'z geografik dunyoqarashini kengaytiradi.`
      ]
    };

    const facts = [];
    let counter = 1;
    // Rotate category order subtly per country using deterministic hashSeed
    const offset = seed % CATEGORIES.length;
    for (let i = 0; i < 20; i++) {
      for (let cIdx = 0; cIdx < CATEGORIES.length; cIdx++) {
        const category = CATEGORIES[(cIdx + offset) % CATEGORIES.length];
        const text = templates[category][i];
        facts.push({
          id: counter++,
          countryId: Number(country.id),
          category,
          text
        });
      }
    }

    // Ensure strictly 200 unique items
    return facts.slice(0, 200);
  }

  function storageKey(countryId) {
    return `${FACT_STORAGE_PREFIX}${Number(countryId)}`;
  }

  function getCountryFacts(countryId) {
    try {
      const raw = localStorage.getItem(storageKey(countryId));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch {
      return null;
    }
  }

  function saveCountryFacts(countryId, facts) {
    try {
      localStorage.setItem(storageKey(countryId), JSON.stringify(facts));
      return true;
    } catch {
      // If quota is nearly full, prune oldest cached generated facts (never delete edited ones? fallback simple)
      return false;
    }
  }

  function ensureCountryFacts(country, forceRegenerate = false) {
    if (!country) return [];
    const cid = Number(country.id);
    if (!forceRegenerate) {
      const existing = getCountryFacts(cid);
      if (existing && existing.length === 200) return existing;
    }
    const generated = makeFactsForCountry(country);
    saveCountryFacts(cid, generated);
    return generated;
  }

  function updateFact(countryId, factId, newText, newCategory) {
    const country = window.WA_STORE ? window.WA_STORE.getCountryById(countryId) : null;
    const facts = getCountryFacts(countryId) || (country ? ensureCountryFacts(country) : []);
    const target = facts.find((f) => Number(f.id) === Number(factId));
    if (!target) return null;
    target.text = String(newText || "").trim();
    if (newCategory && CATEGORIES.includes(newCategory)) {
      target.category = newCategory;
    }
    saveCountryFacts(countryId, facts);
    if (window.sendToTelegram) {
      window.sendToTelegram("admin_fact_edit", {
        countryId,
        country: country ? (country.uzName || country.name) : `#${countryId}`,
        factId,
        category: target.category
      });
    }
    return target;
  }

  window.WA_FACTS = {
    CATEGORIES,
    makeFactsForCountry,
    getCountryFacts,
    saveCountryFacts,
    ensureCountryFacts,
    updateFact
  };
})();
