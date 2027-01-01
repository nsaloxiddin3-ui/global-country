// World Academy — Kengaytirilgan So‘zlar (Lug‘at) va Writing Bazasi

const GLOBAL_WORD_BANK = [
  // Kundalik hayot (A1-A2)
  { id: "g1", word: "Adventure", pron: "ad-ven-cher", uz: "Sarguzasht", cat: "Sayohat", level: "A2", lang: "en-US", ex: "Traveling across Asia was an unforgettable adventure." },
  { id: "g2", word: "Destination", pron: "des-ti-ney-shn", uz: "Manzil", cat: "Sayohat", level: "B1", lang: "en-US", ex: "Samarkand is a popular tourist destination." },
  { id: "g3", word: "Passport", pron: "pas-port", uz: "Pasport", cat: "Sayohat", level: "A1", lang: "en-US", ex: "Please keep your passport in a safe place." },
  { id: "g4", word: "Itinerary", pron: "ay-ti-ne-ra-ri", uz: "Sayohat rejasi", cat: "Sayohat", level: "B2", lang: "en-US", ex: "Our itinerary includes three historic cities." },
  { id: "g5", word: "Departure", pron: "di-par-cher", uz: "Jo‘nab ketish", cat: "Sayohat", level: "B1", lang: "en-US", ex: "The departure time for the flight is 8:30 AM." },
  { id: "g6", word: "Arrival", pron: "a-ray-vl", uz: "Yetib kelish", cat: "Sayohat", level: "A2", lang: "en-US", ex: "Upon arrival, we checked into the hotel." },
  { id: "g7", word: "Accommodation", pron: "a-ko-mo-dey-shn", uz: "Turar joy / Mehmonxona", cat: "Sayohat", level: "B1", lang: "en-US", ex: "We booked affordable accommodation near the center." },
  { id: "g8", word: "Luggage", pron: "la-gij", uz: "Yuk / Chamadon", cat: "Sayohat", level: "A2", lang: "en-US", ex: "How much luggage can I take on the plane?" },
  { id: "g9", word: "Currency", pron: "ka-ren-si", uz: "Valyuta / Pul birligi", cat: "Sayohat", level: "B1", lang: "en-US", ex: "You can exchange currency at the airport." },
  { id: "g10", word: "Border", pron: "bor-der", uz: "Chegara", cat: "Sayohat", level: "A2", lang: "en-US", ex: "We crossed the border early in the morning." },
  { id: "g11", word: "Hospitality", pron: "hos-pi-ta-li-ti", uz: "Mehmondo‘stlik", cat: "Madaniyat", level: "B2", lang: "en-US", ex: "Uzbekistan is famous for its warm hospitality." },
  { id: "g12", word: "Heritage", pron: "he-ri-tij", uz: "Meros", cat: "Madaniyat", level: "B2", lang: "en-US", ex: "This ancient monument is part of our cultural heritage." },
  { id: "g13", word: "Tradition", pron: "tra-di-shn", uz: "An’ana / Urf-odat", cat: "Madaniyat", level: "A2", lang: "en-US", ex: "Drinking green tea is a daily tradition here." },
  { id: "g14", word: "Festival", pron: "fes-ti-vl", uz: "Bayram / Festival", cat: "Madaniyat", level: "A1", lang: "en-US", ex: "Navruz is a joyful spring festival." },
  { id: "g15", word: "Architecture", pron: "ar-ki-tek-cher", uz: "Me’morchilik", cat: "Madaniyat", level: "B1", lang: "en-US", ex: "The blue domes show stunning Islamic architecture." },
  { id: "g16", word: "Cuisine", pron: "kwi-zin", uz: "Milliy taomlar / Oshxona", cat: "Taom", level: "B2", lang: "en-US", ex: "Italian cuisine is loved all around the world." },
  { id: "g17", word: "Delicious", pron: "di-li-shes", uz: "Mazali", cat: "Taom", level: "A1", lang: "en-US", ex: "The traditional plov was absolutely delicious." },
  { id: "g18", word: "Beverage", pron: "be-ve-rij", uz: "Ichimlik", cat: "Taom", level: "B1", lang: "en-US", ex: "Would you like a hot or cold beverage?" },
  { id: "g19", word: "Ingredient", pron: "in-gri-di-ent", uz: "Masalliq / Tarkibiy qism", cat: "Taom", level: "B1", lang: "en-US", ex: "Fresh spices are the key ingredient in this dish." },
  { id: "g20", word: "Receipt", pron: "ri-sit", uz: "Chek / Kvitansiya", cat: "Xarid", level: "A2", lang: "en-US", ex: "Could I have the receipt, please?" },
  { id: "g21", word: "Discount", pron: "dis-kaunt", uz: "Chegirma", cat: "Xarid", level: "A2", lang: "en-US", ex: "Students get a 20% discount at the museum." },
  { id: "g22", word: "Souvenir", pron: "su-ve-nir", uz: "Esdalik sovg‘a", cat: "Xarid", level: "A2", lang: "en-US", ex: "I bought a handmade ceramic souvenir for my friend." },
  { id: "g23", word: "Bargain", pron: "bar-gin", uz: "Savdolashish / Arzon xarid", cat: "Xarid", level: "B2", lang: "en-US", ex: "In local bazaars, people love to bargain." },
  { id: "g24", word: "Landscape", pron: "land-skeyp", uz: "Manzara / Landshaft", cat: "Tabiat", level: "B1", lang: "en-US", ex: "The mountain landscape looked breathtaking at sunset." },
  { id: "g25", word: "Ecosystem", pron: "i-ko-sis-tem", uz: "Ekotizim", cat: "Tabiat", level: "B2", lang: "en-US", ex: "Protecting the forest ecosystem is vital for wildlife." },
  { id: "g26", word: "Climate", pron: "klay-met", uz: "Iqlim", cat: "Tabiat", level: "A2", lang: "en-US", ex: "The Mediterranean climate has mild winters." },
  { id: "g27", word: "Peninsula", pron: "pe-nin-syu-la", uz: "Yarimorol", cat: "Tabiat", level: "B2", lang: "en-US", ex: "Korea is located on a scenic peninsula." },
  { id: "g28", word: "Archipelago", pron: "ar-ki-pe-la-go", uz: "Orollar tizmasi", cat: "Tabiat", level: "C1", lang: "en-US", ex: "Indonesia is the largest archipelago in the world." },
  { id: "g29", word: "Sustainable", pron: "sas-tey-na-bl", uz: "Barqaror / Ekologik toza", cat: "Akademik", level: "C1", lang: "en-US", ex: "Sustainable tourism protects local nature and culture." },
  { id: "g30", word: "Perspective", pron: "per-spek-tiv", uz: "Nuqtayi nazar", cat: "Akademik", level: "B2", lang: "en-US", ex: "Learning languages gives you a new perspective on life." },
  { id: "g31", word: "Fluency", pron: "flu-en-si", uz: "Ravon gapirish qobiliyati", cat: "Akademik", level: "B2", lang: "en-US", ex: "Daily speaking practice builds fluency quickly." },
  { id: "g32", word: "Pronunciation", pron: "pro-nan-si-ey-shn", uz: "Talaffuz", cat: "Akademik", level: "B1", lang: "en-US", ex: "Listen carefully to improve your pronunciation." },
  { id: "g33", word: "Vocabulary", pron: "vo-kab-yu-la-ri", uz: "So‘z boyligi / Lug‘at", cat: "Akademik", level: "A2", lang: "en-US", ex: "Reading short stories expands your vocabulary." },
  { id: "g34", word: "Comprehension", pron: "kom-pri-hen-shn", uz: "Tushunish / Idrok", cat: "Akademik", level: "B2", lang: "en-US", ex: "Listening exercises improve reading comprehension." },
  { id: "g35", word: "Confidence", pron: "kon-fi-dens", uz: "O‘ziga ishonch", cat: "Akademik", level: "B1", lang: "en-US", ex: "Speaking with AI boosts your confidence." },
  { id: "g36", word: "Opportunity", pron: "o-por-tyu-ni-ti", uz: "Imkoniyat", cat: "Biznes", level: "B1", lang: "en-US", ex: "This scholarship is a golden opportunity to study abroad." },
  { id: "g37", word: "Innovation", pron: "in-o-vey-shn", uz: "Innovatsiya / Yangilik", cat: "Biznes", level: "B2", lang: "en-US", ex: "Japan is a global leader in technological innovation." },
  { id: "g38", word: "Collaboration", pron: "ko-la-bo-rey-shn", uz: "Hamkorlik", cat: "Biznes", level: "B2", lang: "en-US", ex: "International collaboration drives scientific progress." },
  { id: "g39", word: "Entrepreneur", pron: "on-tre-pre-nyor", uz: "Tadbirkor", cat: "Biznes", level: "C1", lang: "en-US", ex: "She became a successful tech entrepreneur at twenty-five." },
  { id: "g40", word: "Efficiency", pron: "i-fi-shen-si", uz: "Samaradorlik", cat: "Biznes", level: "B2", lang: "en-US", ex: "New software increased the team's efficiency." },
  { id: "g41", word: "Gratitude", pron: "gra-ti-tyud", uz: "Minnatdorchilik", cat: "Kundalik", level: "B2", lang: "en-US", ex: "I want to express my gratitude for your kindness." },
  { id: "g42", word: "Curiosity", pron: "kyu-ri-o-si-ti", uz: "Qiziquvchanlik", cat: "Kundalik", level: "B1", lang: "en-US", ex: "Curiosity motivates travelers to explore new lands." },
  { id: "g43", word: "Patience", pron: "pey-shens", uz: "Sabr-toqat", cat: "Kundalik", level: "B1", lang: "en-US", ex: "Mastering a new language requires patience." },
  { id: "g44", word: "Schedule", pron: "ske-jul", uz: "Jadval", cat: "Kundalik", level: "A2", lang: "en-US", ex: "Let's check the train schedule before leaving." },
  { id: "g45", word: "Neighborhood", pron: "ney-bor-hud", uz: "Mahalla / Qo‘shnichilik", cat: "Kundalik", level: "A2", lang: "en-US", ex: "There is a quiet park in our neighborhood." },
  { id: "g46", word: "Conversation", pron: "kon-ver-sey-shn", uz: "Suhbat", cat: "Kundalik", level: "A2", lang: "en-US", ex: "We had an inspiring conversation over coffee." },
  { id: "g47", word: "Recommend", pron: "re-ko-mend", uz: "Tavsiya qilmoq", cat: "Kundalik", level: "B1", lang: "en-US", ex: "Which local restaurant do you recommend?" },
  { id: "g48", word: "Translate", pron: "trans-leyt", uz: "Tarjima qilmoq", cat: "Akademik", level: "A2", lang: "en-US", ex: "Can you translate this phrase into Uzbek?" },
  { id: "g49", word: "Memorable", pron: "me-mo-ra-bl", uz: "Unutilmas", cat: "Madaniyat", level: "B1", lang: "en-US", ex: "Visiting the pyramids was a memorable experience." },
  { id: "g50", word: "Diversity", pron: "day-ver-si-ti", uz: "Xilma-xillik", cat: "Madaniyat", level: "B2", lang: "en-US", ex: "Cultural diversity makes our world richer." },
  { id: "g51", word: "Landmark", pron: "land-mark", uz: "Mashhur obida / Belgi", cat: "Sayohat", level: "B1", lang: "en-US", ex: "The Eiffel Tower is Paris's most iconic landmark." },
  { id: "g52", word: "Horizon", pron: "ho-ray-zn", uz: "Ufq", cat: "Tabiat", level: "B2", lang: "en-US", ex: "The sun slowly disappeared below the horizon." },
  { id: "g53", word: "Glacier", pron: "gley-sher", uz: "Muzlik", cat: "Tabiat", level: "B2", lang: "en-US", ex: "Iceland is home to vast glaciers and volcanoes." },
  { id: "g54", word: "Oasis", pron: "o-ey-sis", uz: "Voha", cat: "Tabiat", level: "B2", lang: "en-US", ex: "Khiva was an important desert oasis on the Silk Road." },
  { id: "g55", word: "Pharmacy", pron: "far-ma-si", uz: "Dorixona", cat: "Sayohat", level: "A2", lang: "en-US", ex: "Is there a 24-hour pharmacy nearby?" },
  { id: "g56", word: "Emergency", pron: "i-mer-jen-si", uz: "Favqulodda holat", cat: "Sayohat", level: "B1", lang: "en-US", ex: "Call this number only in an emergency." },
  { id: "g57", word: "Direction", pron: "di-rek-shn", uz: "Yo‘nalish", cat: "Sayohat", level: "A2", lang: "en-US", ex: "Excuse me, could you give me directions to the station?" },
  { id: "g58", word: "Platform", pron: "plat-form", uz: "Perron / Platforma", cat: "Sayohat", level: "A2", lang: "en-US", ex: "The high-speed train leaves from platform four." },
  { id: "g59", word: "Reservation", pron: "re-zer-vey-shn", uz: "Oldindan band qilish", cat: "Sayohat", level: "B1", lang: "en-US", ex: "I have a dinner reservation for two people." },
  { id: "g60", word: "Achievement", pron: "a-chiv-ment", uz: "Yutuq / Muvaffaqiyat", cat: "Akademik", level: "B1", lang: "en-US", ex: "Completing 100 country lessons is a great achievement." },
  { id: "g61", word: "Persuade", pron: "per-sweyd", uz: "Ishontirmoq", cat: "Akademik", level: "B2", lang: "en-US", ex: "Good arguments persuade readers in an essay." },
  { id: "g62", word: "Analyze", pron: "a-na-layz", uz: "Tahlil qilmoq", cat: "Akademik", level: "B2", lang: "en-US", ex: "Let's analyze the history of both nations." },
  { id: "g63", word: "Significant", pron: "sig-ni-fi-kant", uz: "Muhim / Ahamiyatli", cat: "Akademik", level: "B2", lang: "en-US", ex: "There was a significant growth in tourism this year." },
  { id: "g64", word: "Resilient", pron: "ri-zi-li-ent", uz: "Bardoshli / Matonatli", cat: "Akademik", level: "C1", lang: "en-US", ex: "Desert plants are remarkably resilient to heat." },
  { id: "g65", word: "Coherent", pron: "ko-hi-rent", uz: "Izchil / Mantiqiy bog‘langan", cat: "Akademik", level: "C1", lang: "en-US", ex: "Write a coherent paragraph with clear transitions." },
  { id: "g66", word: "Atmosphere", pron: "at-mos-fir", uz: "Muhit / Atmosfera", cat: "Madaniyat", level: "B1", lang: "en-US", ex: "The old town has a peaceful evening atmosphere." },
  { id: "g67", word: "Festival", pron: "fes-ti-vl", uz: "Bayram", cat: "Madaniyat", level: "A1", lang: "en-US", ex: "People wear colorful clothes during the festival." },
  { id: "g68", word: "Negotiate", pron: "ni-go-shi-eyt", uz: "Muzokara qilmoq", cat: "Biznes", level: "B2", lang: "en-US", ex: "Merchants used to negotiate prices along the Silk Road." },
  { id: "g69", word: "Milestone", pron: "mayl-ston", uz: "Muhim bosqich", cat: "Biznes", level: "C1", lang: "en-US", ex: "Learning 500 words is a major milestone." },
  { id: "g70", word: "Eloquent", pron: "e-lo-kwent", uz: "Notiq / Ta’sirchan so‘zlovchi", cat: "Akademik", level: "C1", lang: "en-US", ex: "She gave an eloquent speech about global unity." },
  { id: "g71", word: "Breakfast", pron: "brek-fast", uz: "Nonushta", cat: "Taom", level: "A1", lang: "en-US", ex: "Breakfast is served from seven to ten." },
  { id: "g72", word: "Vegetarian", pron: "ve-ji-te-ri-an", uz: "Vegetarian taom", cat: "Taom", level: "A2", lang: "en-US", ex: "Do you have any vegetarian options on the menu?" },
  { id: "g73", word: "Spicy", pron: "spay-si", uz: "Achchiq / Ziravorli", cat: "Taom", level: "A2", lang: "en-US", ex: "Indian curry can be very spicy." },
  { id: "g74", word: "Fresh", pron: "fresh", uz: "Yangi / Barra", cat: "Taom", level: "A1", lang: "en-US", ex: "The market sells fresh fruit every morning." },
  { id: "g75", word: "Bakery", pron: "bey-ke-ri", uz: "Nonvoyxona", cat: "Taom", level: "A1", lang: "en-US", ex: "Warm bread smells wonderful at the local bakery." },
  { id: "g76", word: "Exchange", pron: "iks-cheynj", uz: "Almashtirish", cat: "Xarid", level: "A2", lang: "en-US", ex: "Where is the nearest currency exchange office?" },
  { id: "g77", word: "Expensive", pron: "iks-pen-siv", uz: "Qimmat", cat: "Xarid", level: "A1", lang: "en-US", ex: "Hotels near the center can be quite expensive." },
  { id: "g78", word: "Affordable", pron: "a-for-da-bl", uz: "Hamyonbop", cat: "Xarid", level: "B1", lang: "en-US", ex: "Public transport here is fast and affordable." },
  { id: "g79", word: "Quality", pron: "kwo-li-ti", uz: "Sifat", cat: "Xarid", level: "B1", lang: "en-US", ex: "Handmade carpets are prized for their high quality." },
  { id: "g80", word: "Volcano", pron: "vol-key-no", uz: "Vulqon", cat: "Tabiat", level: "A2", lang: "en-US", ex: "Mount Fuji is Japan's most famous volcano." }
];

// Har bir til oilasi uchun 20 tadan ko‘p zarur so‘zlar va iboralar
const LANG_VOCAB_PACKS = {
  en: [
    { word: "Good morning", pron: "gud mor-ning", uz: "Xayrli tong", cat: "Kundalik", ex: "Good morning! How are you today?" },
    { word: "Excuse me", pron: "ik-skyuz mi", uz: "Kechirasiz / Uzr", cat: "Kundalik", ex: "Excuse me, where is the metro?" },
    { word: "Please", pron: "pliz", uz: "Iltimos", cat: "Kundalik", ex: "A cup of tea, please." },
    { word: "You are welcome", pron: "yu ar wel-kam", uz: "Arzimaydi", cat: "Kundalik", ex: "Thank you! — You are welcome." },
    { word: "How much is this?", pron: "hau mach iz zis", uz: "Bu qancha turadi?", cat: "Xarid", ex: "How much is this postcard?" },
    { word: "Where is...?", pron: "we-er iz", uz: "... qayerda?", cat: "Sayohat", ex: "Where is the nearest bus stop?" },
    { word: "I don't understand", pron: "ay dont an-der-stand", uz: "Tushunmadim", cat: "Kundalik", ex: "Sorry, I don't understand." },
    { word: "Water", pron: "wo-ter", uz: "Suv", cat: "Taom", ex: "Can I have some water?" },
    { word: "Delicious", pron: "di-li-shes", uz: "Mazali", cat: "Taom", ex: "This food is delicious!" },
    { word: "Airport", pron: "eyr-port", uz: "Aeroport", cat: "Sayohat", ex: "Take me to the airport." },
    { word: "Train station", pron: "treyn stey-shn", uz: "Temiryo‘l vokzali", cat: "Sayohat", ex: "The train station is straight ahead." },
    { word: "Hotel", pron: "ho-tel", uz: "Mehmonxona", cat: "Sayohat", ex: "I booked a hotel room." },
    { word: "Museum", pron: "myu-zi-am", uz: "Muzey", cat: "Madaniyat", ex: "The history museum opens at 9 AM." },
    { word: "Help me, please", pron: "help mi pliz", uz: "Iltimos, yordam bering", cat: "Sayohat", ex: "Help me, please, I am lost." },
    { word: "Left / Right", pron: "left / rayt", uz: "Chapga / O‘ngga", cat: "Sayohat", ex: "Turn left at the corner." },
    { word: "Today / Tomorrow", pron: "tu-dey / tu-mo-rou", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "See you tomorrow!" },
    { word: "Friend", pron: "frend", uz: "Do‘st", cat: "Kundalik", ex: "Nice to meet you, my friend." },
    { word: "One, two, three", pron: "wan, tu, sri", uz: "Bir, ikki, uch", cat: "Raqam", ex: "One ticket, please." },
    { word: "Ten / Hundred", pron: "ten / han-dred", uz: "O‘n / Yuz", cat: "Raqam", ex: "It costs ten dollars." },
    { word: "Beautiful country", pron: "byu-ti-ful kan-tri", uz: "Chiroyli mamlakat", cat: "Madaniyat", ex: "You have a very beautiful country!" }
  ],
  uz: [
    { word: "Xush kelibsiz", pron: "xush ke-lib-siz", uz: "Welcome (Mehmon kutish)", cat: "Kundalik", ex: "O‘zbekistonga xush kelibsiz!" },
    { word: "Yaxshimisiz?", pron: "yax-shi-mi-siz", uz: "Ahvolingiz yaxshimi?", cat: "Kundalik", ex: "Assalomu alaykum, yaxshimisiz?" },
    { word: "Katta rahmat", pron: "kat-ta rah-mat", uz: "Chuqur minnatdorchilik", cat: "Kundalik", ex: "Yordamingiz uchun katta rahmat!" },
    { word: "Kechirasiz", pron: "ke-chi-ra-siz", uz: "Uzr / Murojaat qilish", cat: "Kundalik", ex: "Kechirasiz, Registon qayerda?" },
    { word: "Qancha turadi?", pron: "qan-cha tu-ra-di", uz: "Narxini so‘rash", cat: "Xarid", ex: "Bu do‘ppi qancha turadi?" },
    { word: "Mazali", pron: "ma-za-li", uz: "Ta’mi zo‘r", cat: "Taom", ex: "Toshkent oshi juda mazali ekan!" },
    { word: "Choy / Non", pron: "choy / non", uz: "Milliy dasturxon asosi", cat: "Taom", ex: "Issiq non va ko‘k choy keltiring." },
    { word: "Mehmondo‘stlik", pron: "meh-mon-do‘st-lik", uz: "Mehmonni hurmat qilish", cat: "Madaniyat", ex: "O‘zbek mehmondo‘stligi dunyoga mashhur." },
    { word: "Ipak yo‘li", pron: "i-pak yo‘-li", uz: "Qadimiy savdo yo‘li", cat: "Madaniyat", ex: "Samarqand Buyuk Ipak yo‘lining yuragi." },
    { word: "Vokzal / Aeroport", pron: "vok-zal / a-e-ro-port", uz: "Transport bekati", cat: "Sayohat", ex: "Afrosiyob poyezdi vokzaldan jo‘naydi." },
    { word: "O‘ngga / Chapga", pron: "o‘ng-ga / chap-ga", uz: "Yo‘nalish ko‘rsatish", cat: "Sayohat", ex: "Chorrahadan o‘ngga buriling." },
    { word: "Bir, ikki, uch, o‘n", pron: "bir, ik-ki, uch, o‘n", uz: "Asosiy sonlar", cat: "Raqam", ex: "Ikki kishilik joy band qildik." },
    { word: "Do‘stlik", pron: "do‘st-lik", uz: "Samimiy aloqa", cat: "Madaniyat", ex: "Xalqlar o‘rtasidagi do‘stlik abadiy." },
    { word: "Tushundim", pron: "tu-shun-dim", uz: "Angladim", cat: "Kundalik", ex: "Ha, hammasini yaxshi tushundim." },
    { word: "Suv / Taom", pron: "suv / ta-om", uz: "Ichimlik va ovqat", cat: "Taom", ex: "Bir shisha toza suv bering." },
    { word: "Bozor", pron: "bo-zor", uz: "Savdo majmuasi", cat: "Xarid", ex: "Chorsu bozorida hamma narsa bor." },
    { word: "Chiroyli", pron: "chi-roy-li", uz: "Go‘zal", cat: "Madaniyat", ex: "Xiva shahri juda chiroyli." },
    { word: "Yordam bering", pron: "yor-dam be-ring", uz: "Ko‘mak so‘rash", cat: "Sayohat", ex: "Iltimos, menga yo‘lni topishga yordam bering." },
    { word: "Bugun / Ertaga", pron: "bu-gun / er-ta-ga", uz: "Vaqt iboralari", cat: "Kundalik", ex: "Ertaga Buxoroga boramiz." },
    { word: "Omad!", pron: "o-mad", uz: "Muvaffaqiyat tilash", cat: "Kundalik", ex: "O‘qishlaringizga omad!" }
  ],
  ru: [
    { word: "Доброе утро", pron: "dob-ro-ye ut-ro", uz: "Xayrli tong", cat: "Kundalik", ex: "Доброе утро! Как дела?" },
    { word: "Пожалуйста", pron: "pa-ja-lus-ta", uz: "Iltimos / Arzimaydi", cat: "Kundalik", ex: "Один билет, пожалуйста." },
    { word: "Извините", pron: "iz-vi-ni-te", uz: "Kechirasiz", cat: "Kundalik", ex: "Извините, где метро?" },
    { word: "Сколько стоит?", pron: "skol-ko sto-it", uz: "Qancha turadi?", cat: "Xarid", ex: "Сколько стоит этот сувенир?" },
    { word: "Я не понимаю", pron: "ya ne po-ni-ma-yu", uz: "Men tushunmayapman", cat: "Kundalik", ex: "Извините, я не понимаю." },
    { word: "Вода / Чай", pron: "va-da / chay", uz: "Suv / Choy", cat: "Taom", ex: "Можно стакан воды?" },
    { word: "Очень вкусно", pron: "o-chen vkus-no", uz: "Juda mazali", cat: "Taom", ex: "Борщ был очень вкусный!" },
    { word: "Вокзал", pron: "vok-zal", uz: "Vokzal", cat: "Sayohat", ex: "Как доехать до вокзала?" },
    { word: "Аэропорт", pron: "a-e-ro-port", uz: "Aeroport", cat: "Sayohat", ex: "Мне нужно в аэропорт." },
    { word: "Гостиница", pron: "gos-ti-ni-tsa", uz: "Mehmonxona", cat: "Sayohat", ex: "Наша гостиница в центре." },
    { word: "Музей", pron: "mu-zey", uz: "Muzey", cat: "Madaniyat", ex: "Эрмитаж — знаменитый музей." },
    { word: "Направо / Налево", pron: "na-pra-vo / na-le-vo", uz: "O‘ngga / Chapga", cat: "Sayohat", ex: "Поверните направо." },
    { word: "Помогите", pron: "po-mo-gi-te", uz: "Yordam bering", cat: "Sayohat", ex: "Помогите, пожалуйста!" },
    { word: "Один, два, три", pron: "a-din, dva, tri", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Два кофе, пожалуйста." },
    { word: "Десять / Сто", pron: "de-syat / sto", uz: "O‘n / Yuz", cat: "Raqam", ex: "Сто рублей." },
    { word: "Друг", pron: "drug", uz: "Do‘st", cat: "Kundalik", ex: "Он мой хороший друг." },
    { word: "Сегодня / Завтра", pron: "se-vod-nya / zav-tra", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Увидимся завтра." },
    { word: "Красивый", pron: "kra-si-viy", uz: "Chiroyli", cat: "Madaniyat", ex: "Очень красивый город!" },
    { word: "Счёт, пожалуйста", pron: "schyot pa-ja-lus-ta", uz: "Hisobni bering, iltimos", cat: "Taom", ex: "Официант, счёт, пожалуйста." },
    { word: "Добро пожаловать", pron: "dob-ro po-ja-lo-vat", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Добро пожаловать в Москву!" }
  ],
  tr: [
    { word: "Günaydın", pron: "gyu-nay-din", uz: "Xayrli tong", cat: "Kundalik", ex: "Günaydın! Nasılsınız?" },
    { word: "Lütfen", pron: "lyut-fen", uz: "Iltimos", cat: "Kundalik", ex: "Bir çay, lütfen." },
    { word: "Affedersiniz", pron: "af-fe-der-si-niz", uz: "Kechirasiz", cat: "Kundalik", ex: "Affedersiniz, durak nerede?" },
    { word: "Ne kadar?", pron: "ne ka-dar", uz: "Qancha turadi?", cat: "Xarid", ex: "Bu halı ne kadar?" },
    { word: "Anlamıyorum", pron: "an-la-mi-yo-rum", uz: "Tushunmayapman", cat: "Kundalik", ex: "Özür dilerim, anlamıyorum." },
    { word: "Su / Kahve", pron: "su / kah-ve", uz: "Suv / Qahva", cat: "Taom", ex: "Türk kahvesi çok güzel." },
    { word: "Çok lezzetli", pron: "chok lez-zet-li", uz: "Juda mazali", cat: "Taom", ex: "Kebap çok lezzetliydi!" },
    { word: "Hesap, lütfen", pron: "he-sap lyut-fen", uz: "Hisob, iltimos", cat: "Taom", ex: "Pardon, hesap lütfen." },
    { word: "Havalimanı", pron: "ha-va-li-ma-ni", uz: "Aeroport", cat: "Sayohat", ex: "İstanbul Havalimanı çok büyük." },
    { word: "Otel", pron: "o-tel", uz: "Mehmonxona", cat: "Sayohat", ex: "Otelimiz denize yakın." },
    { word: "Müze", pron: "myu-ze", uz: "Muzey", cat: "Madaniyat", ex: "Topkapı Müzesi'ne gidiyoruz." },
    { word: "Sağ / Sol", pron: "sag / sol", uz: "O‘ng / Chap", cat: "Sayohat", ex: "İleriden sola dönün." },
    { word: "Yardım edin", pron: "yar-dim e-din", uz: "Yordam bering", cat: "Sayohat", ex: "Lütfen yardım edin!" },
    { word: "Bir, iki, üç", pron: "bir, i-ki, yuch", uz: "Bir, ikki, uch", cat: "Raqam", ex: "İki bilet istiyorum." },
    { word: "On / Yüz", pron: "on / yuz", uz: "O‘n / Yuz", cat: "Raqam", ex: "Yüz lira." },
    { word: "Arkadaş", pron: "ar-ka-dash", uz: "Do‘st", cat: "Kundalik", ex: "Türkler çok misafirperver." },
    { word: "Bugün / Yarın", pron: "bu-gyun / ya-rin", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Yarın Ankara'ya gidiyorum." },
    { word: "Çok güzel", pron: "chok gyu-zel", uz: "Juda chiroyli", cat: "Madaniyat", ex: "Boğaz manzarası çok güzel!" },
    { word: "Rica ederim", pron: "ri-ja e-de-rim", uz: "Arzimaydi", cat: "Kundalik", ex: "Teşekkürler! — Rica ederim." },
    { word: "Hoş geldiniz", pron: "hosh gel-di-niz", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Türkiye'ye hoş geldiniz!" }
  ],
  ar: [
    { word: "Sabah al-khayr (صباح الخير)", pron: "sa-bah al-xayr", uz: "Xayrli tong", cat: "Kundalik", ex: "Sabah al-khayr, kayfa haluk?" },
    { word: "Min fadlik (من فضلك)", pron: "min fad-lik", uz: "Iltimos", cat: "Kundalik", ex: "Qahwa min fadlik." },
    { word: "Afwan (عفواً)", pron: "af-wan", uz: "Arzimaydi / Kechirasiz", cat: "Kundalik", ex: "Shukran! — Afwan." },
    { word: "Bikam hadha? (بكم هذا؟)", pron: "bi-kam ha-za", uz: "Bu qancha turadi?", cat: "Xarid", ex: "Bikam hadha al-kitab?" },
    { word: "La afham (لا أفهم)", pron: "la af-ham", uz: "Tushunmayapman", cat: "Kundalik", ex: "Ana asif, la afham." },
    { word: "Ma' (ماء)", pron: "ma", uz: "Suv", cat: "Taom", ex: "Uridu ma' barid." },
    { word: "Ladhidh (لذيذ)", pron: "la-ziz", uz: "Mazali", cat: "Taom", ex: "Hadha al-ta'am ladhidh jiddan!" },
    { word: "Al-hisab (الحساب)", pron: "al-hi-sab", uz: "Hisob", cat: "Taom", ex: "Al-hisab min fadlik." },
    { word: "Matar (مطار)", pron: "ma-tar", uz: "Aeroport", cat: "Sayohat", ex: "Ayna al-matar?" },
    { word: "Funduq (فندق)", pron: "fun-duq", uz: "Mehmonxona", cat: "Sayohat", ex: "Al-funduq qarib min huna." },
    { word: "Mathaf (متحف)", pron: "mat-haf", uz: "Muzey", cat: "Madaniyat", ex: "Al-mathaf al-misri mashhur." },
    { word: "Yamin / Yasar (يمين / يسار)", pron: "ya-min / ya-sar", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Ittajih yaminan." },
    { word: "Musa'ada (مساعدة)", pron: "mu-sa-a-da", uz: "Yordam", cat: "Sayohat", ex: "Ahtaju ila musa'ada." },
    { word: "Wahid, ithnan, thalatha", pron: "va-hid, is-nan, sa-la-sa", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Wahid shay, min fadlik." },
    { word: "Ashara / Mi'a", pron: "a-sha-ra / mi-a", uz: "O‘n / Yuz", cat: "Raqam", ex: "Ashara dirham." },
    { word: "Sadiq (صديق)", pron: "sa-diq", uz: "Do‘st", cat: "Kundalik", ex: "Anta sadiqi al-aziz." },
    { word: "Al-yawm / Ghadan", pron: "al-yavm / g‘a-dan", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Naraka ghadan." },
    { word: "Jamil (جميل)", pron: "ja-mil", uz: "Chiroyli", cat: "Madaniyat", ex: "Hadha al-makan jamil!" },
    { word: "Ahlan wa sahlan (أهلاً وسهلاً)", pron: "ah-lan wa sah-lan", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Ahlan wa sahlan bikum!" },
    { word: "Na'am / La (نعم / لا)", pron: "na-am / la", uz: "Ha / Yo‘q", cat: "Kundalik", ex: "Na'am, bi-kull surur." }
  ],
  ja: [
    { word: "Ohayō gozaimasu (おはようございます)", pron: "o-ha-yo go-za-i-mas", uz: "Xayrli tong", cat: "Kundalik", ex: "Ohayō gozaimasu, sensei!" },
    { word: "Sumimasen (すみません)", pron: "su-mi-ma-sen", uz: "Kechirasiz / Uzr", cat: "Kundalik", ex: "Sumimasen, eki wa doko desu ka?" },
    { word: "Onegaishimasu (お願いします)", pron: "o-ne-gay-shi-mas", uz: "Iltimos", cat: "Kundalik", ex: "Mizu o onegaishimasu." },
    { word: "Ikura desu ka? (いくらですか)", pron: "i-ku-ra des ka", uz: "Qancha turadi?", cat: "Xarid", ex: "Kore wa ikura desu ka?" },
    { word: "Wakarimasen (わかりません)", pron: "wa-ka-ri-ma-sen", uz: "Tushunmayapman", cat: "Kundalik", ex: "Sumimasen, wakarimasen." },
    { word: "Mizu / Ocha (水 / お茶)", pron: "mi-zu / o-cha", uz: "Suv / Choy", cat: "Taom", ex: "Ocha o kudasai." },
    { word: "Oishii! (おいしい)", pron: "o-i-shi", uz: "Juda mazali!", cat: "Taom", ex: "Kono rāmen wa oishii desu!" },
    { word: "Okaikei (お会計)", pron: "o-kay-key", uz: "Hisob (restoranda)", cat: "Taom", ex: "Okaikei onegaishimasu." },
    { word: "Kūkō (空港)", pron: "ku-ko", uz: "Aeroport", cat: "Sayohat", ex: "Narita kūkō e ikimasu." },
    { word: "Eki (駅)", pron: "e-ki", uz: "Stansiya / Vokzal", cat: "Sayohat", ex: "Tokyo eki wa chikai desu." },
    { word: "Hoteru (ホテル)", pron: "ho-te-ru", uz: "Mehmonxona", cat: "Sayohat", ex: "Hoteru o yoyaku shimashita." },
    { word: "Hakubutsukan (博物館)", pron: "ha-ku-bu-tsu-kan", uz: "Muzey", cat: "Madaniyat", ex: "Kyoto no hakubutsukan." },
    { word: "Migi / Hidari (右 / 左)", pron: "mi-gi / hi-da-ri", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Migi ni magatte kudasai." },
    { word: "Tasukete (助けて)", pron: "ta-su-ke-te", uz: "Yordam bering", cat: "Sayohat", ex: "Tasukete kudasai!" },
    { word: "Ichi, ni, san (一、二、三)", pron: "i-chi, ni, san", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Kippu o ni-mai kudasai." },
    { word: "Jū / Hyaku (十 / 百)", pron: "jyu / hya-ku", uz: "O‘n / Yuz", cat: "Raqam", ex: "Hyaku en desu." },
    { word: "Tomodachi (友達)", pron: "to-mo-da-chi", uz: "Do‘st", cat: "Kundalik", ex: "Nihon no tomodachi ga imasu." },
    { word: "Kyō / Ashita (今日 / 明日)", pron: "kyo / a-shi-ta", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Mata ashita!" },
    { word: "Kirei (きれい)", pron: "ki-rey", uz: "Go‘zal / Toza", cat: "Madaniyat", ex: "Sakura ga totemo kirei desu!" },
    { word: "Hai / Iie (はい / いいえ)", pron: "hay / i-ye", uz: "Ha / Yo‘q", cat: "Kundalik", ex: "Hai, daijōbu desu." }
  ],
  ko: [
    { word: "Joesonghamnida (죄송합니다)", pron: "chwe-song-ham-ni-da", uz: "Kechirasiz", cat: "Kundalik", ex: "Joesonghamnida, jom mureobolgeyo." },
    { word: "Juseyo (주세요)", pron: "ju-se-yo", uz: "Iltimos, bering", cat: "Kundalik", ex: "Mul jom juseyo." },
    { word: "Eolmayeyo? (얼마예요?)", pron: "ol-ma-ye-yo", uz: "Qancha turadi?", cat: "Xarid", ex: "Igeo eolmayeyo?" },
    { word: "Molla-yo (몰라요)", pron: "mol-la-yo", uz: "Bilmayman / Tushunmadim", cat: "Kundalik", ex: "Joesonghajiman jal mollayo." },
    { word: "Mul / Cha (물 / 차)", pron: "mul / cha", uz: "Suv / Choy", cat: "Taom", ex: "Ttatteuthan cha juseyo." },
    { word: "Mashisseoyo! (맛있어요)", pron: "ma-shis-so-yo", uz: "Juda mazali!", cat: "Taom", ex: "Kimchi jjigae jeongmal mashisseoyo!" },
    { word: "Gyesanseo (계산서)", pron: "kye-san-so", uz: "Hisob", cat: "Taom", ex: "Gyesanseo juseyo." },
    { word: "Gonghang (공항)", pron: "gong-hang", uz: "Aeroport", cat: "Sayohat", ex: "Incheon gonghang-euro gayo." },
    { word: "Jihacheol (지하철)", pron: "ji-ha-chol", uz: "Metro", cat: "Sayohat", ex: "Jihacheol yeok-i eodieyo?" },
    { word: "Hotel (호텔)", pron: "ho-tel", uz: "Mehmonxona", cat: "Sayohat", ex: "Hotel-eul yeyakhaesseoyo." },
    { word: "Bangmulgwan (박물관)", pron: "bang-mul-gwan", uz: "Muzey", cat: "Madaniyat", ex: "Gyeongbokgung bangmulgwan." },
    { word: "Oreunjjok / Oenjjok (오른쪽 / 왼쪽)", pron: "o-run-jok / wen-jok", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Oreunjjok-euro gaseyo." },
    { word: "Dowajuseyo (도와주세요)", pron: "do-wa-ju-se-yo", uz: "Yordam bering", cat: "Sayohat", ex: "Jebal dowajuseyo!" },
    { word: "Hana, dul, set (하나, 둘, 셋)", pron: "ha-na, dul, set", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Keopi du jan juseyo." },
    { word: "Chingu (친구)", pron: "chin-gu", uz: "Do‘st", cat: "Kundalik", ex: "Hanguk chingu-ga manhayo." },
    { word: "Oneul / Naeil (오늘 / 내일)", pron: "o-nul / ne-il", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Naeil mannayo!" },
    { word: "Yeppeoyo (예뻐요)", pron: "yep-po-yo", uz: "Chiroyli", cat: "Madaniyat", ex: "Seoul-i jeongmal yeppeoyo!" },
    { word: "Ne / Aniyo (네 / 아니요)", pron: "ne / a-ni-yo", uz: "Ha / Yo‘q", cat: "Kundalik", ex: "Ne, gwaenchanhayo." },
    { word: "Saranghaeyo (사랑해요)", pron: "sa-rang-he-yo", uz: "Yaxshi ko‘raman", cat: "Madaniyat", ex: "Hanguk munhwa-reul saranghaeyo." },
    { word: "Hwan-yeonghamnida (환영합니다)", pron: "hwan-yong-ham-ni-da", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Hanguk-e hwan-yeonghamnida!" }
  ],
  zh: [
    { word: "Zǎoshang hǎo (早上好)", pron: "zao-shang hao", uz: "Xayrli tong", cat: "Kundalik", ex: "Zǎoshang hǎo, lǎoshī!" },
    { word: "Duìbuqǐ (对不起)", pron: "duy-bu-chi", uz: "Kechirasiz", cat: "Kundalik", ex: "Duìbuqǐ, qǐngwèn..." },
    { word: "Qǐng (请)", pron: "ching", uz: "Iltimos", cat: "Kundalik", ex: "Qǐng jìn!" },
    { word: "Duōshǎo qián? (多少钱？)", pron: "dwo-shao chyan", uz: "Qancha turadi?", cat: "Xarid", ex: "Zhège duōshǎo qián?" },
    { word: "Wǒ tīng bù dǒng (我听不懂)", pron: "wo ting bu dong", uz: "Tushunmayapman", cat: "Kundalik", ex: "Duìbuqǐ, wǒ tīng bù dǒng." },
    { word: "Shuǐ / Chá (水 / 茶)", pron: "shuy / cha", uz: "Suv / Choy", cat: "Taom", ex: "Wǒ yào yī bēi chá." },
    { word: "Hěn hǎochī! (很好吃)", pron: "hen hao-chi", uz: "Juda mazali!", cat: "Taom", ex: "Zhōngguó cài hěn hǎochī!" },
    { word: "Mǎidān (买单)", pron: "may-dan", uz: "Hisob", cat: "Taom", ex: "Fúwùyuán, mǎidān!" },
    { word: "Jīchǎng (机场)", pron: "ji-chang", uz: "Aeroport", cat: "Sayohat", ex: "Qù Běijīng jīchǎng." },
    { word: "Huǒchēzhàn (火车站)", pron: "hwo-che-jan", uz: "Vokzal", cat: "Sayohat", ex: "Huǒchēzhàn zài nǎlǐ?" },
    { word: "Jiǔdiàn (酒店)", pron: "jyu-dyan", uz: "Mehmonxona", cat: "Sayohat", ex: "Wǒ dìng le jiǔdiàn." },
    { word: "Bówùguǎn (博物馆)", pron: "bo-wu-gwan", uz: "Muzey", cat: "Madaniyat", ex: "Gùgōng bówùguǎn hěn dà." },
    { word: "Zuǒ / Yòu (左 / 右)", pron: "zwo / yo", uz: "Chap / O‘ng", cat: "Sayohat", ex: "Wǎng yòu zhuǎn." },
    { word: "Bāngmáng (帮忙)", pron: "bang-mang", uz: "Yordam bering", cat: "Sayohat", ex: "Qǐng bāngmáng wǒ!" },
    { word: "Yī, èr, sān (一、二、三)", pron: "yi, er, san", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Yào liǎng zhāng piào." },
    { word: "Shí / Bǎi (十 / 百)", pron: "shi / bay", uz: "O‘n / Yuz", cat: "Raqam", ex: "Yī bǎi kuài." },
    { word: "Péngyou (朋友)", pron: "peng-yo", uz: "Do‘st", cat: "Kundalik", ex: "Wǒmen shì hǎo péngyou." },
    { word: "Jīntiān / Míngtiān (今天 / 明天)", pron: "jin-tyan / ming-tyan", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Míngtiān jiàn!" },
    { word: "Piàoliang (漂亮)", pron: "pyao-lyang", uz: "Chiroyli", cat: "Madaniyat", ex: "Chángchéng hěn piàoliang!" },
    { word: "Huānyíng (欢迎)", pron: "hwan-ying", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Huānyíng lái Zhōngguó!" }
  ],
  fr: [
    { word: "Bonsoir", pron: "bon-swar", uz: "Xayrli kech", cat: "Kundalik", ex: "Bonsoir, madame!" },
    { word: "S'il vous plaît", pron: "sil vu ple", uz: "Iltimos", cat: "Kundalik", ex: "Un café, s'il vous plaît." },
    { word: "Excusez-moi", pron: "ek-skyu-ze mwa", uz: "Kechirasiz", cat: "Kundalik", ex: "Excusez-moi, où est le Louvre?" },
    { word: "Combien ça coûte ?", pron: "kom-byen sa kut", uz: "Bu qancha turadi?", cat: "Xarid", ex: "Combien ça coûte, s'il vous plaît ?" },
    { word: "Je ne comprends pas", pron: "je ne kom-pron pa", uz: "Tushunmayapman", cat: "Kundalik", ex: "Pardon, je ne comprends pas." },
    { word: "De l'eau / Du pain", pron: "de lo / dyu pen", uz: "Suv / Non", cat: "Taom", ex: "Une bouteille d'eau, s'il vous plaît." },
    { word: "C'est délicieux", pron: "se de-li-syo", uz: "Juda mazali", cat: "Taom", ex: "Ce croissant est délicieux!" },
    { word: "L'addition", pron: "la-di-syon", uz: "Hisob", cat: "Taom", ex: "L'addition, s'il vous plaît." },
    { word: "Aéroport", pron: "a-e-ro-por", uz: "Aeroport", cat: "Sayohat", ex: "Le bus pour l'aéroport." },
    { word: "Gare", pron: "gar", uz: "Vokzal", cat: "Sayohat", ex: "Où est la gare du Nord?" },
    { word: "Hôtel", pron: "o-tel", uz: "Mehmonxona", cat: "Sayohat", ex: "J'ai réservé un hôtel." },
    { word: "Musée", pron: "myu-ze", uz: "Muzey", cat: "Madaniyat", ex: "Le musée d'Orsay est magnifique." },
    { word: "À droite / À gauche", pron: "a drwat / a gosh", uz: "O‘ngga / Chapga", cat: "Sayohat", ex: "Tournez à gauche ici." },
    { word: "Aidez-moi", pron: "e-de mwa", uz: "Menga yordam bering", cat: "Sayohat", ex: "Aidez-moi, s'il vous plaît!" },
    { word: "Un, deux, trois", pron: "an, do, trwa", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Deux billets pour Paris." },
    { word: "Ami / Amie", pron: "a-mi", uz: "Do‘st", cat: "Kundalik", ex: "Bonjour, mon ami!" },
    { word: "Aujourd'hui / Demain", pron: "o-jur-dwi / de-men", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "À demain!" },
    { word: "Magnifique", pron: "man-yi-fik", uz: "Ajoyib / Go‘zal", cat: "Madaniyat", ex: "Paris est une ville magnifique." },
    { word: "De rien", pron: "de ryen", uz: "Arzimaydi", cat: "Kundalik", ex: "Merci! — De rien." },
    { word: "Bienvenue", pron: "byen-ve-nyu", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Bienvenue en France!" }
  ],
  de: [
    { word: "Guten Morgen", pron: "gu-ten mor-gen", uz: "Xayrli tong", cat: "Kundalik", ex: "Guten Morgen! Wie geht es Ihnen?" },
    { word: "Bitte", pron: "bit-te", uz: "Iltimos / Arzimaydi", cat: "Kundalik", ex: "Einen Kaffee, bitte." },
    { word: "Entschuldigung", pron: "ent-shul-di-gung", uz: "Kechirasiz", cat: "Kundalik", ex: "Entschuldigung, wo ist der Bahnhof?" },
    { word: "Wie viel kostet das?", pron: "vi fil kos-tet das", uz: "Bu qancha turadi?", cat: "Xarid", ex: "Wie viel kostet dieses Buch?" },
    { word: "Ich verstehe nicht", pron: "ix fer-shte-e nixt", uz: "Tushunmayapman", cat: "Kundalik", ex: "Es tut mir leid, ich verstehe nicht." },
    { word: "Wasser / Brot", pron: "vas-ser / brot", uz: "Suv / Non", cat: "Taom", ex: "Ein Glas Wasser, bitte." },
    { word: "Sehr lecker!", pron: "zer lek-ker", uz: "Juda mazali!", cat: "Taom", ex: "Das Essen ist sehr lecker!" },
    { word: "Die Rechnung, bitte", pron: "di rex-nung bit-te", uz: "Hisobni bering, iltimos", cat: "Taom", ex: "Wir möchten zahlen, die Rechnung bitte." },
    { word: "Flughafen", pron: "flug-ha-fen", uz: "Aeroport", cat: "Sayohat", ex: "Wie komme ich zum Flughafen?" },
    { word: "Bahnhof", pron: "ban-hof", uz: "Vokzal", cat: "Sayohat", ex: "Der Zug fährt vom Hauptbahnhof ab." },
    { word: "Hotel", pron: "ho-tel", uz: "Mehmonxona", cat: "Sayohat", ex: "Das Hotel liegt im Zentrum." },
    { word: "Museum", pron: "mu-ze-um", uz: "Muzey", cat: "Madaniyat", ex: "Die Museumsinsel in Berlin." },
    { word: "Rechts / Links", pron: "rexts / links", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Gehen Sie links!" },
    { word: "Hilfe!", pron: "hil-fe", uz: "Yordam!", cat: "Sayohat", ex: "Können Sie mir helfen?" },
    { word: "Eins, zwei, drei", pron: "ayns, tsvay, dray", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Zwei Fahrkarten, bitte." },
    { word: "Freund", pron: "froynd", uz: "Do‘st", cat: "Kundalik", ex: "Hallo, mein Freund!" },
    { word: "Heute / Morgen", pron: "hoy-te / mor-gen", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Bis morgen!" },
    { word: "Wunderschön", pron: "vun-der-shyon", uz: "Juda go‘zal", cat: "Madaniyat", ex: "Die Alpen sind wunderschön." },
    { word: "Ja / Nein", pron: "ya / nayn", uz: "Ha / Yo‘q", cat: "Kundalik", ex: "Ja, sehr gern!" },
    { word: "Willkommen", pron: "vil-kom-men", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Willkommen in Deutschland!" }
  ],
  es: [
    { word: "Buenos días", pron: "bwe-nos di-as", uz: "Xayrli tong", cat: "Kundalik", ex: "¡Buenos días! ¿Cómo estás?" },
    { word: "Por favor", pron: "por fa-vor", uz: "Iltimos", cat: "Kundalik", ex: "Un café, por favor." },
    { word: "Disculpe / Perdón", pron: "dis-kul-pe", uz: "Kechirasiz", cat: "Kundalik", ex: "Disculpe, ¿dónde está el museo?" },
    { word: "¿Cuánto cuesta?", pron: "kwan-to kwes-ta", uz: "Qancha turadi?", cat: "Xarid", ex: "¿Cuánto cuesta esta camisa?" },
    { word: "No entiendo", pron: "no en-tyen-do", uz: "Tushunmayapman", cat: "Kundalik", ex: "Lo siento, no entiendo." },
    { word: "Agua / Comida", pron: "a-gwa / ko-mi-da", uz: "Suv / Ovqat", cat: "Taom", ex: "Agua fría, por favor." },
    { word: "¡Muy delicioso!", pron: "muy de-li-syo-so", uz: "Juda mazali!", cat: "Taom", ex: "La paella está muy deliciosa." },
    { word: "La cuenta, por favor", pron: "la kwen-ta", uz: "Hisobni bering", cat: "Taom", ex: "Camarero, la cuenta por favor." },
    { word: "Aeropuerto", pron: "a-e-ro-pwer-to", uz: "Aeroport", cat: "Sayohat", ex: "Necesito ir al aeropuerto." },
    { word: "Estación de tren", pron: "es-ta-syon", uz: "Temiryo‘l bekati", cat: "Sayohat", ex: "La estación está cerca." },
    { word: "Hotel", pron: "o-tel", uz: "Mehmonxona", cat: "Sayohat", ex: "El hotel tiene buena vista." },
    { word: "Derecha / Izquierda", pron: "de-re-cha / is-kyer-da", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Gire a la derecha." },
    { word: "¡Ayuda!", pron: "a-yu-da", uz: "Yordam bering!", cat: "Sayohat", ex: "¿Puede ayudarme?" },
    { word: "Uno, dos, tres", pron: "u-no, dos, tres", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Tres entradas, por favor." },
    { word: "Amigo", pron: "a-mi-go", uz: "Do‘st", cat: "Kundalik", ex: "¡Muchas gracias, amigo!" },
    { word: "Hoy / Mañana", pron: "oy / man-ya-na", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "¡Hasta mañana!" },
    { word: "Hermoso", pron: "er-mo-so", uz: "Chiroyli", cat: "Madaniyat", ex: "Qué lugar tan hermoso!" },
    { word: "De nada", pron: "de na-da", uz: "Arzimaydi", cat: "Kundalik", ex: "¡Gracias! — De nada." },
    { word: "Sí / No", pron: "si / no", uz: "Ha / Yo‘q", cat: "Kundalik", ex: "Sí, claro que sí." },
    { word: "¡Bienvenidos!", pron: "byen-ve-ni-dos", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "¡Bienvenidos a España!" }
  ],
  it: [
    { word: "Buonasera", pron: "bwo-na-se-ra", uz: "Xayrli kech", cat: "Kundalik", ex: "Buonasera a tutti!" },
    { word: "Per favore", pron: "per fa-vo-re", uz: "Iltimos", cat: "Kundalik", ex: "Un espresso, per favore." },
    { word: "Scusi / Mi scusi", pron: "sku-zi", uz: "Kechirasiz", cat: "Kundalik", ex: "Mi scusi, dov'è il Colosseo?" },
    { word: "Quanto costa?", pron: "kwan-to kos-ta", uz: "Qancha turadi?", cat: "Xarid", ex: "Quanto costa questo gelato?" },
    { word: "Non capisco", pron: "non ka-pis-ko", uz: "Tushunmayapman", cat: "Kundalik", ex: "Mi dispiace, non capisco." },
    { word: "Acqua / Pizza", pron: "ak-kwa / pit-sa", uz: "Suv / Pitsa", cat: "Taom", ex: "Acqua naturale, per favore." },
    { word: "Buonissimo!", pron: "bwo-nis-si-mo", uz: "Juda mazali!", cat: "Taom", ex: "Questa pasta è buonissima!" },
    { word: "Il conto, per favore", pron: "il kon-to", uz: "Hisob, iltimos", cat: "Taom", ex: "Scusi, il conto per favore." },
    { word: "Aeroporto", pron: "a-e-ro-por-to", uz: "Aeroport", cat: "Sayohat", ex: "Il taxi per l'aeroporto." },
    { word: "Stazione", pron: "stat-syo-ne", uz: "Vokzal", cat: "Sayohat", ex: "La stazione Termini è grande." },
    { word: "Albergo", pron: "al-ber-go", uz: "Mehmonxona", cat: "Sayohat", ex: "Il nostro albergo è vicino." },
    { word: "Destra / Sinistra", pron: "des-tra / si-nis-tra", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Sempre dritto, poi a sinistra." },
    { word: "Aiuto!", pron: "a-yu-to", uz: "Yordam!", cat: "Sayohat", ex: "Può aiutarmi, per favore?" },
    { word: "Uno, due, tre", pron: "u-no, du-e, tre", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Due biglietti per Roma." },
    { word: "Amico", pron: "a-mi-ko", uz: "Do‘st", cat: "Kundalik", ex: "Ciao, amico mio!" },
    { word: "Oggi / Domani", pron: "oj-ji / do-ma-ni", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "A domani!" },
    { word: "Bellissimo", pron: "bel-lis-si-mo", uz: "Juda go‘zal", cat: "Madaniyat", ex: "L'Italia è bellissima!" },
    { word: "Prego", pron: "pre-go", uz: "Arzimaydi / Marhamat", cat: "Kundalik", ex: "Grazie! — Prego!" },
    { word: "Sì / No", pron: "si / no", uz: "Ha / Yo‘q", cat: "Kundalik", ex: "Sì, certo!" },
    { word: "Benvenuti!", pron: "ben-ve-nu-ti", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Benvenuti a Venezia!" }
  ],
  pt: [
    { word: "Bom dia", pron: "bom ji-a", uz: "Xayrli tong", cat: "Kundalik", ex: "Bom dia! Tudo bem?" },
    { word: "Por favor", pron: "por fa-vor", uz: "Iltimos", cat: "Kundalik", ex: "Uma água, por favor." },
    { word: "Com licença", pron: "kom li-sen-sa", uz: "Kechirasiz / Ruxsat eting", cat: "Kundalik", ex: "Com licença, onde fica a praia?" },
    { word: "Quanto custa?", pron: "kwan-tu kus-ta", uz: "Qancha turadi?", cat: "Xarid", ex: "Quanto custa isso?" },
    { word: "Não entendo", pron: "nau en-ten-du", uz: "Tushunmayapman", cat: "Kundalik", ex: "Desculpe, não entendo." },
    { word: "Água / Café", pron: "a-gwa / ka-fe", uz: "Suv / Qahva", cat: "Taom", ex: "O café brasileiro é famoso." },
    { word: "Muito gostoso!", pron: "muy-tu gos-to-zu", uz: "Juda mazali!", cat: "Taom", ex: "Essa comida está muito gostosa!" },
    { word: "A conta, por favor", pron: "a kon-ta", uz: "Hisob, iltimos", cat: "Taom", ex: "Garçom, a conta por favor." },
    { word: "Aeroporto", pron: "a-e-ro-por-tu", uz: "Aeroport", cat: "Sayohat", ex: "Vou para o aeroporto." },
    { word: "Hotel", pron: "o-tel", uz: "Mehmonxona", cat: "Sayohat", ex: "O hotel fica no centro." },
    { word: "Direita / Esquerda", pron: "ji-rey-ta / is-ker-da", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Vire à direita." },
    { word: "Ajuda", pron: "a-ju-da", uz: "Yordam", cat: "Sayohat", ex: "Preciso de ajuda." },
    { word: "Um, dois, três", pron: "um, doys, tres", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Dois ingressos, por favor." },
    { word: "Amigo", pron: "a-mi-gu", uz: "Do‘st", cat: "Kundalik", ex: "Obrigado, meu amigo!" },
    { word: "Hoje / Amanhã", pron: "o-ji / a-man-ya", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Até amanhã!" },
    { word: "Lindo", pron: "lin-du", uz: "Chiroyli", cat: "Madaniyat", ex: "Rio de Janeiro é lindo!" },
    { word: "De nada", pron: "ji na-da", uz: "Arzimaydi", cat: "Kundalik", ex: "Obrigado! — De nada!" },
    { word: "Bem-vindo!", pron: "bem-vin-du", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Bem-vindo a Lisboa!" }
  ],
  fa: [
    { word: "Sobh bekheir (صبح بخیر)", pron: "sobh be-xeyr", uz: "Xayrli tong", cat: "Kundalik", ex: "Sobh bekheir, haletun chetore?" },
    { word: "Lotfan (لطفاً)", pron: "lot-fan", uz: "Iltimos", cat: "Kundalik", ex: "Yek chai lotfan." },
    { word: "Bebakhshid (ببخشید)", pron: "be-bax-shid", uz: "Kechirasiz", cat: "Kundalik", ex: "Bebakhshid, metro kojast?" },
    { word: "Chand ast? (چند است؟)", pron: "chand ast", uz: "Qancha turadi?", cat: "Xarid", ex: "In farsh chand ast?" },
    { word: "Nemifahmam (نمی‌فهمم)", pron: "ne-mi-fah-mam", uz: "Tushunmayapman", cat: "Kundalik", ex: "Bebakhshid, nemifahmam." },
    { word: "Āb / Nān (آب / نان)", pron: "ob / non", uz: "Suv / Non", cat: "Taom", ex: "Āb-e sard lotfan." },
    { word: "Khoshmazeh (خوشمزه)", pron: "xosh-ma-ze", uz: "Mazali", cat: "Taom", ex: "Ghaza kheili khoshmazeh bud!" },
    { word: "Forudgah (فرودگاه)", pron: "fo-rud-goh", uz: "Aeroport", cat: "Sayohat", ex: "Be forudgah miravam." },
    { word: "Hotel (هتل)", pron: "ho-tel", uz: "Mehmonxona", cat: "Sayohat", ex: "Hotel dar markaz ast." },
    { word: "Rāst / Chap (راست / چپ)", pron: "rost / chap", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Be rāst bepichid." },
    { word: "Komak (کمک)", pron: "ko-mak", uz: "Yordam", cat: "Sayohat", ex: "Lotfan komak konid." },
    { word: "Yek, do, seh (یک، دو، سه)", pron: "yek, do, se", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Do belit lotfan." },
    { word: "Dust (دوست)", pron: "dust", uz: "Do‘st", cat: "Kundalik", ex: "Shoma dust-e man hastid." },
    { word: "Emruz / Farda (امروز / فردا)", pron: "em-ruz / far-da", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Ta farda!" },
    { word: "Zibā (زیبا)", pron: "zi-bo", uz: "Go‘zal", cat: "Madaniyat", ex: "Shiraz kheili zibā ast!" },
    { word: "Khosh āmadid (خوش آمدید)", pron: "xosh o-ma-did", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Be Iran khosh āmadid!" }
  ],
  hi: [
    { word: "Suprabhat (सुप्रभात)", pron: "su-pra-bhat", uz: "Xayrli tong", cat: "Kundalik", ex: "Suprabhat! Aap kaise hain?" },
    { word: "Kripya (कृपया)", pron: "krip-ya", uz: "Iltimos", cat: "Kundalik", ex: "Kripya mujhe batayein." },
    { word: "Maaf kijiye (माफ़ कीजिए)", pron: "maf ki-ji-ye", uz: "Kechirasiz", cat: "Kundalik", ex: "Maaf kijiye, station kahan hai?" },
    { word: "Kitne ka hai? (कितने का है?)", pron: "kit-ne ka hay", uz: "Qancha turadi?", cat: "Xarid", ex: "Yeh kitab kitne ka hai?" },
    { word: "Mujhe samajh nahi aaya", pron: "mu-jhe sa-majh na-hi a-ya", uz: "Tushunmadim", cat: "Kundalik", ex: "Kripya dheere boliye." },
    { word: "Paani / Chai (पानी / चाय)", pron: "pa-ni / chay", uz: "Suv / Choy", cat: "Taom", ex: "Ek cup masala chai dijiye." },
    { word: "Bahut swadisht (बहुत स्वादिष्ट)", pron: "ba-hut swa-disht", uz: "Juda mazali", cat: "Taom", ex: "Khana bahut swadisht hai!" },
    { word: "Hawai adda (हवाई अड्डा)", pron: "ha-wa-i ad-da", uz: "Aeroport", cat: "Sayohat", ex: "Mujhe hawai adda jana hai." },
    { word: "Daya / Baya (दायाँ / बायाँ)", pron: "da-ya / ba-ya", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Dayein mudiye." },
    { word: "Madad (मदद)", pron: "ma-dad", uz: "Yordam", cat: "Sayohat", ex: "Kripya meri madad karein." },
    { word: "Ek, do, teen (एक, दो, तीन)", pron: "ek, do, tin", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Do ticket dijiye." },
    { word: "Dost (दोस्त)", pron: "dost", uz: "Do‘st", cat: "Kundalik", ex: "Aap mere achhe dost hain." },
    { word: "Aaj / Kal (आज / कल)", pron: "aj / kal", uz: "Bugun / Ertaga", cat: "Kundalik", ex: "Kal milte hain!" },
    { word: "Sundar (सुंदर)", pron: "sun-dar", uz: "Chiroyli", cat: "Madaniyat", ex: "Taj Mahal bahut sundar hai!" },
    { word: "Swagat hai (स्वागत है)", pron: "swa-gat hay", uz: "Xush kelibsiz", cat: "Madaniyat", ex: "Bharat mein aapka swagat hai!" }
  ],
  kk: [
    { word: "Qayırly tañ!", pron: "qa-yir-li tang", uz: "Xayrli tong!", cat: "Kundalik", ex: "Qayırly tañ, qalıñız qalay?" },
    { word: "Ötinemin", pron: "o-ti-ne-min", uz: "Iltimos", cat: "Kundalik", ex: "Ötinemin, kömektesiñizshi." },
    { word: "Keshiriñiz", pron: "ke-shi-ring-iz", uz: "Kechirasiz", cat: "Kundalik", ex: "Keshiriñiz, vokzal qayda?" },
    { word: "Qansha turady?", pron: "qan-sha tu-ra-di", uz: "Qancha turadi?", cat: "Xarid", ex: "Bul kädesıy qansha turady?" },
    { word: "Su / Shay", pron: "su / shay", uz: "Suv / Choy", cat: "Taom", ex: "Bir kese shay beriñiz." },
    { word: "Öte dämdi!", pron: "o-te dam-di", uz: "Juda mazali!", cat: "Taom", ex: "Beshbarmaq öte dämdi!" },
    { word: "Äuejay", pron: "a-we-jay", uz: "Aeroport", cat: "Sayohat", ex: "Astana äuejayı." },
    { word: "Qonaq üy", pron: "qo-naq uy", uz: "Mehmonxona", cat: "Sayohat", ex: "Qonaq üy ortalıqta." },
    { word: "Oñğa / Solğa", pron: "ong-ga / sol-ga", uz: "O‘ngga / Chapga", cat: "Sayohat", ex: "Oñğa burılıñız." },
    { word: "Bir, eki, üsh", pron: "bir, e-ki, ush", uz: "Bir, ikki, uch", cat: "Raqam", ex: "Eki bilet." },
    { word: "Dos", pron: "dos", uz: "Do‘st", cat: "Kundalik", ex: "Qazaq pen özbek — bauırlas dos." },
    { word: "Ädemi", pron: "a-de-mi", uz: "Chiroyli", cat: "Madaniyat", ex: "Almatı tauları öte ädemi!" },
    { word: "Qosh keldiñiz!", pron: "qosh kel-ding-iz", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Qazaqstanğa qosh keldiñiz!" }
  ],
  az: [
    { word: "Sabahınız xeyir!", pron: "sa-ba-hi-niz xe-yir", uz: "Xayrli tong!", cat: "Kundalik", ex: "Sabahınız xeyir, necəsiniz?" },
    { word: "Zəhmət olmasa", pron: "zah-mat ol-ma-sa", uz: "Iltimos", cat: "Kundalik", ex: "Bir çay, zəhmət olmasa." },
    { word: "Bağışlayın", pron: "ba-gish-la-yin", uz: "Kechirasiz", cat: "Kundalik", ex: "Bağışlayın, İçərişəhər haradadır?" },
    { word: "Neçəyədir?", pron: "ne-che-ya-dir", uz: "Qancha turadi?", cat: "Xarid", ex: "Bu xalça neçəyədir?" },
    { word: "Çox dadlıdır!", pron: "chox dad-li-dir", uz: "Juda mazali!", cat: "Taom", ex: "Azərbaycan mətbəxi çox dadlıdır!" },
    { word: "Su / Çay", pron: "su / chay", uz: "Suv / Choy", cat: "Taom", ex: "Armudu stəkanda çay." },
    { word: "Hava limanı", pron: "ha-va li-ma-ni", uz: "Aeroport", cat: "Sayohat", ex: "Heydər Əliyev hava limanı." },
    { word: "Sağ / Sol", pron: "sag / sol", uz: "O‘ng / Chap", cat: "Sayohat", ex: "Sağa dönün." },
    { word: "Bir, iki, üç", pron: "bir, i-ki, uch", uz: "Bir, ikki, uch", cat: "Raqam", ex: "İki bilet verin." },
    { word: "Dost", pron: "dost", uz: "Do‘st", cat: "Kundalik", ex: "Qardaş və dost xalqlar." },
    { word: "Gözəl", pron: "gyo-zal", uz: "Go‘zal", cat: "Madaniyat", ex: "Bakı axşamları çox gözəldir." },
    { word: "Xoş gəlmisiniz!", pron: "xosh gal-mi-si-niz", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Azərbaycana xoş gəlmisiniz!" }
  ]
};

// Qolgan barcha tillar (ky, tg, tk, uk, pl, nl, sv, da, nb, fi, el, id, ms, vi, th, sw, ro, cs, hu, he, bn, ur, ka, hy, mn, ne, si, km, lo, my, fil, sq, hr, sr, bs, bg, et, lv, lt, is, am, rw, dz, dv, mg) uchun ham maxsus sayohat va kundalik so‘zlar paketi
const EXTRA_LANG_VOCAB = {
  ky: [
    { word: "Kutmanduu tañ!", pron: "kut-man-du tang", uz: "Xayrli tong!", cat: "Kundalik", ex: "Kutmanduu tañ, kandaysız?" },
    { word: "Kechiresiz", pron: "ke-chi-re-siz", uz: "Kechirasiz", cat: "Kundalik", ex: "Kechiresiz, Bishkek vokzalı kayda?" },
    { word: "Kancha turat?", pron: "kan-cha tu-rat", uz: "Qancha turadi?", cat: "Xarid", ex: "Bul kalpak kancha turat?" },
    { word: "Ötö daamduu!", pron: "o-to dam-du", uz: "Juda mazali!", cat: "Taom", ex: "Kımız jana beshbarmak ötö daamduu!" },
    { word: "Kosh keliñizder!", pron: "kosh ke-ling-iz-der", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Yssık-Kölgö kosh keliñizder!" }
  ],
  tg: [
    { word: "Subh ba khayr!", pron: "subh ba xayr", uz: "Xayrli tong!", cat: "Kundalik", ex: "Subh ba khayr, ahvolaton chitor?" },
    { word: "Bubakhshed", pron: "bu-bax-shed", uz: "Kechirasiz", cat: "Kundalik", ex: "Bubakhshed, bozor dar kujost?" },
    { word: "Lutfan", pron: "lut-fan", uz: "Iltimos", cat: "Kundalik", ex: "Lutfan yak piyola choy dihed." },
    { word: "Chand pul ast?", pron: "chand pul ast", uz: "Qancha turadi?", cat: "Xarid", ex: "In suvenir chand pul ast?" },
    { word: "Bisyōr bolazzat!", pron: "bis-yor bo-laz-zat", uz: "Juda mazali!", cat: "Taom", ex: "Oshi palov bisyōr bolazzat ast!" },
    { word: "Khush omaded!", pron: "xush o-ma-ded", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Ba Dushanbe khush omaded!" }
  ],
  tk: [
    { word: "Ertiriňiz haýyrly!", pron: "er-ti-ring-iz ha-yir-li", uz: "Xayrli tong!", cat: "Kundalik", ex: "Ertiriňiz haýyrly bolsun!" },
    { word: "Bagyşlaň", pron: "ba-gish-lang", uz: "Kechirasiz", cat: "Kundalik", ex: "Bagyşlaň, myhmanhana nirede?" },
    { word: "Näçe durýar?", pron: "na-che dur-yar", uz: "Qancha turadi?", cat: "Xarid", ex: "Bu haly näçe durýar?" },
    { word: "Örän tagamly!", pron: "o-ran ta-gam-li", uz: "Juda mazali!", cat: "Taom", ex: "Türkmen palawy örän tagamly!" },
    { word: "Hoş geldiňiz!", pron: "hosh gel-ding-iz", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Aşgabada hoş geldiňiz!" }
  ],
  uk: [
    { word: "Dobroho ranku! (Доброго ранку)", pron: "dob-ro-ho ran-ku", uz: "Xayrli tong!", cat: "Kundalik", ex: "Dobroho ranku! Yak spravy?" },
    { word: "Bud laska (Будь ласка)", pron: "bud las-ka", uz: "Iltimos / Arzimaydi", cat: "Kundalik", ex: "Kavu, bud laska." },
    { word: "Skilky koshtuye?", pron: "skil-ki kosh-tu-ye", uz: "Qancha turadi?", cat: "Xarid", ex: "Skilky koshtuye tsey suvenir?" },
    { word: "Duzhe smachno! (Дуже смачно)", pron: "du-je smach-no", uz: "Juda mazali!", cat: "Taom", ex: "Ukrainskyi borshch duzhe smachnyi!" },
    { word: "Laskavo prosymo!", pron: "las-ka-vo pro-si-mo", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Laskavo prosymo do Kyieva!" }
  ],
  pl: [
    { word: "Dzień dobry", pron: "jen dob-ri", uz: "Xayrli kun", cat: "Kundalik", ex: "Dzień dobry! Jak się masz?" },
    { word: "Proszę", pron: "pro-she", uz: "Iltimos / Marhamat", cat: "Kundalik", ex: "Wodę, proszę." },
    { word: "Przepraszam", pron: "pshe-pra-sham", uz: "Kechirasiz", cat: "Kundalik", ex: "Przepraszam, gdzie jest dworzec?" },
    { word: "Ile to kosztuje?", pron: "i-le to kosh-tu-ye", uz: "Qancha turadi?", cat: "Xarid", ex: "Ile to kosztuje?" },
    { word: "Pyszne!", pron: "pish-ne", uz: "Juda mazali!", cat: "Taom", ex: "Pierogi są pyszne!" }
  ],
  nl: [
    { word: "Goedemorgen", pron: "hu-de-mor-hen", uz: "Xayrli tong", cat: "Kundalik", ex: "Goedemorgen! Hoe gaat het?" },
    { word: "Alstublieft", pron: "als-tyu-blift", uz: "Iltimos", cat: "Kundalik", ex: "Een koffie, alstublieft." },
    { word: "Pardon / Sorry", pron: "par-don", uz: "Kechirasiz", cat: "Kundalik", ex: "Pardon, waar is het station?" },
    { word: "Hoeveel kost dit?", pron: "hu-vel kost dit", uz: "Bu qancha turadi?", cat: "Xarid", ex: "Hoeveel kost een kaartje?" },
    { word: "Heerlijk!", pron: "her-lik", uz: "Juda mazali!", cat: "Taom", ex: "De stroopwafel is heerlijk!" }
  ],
  el: [
    { word: "Kalimera (Καλημέρα)", pron: "ka-li-me-ra", uz: "Xayrli tong", cat: "Kundalik", ex: "Kalimera! Ti kanete?" },
    { word: "Parakalo (Παρακαλώ)", pron: "pa-ra-ka-lo", uz: "Iltimos / Arzimaydi", cat: "Kundalik", ex: "Ena nero, parakalo." },
    { word: "Signomi (Συγγνώμη)", pron: "sig-no-mi", uz: "Kechirasiz", cat: "Kundalik", ex: "Signomi, pou einai i Akropoli?" },
    { word: "Poso kanei?", pron: "po-so ka-ni", uz: "Qancha turadi?", cat: "Xarid", ex: "Poso kanei afto?" },
    { word: "Nostimo! (Νόστιμο)", pron: "nos-ti-mo", uz: "Mazali!", cat: "Taom", ex: "I elliniki salata einai nostimi!" }
  ],
  id: [
    { word: "Selamat pagi", pron: "se-la-mat pa-gi", uz: "Xayrli tong", cat: "Kundalik", ex: "Selamat pagi! Apa kabar?" },
    { word: "Tolong", pron: "to-long", uz: "Iltimos / Yordam", cat: "Kundalik", ex: "Tolong bantu saya." },
    { word: "Permisi", pron: "per-mi-si", uz: "Kechirasiz", cat: "Kundalik", ex: "Permisi, di mana bandara?" },
    { word: "Berapa harganya?", pron: "be-ra-pa har-ga-nya", uz: "Narxi qancha?", cat: "Xarid", ex: "Berapa harganya ini?" },
    { word: "Enak sekali!", pron: "e-nak se-ka-li", uz: "Juda mazali!", cat: "Taom", ex: "Nasi goreng ini enak sekali!" }
  ],
  ms: [
    { word: "Selamat pagi", pron: "se-la-mat pa-gi", uz: "Xayrli tong", cat: "Kundalik", ex: "Selamat pagi, kawan!" },
    { word: "Sila / Tolong", pron: "si-la / to-long", uz: "Iltimos", cat: "Kundalik", ex: "Tolong tunjukkan jalan." },
    { word: "Maafkan saya", pron: "ma-af-kan sa-ya", uz: "Kechirasiz", cat: "Kundalik", ex: "Maafkan saya, di mana stesen?" },
    { word: "Berapa harga?", pron: "be-ra-pa har-ga", uz: "Qancha turadi?", cat: "Xarid", ex: "Berapa harga beg ini?" },
    { word: "Sangat sedap!", pron: "sa-ngat se-dap", uz: "Juda mazali!", cat: "Taom", ex: "Nasi lemak sangat sedap!" }
  ],
  vi: [
    { word: "Chào buổi sáng", pron: "chao bwoy sang", uz: "Xayrli tong", cat: "Kundalik", ex: "Chào buổi sáng, bạn khỏe không?" },
    { word: "Làm ơn", pron: "lam on", uz: "Iltimos", cat: "Kundalik", ex: "Làm ơn cho tôi nước." },
    { word: "Xin lỗi", pron: "sin loy", uz: "Kechirasiz", cat: "Kundalik", ex: "Xin lỗi, nhà ga ở đâu?" },
    { word: "Bao nhiêu tiền?", pron: "bao nyu tyen", uz: "Qancha turadi?", cat: "Xarid", ex: "Cái này bao nhiêu tiền?" },
    { word: "Rất ngon!", pron: "zat ngon", uz: "Juda mazali!", cat: "Taom", ex: "Phở Hà Nội rất ngon!" }
  ],
  th: [
    { word: "Sawasdee krap/ka (สวัสดี)", pron: "sa-wat-di", uz: "Salom", cat: "Kundalik", ex: "Sawasdee, sabai dee mai?" },
    { word: "Khor thot (ขอโทษ)", pron: "xo tot", uz: "Kechirasiz", cat: "Kundalik", ex: "Khor thot, sathani rotfai yu tee nai?" },
    { word: "Tao rai? (เท่าไหร่)", pron: "tao ray", uz: "Qancha turadi?", cat: "Xarid", ex: "An nee tao rai?" },
    { word: "Aroi mak! (อร่อยมาก)", pron: "a-roy mak", uz: "Juda mazali!", cat: "Taom", ex: "Pad Thai aroi mak!" },
    { word: "Nam (น้ำ)", pron: "nam", uz: "Suv", cat: "Taom", ex: "Khor nam plao." }
  ],
  sw: [
    { word: "Habari za asubuhi", pron: "ha-ba-ri za a-su-bu-hi", uz: "Xayrli tong", cat: "Kundalik", ex: "Habari za asubuhi, rafiki!" },
    { word: "Tafadhali", pron: "ta-fa-za-li", uz: "Iltimos", cat: "Kundalik", ex: "Maji, tafadhali." },
    { word: "Samahani", pron: "sa-ma-ha-ni", uz: "Kechirasiz", cat: "Kundalik", ex: "Samahani, uwanja wa ndege uko wapi?" },
    { word: "Bei gani?", pron: "bey ga-ni", uz: "Narxi qancha?", cat: "Xarid", ex: "Hii ni bei gani?" },
    { word: "Tamu sana!", pron: "ta-mu sa-na", uz: "Juda mazali!", cat: "Taom", ex: "Chakula ni tamu sana!" }
  ],
  sv: [
    { word: "God morgon", pron: "gud mor-gon", uz: "Xayrli tong", cat: "Kundalik", ex: "God morgon! Hur mår du?" },
    { word: "Tack så mycket", pron: "tak so myuk-ke", uz: "Katta rahmat", cat: "Kundalik", ex: "Tack så mycket för hjälpen!" },
    { word: "Ursäkta mig", pron: "ur-sek-ta mey", uz: "Kechirasiz", cat: "Kundalik", ex: "Ursäkta, var ligger museet?" },
    { word: "Vad kostar det?", pron: "vad kos-tar det", uz: "Qancha turadi?", cat: "Xarid", ex: "Vad kostar en kaffe?" },
    { word: "Jättegott!", pron: "yet-te-got", uz: "Juda mazali!", cat: "Taom", ex: "Kanelbullen är jättegod!" }
  ],
  he: [
    { word: "Boker tov (בוקר טוב)", pron: "bo-ker tov", uz: "Xayrli tong", cat: "Kundalik", ex: "Boker tov, ma shlomcha?" },
    { word: "Bevakasha (בבקשה)", pron: "be-va-ka-sha", uz: "Iltimos / Arzimaydi", cat: "Kundalik", ex: "Mayim, bevakasha." },
    { word: "Slicha (סליחה)", pron: "sli-xa", uz: "Kechirasiz", cat: "Kundalik", ex: "Slicha, eifo ha-tachana?" },
    { word: "Kama ze ole?", pron: "ka-ma ze o-le", uz: "Qancha turadi?", cat: "Xarid", ex: "Kama ze ole?" },
    { word: "Ta'im me'od! (טעים מאוד)", pron: "ta-im me-od", uz: "Juda mazali!", cat: "Taom", ex: "Ha-falafel ta'im me'od!" }
  ],
  ka: [
    { word: "Dila mshvidobisa (დილა მშვიდობისა)", pron: "di-la mshvi-do-bi-sa", uz: "Xayrli tong", cat: "Kundalik", ex: "Dila mshvidobisa, rogor khart?" },
    { word: "Tu sheidzleba (თუ შეიძლება)", pron: "tu she-idz-le-ba", uz: "Iltimos", cat: "Kundalik", ex: "Tskali tu sheidzleba." },
    { word: "Bodishi (ბოდიში)", pron: "bo-di-shi", uz: "Kechirasiz", cat: "Kundalik", ex: "Bodishi, sad aris metro?" },
    { word: "Ra ghirs? (რა ღირს?)", pron: "ra g‘irs", uz: "Qancha turadi?", cat: "Xarid", ex: "Es ra ghirs?" },
    { word: "Dzalian gemrielia!", pron: "dza-li-an gem-ri-e-li-a", uz: "Juda mazali!", cat: "Taom", ex: "Khachapuri dzalian gemrielia!" }
  ],
  hy: [
    { word: "Bari luys (Բարի լույս)", pron: "ba-ri luys", uz: "Xayrli tong", cat: "Kundalik", ex: "Bari luys, vonc eq?" },
    { word: "Khndrum em (Խնդրում եմ)", pron: "xnd-rum em", uz: "Iltimos", cat: "Kundalik", ex: "Jur tveq, khndrum em." },
    { word: "Nereceq (Ներեցեք)", pron: "ne-re-tseq", uz: "Kechirasiz", cat: "Kundalik", ex: "Nereceq, vortex e hraparaky?" },
    { word: "Inch arzhi?", pron: "inch ar-ji", uz: "Qancha turadi?", cat: "Xarid", ex: "Sa inch arzhi?" },
    { word: "Shat hamex e!", pron: "shat ha-mex e", uz: "Juda mazali!", cat: "Taom", ex: "Lavashy shat hamex e!" }
  ],
  mn: [
    { word: "Öglöönii mend! (Өглөөний мэнд)", pron: "og-lo-ni mend", uz: "Xayrli tong!", cat: "Kundalik", ex: "Öglöönii mend, sain bainuu?" },
    { word: "Uuchlaarai (Уучлаарай)", pron: "uuch-la-ray", uz: "Kechirasiz", cat: "Kundalik", ex: "Uuchlaarai, buudal haana baina?" },
    { word: "Tedün tögrög ve?", pron: "te-dun tog-rog ve", uz: "Qancha turadi?", cat: "Xarid", ex: "Ene yamar ünetei ve?" },
    { word: "Mash amttai!", pron: "mash amt-tay", uz: "Juda mazali!", cat: "Taom", ex: "Buuz mash amttai baina!" },
    { word: "Tavtai morilno uu!", pron: "tav-tay mo-ril-no u", uz: "Xush kelibsiz!", cat: "Madaniyat", ex: "Mongold tavtai morilno uu!" }
  ],
  ur: [
    { word: "Subah bakhair (صبح بخیر)", pron: "su-bah ba-xayr", uz: "Xayrli tong", cat: "Kundalik", ex: "Subah bakhair, aap kaise hain?" },
    { word: "Meherbani (مہربانی)", pron: "me-her-ba-ni", uz: "Iltimos / Marhamat", cat: "Kundalik", ex: "Meherbani farma kar pani dein." },
    { word: "Maaf kijiye (معاف کیجیے)", pron: "maf ki-ji-ye", uz: "Kechirasiz", cat: "Kundalik", ex: "Maaf kijiye, bazaar kahan hai?" },
    { word: "Kitne ka hai?", pron: "kit-ne ka hay", uz: "Qancha turadi?", cat: "Xarid", ex: "Yeh cheez kitne ki hai?" },
    { word: "Bohat mazedar!", pron: "bo-hat ma-ze-dar", uz: "Juda mazali!", cat: "Taom", ex: "Biryani bohat mazedar hai!" }
  ],
  bn: [
    { word: "Shubho shokal (শুভ সকাল)", pron: "shub-ho sho-kal", uz: "Xayrli tong", cat: "Kundalik", ex: "Shubho shokal! Kemon achen?" },
    { word: "Doya kore (দয়া করে)", pron: "do-ya ko-re", uz: "Iltimos", cat: "Kundalik", ex: "Doya kore ektu jol din." },
    { word: "Dukkhoito / Maaf korben", pron: "maf kor-ben", uz: "Kechirasiz", cat: "Kundalik", ex: "Maaf korben, station kothay?" },
    { word: "Koto daam?", pron: "ko-to dam", uz: "Narxi qancha?", cat: "Xarid", ex: "Etar daam koto?" },
    { word: "Khub shushadu!", pron: "khub shu-sha-du", uz: "Juda mazali!", cat: "Taom", ex: "Khabar khub shushadu!" }
  ]
};

// Sayohat va o‘rganish uchun universal 12 ta inglizcha-o‘zbekcha tayanch iboralar (har bir davlatga qo‘shimcha qilib beriladi)
const UNIVERSAL_TRAVEL_PHRASES = [
  { word: "Where is the city center?", pron: "we-er iz ze si-ti sen-ter", uz: "Shahar markazi qayerda?", cat: "Sayohat", ex: "Ask politely when exploring a new city." },
  { word: "Can you speak slowly?", pron: "kan yu spik slou-li", uz: "Sekinroq gapira olasizmi?", cat: "Kundalik", ex: "Very useful when practicing a foreign language." },
  { word: "I am learning your language", pron: "ay am ler-ning yor lan-gwij", uz: "Men sizning tilingizni o‘rganyapman", cat: "Madaniyat", ex: "Locals always appreciate this phrase!" },
  { word: "May I take a photo?", pron: "mey ay teyk a fo-tou", uz: "Rasmga olsam maylimi?", cat: "Madaniyat", ex: "Always ask before photographing people or monuments." },
  { word: "Do you accept cards?", pron: "du yu ak-sept kards", uz: "Karta qabul qilasizmi?", cat: "Xarid", ex: "Helpful in cafes, shops, and taxis." },
  { word: "What do you recommend?", pron: "wot du yu re-ko-mend", uz: "Nimani tavsiya qilasiz?", cat: "Taom", ex: "Great question for waiters about national dishes." },
  { word: "No sugar, please", pron: "nou shu-gar pliz", uz: "Shakarsiz, iltimos", cat: "Taom", ex: "Useful when ordering tea or coffee." },
  { word: "What time does it open?", pron: "wot taym daz it o-pen", uz: "Soat nechada ochiladi?", cat: "Sayohat", ex: "Check museum and landmark opening hours." }
];

const GLOBAL_WRITING_PROMPTS = [
  {
    id: "w1",
    level: "A1–A2",
    title: "Mening orzumdagi sayohat (My Dream Trip)",
    lang: "Ingliz tili",
    instruction: "Qaysi davlatga sayohat qilishni xohlashingiz va u yerda nimalarni ko‘rmoqchi ekanligingiz haqida 40–80 ta so‘zdan iborat matn yozing.",
    targetWords: ["travel", "country", "capital", "culture", "delicious", "visit"],
    minWords: 30,
    starter: "My dream destination is Japan. I want to visit Tokyo because..."
  },
  {
    id: "w2",
    level: "A2–B1",
    title: "O‘zbekiston haqida do‘stga xat (Letter about Uzbekistan)",
    lang: "Ingliz tili",
    instruction: "Chet ellik do‘stingizga O‘zbekistonning tarixiy shaharlari, mehmondo‘stligi va taomlari haqida qisqa xat yozing.",
    targetWords: ["hospitality", "heritage", "traditional", "architecture", "welcome", "recommend"],
    minWords: 45,
    starter: "Dear friend, let me tell you about my homeland, Uzbekistan..."
  },
  {
    id: "w3",
    level: "B1–B2",
    title: "Restoranda suhbat (At a Local Restaurant)",
    lang: "Ingliz tili",
    instruction: "Sayyoh va ofitsiant o‘rtasida milliy taom buyurtma qilish bo‘yicha 6–8 qatorli dialog tuzing.",
    targetWords: ["menu", "recommend", "delicious", "beverage", "vegetarian", "receipt"],
    minWords: 40,
    starter: "Waiter: Good evening! Welcome to our restaurant.\nTourist: Thank you! What local dish..."
  },
  {
    id: "w4",
    level: "B1–B2",
    title: "Til o‘rganishning ahamiyati (Why Learn Languages?)",
    lang: "Ingliz tili",
    instruction: "Xorijiy tillarni o‘rganish sayohat, karyera va dunyoqarashga qanday ta’sir qilishini tahlil qilib yozing.",
    targetWords: ["fluency", "confidence", "perspective", "opportunity", "communication", "vocabulary"],
    minWords: 55,
    starter: "Learning a foreign language opens many doors in life. First of all,..."
  },
  {
    id: "w5",
    level: "B2–C1",
    title: "Barqaror turizm (Sustainable Tourism Essay)",
    lang: "Ingliz tili (IELTS)",
    instruction: "Turizm rivojlanishi bilan tabiat va tarixiy merosni qanday asrab qolish mumkin? Fikringizni dalillar bilan yozing.",
    targetWords: ["sustainable", "ecosystem", "heritage", "significant", "local", "protect"],
    minWords: 70,
    starter: "While global tourism brings economic benefits, protecting natural ecosystems..."
  },
  {
    id: "w6",
    level: "A2–B1",
    title: "Ikki davlatni taqqoslash (Comparing Two Countries)",
    lang: "Ingliz yoki O‘zbek tili",
    instruction: "O‘zingizga yoqqan ikkita davlatni (masalan: Turkiya va Yaponiya) madaniyati, tabiati va taomlari bo‘yicha solishtiring.",
    targetWords: ["similar", "different", "climate", "cuisine", "tradition", "modern"],
    minWords: 45,
    starter: "Although both countries have rich histories, their climates and cuisines..."
  }
];

function getCountryVocabulary(country) {
  if (!country) return [];
  const langCode = String(country.speechLang || "en-US").split("-")[0].toLowerCase();

  // Base greeting items
  const coreItems = [
    {
      word: country.greeting,
      pron: country.pronunciation,
      uz: "Salomlashish",
      cat: "Kundalik",
      lang: country.speechLang,
      ex: `${country.uzName || country.name}da asosiy salomlashish.`
    },
    {
      word: country.thanks,
      pron: country.thanks,
      uz: "Rahmat aytish",
      cat: "Kundalik",
      lang: country.speechLang,
      ex: "Minnatdorchilik bildirish iborasi."
    },
    {
      word: country.bye,
      pron: country.bye,
      uz: "Xayrlashish",
      cat: "Kundalik",
      lang: country.speechLang,
      ex: "Uchrashuv yakunida aytiladigan ibora."
    }
  ];

  const pack = LANG_VOCAB_PACKS[langCode] || EXTRA_LANG_VOCAB[langCode] || LANG_VOCAB_PACKS.en;
  const localizedPack = pack.map((item) => ({
    ...item,
    lang: country.speechLang || "en-US"
  }));

  // Country-specific contextual words
  const countrySpecific = [
    {
      word: country.capital,
      pron: country.capital,
      uz: `${country.uzName || country.name} poytaxti`,
      cat: "Sayohat",
      lang: country.speechLang || "en-US",
      ex: `Poytaxt shahar — ${country.capital}.`
    },
    {
      word: country.currency,
      pron: country.currency,
      uz: "Milliy valyuta kodi",
      cat: "Xarid",
      lang: "en-US",
      ex: `${country.uzName || country.name}da to‘lov birligi: ${country.currency}.`
    }
  ];

  // Add travel phrases if pack has fewer than 18 items so every country has 20+ words!
  const travelExtras = localizedPack.length < 18
    ? UNIVERSAL_TRAVEL_PHRASES.map((p) => ({ ...p, lang: "en-US" }))
    : UNIVERSAL_TRAVEL_PHRASES.slice(0, 4).map((p) => ({ ...p, lang: "en-US" }));

  // Load any AI-generated custom words saved for this country
  let aiWords = [];
  try {
    const saved = JSON.parse(localStorage.getItem("wa_ai_words_v1") || "{}");
    if (Array.isArray(saved[country.id])) {
      aiWords = saved[country.id].map((w) => ({ ...w, isAi: true, lang: w.lang || country.speechLang || "en-US" }));
    }
  } catch {}

  // Deduplicate by lowercase word
  const seen = new Set();
  const combined = [...aiWords, ...coreItems, ...countrySpecific, ...localizedPack, ...travelExtras].filter((item) => {
    const key = String(item.word || "").toLowerCase().trim();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return combined;
}

function getCountryWritingPrompts(country) {
  const cname = country.uzName || country.name;
  const greetClean = String(country.greeting || "Hello").replace(/\([^)]*\)/g, "").trim();
  const thanksClean = String(country.thanks || "Thank you").replace(/\([^)]*\)/g, "").trim();
  return [
    {
      id: `c-${country.id}-postcard`,
      level: "A2–B1",
      title: `${cname}dan do‘stga xat (Travel Postcard)`,
      instruction: `${country.capital} shahriga sayohat qilganingizni tasavvur qiling. Do‘stingizga ${cname} tabiati, taomlari va madaniyati haqida 40+ so‘z yozing (ingliz yoki o‘zbek tilida).`,
      targetWords: [country.capital, greetClean, thanksClean, country.currency, "culture", "travel"],
      minWords: 30,
      starter: `Hi! Greetings from ${country.capital}, the capital of ${country.name}! People here say "${greetClean}"...`
    },
    {
      id: `c-${country.id}-dialogue`,
      level: "A1–A2",
      title: `${cname}da ilk muloqot (Local Dialogue)`,
      instruction: `Mahalliy aholi vakili bilan salomlashish ("${greetClean}"), yo‘l so‘rash va rahmat aytish ("${thanksClean}") ishtirokida 5–6 qatorli dialog yozing.`,
      targetWords: [greetClean, thanksClean, country.capital, "please", "where"],
      minWords: 25,
      starter: `You: ${greetClean}! Excuse me, how can I get to the center of ${country.capital}?\nLocal: ...`
    },
    {
      id: `c-${country.id}-essay`,
      level: "B1–C1",
      title: `${cname} — tarix va zamonaviylik (Mini-Essay)`,
      instruction: `${cname} (${country.region}) tarixi va madaniyati nega dunyo uchun muhim ekanligi haqida qisqa tahliliy matn yozing.`,
      targetWords: [country.name, country.capital, "history", "heritage", "nature", "unique"],
      minWords: 50,
      starter: `${country.name}, located in ${country.region}, has a fascinating heritage...`
    }
  ];
}


// Mashhur joylar va diqqatga sazovor maskanlar bazasi (har bir davlat rasmi bilan)
const FAMOUS_PLACES_BY_COUNTRY = {
  "Uzbekistan": [
    { name: "Toshkent (Poytaxt)", wikiTitle: "Tashkent", cat: "Shahar", desc: "Markaziy Osiyoning eng yirik zamonaviy va tarixiy poytaxti — Chorsu bozori, Hazrati Imom majmuasi va Toshkent teleminorasi." },
    { name: "Registon maydoni (Samarqand)", wikiTitle: "Registan", cat: "Meros", desc: "Ulug‘bek, Sherdor va Tillakori madrasalaridan iborat Buyuk Ipak yo‘lining durdonasi." },
    { name: "Ichan Qal’a (Xiva)", wikiTitle: "Itchan Kala", cat: "Meros", desc: "YUNESKO merosi ro‘yxatidagi ochiq osmon ostidagi qadimiy shahar-muzey." },
    { name: "Po‘yi Kalon (Buxoro)", wikiTitle: "Po-i-Kalyan", cat: "Meros", desc: "XII asr Minorai Kalon va qadimiy Buxoro me’morchilik ansambli." },
    { name: "Shohi Zinda (Samarqand)", wikiTitle: "Shah-i-Zinda", cat: "Meros", desc: "Moviy koshinli maqbaralardan iborat noyob tarixiy majmua." },
    { name: "Chimyon tog‘lari (Toshkent vil.)", wikiTitle: "Chimgan", cat: "Tabiat", desc: "Tyan-Shan etaklaridagi go‘zal tog‘ kurorti va tabiat qo‘riqxonasi." }
  ],
  "Turkey": [
    { name: "Istanbul — Ayasofya", wikiTitle: "Hagia Sophia", cat: "Meros", desc: "Ikki qit’ani tutashtiruvchi Istanbulning ramziy me’moriy obidasi." },
    { name: "Kappadokiya", wikiTitle: "Cappadocia", cat: "Tabiat", desc: "Havo sharlari, g‘or uylar va ertaknamo qoya vodiylari bilan mashhur maskan." },
    { name: "Anqara (Poytaxt)", wikiTitle: "Ankara", cat: "Shahar", desc: "Turkiya Respublikasining siyosiy va madaniy poytaxti." }
  ],
  "Japan": [
    { name: "Tokio shahri", wikiTitle: "Tokyo", cat: "Shahar", desc: "Neon chiroqlar, texnologiya, Shibuya chorrahasi va qadimiy ibodatxonalar shahri." },
    { name: "Fudzi tog‘i (Mount Fuji)", wikiTitle: "Mount Fuji", cat: "Tabiat", desc: "Yaponiyaning eng baland muqaddas vulqon tog‘i va tabiat ramzi." },
    { name: "Kioto — Fushimi Inari", wikiTitle: "Fushimi Inari-taisha", cat: "Meros", desc: "Minglab qizil torii darvozalari bilan mashhur qadimiy ziyoratgoh." }
  ],
  "France": [
    { name: "Eyfel minorasi (Parij)", wikiTitle: "Eiffel Tower", cat: "Meros", desc: "Parij va Fransiyaning dunyoga mashhur temir ramzi." },
    { name: "Luvr muzeyi", wikiTitle: "Louvre", cat: "Madaniyat", desc: "Mona Liza saqlanadigan dunyodagi eng yirik san’at muzeyi." },
    { name: "Parij (Poytaxt)", wikiTitle: "Paris", cat: "Shahar", desc: "San’at, moda, Sena daryosi va tarixiy bulvarlar shahri." }
  ],
  "Italy": [
    { name: "Kolizey (Rim)", wikiTitle: "Colosseum", cat: "Meros", desc: "Qadimgi Rim imperiyasining eng ulkan amfiteatri." },
    { name: "Venetsiya kanallari", wikiTitle: "Venice", cat: "Shahar", desc: "Suv ustiga qurilgan orollar, ko‘priklar va gondolalar shahri." },
    { name: "Rim (Poytaxt)", wikiTitle: "Rome", cat: "Shahar", desc: "Mangu shahar — Uyg‘onish davri va antik yodgorliklar markazi." }
  ],
  "Egypt": [
    { name: "Giza piramidalari", wikiTitle: "Great Pyramid of Giza", cat: "Meros", desc: "Dunyoning yetti mo‘jizasidan saqlanib qolgan yagona qadimiy obida." },
    { name: "Qohira (Poytaxt)", wikiTitle: "Cairo", cat: "Shahar", desc: "Nil bo‘yidagi yirik tarixiy shahar va Misr sivilizatsiyasi markazi." }
  ],
  "United Arab Emirates": [
    { name: "Burj Xalifa (Dubay)", wikiTitle: "Burj Khalifa", cat: "Shahar", desc: "Dunyodagi eng baland bino (828 m) va zamonaviy shaharsozlik mo‘jizasi." },
    { name: "Shayx Zayd masjidi (Abu-Dabi)", wikiTitle: "Sheikh Zayed Grand Mosque", cat: "Meros", desc: "Oq marmardan bunyod etilgan muhtasham me’morchilik durdonasi." }
  ],
  "United Kingdom": [
    { name: "London — Big Ben", wikiTitle: "Big Ben", cat: "Meros", desc: "Temza bo‘yidagi mashhur soat minorasi va Vestminster saroyi." },
    { name: "London (Poytaxt)", wikiTitle: "London", cat: "Shahar", desc: "Tarixiy qal’alar, muzeylar va zamonaviy megapolis uyg‘unligi." }
  ],
  "United States": [
    { name: "Ozodlik haykali (Nyu-York)", wikiTitle: "Statue of Liberty", cat: "Meros", desc: "Nyu-York bandargohidagi tarixiy ramz." },
    { name: "Vashington (Poytaxt)", wikiTitle: "Washington, D.C.", cat: "Shahar", desc: "AQSH poytaxti — Kapitoliy va Linkoln memoriali shahri." },
    { name: "Grand Kanyon", wikiTitle: "Grand Canyon", cat: "Tabiat", desc: "Kolorado daryosi hosil qilgan ulkan tabiiy dara." }
  ],
  "South Korea": [
    { name: "Seul — Gyeongbokgung", wikiTitle: "Gyeongbokgung", cat: "Meros", desc: "Choson sulolasining markaziy qirollik saroyi." },
    { name: "Seul (Poytaxt)", wikiTitle: "Seoul", cat: "Shahar", desc: "Zamonaviy osmono‘par binolar va hanok mahallalari shahri." }
  ],
  "China": [
    { name: "Buyuk Xitoy devori", wikiTitle: "Great Wall of China", cat: "Meros", desc: "Tog‘lar uzra minglab kilometrga cho‘zilgan qadimiy mudofaa devori." },
    { name: "Pekin (Poytaxt)", wikiTitle: "Beijing", cat: "Shahar", desc: "Taqiqlangan shahar va qadimiy imperatorlik merosi markazi." }
  ],
  "India": [
    { name: "Toj Mahal (Agra)", wikiTitle: "Taj Mahal", cat: "Meros", desc: "Boburiylar davrida oq marmardan qurilgan jahon mo‘jizasi." },
    { name: "Nyu-Dehli (Poytaxt)", wikiTitle: "New Delhi", cat: "Shahar", desc: "Hindiston poytaxti — Qizil qal’a va Hind darvozasi shahri." }
  ],
  "Saudi Arabia": [
    { name: "Al-Ula va Madina / Ar-Riyod", wikiTitle: "Riyadh", cat: "Shahar", desc: "Zamonaviy Ar-Riyod osmono‘parlari va qadimiy Arabiston tarixi." },
    { name: "Makka — Masjid al-Haram", wikiTitle: "Masjid al-Haram", cat: "Meros", desc: "Islom olamining eng muqaddas ziyoratgohi." }
  ],
  "Kazakhstan": [
    { name: "Astana — Bayterek", wikiTitle: "Astana", cat: "Shahar", desc: "Qozog‘istonning zamonaviy me’moriy qiyofaga ega poytaxti." },
    { name: "Charyn kanyoni", wikiTitle: "Charyn Canyon", cat: "Tabiat", desc: "Olmaota yaqinidagi noyob qizil qoyali tabiiy dara." }
  ],
  "Russia": [
    { name: "Moskva — Qizil maydon", wikiTitle: "Red Square", cat: "Meros", desc: "Kreml va Vasiliy Blajenniy sobori joylashgan tarixiy maydon." },
    { name: "Sankt-Peterburg — Ermitaj", wikiTitle: "Saint Petersburg", cat: "Madaniyat", desc: "Neva daryosi, saroylar va oq tunlar shahri." }
  ],
  "Germany": [
    { name: "Berlin — Brandenburg darvozasi", wikiTitle: "Brandenburg Gate", cat: "Meros", desc: "Germaniya birligi va Berlin tarixining bosh ramzi." },
    { name: "Neuschwanstein qal’asi", wikiTitle: "Neuschwanstein Castle", cat: "Meros", desc: "Bavariya Alp tog‘laridagi ertaknamo qasr." }
  ],
  "Spain": [
    { name: "Sagrada Familia (Barselona)", wikiTitle: "Sagrada Família", cat: "Meros", desc: "Antoni Gaudining noyob me’moriy shoh asari." },
    { name: "Madrid (Poytaxt)", wikiTitle: "Madrid", cat: "Shahar", desc: "Qirollik saroyi va Prado muzeyi shahri." }
  ],
  "Brazil": [
    { name: "Rio-de-Janeyro", wikiTitle: "Rio de Janeiro", cat: "Shahar", desc: "Iso Masih haykali, Kopakabana sohili va karnaval shahri." },
    { name: "Amazonka o‘rmonlari", wikiTitle: "Amazon rainforest", cat: "Tabiat", desc: "Yer yuzining eng yirik tropik ekotizimi." }
  ],
  "Greece": [
    { name: "Afina Akropoli", wikiTitle: "Acropolis of Athens", cat: "Meros", desc: "Parfenon ibodatxonasi va antik Yunon sivilizatsiyasi markazi." },
    { name: "Santorini oroli", wikiTitle: "Santorini", cat: "Tabiat", desc: "Egey dengizidagi oq uylar va moviy gumbazli vulqon oroli." }
  ],
  "Switzerland": [
    { name: "Matterhorn (Alp tog‘lari)", wikiTitle: "Matterhorn", cat: "Tabiat", desc: "Shveytsariya Alplarining eng mashhur cho‘qqisi." },
    { name: "Bern (Poytaxt)", wikiTitle: "Bern", cat: "Shahar", desc: "O‘rta asr markazi va Aare daryosi bo‘yidagi poytaxt." }
  ],
  "Australia": [
    { name: "Sidney Opera Teatri", wikiTitle: "Sydney Opera House", cat: "Madaniyat", desc: "Yelkan shaklidagi zamonaviy me’moriy ramz." },
    { name: "Kanberra (Poytaxt)", wikiTitle: "Canberra", cat: "Shahar", desc: "Yashil bog‘lar va ko‘llar bag‘ridagi poytaxt." },
    { name: "Buyuk to‘siq rifi", wikiTitle: "Great Barrier Reef", cat: "Tabiat", desc: "Dunyodagi eng yirik marjon riflari tizimi." }
  ],
  "Azerbaijan": [
    { name: "Boku — Olov minoralari", wikiTitle: "Flame Towers", cat: "Shahar", desc: "Kaspiy bo‘yidagi Boku shahrining zamonaviy me’moriy ramzi." },
    { name: "Icherisheher (Eski shahar)", wikiTitle: "Old City (Baku)", cat: "Meros", desc: "Qiz qal’asi va Shirvonshohlar saroyi joylashgan tarixiy markaz." }
  ],
  "Kyrgyzstan": [
    { name: "Issiqko‘l", wikiTitle: "Issyk-Kul", cat: "Tabiat", desc: "Tyan-Shan tog‘lari orasidagi muzlamaydigan ulkan tog‘ ko‘li." },
    { name: "Bishkek (Poytaxt)", wikiTitle: "Bishkek", cat: "Shahar", desc: "Ala-Too maydoni va qorli tog‘lar manzarasidagi poytaxt." }
  ],
  "Tajikistan": [
    { name: "Pomir tog‘lari", wikiTitle: "Pamir Mountains", cat: "Tabiat", desc: "Dunyoning tomi deb ataluvchi baland tog‘ tizmalari." },
    { name: "Dushanbe (Poytaxt)", wikiTitle: "Dushanbe", cat: "Shahar", desc: "Somoniylar maydoni va yashil xiyobonlar shahri." }
  ],
  "Georgia": [
    { name: "Tbilisi Eski shahri", wikiTitle: "Tbilisi", cat: "Shahar", desc: "Kura daryosi, Narikala qal’asi va mehmondo‘stlik shahri." },
    { name: "Kazbek tog‘i", wikiTitle: "Mount Kazbek", cat: "Tabiat", desc: "Kavkaz tog‘laridagi muhtasham cho‘qqi." }
  ],
  "Thailand": [
    { name: "Bangkok — Katta Qirol Saroyi", wikiTitle: "Grand Palace", cat: "Meros", desc: "Oltin gumbazli ibodatxonalar va qirollik majmuasi." },
    { name: "Puket orollari", wikiTitle: "Phuket", cat: "Tabiat", desc: "Andaman dengizidagi tropik plyajlar va qoyalar." }
  ],
  "Indonesia": [
    { name: "Bali oroli", wikiTitle: "Bali", cat: "Tabiat", desc: "Sholi terrasalar, vulqonlar va okean sohillari maskani." },
    { name: "Borobudur ibodatxonasi", wikiTitle: "Borobudur", cat: "Meros", desc: "Yava orolidagi qadimiy buddaviy yodgorlik." }
  ],
  "Vietnam": [
    { name: "Ha Long ko‘rfazi", wikiTitle: "Hạ Long Bay", cat: "Tabiat", desc: "Dengizdan ko‘tarilgan minglab ohaktosh orolchalar mo‘jizasi." },
    { name: "Xanoy (Poytaxt)", wikiTitle: "Hanoi", cat: "Shahar", desc: "Ko‘llar, qadimiy ko‘chalar va boy Vetnam madaniyati markazi." }
  ],
  "Malaysia": [
    { name: "Petronas egizak minoralari", wikiTitle: "Petronas Towers", cat: "Shahar", desc: "Kuala-Lumpurning mashhur 452 metrlik osmono‘par minoralari." },
    { name: "Langkavi orollari", wikiTitle: "Langkawi", cat: "Tabiat", desc: "Tropik o‘rmonlar va osma ko‘priklar oroli." }
  ],
  "Singapore": [
    { name: "Marina Bay Sands & Gardens", wikiTitle: "Marina Bay Sands", cat: "Shahar", desc: "Kelajak bog‘lari va zamonaviy shaharsozlik mo‘jizasi." },
    { name: "Gardens by the Bay", wikiTitle: "Gardens by the Bay", cat: "Tabiat", desc: "Ulkan ekologik daraxtlar va botanika bog‘i." }
  ],
  "Morocco": [
    { name: "Marokash — Chefchaouen", wikiTitle: "Chefchaouen", cat: "Shahar", desc: "Moviy devorli ko‘chalari bilan mashhur tog‘ shaharchasi." },
    { name: "Sahroi Kabir qumliklari", wikiTitle: "Sahara", cat: "Tabiat", desc: "Merzouga barxanlari va yulduzli cho‘l tunlari." }
  ],
  "Jordan": [
    { name: "Petra qadimiy shahri", wikiTitle: "Petra", cat: "Meros", desc: "Qizil qoyalarga o‘yib qurilgan dunyoning yetti mo‘jizasidan biri." },
    { name: "Vadi-Ram cho‘li", wikiTitle: "Wadi Rum", cat: "Tabiat", desc: "Mars sayyorasiga o‘xshash qizil qumli vodiy." }
  ],
  "Peru": [
    { name: "Machu-Pikchu", wikiTitle: "Machu Picchu", cat: "Meros", desc: "And tog‘lari cho‘qqisidagi qadimiy Inka shahri." },
    { name: "Lima (Poytaxt)", wikiTitle: "Lima", cat: "Shahar", desc: "Tinch okeani sohilidagi tarixiy va gastronomik poytaxt." }
  ],
  "Mexico": [
    { name: "Chichen-Itsa", wikiTitle: "Chichen Itza", cat: "Meros", desc: "Maya sivilizatsiyasining mashhur Kukulkan piramidasi." },
    { name: "Mexiko shahri", wikiTitle: "Mexico City", cat: "Shahar", desc: "Lotin Amerikasining eng yirik madaniy megapolisi." }
  ],
  "Canada": [
    { name: "Niagara sharsharasi", wikiTitle: "Niagara Falls", cat: "Tabiat", desc: "Shimoliy Amerikaning eng qudratli va mashhur sharsharasi." },
    { name: "Banff milliy bog‘i (Luiza ko‘li)", wikiTitle: "Lake Louise, Alberta", cat: "Tabiat", desc: "Qoya tog‘lar bag‘ridagi zümrad rangli tog‘ ko‘li." }
  ],
  "Norway": [
    { name: "Geiranger fjordlari", wikiTitle: "Geirangerfjord", cat: "Tabiat", desc: "Tik qoyalar va sharsharalar bilan o‘ralgan dengiz qo‘ltig‘i." },
    { name: "Oslo (Poytaxt)", wikiTitle: "Oslo", cat: "Shahar", desc: "Opera teatri va viking kemalari muzeyi shahri." }
  ],
  "Iceland": [
    { name: "Shimol yog‘dusi va Hallgrímskirkja", wikiTitle: "Reykjavík", cat: "Shahar", desc: "Geyzerlar, muzliklar va vulqonlar yurtining poytaxti." },
    { name: "Moviy laguna (Blue Lagoon)", wikiTitle: "Blue Lagoon (geothermal spa)", cat: "Tabiat", desc: "Termal mineral suvli noyob geotermal ko‘l." }
  ],
  "Netherlands": [
    { name: "Amsterdam kanallari", wikiTitle: "Amsterdam", cat: "Shahar", desc: "Tarixiy ko‘priklar, velosipedlar va Van Gog muzeyi shahri." },
    { name: "Kinderdijk shamol tegirmonlari", wikiTitle: "Kinderdijk", cat: "Meros", desc: "Gollandiyaning an’anaviy shamol tegirmonlari maskani." }
  ],
  "Czechia": [
    { name: "Praga — Karl ko‘prigi", wikiTitle: "Charles Bridge", cat: "Meros", desc: "Vltava daryosi uzra qurilgan o‘rta asr tosh ko‘prigi." },
    { name: "Praga qal’asi", wikiTitle: "Prague Castle", cat: "Meros", desc: "Dunyodagi eng yirik qadimiy qal’alar majmuasi." }
  ],
  "Austria": [
    { name: "Vena — Shonbrunn saroyi", wikiTitle: "Schönbrunn Palace", cat: "Meros", desc: "Imperatorlik bog‘lari va klassik musiqa poytaxti." },
    { name: "Hallstatt qishlog‘i", wikiTitle: "Hallstatt", cat: "Tabiat", desc: "Alp ko‘li bo‘yidagi ertaknamo tog‘ shaharchasi." }
  ],
  "Maldives": [
    { name: "Maldiv orollari atolllari", wikiTitle: "Maldives", cat: "Tabiat", desc: "Kristall tiniq suv va marjon riflaridan iborat orollar." },
    { name: "Male (Poytaxt)", wikiTitle: "Malé", cat: "Shahar", desc: "Hind okeanidagi rang-barang orol-poytaxt." }
  ],
  "New Zealand": [
    { name: "Milford Sound fyordi", wikiTitle: "Milford Sound", cat: "Tabiat", desc: "Janubiy oroldagi muhtasham tog‘ va sharsharalar fyordi." },
    { name: "Vellington (Poytaxt)", wikiTitle: "Wellington", cat: "Shahar", desc: "Ko‘rfaz bo‘yidagi shamolli va madaniy poytaxt." }
  ],
  "Kenya": [
    { name: "Maasai Mara savannasi", wikiTitle: "Maasai Mara", cat: "Tabiat", desc: "Yovvoyi tabiat va Buyuk ko‘chish kuzatiladigan qo‘riqxona." },
    { name: "Nayrobi (Poytaxt)", wikiTitle: "Nairobi", cat: "Shahar", desc: "Ichida milliy bog‘ joylashgan noyob Afrika poytaxti." }
  ],
  "South Africa": [
    { name: "Keyptaun — Table Mountain", wikiTitle: "Table Mountain", cat: "Tabiat", desc: "Ikki okean tutashgan joydagi yassi cho‘qqili tog‘." },
    { name: "Pretoriya (Poytaxt)", wikiTitle: "Pretoria", cat: "Shahar", desc: "Jakaranda daraxtlari gullaydigan ma’muriy poytaxt." }
  ],
  "Argentina": [
    { name: "Perito Moreno muzligi", wikiTitle: "Perito Moreno Glacier", cat: "Tabiat", desc: "Patagoniyadagi ulkan harakatlanuvchi muzlik." },
    { name: "Buenos-Ayres (Poytaxt)", wikiTitle: "Buenos Aires", cat: "Shahar", desc: "Tango vatani va Janubiy Amerikaning madaniy markazi." }
  ]
};

const FEATURED_PLACES = [
  { countryName: "Uzbekistan", title: "Toshkent — Poytaxt", subtitle: "O‘zbekiston • Shahar va madaniyat", wikiTitle: "Tashkent", cat: "city", badge: "🇺🇿 Toshkent" },
  { countryName: "Uzbekistan", title: "Registon — Samarqand", subtitle: "O‘zbekiston • Buyuk Ipak yo‘li", wikiTitle: "Registan", cat: "heritage", badge: "🏛️ Meros" },
  { countryName: "Uzbekistan", title: "Ichan Qal’a — Xiva", subtitle: "O‘zbekiston • Ochiq osmon muzeyi", wikiTitle: "Itchan Kala", cat: "heritage", badge: "🇺🇿 Xiva" },
  { countryName: "Uzbekistan", title: "Po‘yi Kalon — Buxoro", subtitle: "O‘zbekiston • XII asr minorasi", wikiTitle: "Po-i-Kalyan", cat: "heritage", badge: "🇺🇿 Buxoro" },
  { countryName: "Turkey", title: "Istanbul — Ayasofya", subtitle: "Turkiya • Ikki qit’a gavhari", wikiTitle: "Hagia Sophia", cat: "heritage", badge: "🇹🇷 Istanbul" },
  { countryName: "Turkey", title: "Kappadokiya havo sharlari", subtitle: "Turkiya • Ertaknamo vodiylar", wikiTitle: "Cappadocia", cat: "nature", badge: "🎈 Tabiat" },
  { countryName: "France", title: "Eyfel minorasi — Parij", subtitle: "Fransiya • Yevropa ramzi", wikiTitle: "Eiffel Tower", cat: "heritage", badge: "🇫🇷 Parij" },
  { countryName: "Japan", title: "Tokio — Zamonaviy shahar", subtitle: "Yaponiya • Texnologiya poytaxti", wikiTitle: "Tokyo", cat: "city", badge: "🇯🇵 Tokio" },
  { countryName: "Japan", title: "Fudzi tog‘i (Mount Fuji)", subtitle: "Yaponiya • Muqaddas cho‘qqi", wikiTitle: "Mount Fuji", cat: "nature", badge: "🗻 Fudzi" },
  { countryName: "United Arab Emirates", title: "Burj Xalifa — Dubay", subtitle: "BAA • 828 m balandlik", wikiTitle: "Burj Khalifa", cat: "modern", badge: "🇦🇪 Dubay" },
  { countryName: "United Arab Emirates", title: "Shayx Zayd masjidi", subtitle: "BAA • Abu-Dabi durdonasi", wikiTitle: "Sheikh Zayed Grand Mosque", cat: "heritage", badge: "🕌 Abu-Dabi" },
  { countryName: "Italy", title: "Kolizey — Rim", subtitle: "Italiya • Antik imperiya", wikiTitle: "Colosseum", cat: "heritage", badge: "🇮🇹 Rim" },
  { countryName: "Italy", title: "Venetsiya kanallari", subtitle: "Italiya • Suv ustidagi shahar", wikiTitle: "Venice", cat: "city", badge: "🚤 Venetsiya" },
  { countryName: "Egypt", title: "Giza piramidalari", subtitle: "Misr • Qadimgi sivilizatsiya", wikiTitle: "Great Pyramid of Giza", cat: "heritage", badge: "🇪🇬 Qohira" },
  { countryName: "India", title: "Toj Mahal — Agra", subtitle: "Hindiston • Oq marmar mo‘jizasi", wikiTitle: "Taj Mahal", cat: "heritage", badge: "🇮🇳 Agra" },
  { countryName: "United Kingdom", title: "London — Big Ben", subtitle: "Buyuk Britaniya • Temza bo‘yi", wikiTitle: "Big Ben", cat: "city", badge: "🇬🇧 London" },
  { countryName: "South Korea", title: "Seul — Gyeongbokgung", subtitle: "Janubiy Koreya • Qirollik saroyi", wikiTitle: "Seoul", cat: "city", badge: "🇰🇷 Seul" },
  { countryName: "China", title: "Buyuk Xitoy devori", subtitle: "Xitoy • Minglab km tarix", wikiTitle: "Great Wall of China", cat: "heritage", badge: "🇨🇳 Pekin" },
  { countryName: "Saudi Arabia", title: "Masjid al-Haram — Makka", subtitle: "Saudiya Arabistoni • Muqaddas maskan", wikiTitle: "Masjid al-Haram", cat: "heritage", badge: "🇸🇦 Makka" },
  { countryName: "Switzerland", title: "Matterhorn — Alp tog‘lari", subtitle: "Shveytsariya • Tabiat mo‘jizasi", wikiTitle: "Matterhorn", cat: "nature", badge: "🇨🇭 Alplar" },
  { countryName: "Greece", title: "Santorini oroli", subtitle: "Gretsiya • Moviy gumbazlar", wikiTitle: "Santorini", cat: "nature", badge: "🇬🇷 Egey" },
  { countryName: "Spain", title: "Sagrada Familia", subtitle: "Ispaniya • Barselona shoh asari", wikiTitle: "Sagrada Família", cat: "heritage", badge: "🇪🇸 Barselona" },
  { countryName: "Singapore", title: "Marina Bay Sands", subtitle: "Singapur • Kelajak shahri", wikiTitle: "Marina Bay Sands", cat: "modern", badge: "🇸🇬 Singapur" },
  { countryName: "Jordan", title: "Petra — Qoya shahri", subtitle: "Iordaniya • Dunyo mo‘jizasi", wikiTitle: "Petra", cat: "heritage", badge: "🇯🇴 Petra" },
  { countryName: "Peru", title: "Machu-Pikchu", subtitle: "Peru • Inka sivilizatsiyasi", wikiTitle: "Machu Picchu", cat: "heritage", badge: "🇵🇪 And tog‘i" },
  { countryName: "United States", title: "Ozodlik haykali — Nyu-York", subtitle: "AQSH • Tarixiy ramz", wikiTitle: "Statue of Liberty", cat: "city", badge: "🇺🇸 Nyu-York" },
  { countryName: "Australia", title: "Sidney Opera Teatri", subtitle: "Avstraliya • Me’moriy ramz", wikiTitle: "Sydney Opera House", cat: "modern", badge: "🇦🇺 Sidney" },
  { countryName: "Azerbaijan", title: "Olov minoralari — Boku", subtitle: "Ozarbayjon • Kaspiy bo‘yi", wikiTitle: "Flame Towers", cat: "modern", badge: "🇦🇿 Boku" },
  { countryName: "Kazakhstan", title: "Astana — Zamonaviy poytaxt", subtitle: "Qozog‘iston • Bayterek", wikiTitle: "Astana", cat: "modern", badge: "🇰🇿 Astana" },
  { countryName: "Kyrgyzstan", title: "Issiqko‘l", subtitle: "Qirg‘iziston • Tog‘ gavhari", wikiTitle: "Issyk-Kul", cat: "nature", badge: "🇰🇬 Issiqko‘l" },
  { countryName: "Maldives", title: "Maldiv orollari", subtitle: "Maldiv • Hind okeani jannati", wikiTitle: "Maldives", cat: "nature", badge: "🇲🇻 Orollar" },
  { countryName: "Norway", title: "Geiranger fjordlari", subtitle: "Norvegiya • Shimol tabiati", wikiTitle: "Geirangerfjord", cat: "nature", badge: "🇳🇴 Fjord" }
];

function getCountryPlaces(country) {
  if (!country) return [];
  const customList = FAMOUS_PLACES_BY_COUNTRY[country.name];
  if (Array.isArray(customList) && customList.length) {
    return customList;
  }
  const cname = country.uzName || country.name;
  return [
    {
      name: `${country.capital} (${cname} poytaxti)`,
      wikiTitle: country.capital,
      cat: "Poytaxt",
      desc: `${cname}ning bosh shahri va madaniy markazi — ${country.capital}.`
    },
    {
      name: `${cname} tabiati va manzaralari`,
      wikiTitle: country.name,
      cat: "Tabiat va Tarix",
      desc: country.description
    }
  ];
}
