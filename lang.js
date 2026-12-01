/* ===== MBG لغات الواجهة =====
   لإضافة لغة جديدة لاحقاً: أنشئ ملف lang-extra.js (يُحمَّل بعد هذا الملف) وفيه:
     addLang('fr','Français',false,{ 'إلغاء':'Annuler', 'حفظ':'Enregistrer', ... });
     RL.fr={dir:'ltr',time:'Heure',...}   // نصوص الإيصال (انسخ RL.en وعدّلها)
   المفتاح = النص العربي كما يظهر في البرنامج. أي نص ناقص يظهر بالإنجليزية. */
const LANGS=[{c:'ar',n:'العربية',rtl:1},{c:'en',n:'English'},{c:'nl',n:'Nederlands'},{c:'de',n:'Deutsch'},{c:'tr',n:'Türkçe'},{c:'fa',n:'فارسی',rtl:1},{c:'ckb',n:'کوردی (سۆرانی)',rtl:1},{c:'ku',n:'Kurdî (Kurmancî)'},{c:'ms',n:'Bahasa Melayu'}];
const I18N={maps:{},re:{}};
const PACK_COLS=['en','nl','de','tr','fa','ms','ckb','ku'];
(function(){
  PACK_COLS.forEach(c=>I18N.maps[c]=new Map());
  const PACK=`آجل¦On account¦Op rekening¦Auf Rechnung¦Veresiye¦نسیه¦Akaun kredit¦قەرز¦Bi deyn
آخر الإيصالات¦Recent receipts¦Laatste bonnen¦Letzte Belege¦Son fişler¦آخرین رسیدها¦Resit terkini¦دوایین وەسڵەکان¦Fîşên dawî
أبيض¦White¦Wit¦Weiß¦Beyaz¦سفید¦Putih¦سپی¦Spî
أحمر¦Red¦Rood¦Rot¦Kırmızı¦قرمز¦Merah¦سوور¦Sor
أزرق¦Blue¦Blauw¦Blau¦Mavi¦آبی¦Biru¦شین¦Şîn
أسود¦Black¦Zwart¦Schwarz¦Siyah¦سیاه¦Hitam¦ڕەش¦Reş
أصفر¦Yellow¦Geel¦Gelb¦Sarı¦زرد¦Kuning¦زەرد¦Zer
برتقالي¦Orange¦Oranje¦Orange¦Turuncu¦نارنجی¦Oren¦پرتەقاڵی¦Porteqalî
بنفسجي¦Purple¦Paars¦Lila¦Mor¦بنفش¦Ungu¦مۆر¦Mor
وردي¦Pink¦Roze¦Rosa¦Pembe¦صورتی¦Merah jambu¦پەمبە¦Pembe
ليلكي¦Lilac¦Lila¦Flieder¦Eflatun¦یاسی¦Lilac¦ئەرخەوانی¦Eflatûn
تركوازي¦Turquoise¦Turkoois¦Türkis¦Turkuaz¦فیروزه‌ای¦Pirus¦فیرۆزەیی¦Turkuaz
أدوات¦Tools¦Hulpmiddelen¦Werkzeuge¦Araçlar¦ابزارها¦Alatan¦ئامراز¦Amûr
أرقام مكررة¦Duplicate numbers¦Dubbele nummers¦Doppelte Nummern¦Yinelenen numaralar¦شماره‌های تکراری¦Nombor pendua¦ژمارەی دووبارە¦Hejmarên dubare
إجمالي المبيعات¦Total sales¦Totale verkoop¦Gesamtumsatz¦Toplam satış¦کل فروش¦Jumlah jualan¦کۆی فرۆشتن¦Tevahiya firotinê
إجماليات الموظفين¦Staff totals¦Totalen per medewerker¦Mitarbeitersummen¦Personel toplamları¦جمع کارکنان¦Jumlah pekerja¦کۆی کارمەندان¦Tevahiya karmendan
إجماليات اليوم/الفترة¦Day / period totals¦Dag- / periodetotalen¦Tages- / Periodensummen¦Gün / dönem toplamları¦جمع روز / دوره¦Jumlah hari / tempoh¦کۆی ڕۆژ / ماوە¦Tevahiya roj / demê
إدخال فاتورة شراء¦Enter purchase invoice¦Inkoopfactuur invoeren¦Einkaufsrechnung erfassen¦Alış faturası gir¦ثبت فاکتور خرید¦Masuk invois belian¦تۆمارکردنی فاتورەی کڕین¦Fatûreya kirînê têkevîne
إرجاع الفاتورة (إلغاء وإرجاع للمخزون)¦Return invoice (cancel and restock)¦Factuur retour (annuleren en terug naar voorraad)¦Rechnung stornieren (zurück ins Lager)¦Faturayı iade et (iptal, stoğa geri)¦برگشت فاکتور (لغو و بازگشت به انبار)¦Pulangkan invois (batal dan kembali ke stok)¦گەڕاندنەوەی فاتورە (هەڵوەشاندنەوە و گەڕانەوە بۆ کۆگا)¦Fatûreyê vegerîne (betal û vegera stokê)
إرجاع الفاتورة بالكامل؟¦Return the whole invoice?¦Hele factuur retourneren?¦Gesamte Rechnung stornieren?¦Fatura tamamen iade edilsin mi?¦کل فاکتور برگردانده شود؟¦Pulangkan seluruh invois?¦هەموو فاتورەکە بگەڕێنرێتەوە؟¦Hemû fatûre were vegerandin?
إرسال¦Send¦Verzenden¦Senden¦Gönder¦ارسال¦Hantar¦ناردن¦Bişîne
إزالة¦Remove¦Verwijderen¦Entfernen¦Kaldır¦حذف¦Buang¦لابردن¦Rake
إضافة¦Add¦Toevoegen¦Hinzufügen¦Ekle¦افزودن¦Tambah¦زیادکردن¦Zêde bike
إضافة كمادة جديدة¦Add as new item¦Toevoegen als nieuw artikel¦Als neuen Artikel anlegen¦Yeni ürün olarak ekle¦افزودن به‌عنوان کالای جدید¦Tambah sebagai item baharu¦زیادکردن وەک کاڵای نوێ¦Wekî tiştê nû zêde bike
إظهار في الشاشة الرئيسية¦Show on main screen¦Tonen op hoofdscherm¦Auf Hauptbildschirm zeigen¦Ana ekranda göster¦نمایش در صفحه اصلی¦Papar di skrin utama¦پیشاندان لە شاشەی سەرەکی¦Li ser dîmendera sereke nîşan bide
إعادة طباعة¦Reprint¦Opnieuw afdrukken¦Erneut drucken¦Yeniden yazdır¦چاپ مجدد¦Cetak semula¦دووبارە چاپکردن¦Dîsa çap bike
إغلاق¦Close¦Sluiten¦Schließen¦Kapat¦بستن¦Tutup¦داخستن¦Bigire
إغلاق الوردية وتسليم الصندوق¦Close shift and hand over cash¦Dienst afsluiten en kas overdragen¦Schicht beenden und Kasse übergeben¦Vardiyayı kapat ve kasayı devret¦بستن شیفت و تحویل صندوق¦Tutup syif dan serah tunai¦داخستنی شیفت و دانی سندوق¦Vardiyayê bigire û sindoqê teslîm bike
إغلاق وطباعة التقرير¦Close and print report¦Afsluiten en rapport afdrukken¦Schließen und Bericht drucken¦Kapat ve raporu yazdır¦بستن و چاپ گزارش¦Tutup dan cetak laporan¦داخستن و چاپکردنی ڕاپۆرت¦Bigire û raporê çap bike
إلغاء¦Cancel¦Annuleren¦Abbrechen¦İptal¦لغو¦Batal¦هەڵوەشاندنەوە¦Betal bike
إلغاء الدفع¦Cancel payment¦Betaling annuleren¦Zahlung abbrechen¦Ödemeyi iptal et¦لغو پرداخت¦Batal pembayaran¦هەڵوەشاندنەوەی پارەدان¦Dayinê betal bike
إلغاء الفاتورة كلها¦Cancel whole invoice¦Hele bon annuleren¦Ganzen Beleg abbrechen¦Tüm faturayı iptal et¦لغو کل فاکتور¦Batal seluruh invois¦هەڵوەشاندنەوەی هەموو فاتورە¦Hemû fatûreyê betal bike
إلغاء…¦Cancel…¦Annuleren…¦Abbrechen…¦İptal…¦لغو…¦Batal…¦هەڵوەشاندنەوە…¦Betal…
إلى الدفع¦To payment¦Naar betalen¦Zur Zahlung¦Ödemeye¦پرداخت¦Ke pembayaran¦بۆ پارەدان¦Ji bo dayinê
إنشاء حساب جديد وتسجيل الشركة¦Create account and register company¦Account aanmaken en bedrijf registreren¦Konto erstellen und Firma registrieren¦Hesap oluştur ve şirketi kaydet¦ساخت حساب و ثبت شرکت¦Cipta akaun dan daftar syarikat¦دروستکردنی هەژمار و تۆمارکردنی کۆمپانیا¦Hesab çêke û şirketê tomar bike
إنشاء رواتب الشهر¦Generate monthly payroll¦Maandsalarissen aanmaken¦Monatsgehälter erzeugen¦Aylık maaşları oluştur¦ایجاد حقوق ماه¦Jana gaji bulanan¦دروستکردنی مووچەی مانگ¦Mûçeyên mehê çêke
إنقاص الكمية¦Decrease quantity¦Aantal verlagen¦Menge verringern¦Miktarı azalt¦کاهش تعداد¦Kurangkan kuantiti¦کەمکردنەوەی بڕ¦Hejmarê kêm bike
زيادة الكمية¦Increase quantity¦Aantal verhogen¦Menge erhöhen¦Miktarı artır¦افزایش تعداد¦Tambah kuantiti¦زیادکردنی بڕ¦Hejmarê zêde bike
إيصال¦Receipt¦Bon¦Beleg¦Fiş¦رسید¦Resit¦وەسڵ¦Fîş
اختر الزبون (لتسجيل الدين أو لإرسال الفاتورة)¦Choose customer (to record debt or send invoice)¦Kies klant (voor schuld of factuur versturen)¦Kunde wählen (für Schulden oder Rechnungsversand)¦Müşteri seç (borç kaydı veya fatura göndermek için)¦مشتری را انتخاب کنید (برای ثبت بدهی یا ارسال فاکتور)¦Pilih pelanggan (untuk rekod hutang atau hantar invois)¦کڕیار هەڵبژێرە (بۆ تۆمارکردنی قەرز یان ناردنی فاتورە)¦Kiriyar hilbijêre (ji bo qeydkirina deynê an şandina fatûreyê)
اختر المادة¦Choose item¦Kies artikel¦Artikel wählen¦Ürün seç¦کالا را انتخاب کنید¦Pilih item¦کاڵا هەڵبژێرە¦Tiştê hilbijêre
اختر لغة الطباعة:¦Choose print language:¦Kies afdruktaal:¦Druckessprache wählen:¦Yazdırma dilini seçin:¦زبان چاپ را انتخاب کنید:¦Pilih bahasa cetakan:¦زمانی چاپ هەڵبژێرە:¦Zimanê çapê hilbijêre:
اختيار مادة (بحث)¦Pick item (search)¦Artikel kiezen (zoeken)¦Artikel wählen (Suche)¦Ürün seç (ara)¦انتخاب کالا (جستجو)¦Pilih item (cari)¦هەڵبژاردنی کاڵا (گەڕان)¦Tiştê hilbijêre (lêgerîn)
اختيار مادة¦Pick item¦Artikel kiezen¦Artikel wählen¦Ürün seç¦انتخاب کالا¦Pilih item¦هەڵبژاردنی کاڵا¦Tiştê hilbijêre
اسم / باركود / رقم¦Name / barcode / number¦Naam / barcode / nummer¦Name / Barcode / Nummer¦Ad / barkod / numara¦نام / بارکد / شماره¦Nama / kod bar / nombor¦ناو / بارکۆد / ژمارە¦Nav / barkod / hejmar
باركود / اسم / رقم¦Barcode / name / number¦Barcode / naam / nummer¦Barcode / Name / Nummer¦Barkod / ad / numara¦بارکد / نام / شماره¦Kod bar / nama / nombor¦بارکۆد / ناو / ژمارە¦Barkod / nav / hejmar
اسم / ملاحظة (اختياري)¦Name / note (optional)¦Naam / notitie (optioneel)¦Name / Notiz (optional)¦Ad / not (isteğe bağlı)¦نام / یادداشت (اختیاری)¦Nama / nota (pilihan)¦ناو / تێبینی (ئارەزوومەندانە)¦Nav / nîşe (bijarte)
اسم الدخول¦Username¦Gebruikersnaam¦Benutzername¦Kullanıcı adı¦نام کاربری¦Nama pengguna¦ناوی بەکارهێنەر¦Navê bikarhêner
اسم الشركة¦Company name¦Bedrijfsnaam¦Firmenname¦Şirket adı¦نام شرکت¦Nama syarikat¦ناوی کۆمپانیا¦Navê şirketê
اسم المادة¦Item name¦Artikelnaam¦Artikelname¦Ürün adı¦نام کالا¦Nama item¦ناوی کاڵا¦Navê tiştê
اسم المتجر¦Store name¦Winkelnaam¦Geschäftsname¦Mağaza adı¦نام فروشگاه¦Nama kedai¦ناوی فرۆشگا¦Navê dikanê
اضغط لتفريغ الشاشة¦Tap to clear the screen¦Tik om scherm te wissen¦Tippen, um den Bildschirm zu leeren¦Ekranı temizlemek için dokunun¦برای پاک کردن صفحه بزنید¦Ketik untuk kosongkan skrin¦بۆ پاککردنەوەی شاشە دەست لێبدە¦Ji bo paqijkirina dîmenderê bikirtîne
افتراضي¦Default¦Standaard¦Standard¦Varsayılan¦پیش‌فرض¦Lalai¦بنەڕەتی¦Pêşfer
اكتب المبلغ¦Enter the amount¦Voer het bedrag in¦Betrag eingeben¦Tutarı girin¦مبلغ را بنویسید¦Masukkan jumlah¦بڕەکە بنووسە¦Mîqdarê binivîse
اكتب اسم المادة¦Enter the item name¦Voer de artikelnaam in¦Artikelnamen eingeben¦Ürün adını girin¦نام کالا را بنویسید¦Masukkan nama item¦ناوی کاڵا بنووسە¦Navê tiştê binivîse
اكتب اسم الشركة¦Enter the company name¦Voer de bedrijfsnaam in¦Firmennamen eingeben¦Şirket adını girin¦نام شرکت را بنویسید¦Masukkan nama syarikat¦ناوی کۆمپانیا بنووسە¦Navê şirketê binivîse
اكتب رقماً أولاً بلوحة الأرقام¦Type a number on the keypad first¦Typ eerst een getal op het toetsenbord¦Zuerst eine Zahl auf dem Ziffernblock eingeben¦Önce tuş takımına bir sayı yazın¦ابتدا عددی روی صفحه‌کلید بنویسید¦Taip nombor pada pad kekunci dahulu¦سەرەتا ژمارەیەک لەسەر دوگمەکان بنووسە¦Pêşî hejmarekê li ser tuşan binivîse
الأرباح حسب مركز التكلفة¦Profit by cost center¦Winst per kostenplaats¦Gewinn je Kostenstelle¦Maliyet merkezine göre kâr¦سود بر اساس مرکز هزینه¦Untung mengikut pusat kos¦قازانج بەپێی ناوەندی تێچوون¦Qazanc li gorî navenda lêçûnê
الأرباح والخسائر للفترة¦Profit and loss for the period¦Winst en verlies over de periode¦Gewinn und Verlust im Zeitraum¦Dönem kâr ve zarar¦سود و زیان دوره¦Untung dan rugi tempoh ini¦قازانج و زیان بۆ ماوەکە¦Qazanc û zerar ji bo demê
الأرصدة الحالية¦Current balances¦Huidige saldi¦Aktuelle Salden¦Güncel bakiyeler¦مانده‌های فعلی¦Baki semasa¦ماوەی ئێستا¦Bakiyeyên niha
الأرقام التسلسلية¦Serial numbers¦Serienummers¦Seriennummern¦Seri numaraları¦شماره‌های سریال¦Nombor siri¦ژمارە زنجیرەییەکان¦Hejmarên serî
الأسعار¦Prices¦Prijzen¦Preise¦Fiyatlar¦قیمت‌ها¦Harga¦نرخەکان¦Biha
الأسعار والضريبة¦Prices and tax¦Prijzen en btw¦Preise und Steuer¦Fiyatlar ve vergi¦قیمت و مالیات¦Harga dan cukai¦نرخ و باج¦Biha û bac
الأكثر مبيعاً¦Best sellers¦Bestsellers¦Bestseller¦En çok satanlar¦پرفروش‌ترین‌ها¦Paling laris¦زۆرترین فرۆشراو¦Herî zêde firotî
الإجمالي¦Total¦Totaal¦Gesamt¦Toplam¦جمع¦Jumlah¦کۆ¦Tevahî
الإجماليات¦Totals¦Totalen¦Summen¦Toplamlar¦جمع‌ها¦Jumlah¦کۆکان¦Tevahî
الإعدادات¦Settings¦Instellingen¦Einstellungen¦Ayarlar¦تنظیمات¦Tetapan¦ڕێکخستنەکان¦Mîheng
الإعدادات والنسخ الاحتياطي¦Settings and backup¦Instellingen en back-up¦Einstellungen und Backup¦Ayarlar ve yedekleme¦تنظیمات و پشتیبان¦Tetapan dan sandaran¦ڕێکخستن و کۆپی پاشەکەوت¦Mîheng û yedek
الإيراد¦Revenue¦Omzet¦Umsatz¦Gelir¦درآمد¦Hasil¦داهات¦Dahat
الاسم¦Name¦Naam¦Name¦Ad¦نام¦Nama¦ناو¦Nav
الباركود¦Barcode¦Barcode¦Barcode¦Barkod¦بارکد¦Kod bar¦بارکۆد¦Barkod
الباقي للزبون¦Change due¦Teruggave¦Rückgeld¦Para üstü¦باقی‌مانده برای مشتری¦Baki kepada pelanggan¦ماوە بۆ کڕیار¦Mayî ji bo kiriyar
البريد الإلكتروني / اسم المستخدم¦Email / username¦E-mail / gebruikersnaam¦E-Mail / Benutzername¦E-posta / kullanıcı adı¦ایمیل / نام کاربری¦E-mel / nama pengguna¦ئیمەیڵ / ناوی بەکارهێنەر¦E-name / navê bikarhêner
البريد الإلكتروني¦Email¦E-mail¦E-Mail¦E-posta¦ایمیل¦E-mel¦ئیمەیڵ¦E-name
البيان¦Description¦Omschrijving¦Beschreibung¦Açıklama¦شرح¦Keterangan¦پێناسە¦Danasîn
البيانات¦Data¦Gegevens¦Daten¦Veriler¦داده‌ها¦Data¦زانیاری¦Dane
البيع / عرض / ضريبة¦Sale / offer / VAT¦Verkoop / actie / btw¦Verkauf / Angebot / MwSt.¦Satış / kampanya / KDV¦فروش / پیشنهاد / مالیات¦Jualan / tawaran / cukai¦فرۆش / ئۆفەر / باج¦Firotin / ofer / bac
التاريخ¦Date¦Datum¦Datum¦Tarih¦تاریخ¦Tarikh¦بەروار¦Dîrok
التالي¦Next¦Volgende¦Nächster¦Sonraki¦بعدی¦Seterusnya¦داهاتوو¦Pêşî
التصنيف¦Category¦Categorie¦Kategorie¦Kategori¦دسته‌بندی¦Kategori¦پۆل¦Kategorî
التقارير¦Reports¦Rapporten¦Berichte¦Raporlar¦گزارش‌ها¦Laporan¦ڕاپۆرتەکان¦Raport
التكلفة¦Cost¦Kosten¦Kosten¦Maliyet¦هزینه¦Kos¦تێچوون¦Lêçûn
الحارة¦Aisle¦Gang¦Gang¦Koridor¦راهرو¦Lorong¦ڕێڕەو¦Rêyek
الحساب والتفعيل¦Account and activation¦Account en activatie¦Konto und Aktivierung¦Hesap ve etkinleştirme¦حساب و فعال‌سازی¦Akaun dan pengaktifan¦هەژمار و چالاککردن¦Hesab û çalakkirin
الخصم¦Discount¦Korting¦Rabatt¦İndirim¦تخفیف¦Diskaun¦داشکاندن¦Daxistin
خصم¦Discount¦Korting¦Rabatt¦İndirim¦تخفیف¦Diskaun¦داشکاندن¦Daxistin
الدفع¦Payment¦Betaling¦Zahlung¦Ödeme¦پرداخت¦Pembayaran¦پارەدان¦Dayîn
الدفعات¦Payments¦Betalingen¦Zahlungen¦Ödemeler¦پرداخت‌ها¦Pembayaran¦پارەدانەکان¦Dayîn
الدولة¦Country¦Land¦Land¦Ülke¦کشور¦Negara¦وڵات¦Welat
الدين¦Debt¦Schuld¦Schulden¦Borç¦بدهی¦Hutang¦قەرز¦Deyn
الراتب الشهري¦Monthly salary¦Maandsalaris¦Monatsgehalt¦Aylık maaş¦حقوق ماهانه¦Gaji bulanan¦مووچەی مانگانە¦Mûçeya mehane
الراتب¦Salary¦Salaris¦Gehalt¦Maaş¦حقوق¦Gaji¦مووچە¦Mûçe
الربح¦Profit¦Winst¦Gewinn¦Kâr¦سود¦Untung¦قازانج¦Qazanc
الرصيد¦Balance¦Saldo¦Saldo¦Bakiye¦مانده¦Baki¦ماوە¦Bakiye
الرف¦Shelf¦Schap¦Regal¦Raf¦قفسه¦Rak¦ڕەف¦Refik
الرقم الضريبي¦Tax number¦Btw-nummer¦Steuernummer¦Vergi numarası¦شماره مالیاتی¦Nombor cukai¦ژمارەی باج¦Hejmara bacê
الرقم التسلسلي¦Serial number¦Serienummer¦Seriennummer¦Seri numarası¦شماره سریال¦Nombor siri¦ژمارەی زنجیرەیی¦Hejmara serî
الرقم¦Number¦Nummer¦Nummer¦Numara¦شماره¦Nombor¦ژمارە¦Hejmar
الرواتب¦Payroll¦Salarissen¦Gehälter¦Maaşlar¦حقوق‌ها¦Gaji¦مووچەکان¦Mûçe
الزبائن والموردون¦Customers and suppliers¦Klanten en leveranciers¦Kunden und Lieferanten¦Müşteriler ve tedarikçiler¦مشتریان و تأمین‌کنندگان¦Pelanggan dan pembekal¦کڕیار و دابینکەران¦Kiriyar û dabînkar
الزبائن¦Customers¦Klanten¦Kunden¦Müşteriler¦مشتریان¦Pelanggan¦کڕیارەکان¦Kiriyar
الزبون¦Customer¦Klant¦Kunde¦Müşteri¦مشتری¦Pelanggan¦کڕیار¦Kiriyar
السعر¦Price¦Prijs¦Preis¦Fiyat¦قیمت¦Harga¦نرخ¦Biha
الشراء¦Purchase¦Inkoop¦Einkauf¦Alış¦خرید¦Belian¦کڕین¦Kirîn
الصافي¦Net¦Netto¦Netto¦Net¦خالص¦Bersih¦پوختە¦Net
الصلاحية¦Expiry¦Houdbaarheid¦Ablaufdatum¦Son kullanma¦انقضا¦Tamat tempoh¦بەرواری بەسەرچوون¦Dîroka qediyanê
الضريبة والصلاحية¦Tax and expiry¦Btw en houdbaarheid¦Steuer und Ablauf¦Vergi ve son kullanma¦مالیات و انقضا¦Cukai dan tamat tempoh¦باج و بەسەرچوون¦Bac û qediyan
الضريبة¦Tax¦Btw¦Steuer¦Vergi¦مالیات¦Cukai¦باج¦Bac
الطباعة¦Printing¦Afdrukken¦Drucken¦Yazdırma¦چاپ¦Percetakan¦چاپکردن¦Çapkirin
العدد¦Count¦Aantal¦Anzahl¦Adet¦تعداد¦Bilangan¦ژمارە¦Hejmar
العرض حتى¦Offer until¦Actie tot¦Angebot bis¦Kampanya bitiş¦پیشنهاد تا¦Tawaran hingga¦ئۆفەر تا¦Ofer heta
العرض من¦Offer from¦Actie vanaf¦Angebot ab¦Kampanya başlangıç¦پیشنهاد از¦Tawaran dari¦ئۆفەر لە¦Ofer ji
العنوان¦Address¦Adres¦Adresse¦Adres¦نشانی¦Alamat¦ناونیشان¦Navnîşan
الفاتورة فارغة¦The invoice is empty¦De bon is leeg¦Der Beleg ist leer¦Fatura boş¦فاکتور خالی است¦Invois kosong¦فاتورەکە بەتاڵە¦Fatûre vala ye
الفتح¦Opened¦Geopend¦Geöffnet¦Açılış¦باز شدن¦Dibuka¦کردنەوە¦Vekirin
الفرق¦Difference¦Verschil¦Differenz¦Fark¦تفاوت¦Perbezaan¦جیاوازی¦Cudahî
الفواتير المعلّقة¦Held invoices¦Geparkeerde bonnen¦Geparkte Belege¦Bekletilen faturalar¦فاکتورهای معلق¦Invois ditahan¦فاتورە ڕاگیراوەکان¦Fatûreyên hatine rawestandin
الفواتير¦Invoices¦Facturen¦Rechnungen¦Faturalar¦فاکتورها¦Invois¦فاتورەکان¦Fatûre
القائمة¦Menu¦Menu¦Menü¦Menü¦منو¦Menu¦مینیو¦Menû
القسم¦Section¦Afdeling¦Abteilung¦Bölüm¦بخش¦Bahagian¦بەش¦Beş
القيمة¦Value¦Waarde¦Wert¦Değer¦مقدار¦Nilai¦نرخ¦Nirx
الكاشير¦Cashier¦Kassa¦Kasse¦Kasa¦صندوق‌دار¦Juruwang¦کاشێر¦Kaşîr
الكاميرا¦Camera¦Camera¦Kamera¦Kamera¦دوربین¦Kamera¦کامێرا¦Kamera
الكل¦All¦Alles¦Alle¦Tümü¦همه¦Semua¦هەموو¦Hemû
الكمية بالمخزن¦Quantity in stock¦Aantal op voorraad¦Lagermenge¦Stok miktarı¦تعداد در انبار¦Kuantiti dalam stok¦بڕ لە کۆگا¦Hejmar di stokê de
الكمية غير كافية في المستودع المصدر¦Not enough stock in the source warehouse¦Onvoldoende voorraad in het bronmagazijn¦Nicht genug Bestand im Quelllager¦Kaynak depoda yeterli stok yok¦موجودی انبار مبدأ کافی نیست¦Stok tidak mencukupi di gudang sumber¦بڕی پێویست لە کۆگای سەرچاوە نییە¦Di embara çavkaniyê de têra stokê tune
الكمية¦Quantity¦Aantal¦Menge¦Miktar¦تعداد¦Kuantiti¦بڕ¦Hejmar
اللوغو¦Logo¦Logo¦Logo¦Logo¦لوگو¦Logo¦لۆگۆ¦Logo
اللون¦Color¦Kleur¦Farbe¦Renk¦رنگ¦Warna¦ڕەنگ¦Reng
المادة¦Item¦Artikel¦Artikel¦Ürün¦کالا¦Item¦کاڵا¦Tişt
المبلغ المدفوع للمورد (الباقي دين)¦Amount paid to supplier (rest is debt)¦Aan leverancier betaald bedrag (rest is schuld)¦An Lieferant gezahlt (Rest ist Schuld)¦Tedarikçiye ödenen (kalan borç)¦مبلغ پرداختی به تأمین‌کننده (باقی بدهی)¦Jumlah dibayar kepada pembekal (baki hutang)¦بڕی دراو بە دابینکەر (ماوە قەرزە)¦Mîqdara ji dabînkar re hatî dayîn (mayî deyn e)
المبلغ¦Amount¦Bedrag¦Betrag¦Tutar¦مبلغ¦Jumlah¦بڕ¦Mîqdar
المبيعات¦Sales¦Verkoop¦Verkäufe¦Satışlar¦فروش¦Jualan¦فرۆشتن¦Firotin
المتبقي دين¦Remaining debt¦Resterende schuld¦Restschuld¦Kalan borç¦باقی‌مانده بدهی¦Baki hutang¦ماوەی قەرز¦Deynê mayî
المتبقي¦Remaining¦Resterend¦Rest¦Kalan¦باقی‌مانده¦Baki¦ماوە¦Mayî
المتوقع بالصندوق¦Expected in drawer¦Verwacht in lade¦Erwartet in der Kasse¦Kasada beklenen¦مورد انتظار در صندوق¦Dijangka dalam laci¦چاوەڕوانکراو لە سندوق¦Li sindoqê tê payîn
المتوقع¦Expected¦Verwacht¦Erwartet¦Beklenen¦مورد انتظار¦Dijangka¦چاوەڕوانکراو¦Tê payîn
المجموع¦Subtotal¦Subtotaal¦Zwischensumme¦Ara toplam¦جمع¦Jumlah kecil¦کۆ¦Tevahî
المخزون في¦Stock in¦Voorraad in¦Bestand in¦Stok:¦موجودی در¦Stok di¦کۆگا لە¦Stok li
المخزون¦Stock¦Voorraad¦Bestand¦Stok¦موجودی¦Stok¦کۆگا¦Stok
المدفوع¦Paid¦Betaald¦Bezahlt¦Ödenen¦پرداخت‌شده¦Dibayar¦دراو¦Hatî dayîn
المدينة¦City¦Stad¦Stadt¦Şehir¦شهر¦Bandar¦شار¦Bajar
المستخدمون والصلاحيات¦Users and permissions¦Gebruikers en rechten¦Benutzer und Rechte¦Kullanıcılar ve yetkiler¦کاربران و دسترسی‌ها¦Pengguna dan kebenaran¦بەکارهێنەران و مۆڵەتەکان¦Bikarhêner û destûr
المستودع الرئيسي¦Main warehouse¦Hoofdmagazijn¦Hauptlager¦Ana depo¦انبار اصلی¦Gudang utama¦کۆگای سەرەکی¦Embara sereke
المستودعات / الفروع¦Warehouses / branches¦Magazijnen / filialen¦Lager / Filialen¦Depolar / şubeler¦انبارها / شعبه‌ها¦Gudang / cawangan¦کۆگاکان / لقەکان¦Embar / şaxan
المستودع / الفرع¦Warehouse / branch¦Magazijn / filiaal¦Lager / Filiale¦Depo / şube¦انبار / شعبه¦Gudang / cawangan¦کۆگا / لق¦Embar / şax
المستودع¦Warehouse¦Magazijn¦Lager¦Depo¦انبار¦Gudang¦کۆگا¦Embar
المصاريف والرواتب¦Expenses and payroll¦Kosten en salarissen¦Ausgaben und Gehälter¦Giderler ve maaşlar¦هزینه‌ها و حقوق¦Perbelanjaan dan gaji¦خەرجی و مووچە¦Lêçûn û mûçe
المصاريف¦Expenses¦Kosten¦Ausgaben¦Giderler¦هزینه‌ها¦Perbelanjaan¦خەرجییەکان¦Lêçûn
المعدود¦Counted¦Geteld¦Gezählt¦Sayılan¦شمارش‌شده¦Dikira¦ژمێردراو¦Hatî jimartin
المواد والتصنيفات (شجرة)¦Items and categories (tree)¦Artikelen en categorieën (boom)¦Artikel und Kategorien (Baum)¦Ürünler ve kategoriler (ağaç)¦کالاها و دسته‌ها (درختی)¦Item dan kategori (pokok)¦کاڵا و پۆلەکان (دار)¦Tişt û kategorî (dar)
المواد والتصنيفات¦Items and categories¦Artikelen en categorieën¦Artikel und Kategorien¦Ürünler ve kategoriler¦کالاها و دسته‌ها¦Item dan kategori¦کاڵا و پۆلەکان¦Tişt û kategorî
المواد¦Items¦Artikelen¦Artikel¦Ürünler¦کالاها¦Item¦کاڵاکان¦Tişt
المورد¦Supplier¦Leverancier¦Lieferant¦Tedarikçi¦تأمین‌کننده¦Pembekal¦دابینکەر¦Dabînkar
الموردون¦Suppliers¦Leveranciers¦Lieferanten¦Tedarikçiler¦تأمین‌کنندگان¦Pembekal¦دابینکەران¦Dabînkar
الموظف¦Employee¦Medewerker¦Mitarbeiter¦Çalışan¦کارمند¦Pekerja¦کارمەند¦Karmend
الموظفون¦Employees¦Medewerkers¦Mitarbeiter¦Çalışanlar¦کارمندان¦Pekerja¦کارمەندان¦Karmend
الموقع¦Location¦Locatie¦Standort¦Konum¦مکان¦Lokasi¦شوێن¦Cih
الميزان وملصقات الباركود¦Scale and barcode labels¦Weegschaal en barcodelabels¦Waage und Barcode-Etiketten¦Terazi ve barkod etiketleri¦ترازو و برچسب بارکد¦Penimbang dan label kod bar¦تەرازوو و ستیکەری بارکۆد¦Terazî û etîketên barkodê
النقد المتوقع بالصندوق¦Expected cash in drawer¦Verwacht contant in lade¦Erwartetes Bargeld in der Kasse¦Kasada beklenen nakit¦نقد مورد انتظار در صندوق¦Tunai dijangka dalam laci¦دراوی چاوەڕوانکراو لە سندوق¦Pereyê li sindoqê tê payîn
النقد المعدود فعلياً¦Actually counted cash¦Werkelijk geteld contant¦Tatsächlich gezähltes Bargeld¦Fiilen sayılan nakit¦نقد شمارش‌شده واقعی¦Tunai sebenar yang dikira¦دراوی ژمێردراوی ڕاستەقینە¦Pereyê bi rastî hatî jimartin
النقد في الصندوق عند الاستلام¦Cash in drawer at start¦Contant in lade bij start¦Bargeld in der Kasse bei Beginn¦Başlangıçta kasadaki nakit¦نقد صندوق هنگام شروع¦Tunai dalam laci semasa mula¦دراوی سندوق لە سەرەتا¦Pereyê sindoqê di destpêkê de
الهاتف¦Phone¦Telefoon¦Telefon¦Telefon¦تلفن¦Telefon¦تەلەفۆن¦Telefon
الوحدة¦Unit¦Eenheid¦Einheit¦Birim¦واحد¦Unit¦یەکە¦Yekîne
الورديات¦Shifts¦Diensten¦Schichten¦Vardiyalar¦شیفت‌ها¦Syif¦شیفتەکان¦Vardiya
الوزن بالكيلو (الميزان غير متصل أو يقرأ صفر)¦Weight in kg (scale not connected or reads zero)¦Gewicht in kg (weegschaal niet verbonden of nul)¦Gewicht in kg (Waage nicht verbunden oder null)¦Kilo cinsinden ağırlık (terazi bağlı değil veya sıfır)¦وزن به کیلو (ترازو وصل نیست یا صفر است)¦Berat dalam kg (penimbang tidak bersambung atau sifar)¦کێش بە کیلۆ (تەرازوو پەیوەست نییە یان سفرە)¦Giranî bi kg (terazî ne girêdayî ye an sifir e)
الوزن¦Weight¦Gewicht¦Gewicht¦Ağırlık¦وزن¦Berat¦کێش¦Giranî
الوقت¦Time¦Tijd¦Zeit¦Saat¦زمان¦Masa¦کات¦Dem
اليوم¦Today¦Vandaag¦Heute¦Bugün¦امروز¦Hari ini¦ئەمڕۆ¦Îro
هذا الأسبوع¦This week¦Deze week¦Diese Woche¦Bu hafta¦این هفته¦Minggu ini¦ئەم هەفتەیە¦Vê hefteyê
هذا الشهر¦This month¦Deze maand¦Diesen Monat¦Bu ay¦این ماه¦Bulan ini¦ئەم مانگە¦Vê mehê
هذه السنة¦This year¦Dit jaar¦Dieses Jahr¦Bu yıl¦امسال¦Tahun ini¦ئەم ساڵە¦Vê salê
امسح/اكتب الرقم التسلسلي (متوفر¦Scan/type the serial number (available¦Scan/typ het serienummer (beschikbaar¦Seriennummer scannen/eingeben (verfügbar¦Seri numarasını okutun/yazın (mevcut¦شماره سریال را اسکن/تایپ کنید (موجود¦Imbas/taip nombor siri (tersedia¦ژمارەی زنجیرەیی سکان/بنووسە (بەردەست¦Hejmara serî skan bike/binivîse (heye
بالضبط¦Exact¦Precies¦Genau¦Tam¦دقیقاً¦Tepat¦بە وردی¦Tam
بانتظار موافقة الإدارة¦Waiting for admin approval¦Wacht op goedkeuring van de beheerder¦Wartet auf Genehmigung durch die Verwaltung¦Yönetici onayı bekleniyor¦در انتظار تأیید مدیریت¦Menunggu kelulusan pentadbir¦چاوەڕێی ڕەزامەندی بەڕێوەبەرایەتی¦Li benda erêkirina rêveberiyê
بدون ضريبة¦Excl. tax¦Excl. btw¦Ohne Steuer¦Vergisiz¦بدون مالیات¦Tanpa cukai¦بێ باج¦Bê bac
بدون تصنيف¦Uncategorized¦Zonder categorie¦Ohne Kategorie¦Kategorisiz¦بدون دسته¦Tiada kategori¦بێ پۆل¦Bê kategorî
بدون مركز¦No cost center¦Geen kostenplaats¦Keine Kostenstelle¦Maliyet merkezi yok¦بدون مرکز¦Tiada pusat kos¦بێ ناوەند¦Bê navend
بدون¦None¦Geen¦Keine¦Yok¦هیچ¦Tiada¦هیچ¦Tune
بطاقة PIN¦PIN card¦PIN-pas¦PIN-Karte¦PIN kartı¦کارت PIN¦Kad PIN¦کارتی PIN¦Karta PIN
بطاقة/أخرى¦Card/other¦Pin/overig¦Karte/andere¦Kart/diğer¦کارت/سایر¦Kad/lain¦کارت/تر¦Kart/yên din
بطاقة¦Card¦PIN¦Karte¦Kart¦کارت¦Kad¦کارت¦Kart
بريد إلكتروني غير صالح¦Invalid email¦Ongeldig e-mailadres¦Ungültige E-Mail¦Geçersiz e-posta¦ایمیل نامعتبر¦E-mel tidak sah¦ئیمەیڵ دروست نییە¦E-name nederbasdar e
بيانات الدخول غير صحيحة¦Incorrect login details¦Onjuiste inloggegevens¦Falsche Anmeldedaten¦Giriş bilgileri hatalı¦اطلاعات ورود نادرست است¦Maklumat log masuk salah¦زانیاری چوونەژوورەوە هەڵەیە¦Agahiyên têketinê şaş in
بيانات الشركة (تظهر على الواجهة والفواتير)¦Company details (shown on screen and invoices)¦Bedrijfsgegevens (zichtbaar op scherm en bonnen)¦Firmendaten (auf Bildschirm und Belegen)¦Şirket bilgileri (ekranda ve faturalarda görünür)¦اطلاعات شرکت (در صفحه و فاکتورها نمایش داده می‌شود)¦Butiran syarikat (dipaparkan pada skrin dan invois)¦زانیاری کۆمپانیا (لەسەر شاشە و فاتورە پیشان دەدرێت)¦Agahiyên şirketê (li ser dîmender û fatûreyan tên nîşandan)
تأكيد كلمة السر¦Confirm password¦Wachtwoord bevestigen¦Passwort bestätigen¦Şifreyi onayla¦تأیید گذرواژه¦Sahkan kata laluan¦دووپاتکردنەوەی وشەی نهێنی¦Şîfreyê piştrast bike
تأكيد¦Confirm¦Bevestigen¦Bestätigen¦Onayla¦تأیید¦Sahkan¦دووپاتکردنەوە¦Piştrast bike
تاريخ الطلب:¦Request date:¦Aanvraagdatum:¦Anfragedatum:¦Talep tarihi:¦تاریخ درخواست:¦Tarikh permohonan:¦بەرواری داواکاری:¦Dîroka daxwazê:
تبديل المستخدم / قفل¦Switch user / lock¦Gebruiker wisselen / vergrendelen¦Benutzer wechseln / sperren¦Kullanıcı değiştir / kilitle¦تعویض کاربر / قفل¦Tukar pengguna / kunci¦گۆڕینی بەکارهێنەر / قفڵ¦Bikarhêner biguhere / kilît bike
تتبّع الأرقام التسلسلية¦Track serial numbers¦Serienummers bijhouden¦Seriennummern verfolgen¦Seri numaralarını takip et¦پیگیری شماره‌های سریال¦Jejak nombor siri¦بەدواداچوونی ژمارە زنجیرەییەکان¦Hejmarên serî bişopîne
تتبّع تاريخ الصلاحية¦Track expiry date¦Houdbaarheidsdatum bijhouden¦Ablaufdatum verfolgen¦Son kullanma tarihini takip et¦پیگیری تاریخ انقضا¦Jejak tarikh tamat tempoh¦بەدواداچوونی بەرواری بەسەرچوون¦Dîroka qediyanê bişopîne
تحويل بين المستودعات¦Transfer between warehouses¦Overboeking tussen magazijnen¦Umlagerung zwischen Lagern¦Depolar arası transfer¦انتقال بین انبارها¦Pindah antara gudang¦گواستنەوە لە نێوان کۆگاکان¦Veguheztina di navbera embaran de
تحويل¦Transfer¦Overboeken¦Umlagern¦Transfer¦انتقال¦Pindah¦گواستنەوە¦Veguhestin
ترقيم وباركود¦Numbering and barcodes¦Nummering en barcodes¦Nummerierung und Barcodes¦Numaralandırma ve barkodlar¦شماره‌گذاری و بارکد¦Penomboran dan kod bar¦ژمارەکردن و بارکۆد¦Jimarekirin û barkod
تسجيل الباقي دَيناً¦Record the rest as debt¦Rest als schuld registreren¦Rest als Schulden buchen¦Kalanı borç olarak kaydet¦ثبت باقی به‌عنوان بدهی¦Rekod baki sebagai hutang¦ماوەکە وەک قەرز تۆمار بکە¦Mayî wekî deyn tomar bike
تسجيل الدخول¦Log in¦Inloggen¦Anmelden¦Giriş yap¦ورود¦Log masuk¦چوونەژوورەوە¦Têkeve
تسجيل وإرسال الطلب للإدارة¦Register and send request to admin¦Registreren en aanvraag naar beheerder sturen¦Registrieren und Anfrage an Verwaltung senden¦Kaydol ve talebi yöneticiye gönder¦ثبت و ارسال درخواست به مدیریت¦Daftar dan hantar permohonan kepada pentadbir¦تۆمارکردن و ناردنی داواکاری بۆ بەڕێوەبەرایەتی¦Tomar bike û daxwazê ji rêveberiyê re bişîne
تسجيل¦Register¦Registreren¦Registrieren¦Kaydet¦ثبت¦Daftar¦تۆمارکردن¦Tomar bike
تسديد دفعة¦Make a payment¦Betaling doen¦Zahlung leisten¦Ödeme yap¦پرداخت قسط¦Buat pembayaran¦پارەدانی بەش¦Dayînek bike
تصدير القوائم الأخرى¦Export other lists¦Andere lijsten exporteren¦Andere Listen exportieren¦Diğer listeleri dışa aktar¦خروجی سایر فهرست‌ها¦Eksport senarai lain¦هەناردەکردنی لیستەکانی تر¦Lîsteyên din derxe
تصدير واستيراد (بنفس أعمدة زعفران)¦Export and import (same columns as Saffraan)¦Exporteren en importeren (zelfde kolommen als Saffraan)¦Export und Import (gleiche Spalten wie Saffraan)¦Dışa/içe aktar (Saffraan ile aynı sütunlar)¦خروجی و ورودی (با ستون‌های زعفران)¦Eksport dan import (lajur sama seperti Saffraan)¦هەناردە و هاوردە (هەمان ستوونەکانی زەعفەران)¦Derxistin û anîn (heman stûnên Saffraan)
تصنيف رئيسي جديد¦New main category¦Nieuwe hoofdcategorie¦Neue Hauptkategorie¦Yeni ana kategori¦دسته اصلی جدید¦Kategori utama baharu¦پۆلی سەرەکی نوێ¦Kategoriya sereke ya nû
تصنيف فرعي داخل:¦Subcategory in:¦Subcategorie in:¦Unterkategorie in:¦Alt kategori:¦زیردسته در:¦Subkategori dalam:¦پۆلی لاوەکی لە:¦Binkategorî di:
تعديل التصنيف¦Edit category¦Categorie bewerken¦Kategorie bearbeiten¦Kategoriyi düzenle¦ویرایش دسته¦Edit kategori¦دەستکاریکردنی پۆل¦Kategoriyê biguherîne
تعديل مادة¦Edit item¦Artikel bewerken¦Artikel bearbeiten¦Ürünü düzenle¦ویرایش کالا¦Edit item¦دەستکاریکردنی کاڵا¦Tiştê biguherîne
تعديل مستخدم¦Edit user¦Gebruiker bewerken¦Benutzer bearbeiten¦Kullanıcıyı düzenle¦ویرایش کاربر¦Edit pengguna¦دەستکاریکردنی بەکارهێنەر¦Bikarhêner biguherîne
تعديل موظف¦Edit employee¦Medewerker bewerken¦Mitarbeiter bearbeiten¦Çalışanı düzenle¦ویرایش کارمند¦Edit pekerja¦دەستکاریکردنی کارمەند¦Karmend biguherîne
تعديل السعر¦Edit price¦Prijs wijzigen¦Preis ändern¦Fiyatı düzenle¦ویرایش قیمت¦Edit harga¦دەستکاریکردنی نرخ¦Bihayê biguherîne
تعديل¦Edit¦Bewerken¦Bearbeiten¦Düzenle¦ویرایش¦Edit¦دەستکاری¦Biguherîne
تعذّر الاتصال بالميزان:¦Could not connect to the scale:¦Kan geen verbinding maken met de weegschaal:¦Verbindung zur Waage fehlgeschlagen:¦Terazi ile bağlantı kurulamadı:¦اتصال به ترازو ممکن نشد:¦Gagal bersambung ke penimbang:¦پەیوەندی بە تەرازووەوە نەکرا:¦Girêdan bi terazîyê re çênebû:
تعذّر حفظ البيانات:¦Could not save data:¦Kan gegevens niet opslaan:¦Daten konnten nicht gespeichert werden:¦Veriler kaydedilemedi:¦ذخیره داده‌ها ممکن نشد:¦Gagal menyimpan data:¦پاشەکەوتکردنی زانیاری نەکرا:¦Daneyên nehat tomarkirin:
تعذّرت قراءة الملف:¦Could not read the file:¦Kan bestand niet lezen:¦Datei konnte nicht gelesen werden:¦Dosya okunamadı:¦خواندن فایل ممکن نشد:¦Gagal membaca fail:¦خوێندنەوەی فایل نەکرا:¦Pelgeh nehat xwendin:
تعليق الفاتورة¦Hold invoice¦Bon parkeren¦Beleg parken¦Faturayı beklet¦معلق کردن فاکتور¦Tahan invois¦ڕاگرتنی فاتورە¦Fatûreyê rawestîne
تفاصيل¦Details¦Details¦Details¦Ayrıntılar¦جزئیات¦Butiran¦وردەکاری¦Hûrgulî
تفعيل¦Activate¦Activeren¦Aktivieren¦Etkinleştir¦فعال‌سازی¦Aktifkan¦چالاککردن¦Çalak bike
تقريب النقد لأقرب 0.05 (1 = نعم، 0 = لا)¦Round cash to nearest 0.05 (1 = yes, 0 = no)¦Contant afronden op 0,05 (1 = ja, 0 = nee)¦Bargeld auf 0,05 runden (1 = ja, 0 = nein)¦Nakdi 0,05'e yuvarla (1 = evet, 0 = hayır)¦گرد کردن نقد به ۰٫۰۵ (۱ = بله، ۰ = خیر)¦Bundar tunai kepada 0.05 (1 = ya, 0 = tidak)¦خڕکردنەوەی دراو بۆ ٠٫٠٥ (١ = بەڵێ، ٠ = نەخێر)¦Pere heta 0,05 gelek bike (1 = erê, 0 = na)
تقريب:¦Rounding:¦Afronding:¦Rundung:¦Yuvarlama:¦گرد کردن:¦Pembundaran:¦خڕکردنەوە:¦Girêdan:
تقريب¦Rounding¦Afronding¦Rundung¦Yuvarlama¦گرد کردن¦Pembundaran¦خڕکردنەوە¦Girêdan
تقرير وردية رقم¦Shift report no.¦Dienstrapport nr.¦Schichtbericht Nr.¦Vardiya raporu no.¦گزارش شیفت شماره¦Laporan syif no.¦ڕاپۆرتی شیفت ژمارە¦Raporta vardiyê hejmar
تكلفة البضاعة المباعة¦Cost of goods sold¦Kostprijs verkopen¦Wareneinsatz¦Satılan malın maliyeti¦بهای تمام‌شده کالای فروخته‌شده¦Kos barang dijual¦تێچووی کاڵای فرۆشراو¦Lêçûna tiştên firotî
تم الاسترجاع¦Restored¦Hersteld¦Wiederhergestellt¦Geri yüklendi¦بازیابی شد¦Dipulihkan¦گەڕێندرایەوە¦Hat vegerandin
تم الحفظ¦Saved¦Opgeslagen¦Gespeichert¦Kaydedildi¦ذخیره شد¦Disimpan¦پاشەکەوت کرا¦Hate tomarkirin
تم النسخ¦Copied¦Gekopieerd¦Kopiert¦Kopyalandı¦کپی شد¦Disalin¦لەبەرگیرایەوە¦Hate kopîkirin
تم تسجيل الشركة¦Company registered¦Bedrijf geregistreerd¦Firma registriert¦Şirket kaydedildi¦شرکت ثبت شد¦Syarikat didaftarkan¦کۆمپانیا تۆمار کرا¦Şirket hate tomarkirin
تم تسجيل فتح الدرج¦Drawer opening logged¦Openen van lade geregistreerd¦Schubladenöffnung protokolliert¦Çekmece açılışı kaydedildi¦باز شدن کشو ثبت شد¦Pembukaan laci direkodkan¦کردنەوەی دڕاوەر تۆمار کرا¦Vekirina kêşê hate tomarkirin
تم حفظ فاتورة الشراء رقم¦Purchase invoice saved, no.¦Inkoopfactuur opgeslagen, nr.¦Einkaufsrechnung gespeichert, Nr.¦Alış faturası kaydedildi, no.¦فاکتور خرید ذخیره شد، شماره¦Invois belian disimpan, no.¦فاتورەی کڕین پاشەکەوت کرا، ژمارە¦Fatûreya kirînê hate tomarkirin, hejmar
تمّ¦Done¦Klaar¦Fertig¦Tamam¦انجام شد¦Selesai¦تەواو¦Qediya
تنبيه الصلاحية قبل (أيام)¦Expiry warning before (days)¦Houdbaarheidswaarschuwing vóór (dagen)¦Ablaufwarnung vor (Tage)¦Son kullanma uyarısı (gün önce)¦هشدار انقضا قبل از (روز)¦Amaran tamat tempoh sebelum (hari)¦ئاگاداری بەسەرچوون پێش (ڕۆژ)¦Hişyariya qediyanê beriya (roj)
تنبيه:¦Warning:¦Let op:¦Achtung:¦Uyarı:¦هشدار:¦Amaran:¦ئاگاداری:¦Hişyarî:
تنزيل نسخة احتياطية¦Download backup¦Back-up downloaden¦Backup herunterladen¦Yedeği indir¦دانلود پشتیبان¦Muat turun sandaran¦داگرتنی کۆپی پاشەکەوت¦Yedekê daxe
تُباع بالوزن (ميزان)¦Sold by weight (scale)¦Verkocht op gewicht (weegschaal)¦Nach Gewicht verkauft (Waage)¦Ağırlıkla satılır (terazi)¦فروش وزنی (ترازو)¦Dijual mengikut berat (penimbang)¦بە کێش دەفرۆشرێت (تەرازوو)¦Bi giranî tê firotin (terazî)
جديد¦New¦Nieuw¦Neu¦Yeni¦جدید¦Baharu¦نوێ¦Nû
جرد الصندوق¦Cash count¦Kasteling¦Kassensturz¦Kasa sayımı¦شمارش صندوق¦Kiraan tunai¦ژماردنی سندوق¦Jimartina sindoqê
حذف التسجيل والبدء من جديد؟¦Delete registration and start over?¦Registratie verwijderen en opnieuw beginnen?¦Registrierung löschen und neu beginnen?¦Kaydı sil ve baştan başla?¦حذف ثبت‌نام و شروع دوباره؟¦Padam pendaftaran dan mula semula?¦تۆمارکردنەکە بسڕدرێتەوە و لە نوێ دەست پێ بکرێتەوە؟¦Tomarkirinê jê bibe û ji nû ve dest pê bike?
حذف التصنيف؟¦Delete the category?¦Categorie verwijderen?¦Kategorie löschen?¦Kategori silinsin mi?¦دسته حذف شود؟¦Padam kategori?¦پۆلەکە بسڕدرێتەوە؟¦Kategoriyê jê bibe?
حذف السطر المحدد¦Delete selected line¦Geselecteerde regel verwijderen¦Gewählte Zeile löschen¦Seçili satırı sil¦حذف سطر انتخاب‌شده¦Padam baris dipilih¦سڕینەوەی ڕیزی دیاریکراو¦Rêza hilbijartî jê bibe
حذف المادة؟¦Delete the item?¦Artikel verwijderen?¦Artikel löschen?¦Ürün silinsin mi?¦کالا حذف شود؟¦Padam item?¦کاڵاکە بسڕدرێتەوە؟¦Tişt jê bibe?
حذف المستخدم؟¦Delete the user?¦Gebruiker verwijderen?¦Benutzer löschen?¦Kullanıcı silinsin mi?¦کاربر حذف شود؟¦Padam pengguna?¦بەکارهێنەرەکە بسڕدرێتەوە؟¦Bikarhêner jê bibe?
حذف الموظف؟¦Delete the employee?¦Medewerker verwijderen?¦Mitarbeiter löschen?¦Çalışan silinsin mi?¦کارمند حذف شود؟¦Padam pekerja?¦کارمەندەکە بسڕدرێتەوە؟¦Karmend jê bibe?
حذف هذه الفاتورة المعلّقة؟¦Delete this held invoice?¦Deze geparkeerde bon verwijderen?¦Diesen geparkten Beleg löschen?¦Bu bekletilen fatura silinsin mi?¦این فاکتور معلق حذف شود؟¦Padam invois tahanan ini?¦ئەم فاتورە ڕاگیراوە بسڕدرێتەوە؟¦Vê fatûreya rawestî jê bibe?
حذف/إرجاع¦Delete/return¦Verwijderen/retour¦Löschen/Storno¦Sil/iade¦حذف/برگشت¦Padam/pulang¦سڕینەوە/گەڕاندنەوە¦Jê bibe/vegerîne
حذف¦Delete¦Verwijderen¦Löschen¦Sil¦حذف¦Padam¦سڕینەوە¦Jê bibe
حركة جديدة¦New movement¦Nieuwe boeking¦Neue Buchung¦Yeni hareket¦تراکنش جدید¦Pergerakan baharu¦جووڵەی نوێ¦Livîna nû
حفظ الإعدادات¦Save settings¦Instellingen opslaan¦Einstellungen speichern¦Ayarları kaydet¦ذخیره تنظیمات¦Simpan tetapan¦پاشەکەوتکردنی ڕێکخستنەکان¦Mîhengan tomar bike
حفظ الفاتورة وتحديث المخزون¦Save invoice and update stock¦Factuur opslaan en voorraad bijwerken¦Rechnung speichern und Bestand aktualisieren¦Faturayı kaydet ve stoğu güncelle¦ذخیره فاکتور و به‌روزرسانی موجودی¦Simpan invois dan kemas kini stok¦پاشەکەوتکردنی فاتورە و نوێکردنەوەی کۆگا¦Fatûreyê tomar bike û stokê nû bike
حفظ¦Save¦Opslaan¦Speichern¦Kaydet¦ذخیره¦Simpan¦پاشەکەوت¦Tomar bike
خروج¦Log out¦Uitloggen¦Abmelden¦Çıkış¦خروج¦Log keluar¦دەرچوون¦Derkeve
دخول¦Enter¦Inloggen¦Anmelden¦Giriş¦ورود¦Masuk¦چوونەژوورەوە¦Têkeve
دفع راتب¦Pay salary¦Salaris betalen¦Gehalt zahlen¦Maaş öde¦پرداخت حقوق¦Bayar gaji¦پارەدانی مووچە¦Mûçeyê bide
دفعة¦Payment¦Betaling¦Zahlung¦Ödeme¦پرداخت¦Pembayaran¦پارەدان¦Dayîn
ديون الزبائن لنا¦Customers owe us¦Klanten zijn ons schuldig¦Kundenschulden an uns¦Müşteri borçları¦بدهی مشتریان به ما¦Hutang pelanggan kepada kita¦قەرزی کڕیارەکان لامان¦Deynên kiriyaran li ser me
ديون الموردين علينا¦We owe suppliers¦Wij zijn leveranciers schuldig¦Schulden an Lieferanten¦Tedarikçilere borçlarımız¦بدهی ما به تأمین‌کنندگان¦Hutang kita kepada pembekal¦قەرزی دابینکەرەکان لەسەرمان¦Deynên me li ser dabînkaran
رجوع¦Back¦Terug¦Zurück¦Geri¦بازگشت¦Kembali¦گەڕانەوە¦Vegere
رقم الصنف¦Item no.¦Artikelnr.¦Artikelnr.¦Ürün no¦شماره کالا¦No. item¦ژمارەی کاڵا¦Hejmara tiştê
رقم الفاتورة¦Invoice number¦Factuurnummer¦Rechnungsnummer¦Fatura numarası¦شماره فاکتور¦Nombor invois¦ژمارەی فاتورە¦Hejmara fatûreyê
رقم تسلسلي موجود مسبقاً:¦Serial number already exists:¦Serienummer bestaat al:¦Seriennummer existiert bereits:¦Seri numarası zaten var:¦شماره سریال از قبل وجود دارد:¦Nombor siri sudah wujud:¦ژمارەی زنجیرەیی پێشتر هەیە:¦Hejmara serî ji berê ve heye:
رقم غير صالح¦Invalid number¦Ongeldig nummer¦Ungültige Nummer¦Geçersiz numara¦شماره نامعتبر¦Nombor tidak sah¦ژمارە دروست نییە¦Hejmar nederbasdar e
رقم غير متوفر في هذا المستودع¦Number not available in this warehouse¦Nummer niet beschikbaar in dit magazijn¦Nummer in diesem Lager nicht verfügbar¦Bu depoda numara yok¦این شماره در این انبار موجود نیست¦Nombor tidak tersedia di gudang ini¦ئەم ژمارەیە لەم کۆگایەدا نییە¦Ev hejmar di vê embarê de tune
رقم فاتورة المورد¦Supplier invoice no.¦Factuurnr. leverancier¦Lieferantenrechnungsnr.¦Tedarikçi fatura no¦شماره فاکتور تأمین‌کننده¦No. invois pembekal¦ژمارەی فاتورەی دابینکەر¦Hejmara fatûreya dabînkar
رقم واتساب (مع رمز الدولة، مثال 31612345678)¦WhatsApp number (with country code, e.g. 31612345678)¦WhatsApp-nummer (met landcode, bijv. 31612345678)¦WhatsApp-Nummer (mit Ländervorwahl, z. B. 31612345678)¦WhatsApp numarası (ülke koduyla, örn. 31612345678)¦شماره واتساپ (با کد کشور، مثال 31612345678)¦Nombor WhatsApp (dengan kod negara, cth. 31612345678)¦ژمارەی واتساپ (لەگەڵ کۆدی وڵات، بۆ نموونە 31612345678)¦Hejmara WhatsApp (bi koda welêt, mînak 31612345678)
رمز العملة (اختياري)¦Currency symbol (optional)¦Valutasymbool (optioneel)¦Währungssymbol (optional)¦Para birimi simgesi (isteğe bağlı)¦نماد ارز (اختیاری)¦Simbol mata wang (pilihan)¦هێمای دراو (ئارەزوومەندانە)¦Sembola diravê (bijarte)
رمز الميزان مستخدم لمادة أخرى¦Scale code is used by another item¦Weegschaalcode wordt door een ander artikel gebruikt¦Waagencode wird von einem anderen Artikel verwendet¦Terazi kodu başka bir üründe kullanılıyor¦کد ترازو برای کالای دیگری استفاده شده¦Kod penimbang digunakan oleh item lain¦کۆدی تەرازوو بۆ کاڵایەکی تر بەکارهاتووە¦Koda terazîyê ji bo tiştekî din hatiye bikaranîn
رمز الميزان¦Scale code (PLU)¦Weegschaalcode (PLU)¦Waagencode (PLU)¦Terazi kodu (PLU)¦کد ترازو (PLU)¦Kod penimbang (PLU)¦کۆدی تەرازوو (PLU)¦Koda terazîyê (PLU)
رواتب شهر¦Payroll for month¦Salarissen van maand¦Gehälter für Monat¦Ay maaşları¦حقوق ماه¦Gaji bulan¦مووچەی مانگی¦Mûçeyên meha
سطر مرتجع¦Return line¦Retourregel¦Retourenzeile¦İade satırı¦سطر مرجوعی¦Baris pulangan¦ڕیزی گەڕاوە¦Rêza vegerî
سعر (قرش/سنت)¦Price (cents)¦Prijs (centen)¦Preis (Cent)¦Fiyat (kuruş)¦قیمت (سنت)¦Harga (sen)¦نرخ (سەنت)¦Biha (sent)
سعر البيع¦Selling price¦Verkoopprijs¦Verkaufspreis¦Satış fiyatı¦قیمت فروش¦Harga jualan¦نرخی فرۆشتن¦Bihayê firotinê
سعر الشراء (بدون ضريبة)¦Purchase price (excl. tax)¦Inkoopprijs (excl. btw)¦Einkaufspreis (ohne Steuer)¦Alış fiyatı (vergisiz)¦قیمت خرید (بدون مالیات)¦Harga belian (tanpa cukai)¦نرخی کڕین (بێ باج)¦Bihayê kirînê (bê bac)
سعر الشراء¦Purchase price¦Inkoopprijs¦Einkaufspreis¦Alış fiyatı¦قیمت خرید¦Harga belian¦نرخی کڕین¦Bihayê kirînê
سعر العرض يجب أن يكون أقل من سعر البيع¦The offer price must be lower than the selling price¦De actieprijs moet lager zijn dan de verkoopprijs¦Der Angebotspreis muss unter dem Verkaufspreis liegen¦Kampanya fiyatı satış fiyatından düşük olmalı¦قیمت پیشنهادی باید کمتر از قیمت فروش باشد¦Harga tawaran mesti lebih rendah daripada harga jualan¦نرخی ئۆفەر دەبێت لە نرخی فرۆشتن کەمتر بێت¦Bihayê oferê divê ji bihayê firotinê kêmtir be
سعر العرض¦Offer price¦Actieprijs¦Angebotspreis¦Kampanya fiyatı¦قیمت پیشنهادی¦Harga tawaran¦نرخی ئۆفەر¦Bihayê oferê
سُلّم إلى (اسم المستلم)¦Handed to (recipient name)¦Overgedragen aan (naam ontvanger)¦Übergeben an (Name des Empfängers)¦Teslim edilen (alıcı adı)¦تحویل به (نام گیرنده)¦Diserahkan kepada (nama penerima)¦دراوە بە (ناوی وەرگر)¦Teslîm kirin ji (navê wergir)
سُلّم إلى¦Handed to¦Overgedragen aan¦Übergeben an¦Teslim edilen¦تحویل به¦Diserahkan kepada¦دراوە بە¦Teslîm kirin ji
شامل الضريبة¦Incl. tax¦Incl. btw¦Inkl. Steuer¦KDV dahil¦با مالیات¦Termasuk cukai¦بە باجەوە¦Bi bac
شامل¦Incl.¦Incl.¦Inkl.¦Dahil¦شامل¦Termasuk¦بەخۆوە¦Tê de
شجرة التصنيفات¦Category tree¦Categorieboom¦Kategoriebaum¦Kategori ağacı¦درخت دسته‌ها¦Pokok kategori¦داری پۆلەکان¦Darê kategoriyan
شكراً لزيارتكم¦Thank you for your visit¦Bedankt voor uw bezoek¦Danke für Ihren Besuch¦Ziyaretiniz için teşekkürler¦از بازدید شما سپاسگزاریم¦Terima kasih atas lawatan anda¦سوپاس بۆ سەردانەکەتان¦Spas ji bo serdana we
صافي الربح¦Net profit¦Nettowinst¦Reingewinn¦Net kâr¦سود خالص¦Untung bersih¦قازانجی پوختە¦Qazancê net
صرف (خروج نقد)¦Payout (cash out)¦Uitgave (contant eruit)¦Auszahlung (Bargeld raus)¦Gider (nakit çıkışı)¦برداشت (خروج نقد)¦Pengeluaran (tunai keluar)¦دەرچوون (دراو دەرچوو)¦Derxistin (pere derdikeve)
قبض (دخول نقد)¦Receipt (cash in)¦Ontvangst (contant erin)¦Einzahlung (Bargeld rein)¦Tahsilat (nakit girişi)¦دریافت (ورود نقد)¦Terimaan (tunai masuk)¦وەرگرتن (دراو دێتە ژوورەوە)¦Wergirtin (pere dikeve)
قبض وصرف نقدي¦Cash in / out¦Contant in / uit¦Bareinzahlung / -auszahlung¦Nakit giriş / çıkış¦دریافت و برداشت نقدی¦Tunai masuk / keluar¦وەرگرتن و دەرکردنی دراو¦Têketin / derketina pereyê
قبض/صرف¦In / out¦In / uit¦Ein / Aus¦Giriş / çıkış¦دریافت/برداشت¦Masuk / keluar¦وەرگرتن/دەرچوون¦Têketin / derketin
قطعة¦Piece¦Stuk¦Stück¦Adet¦عدد¦Keping¦پارچە¦Perçe
قيمة المخزون (بسعر الشراء)¦Stock value (at purchase price)¦Voorraadwaarde (tegen inkoopprijs)¦Lagerwert (zum Einkaufspreis)¦Stok değeri (alış fiyatıyla)¦ارزش موجودی (به قیمت خرید)¦Nilai stok (pada harga belian)¦بەهای کۆگا (بە نرخی کڕین)¦Nirxa stokê (bi bihayê kirînê)
كاميرا¦Camera¦Camera¦Kamera¦Kamera¦دوربین¦Kamera¦کامێرا¦Kamera
كشف حساب¦Statement¦Rekeningoverzicht¦Kontoauszug¦Hesap ekstresi¦صورت‌حساب¦Penyata akaun¦کەشفی حساب¦Hesabê
كل المواد¦All items¦Alle artikelen¦Alle Artikel¦Tüm ürünler¦همه کالاها¦Semua item¦هەموو کاڵاکان¦Hemû tişt
كلمة السر 6 أحرف على الأقل¦Password: at least 6 characters¦Wachtwoord: minimaal 6 tekens¦Passwort: mindestens 6 Zeichen¦Şifre en az 6 karakter¦گذرواژه حداقل ۶ نویسه¦Kata laluan sekurang-kurangnya 6 aksara¦وشەی نهێنی لانی کەم ٦ پیت¦Şîfre herî kêm 6 tîp¦
كلمة السر 4 أحرف على الأقل¦Password: at least 4 characters¦Wachtwoord: minimaal 4 tekens¦Passwort: mindestens 4 Zeichen¦Şifre en az 4 karakter¦گذرواژه حداقل ۴ نویسه¦Kata laluan sekurang-kurangnya 4 aksara¦وشەی نهێنی لانی کەم ٤ پیت¦Şîfre herî kêm 4 tîp
كلمة السر¦Password¦Wachtwoord¦Passwort¦Şifre¦گذرواژه¦Kata laluan¦وشەی نهێنی¦Şîfre
كلمتا السر غير متطابقتين¦Passwords do not match¦Wachtwoorden komen niet overeen¦Passwörter stimmen nicht überein¦Şifreler eşleşmiyor¦گذرواژه‌ها یکسان نیستند¦Kata laluan tidak sepadan¦وشە نهێنییەکان وەک یەک نین¦Şîfre ne wekhev in
لا توجد أزرار. فعّل «إظهار في الشاشة الرئيسية» لمادة، أو افتح تصنيفاً.¦No buttons. Enable “Show on main screen” for an item, or open a category.¦Geen knoppen. Schakel “Tonen op hoofdscherm” in bij een artikel of open een categorie.¦Keine Schaltflächen. „Auf Hauptbildschirm zeigen“ bei einem Artikel aktivieren oder Kategorie öffnen.¦Düğme yok. Bir ürün için “Ana ekranda göster”i açın veya bir kategori açın.¦دکمه‌ای وجود ندارد. «نمایش در صفحه اصلی» را برای کالا فعال کنید یا دسته‌ای را باز کنید.¦Tiada butang. Aktifkan “Papar di skrin utama” untuk item, atau buka kategori.¦دوگمە نییە. «پیشاندان لە شاشەی سەرەکی» بۆ کاڵایەک چالاک بکە یان پۆلێک بکەرەوە.¦Bişkok tune. “Li ser dîmendera sereke nîşan bide” ji bo tiştekî çalak bike an kategoriyek veke.
لا توجد إيصالات¦No receipts¦Geen bonnen¦Keine Belege¦Fiş yok¦رسیدی وجود ندارد¦Tiada resit¦هیچ وەسڵێک نییە¦Fîş tune
لا توجد فواتير معلّقة¦No held invoices¦Geen geparkeerde bonnen¦Keine geparkten Belege¦Bekleyen fatura yok¦فاکتور معلقی نیست¦Tiada invois ditahan¦هیچ فاتورەیەکی ڕاگیراو نییە¦Fatûreyên rawestî tune
لا توجد مادة بهذا الباركود/الاسم:¦No item with this barcode/name:¦Geen artikel met deze barcode/naam:¦Kein Artikel mit diesem Barcode/Namen:¦Bu barkod/ada sahip ürün yok:¦کالایی با این بارکد/نام نیست:¦Tiada item dengan kod bar/nama ini:¦هیچ کاڵایەک بەم بارکۆد/ناوە نییە:¦Tiştek bi vî barkod/navî tune:
لا توجد مواد¦No items¦Geen artikelen¦Keine Artikel¦Ürün yok¦کالایی وجود ندارد¦Tiada item¦هیچ کاڵایەک نییە¦Tişt tune
لا توجد وردية مفتوحة¦No open shift¦Geen open dienst¦Keine offene Schicht¦Açık vardiya yok¦شیفت بازی وجود ندارد¦Tiada syif dibuka¦هیچ شیفتێک کراوە نییە¦Vardiya vekirî tune
لا يوجد سطر¦No line¦Geen regel¦Keine Zeile¦Satır yok¦سطری وجود ندارد¦Tiada baris¦ڕیز نییە¦Rêz tune
لا يوجد¦None¦Geen¦Keine¦Yok¦ندارد¦Tiada¦نییە¦Tune
لغة الإيصال:¦Receipt language:¦Taal van de bon:¦Belegsprache:¦Fiş dili:¦زبان رسید:¦Bahasa resit:¦زمانی وەسڵ:¦Zimanê fîşê:
لغة الإيصال¦Receipt language¦Taal van de bon¦Belegsprache¦Fiş dili¦زبان رسید¦Bahasa resit¦زمانی وەسڵ¦Zimanê fîşê
لوغو الشركة¦Company logo¦Bedrijfslogo¦Firmenlogo¦Şirket logosu¦لوگوی شرکت¦Logo syarikat¦لۆگۆی کۆمپانیا¦Logoya şirketê
لون التصنيف¦Category color¦Categoriekleur¦Kategoriefarbe¦Kategori rengi¦رنگ دسته¦Warna kategori¦ڕەنگی پۆل¦Rengê kategoriyê
لون الزر في الكاشير¦Button color on the cashier¦Knopkleur in de kassa¦Schaltflächenfarbe an der Kasse¦Kasada düğme rengi¦رنگ دکمه در صندوق¦Warna butang pada juruwang¦ڕەنگی دوگمە لە کاشێر¦Rengê bişkokê di kaşîrê de
لون الزر¦Button color¦Knopkleur¦Schaltflächenfarbe¦Düğme rengi¦رنگ دکمه¦Warna butang¦ڕەنگی دوگمە¦Rengê bişkokê
لون¦Color¦Kleur¦Farbe¦Renk¦رنگ¦Warna¦ڕەنگ¦Reng
مادة جديدة¦New item¦Nieuw artikel¦Neuer Artikel¦Yeni ürün¦کالای جدید¦Item baharu¦کاڵای نوێ¦Tiştê nû
مادة غير موجودة¦Item not found¦Artikel niet gevonden¦Artikel nicht gefunden¦Ürün bulunamadı¦کالا یافت نشد¦Item tidak dijumpai¦کاڵا نەدۆزرایەوە¦Tişt nehat dîtin
ماذا تريد؟¦What do you want?¦Wat wilt u?¦Was möchten Sie?¦Ne yapmak istersiniz?¦چه می‌خواهید؟¦Apa yang anda mahu?¦چیت دەوێت؟¦Tu çi dixwazî?
مبلغ مخصّص (اتركه فارغاً¦Custom amount (leave empty¦Eigen bedrag (leeg laten¦Eigener Betrag (leer lassen¦Özel tutar (boş bırakın¦مبلغ دلخواه (خالی بگذارید¦Jumlah tersuai (biarkan kosong¦بڕی دیاریکراو (بەتاڵی بهێڵەوە¦Mîqdara taybet (vala bihêle
مبيعات الإيصالات¦Receipt sales¦Bonverkopen¦Belegumsatz¦Fiş satışları¦فروش رسیدها¦Jualan resit¦فرۆشتنی وەسڵەکان¦Firotina fîşan
مبيعات بطاقة¦Card sales¦Pinbetalingen¦Kartenumsatz¦Kart satışları¦فروش کارتی¦Jualan kad¦فرۆشتنی کارت¦Firotina kartê
مبيعات نقداً¦Cash sales¦Contante verkopen¦Barumsatz¦Nakit satışlar¦فروش نقدی¦Jualan tunai¦فرۆشتنی نەقد¦Firotina pereyê
متابعة البيع؟¦Continue selling?¦Doorgaan met verkopen?¦Weiter verkaufen?¦Satışa devam edilsin mi?¦فروش ادامه یابد؟¦Teruskan jualan?¦بەردەوام بیت لە فرۆشتن؟¦Berdewam bikî firotinê?
مجمل الربح¦Gross profit¦Brutowinst¦Rohgewinn¦Brüt kâr¦سود ناخالص¦Untung kasar¦قازانجی گشتی¦Qazancê giştî
محاسب¦Accountant¦Boekhouder¦Buchhalter¦Muhasebeci¦حسابدار¦Akauntan¦ژمێریار¦Hesabdar
مختلط¦Mixed¦Gemengd¦Gemischt¦Karışık¦ترکیبی¦Campuran¦تێکەڵ¦Têkel
مدفوع¦Paid¦Betaald¦Bezahlt¦Ödendi¦پرداخت‌شده¦Dibayar¦دراوە¦Hatiye dayîn
مدير (صاحب الحساب)¦Manager (account owner)¦Manager (accounthouder)¦Manager (Kontoinhaber)¦Yönetici (hesap sahibi)¦مدیر (صاحب حساب)¦Pengurus (pemilik akaun)¦بەڕێوەبەر (خاوەن هەژمار)¦Rêveber (xwediyê hesabê)
مدير¦Manager¦Manager¦Manager¦Yönetici¦مدیر¦Pengurus¦بەڕێوەبەر¦Rêveber
مراكز التكلفة¦Cost centers¦Kostenplaatsen¦Kostenstellen¦Maliyet merkezleri¦مراکز هزینه¦Pusat kos¦ناوەندەکانی تێچوون¦Navendên lêçûnê
مرتجع¦Return¦Retour¦Retoure¦İade¦مرجوعی¦Pulangan¦گەڕاوە¦Vegerî
مرحباً¦Welcome¦Welkom¦Willkommen¦Hoş geldiniz¦خوش آمدید¦Selamat datang¦بەخێربێیت¦Bi xêr hatî
مركز التكلفة¦Cost center¦Kostenplaats¦Kostenstelle¦Maliyet merkezi¦مرکز هزینه¦Pusat kos¦ناوەندی تێچوون¦Navenda lêçûnê
مستخدم جديد¦New user¦Nieuwe gebruiker¦Neuer Benutzer¦Yeni kullanıcı¦کاربر جدید¦Pengguna baharu¦بەکارهێنەری نوێ¦Bikarhênerê nû
مستخدم¦User¦Gebruiker¦Benutzer¦Kullanıcı¦کاربر¦Pengguna¦بەکارهێنەر¦Bikarhêner
مستودع / فرع جديد¦New warehouse / branch¦Nieuw magazijn / filiaal¦Neues Lager / Filiale¦Yeni depo / şube¦انبار / شعبه جدید¦Gudang / cawangan baharu¦کۆگا / لقی نوێ¦Embar / şaxa nû
مستودع / فرع¦Warehouse / branch¦Magazijn / filiaal¦Lager / Filiale¦Depo / şube¦انبار / شعبه¦Gudang / cawangan¦کۆگا / لق¦Embar / şax
مستودعات / ضريبة / صلاحية / ورديات¦Warehouses / tax / expiry / shifts¦Magazijnen / btw / houdbaarheid / diensten¦Lager / Steuer / Ablauf / Schichten¦Depolar / vergi / son kullanma / vardiyalar¦انبارها / مالیات / انقضا / شیفت‌ها¦Gudang / cukai / tamat tempoh / syif¦کۆگا / باج / بەسەرچوون / شیفت¦Embar / bac / qediyan / vardiya
مصروف جديد¦New expense¦Nieuwe kosten¦Neue Ausgabe¦Yeni gider¦هزینه جدید¦Perbelanjaan baharu¦خەرجی نوێ¦Lêçûna nû
مفتوحة¦Open¦Open¦Offen¦Açık¦باز¦Dibuka¦کراوە¦Vekirî
مكافأة¦Bonus¦Bonus¦Bonus¦Prim¦پاداش¦Bonus¦پاداشت¦Xelat
ملء الشاشة¦Fullscreen¦Volledig scherm¦Vollbild¦Tam ekran¦تمام‌صفحه¦Skrin penuh¦شاشەی تەواو¦Dîmendera tijî
ملصق الرف: الطول مم¦Shelf label: length mm¦Schaplabel: lengte mm¦Regaletikett: Länge mm¦Raf etiketi: uzunluk mm¦برچسب قفسه: طول میلی‌متر¦Label rak: panjang mm¦ستیکەری ڕەف: درێژی مم¦Etîketa refikê: dirêjahî mm
ملصق الرف: العرض مم¦Shelf label: width mm¦Schaplabel: breedte mm¦Regaletikett: Breite mm¦Raf etiketi: genişlik mm¦برچسب قفسه: عرض میلی‌متر¦Label rak: lebar mm¦ستیکەری ڕەف: پانی مم¦Etîketa refikê: firehî mm
ملصق صغير (باركود + سعر + اسم)¦Small label (barcode + price + name)¦Klein label (barcode + prijs + naam)¦Kleines Etikett (Barcode + Preis + Name)¦Küçük etiket (barkod + fiyat + ad)¦برچسب کوچک (بارکد + قیمت + نام)¦Label kecil (kod bar + harga + nama)¦ستیکەری بچووک (بارکۆد + نرخ + ناو)¦Etîketa biçûk (barkod + biha + nav)
ملصق طولي¦Strip label¦Strooklabel¦Streifenetikett¦Şerit etiket¦برچسب بلند¦Label jalur¦ستیکەری درێژ¦Etîketa dirêj
ملصقات الرف¦Shelf labels¦Schaplabels¦Regaletiketten¦Raf etiketleri¦برچسب‌های قفسه¦Label rak¦ستیکەرەکانی ڕەف¦Etîketên refikê
ملف غير صالح¦Invalid file¦Ongeldig bestand¦Ungültige Datei¦Geçersiz dosya¦فایل نامعتبر¦Fail tidak sah¦فایل دروست نییە¦Pelgeh nederbasdar e
منتهية الصلاحية¦Expired¦Verlopen¦Abgelaufen¦Süresi dolmuş¦منقضی شده¦Tamat tempoh¦بەسەرچووە¦Qediyaye
منتهية¦Expired¦Verlopen¦Abgelaufen¦Süresi dolmuş¦منقضی¦Tamat¦بەسەرچووە¦Qediyaye
مواد وصلت حدّ التنبيه¦Items at warning level¦Artikelen op waarschuwingsniveau¦Artikel am Warnlevel¦Uyarı seviyesindeki ürünler¦کالاهای رسیده به حد هشدار¦Item mencapai paras amaran¦کاڵا گەیشتووە بە سنووری ئاگاداری¦Tişt gihîştine sînorê hişyariyê
نسخ احتياطي¦Backup¦Back-up¦Backup¦Yedekleme¦پشتیبان‌گیری¦Sandaran¦کۆپی پاشەکەوت¦Yedek
نسخة احتياطية¦Backup¦Back-up¦Backup¦Yedek¦پشتیبان¦Sandaran¦کۆپی پاشەکەوت¦Yedek
نص أسفل الإيصال¦Receipt footer text¦Voettekst op bon¦Fußtext auf dem Beleg¦Fiş alt metni¦متن پایین رسید¦Teks bawah resit¦دەقی ژێرەوەی وەسڵ¦Nivîsa jêr a fîşê
نقد الافتتاح¦Opening cash¦Beginsaldo kas¦Anfangsbestand¦Açılış nakdi¦نقد ابتدای کار¦Tunai pembukaan¦دراوی سەرەتا¦Pereyê destpêkê
نقداً¦Cash¦Contant¦Bar¦Nakit¦نقد¦Tunai¦نەقد¦Pere
نقدي / بدون زبون¦Cash / no customer¦Contant / geen klant¦Bar / kein Kunde¦Nakit / müşterisiz¦نقدی / بدون مشتری¦Tunai / tiada pelanggan¦نەقد / بێ کڕیار¦Pere / bê kiriyar
نقدي¦Cash¦Contant¦Bar¦Nakit¦نقدی¦Tunai¦نەقد¦Pere
نوع الملصق / الطابعة¦Label type / printer¦Labeltype / printer¦Etikettentyp / Drucker¦Etiket türü / yazıcı¦نوع برچسب / چاپگر¦Jenis label / pencetak¦جۆری ستیکەر / چاپکەر¦Cureyê etîketê / çapker
هذا الباركود مستخدم لمادة أخرى¦This barcode is used by another item¦Deze barcode wordt door een ander artikel gebruikt¦Dieser Barcode wird von einem anderen Artikel verwendet¦Bu barkod başka bir üründe kullanılıyor¦این بارکد برای کالای دیگری استفاده شده¦Kod bar ini digunakan oleh item lain¦ئەم بارکۆدە بۆ کاڵایەکی تر بەکارهاتووە¦Ev barkod ji bo tiştekî din hatiye bikaranîn
هذا الجهاز لا يدعم الاتصال المباشر بالميزان. استخدم ملصقات الميزان (باركود) أو أدخل الوزن يدوياً.¦This device does not support a direct scale connection. Use scale labels (barcode) or enter the weight manually.¦Dit apparaat ondersteunt geen directe weegschaalverbinding. Gebruik weegschaallabels (barcode) of voer het gewicht handmatig in.¦Dieses Gerät unterstützt keine direkte Waagenverbindung. Waagenetiketten (Barcode) verwenden oder Gewicht manuell eingeben.¦Bu cihaz doğrudan terazi bağlantısını desteklemiyor. Terazi etiketlerini (barkod) kullanın veya ağırlığı elle girin.¦این دستگاه اتصال مستقیم به ترازو را پشتیبانی نمی‌کند. از برچسب ترازو (بارکد) استفاده کنید یا وزن را دستی وارد کنید.¦Peranti ini tidak menyokong sambungan terus ke penimbang. Gunakan label penimbang (kod bar) atau masukkan berat secara manual.¦ئەم ئامێرە پەیوەندی ڕاستەوخۆ بە تەرازووەوە پشتگیری ناکات. ستیکەری تەرازوو (بارکۆد) بەکاربهێنە یان کێشەکە بە دەست بنووسە.¦Ev amûr girêdana rasterast bi terazîyê re piştgirî nake. Etîketên terazîyê (barkod) bikar bîne an giranîyê bi destî binivîse.
هذه المادة مستخدمة في فواتير سابقة. حذفها لن يغيّر الفواتير. متابعة؟¦This item is used in past invoices. Deleting it will not change them. Continue?¦Dit artikel staat op eerdere facturen. Verwijderen wijzigt die niet. Doorgaan?¦Dieser Artikel ist in früheren Rechnungen enthalten. Löschen ändert diese nicht. Fortfahren?¦Bu ürün geçmiş faturalarda kullanılmış. Silmek faturaları değiştirmez. Devam edilsin mi?¦این کالا در فاکتورهای قبلی استفاده شده. حذف آن فاکتورها را تغییر نمی‌دهد. ادامه؟¦Item ini digunakan dalam invois lepas. Memadam tidak mengubahnya. Teruskan?¦ئەم کاڵایە لە فاتورەکانی پێشوو بەکارهاتووە. سڕینەوەی فاتورەکان ناگۆڕێت. بەردەوام بیت؟¦Ev tişt di fatûreyên berê de hatiye bikaranîn. Jêbirin wan naguherîne. Berdewam?
واتساب تذكير¦WhatsApp reminder¦WhatsApp-herinnering¦WhatsApp-Erinnerung¦WhatsApp hatırlatma¦یادآوری واتساپ¦Peringatan WhatsApp¦بیرخستنەوەی واتساپ¦Bîrxistina WhatsApp
واتساب¦WhatsApp¦WhatsApp¦WhatsApp¦WhatsApp¦واتساپ¦WhatsApp¦واتساپ¦WhatsApp
وزن بالغرام¦Weight in grams¦Gewicht in gram¦Gewicht in Gramm¦Gram cinsinden ağırlık¦وزن به گرم¦Berat dalam gram¦کێش بە گرام¦Giranî bi gram
وضع المتصفح: البيانات محفوظة في المتصفح.¦Browser mode: data is saved in the browser.¦Browsermodus: gegevens worden in de browser opgeslagen.¦Browsermodus: Daten werden im Browser gespeichert.¦Tarayıcı modu: veriler tarayıcıda saklanır.¦حالت مرورگر: داده‌ها در مرورگر ذخیره می‌شوند.¦Mod pelayar: data disimpan dalam pelayar.¦دۆخی وێبگەڕ: زانیاری لە وێبگەڕدا پاشەکەوت دەکرێت.¦Moda gerokê: dane di gerokê de têne tomarkirin.
البيانات محفوظة تلقائياً في مجلد¦Data is saved automatically in the folder¦Gegevens worden automatisch opgeslagen in de map¦Daten werden automatisch im Ordner gespeichert¦Veriler otomatik olarak şu klasörde saklanır¦داده‌ها به‌طور خودکار در پوشه ذخیره می‌شوند¦Data disimpan secara automatik dalam folder¦زانیاری خۆکارانە لە بوخچەی پاشەکەوت دەکرێت¦Dane bi xweber di peldankê de têne tomarkirin
بجانب البرنامج.¦next to the program.¦naast het programma.¦neben dem Programm.¦programın yanında.¦کنار برنامه.¦bersebelah program.¦لە تەنیشت بەرنامەکە.¦li kêleka bernameyê.
طباعة تلقائية¦Auto print¦Automatisch afdrukken¦Automatisch drucken¦Otomatik yazdır¦چاپ خودکار¦Cetak automatik¦چاپی خۆکار¦Çapkirina bixweber
طباعة ملصقات الرف¦Print shelf labels¦Schaplabels afdrukken¦Regaletiketten drucken¦Raf etiketlerini yazdır¦چاپ برچسب قفسه¦Cetak label rak¦چاپکردنی ستیکەری ڕەف¦Etîketên refikê çap bike
طباعة¦Print¦Afdrukken¦Drucken¦Yazdır¦چاپ¦Cetak¦چاپکردن¦Çap bike
فتح الدرج¦Open drawer¦Lade openen¦Schublade öffnen¦Çekmeceyi aç¦باز کردن کشو¦Buka laci¦کردنەوەی دڕاوەر¦Kêşê veke
فتح الوردية¦Open shift¦Dienst openen¦Schicht öffnen¦Vardiyayı aç¦باز کردن شیفت¦Buka syif¦کردنەوەی شیفت¦Vardiyayê veke
فتح وردية جديدة¦Open a new shift¦Nieuwe dienst openen¦Neue Schicht öffnen¦Yeni vardiya aç¦باز کردن شیفت جدید¦Buka syif baharu¦کردنەوەی شیفتی نوێ¦Vardiyaya nû veke
فتح¦Open¦Openen¦Öffnen¦Aç¦باز کردن¦Buka¦کردنەوە¦Veke
فواتير الشراء المحفوظة¦Saved purchase invoices¦Opgeslagen inkoopfacturen¦Gespeicherte Einkaufsrechnungen¦Kayıtlı alış faturaları¦فاکتورهای خرید ذخیره‌شده¦Invois belian tersimpan¦فاتورەکانی کڕینی پاشەکەوتکراو¦Fatûreyên kirînê yên tomarkirî
فواتير الشراء¦Purchase invoices¦Inkoopfacturen¦Einkaufsrechnungen¦Alış faturaları¦فاکتورهای خرید¦Invois belian¦فاتورەکانی کڕین¦Fatûreyên kirînê
فواتير المبيعات¦Sales invoices¦Verkoopfacturen¦Verkaufsrechnungen¦Satış faturaları¦فاکتورهای فروش¦Invois jualan¦فاتورەکانی فرۆشتن¦Fatûreyên firotinê
فاتورة شراء¦Purchase invoice¦Inkoopfactuur¦Einkaufsrechnung¦Alış faturası¦فاکتور خرید¦Invois belian¦فاتورەی کڕین¦Fatûreya kirînê
فاتورة مبيعات رقم¦Sales invoice no.¦Verkoopfactuur nr.¦Verkaufsrechnung Nr.¦Satış faturası no.¦فاکتور فروش شماره¦Invois jualan no.¦فاتورەی فرۆشتن ژمارە¦Fatûreya firotinê hejmar
فاتورة جديدة / مسح¦New invoice / clear¦Nieuwe factuur / wissen¦Neue Rechnung / leeren¦Yeni fatura / temizle¦فاکتور جدید / پاک کردن¦Invois baharu / kosongkan¦فاتورەی نوێ / پاککردنەوە¦Fatûreya nû / paqij bike
فاتورة¦Invoice¦Factuur¦Rechnung¦Fatura¦فاکتور¦Invois¦فاتورە¦Fatûre
عدد الفواتير¦Number of invoices¦Aantal facturen¦Anzahl Rechnungen¦Fatura sayısı¦تعداد فاکتورها¦Bilangan invois¦ژمارەی فاتورەکان¦Hejmara fatûreyan
عدّ النقد¦Count cash¦Contant tellen¦Bargeld zählen¦Nakit say¦شمارش نقد¦Kira tunai¦ژماردنی دراو¦Pere bijmêre
عرض فواتير الشراء المحفوظة¦View saved purchase invoices¦Opgeslagen inkoopfacturen bekijken¦Gespeicherte Einkaufsrechnungen anzeigen¦Kayıtlı alış faturalarını göster¦نمایش فاکتورهای خرید ذخیره‌شده¦Papar invois belian tersimpan¦پیشاندانی فاتورەکانی کڕینی پاشەکەوتکراو¦Fatûreyên kirînê yên tomarkirî nîşan bide
عرض كمية¦Quantity offer¦Hoeveelheidsactie¦Mengenangebot¦Miktar kampanyası¦پیشنهاد تعدادی¦Tawaran kuantiti¦ئۆفەری بڕ¦Ofera hejmarê
عروض الكمية¦Quantity offers¦Hoeveelheidsacties¦Mengenangebote¦Miktar kampanyaları¦پیشنهادهای تعدادی¦Tawaran kuantiti¦ئۆفەرەکانی بڕ¦Oferên hejmarê
عرض¦Offer¦Actie¦Angebot¦Kampanya¦پیشنهاد¦Tawaran¦ئۆفەر¦Ofer
عربي¦Arabic¦Arabisch¦Arabisch¦Arapça¦عربی¦Arab¦عەرەبی¦Erebî
غير مسدّد بالكامل¦Not fully paid¦Niet volledig betaald¦Nicht vollständig bezahlt¦Tam ödenmedi¦کامل پرداخت نشده¦Belum dibayar sepenuhnya¦بە تەواوی نەدراوە¦Bi temamî nehatiye dayîn
كغ¦kg¦kg¦kg¦kg¦کیلوگرم¦kg¦کگ¦kg
للكيلو¦per kg¦per kg¦pro kg¦kg başına¦هر کیلو¦setiap kg¦بۆ هەر کیلۆیەک¦ji bo her kg
للكل¦for all¦voor alles¦für alle¦tümü için¦برای همه¦untuk semua¦بۆ هەموو¦ji bo hemûyan
مثال:¦Example:¦Voorbeeld:¦Beispiel:¦Örnek:¦مثال:¦Contoh:¦نموونە:¦Mînak:
مثال¦Example¦Voorbeeld¦Beispiel¦Örnek¦مثال¦Contoh¦نموونە¦Mînak
مبلغ¦Amount¦Bedrag¦Betrag¦Tutar¦مبلغ¦Jumlah¦بڕ¦Mîqdar
مادة¦Item¦Artikel¦Artikel¦Ürün¦کالا¦Item¦کاڵا¦Tişt
مواد¦Items¦Artikelen¦Artikel¦Ürünler¦کالاها¦Item¦کاڵاکان¦Tişt
مورد¦Supplier¦Leverancier¦Lieferant¦Tedarikçi¦تأمین‌کننده¦Pembekal¦دابینکەر¦Dabînkar
موظف جديد¦New employee¦Nieuwe medewerker¦Neuer Mitarbeiter¦Yeni çalışan¦کارمند جدید¦Pekerja baharu¦کارمەندی نوێ¦Karmendê nû
موظف¦Employee¦Medewerker¦Mitarbeiter¦Çalışan¦کارمند¦Pekerja¦کارمەند¦Karmend
زبون¦Customer¦Klant¦Kunde¦Müşteri¦مشتری¦Pelanggan¦کڕیار¦Kiriyar
من¦From¦Van¦Von¦Kimden¦از¦Daripada¦لە¦Ji
إلى¦To¦Naar¦Nach¦Kime¦به¦Kepada¦بۆ¦Ji bo
خدمكم¦Served by¦U werd geholpen door¦Ihr Berater¦Size hizmet eden¦خدمت‌گزار شما¦Dilayan oleh¦خزمەتکارتان¦Xizmetkarê we
خروج¦Log out¦Uitloggen¦Abmelden¦Çıkış¦خروج¦Log keluar¦دەرچوون¦Derkeve
نعم،¦Yes,¦Ja,¦Ja,¦Evet,¦بله،¦Ya,¦بەڵێ،¦Erê,
تحقق من البيانات¦Check the data¦Controleer de gegevens¦Daten prüfen¦Verileri kontrol edin¦داده‌ها را بررسی کنید¦Semak data¦زانیارییەکان بپشکنە¦Danean kontrol bike
إلغاء التسجيل¦Cancel registration¦Registratie annuleren¦Registrierung abbrechen¦Kaydı iptal et¦لغو ثبت‌نام¦Batal pendaftaran¦هەڵوەشاندنەوەی تۆمارکردن¦Tomarkirinê betal bike
طلب تسجيل¦Registration request¦Registratieverzoek¦Registrierungsanfrage¦Kayıt talebi¦درخواست ثبت‌نام¦Permohonan pendaftaran¦داواکاری تۆمارکردن¦Daxwaza tomarkirinê
لا يمكن استخدام البرنامج قبل موافقة الإدارة وتحديد الخطة.¦The program cannot be used before admin approval and plan selection.¦Het programma kan pas worden gebruikt na goedkeuring en planselectie door de beheerder.¦Das Programm kann erst nach Genehmigung und Planwahl durch die Verwaltung genutzt werden.¦Program, yönetici onayı ve plan seçimi yapılmadan kullanılamaz.¦پیش از تأیید مدیریت و انتخاب طرح نمی‌توان از برنامه استفاده کرد.¦Program tidak boleh digunakan sebelum kelulusan pentadbir dan pemilihan pelan.¦بەرنامەکە ناتوانرێت بەکاربهێنرێت پێش ڕەزامەندی بەڕێوەبەرایەتی و دیاریکردنی پلان.¦Bername beriya erêkirina rêveberiyê û hilbijartina planê nayê bikaranîn.
كود التفعيل الذي أرسلته الإدارة¦Activation code sent by the admin¦Activeringscode van de beheerder¦Aktivierungscode der Verwaltung¦Yönetici tarafından gönderilen etkinleştirme kodu¦کد فعال‌سازی ارسال‌شده از مدیریت¦Kod pengaktifan daripada pentadbir¦کۆدی چالاککردن کە بەڕێوەبەرایەتی ناردوویەتی¦Koda çalakkirinê ya ji rêveberiyê hatî şandin
تم:¦Done:¦Klaar:¦Fertig:¦Tamam:¦انجام شد:¦Selesai:¦تەواو:¦Qediya:
بحث بالاسم أو الباركود¦Search by name or barcode¦Zoeken op naam of barcode¦Suche nach Name oder Barcode¦Ad veya barkodla ara¦جستجو با نام یا بارکد¦Cari mengikut nama atau kod bar¦گەڕان بە ناو یان بارکۆد¦Bi nav an barkod bigere
شراء¦Purchase¦Inkoop¦Einkauf¦Alış¦خرید¦Belian¦کڕین¦Kirîn
امسح كرت المستخدم أو قرّب مفتاح NFC¦Scan user card or tap NFC key¦Gebruikerskaart scannen of NFC-sleutel aanhouden¦Benutzerkarte scannen oder NFC-Schlüssel halten¦Kullanıcı kartını okutun veya NFC anahtarını yaklaştırın¦کارت کاربر را اسکن کنید یا کلید NFC را نزدیک کنید
البريد / اسم الدخول + كلمة السر¦Email / username + password¦E-mail / gebruikersnaam + wachtwoord¦E-Mail / Benutzername + Passwort¦E-posta / kullanıcı adı + şifre¦ایمیل / نام کاربری + گذرواژه
بيانات الدخول غير صحيحة¦Incorrect login details¦Onjuiste inloggegevens¦Falsche Anmeldedaten¦Giriş bilgileri hatalı¦اطلاعات ورود نادرست است
محاولات كثيرة، انتظر 30 ثانية¦Too many attempts, wait 30 seconds¦Te veel pogingen, wacht 30 seconden¦Zu viele Versuche, 30 Sekunden warten¦Çok fazla deneme, 30 saniye bekleyin¦تلاش زیاد، ۳۰ ثانیه صبر کنید
رقمي السري وكرتي¦My PIN and card¦Mijn pincode en kaart¦Meine PIN und Karte¦PIN ve kartım¦رمز و کارت من
رقم سري (أرقام فقط، 4–8)¦PIN (digits only, 4–8)¦Pincode (alleen cijfers, 4–8)¦PIN (nur Ziffern, 4–8)¦PIN (yalnızca rakam, 4–8)¦رمز (فقط عدد، ۴–۸)
كرت المستخدم (باركود — يُطبع ويُمسح بالسكانر)¦User card (barcode — print and scan)¦Gebruikerskaart (barcode — afdrukken en scannen)¦Benutzerkarte (Barcode — drucken und scannen)¦Kullanıcı kartı (barkod — yazdır ve okut)¦کارت کاربر (بارکد — چاپ و اسکن)
مفتاح NFC (اضغط الحقل ثم قرّب المفتاح من القارئ)¦NFC key (click the field, then tap the key on the reader)¦NFC-sleutel (klik op het veld en houd de sleutel bij de lezer)¦NFC-Schlüssel (Feld anklicken, dann Schlüssel an den Leser halten)¦NFC anahtarı (alana tıklayın, anahtarı okuyucuya yaklaştırın)¦کلید NFC (روی فیلد کلیک کنید و کلید را به خواننده نزدیک کنید)
لغة الواجهة¦Interface language¦Interfacetaal¦Oberflächensprache¦Arayüz dili¦زبان رابط
توليد¦Generate¦Genereren¦Erzeugen¦Oluştur¦تولید
طباعة الكرت¦Print card¦Kaart afdrukken¦Karte drucken¦Kartı yazdır¦چاپ کارت
اللغة¦Language¦Taal¦Sprache¦Dil¦زبان
شاشة الزبون¦Customer display¦Klantscherm¦Kundendisplay¦Müşteri ekranı¦صفحه مشتری
الربط مع موقع زعفران¦Link with the Saffraan website¦Koppeling met de Saffraan-website¦Verbindung zur Saffraan-Website¦Saffraan web sitesi bağlantısı¦اتصال با سایت زعفران
مزامنة الآن¦Sync now¦Nu synchroniseren¦Jetzt synchronisieren¦Şimdi eşitle¦همگام‌سازی اکنون
تسجيل الدخول للموقع¦Sign in to the website¦Inloggen op de website¦Bei der Website anmelden¦Web sitesine giriş¦ورود به سایت
رفع كل المواد المحلية للموقع¦Upload all local items to the website¦Alle lokale artikelen uploaden naar de website¦Alle lokalen Artikel zur Website hochladen¦Tüm yerel ürünleri siteye yükle¦بارگذاری همه کالاهای محلی در سایت
تفعيل المزامنة التلقائية (كل 30 ثانية)¦Enable automatic sync (every 30 seconds)¦Automatische synchronisatie inschakelen (elke 30 seconden)¦Automatische Synchronisierung aktivieren (alle 30 Sekunden)¦Otomatik eşitlemeyi aç (30 saniyede bir)¦فعال‌سازی همگام‌سازی خودکار (هر ۳۰ ثانیه)
بحث عن صورة في الإنترنت¦Search the internet for a picture¦Afbeelding zoeken op internet¦Bild im Internet suchen¦İnternette görsel ara¦جستجوی تصویر در اینترنت
البحث عن صورة في الإنترنت¦Search the internet for a picture¦Afbeelding zoeken op internet¦Bild im Internet suchen¦İnternette görsel ara¦جستجوی تصویر در اینترنت
بحث¦Search¦Zoeken¦Suchen¦Ara¦جستجو
لا نتائج — جرّب كلمة أخرى (إنجليزية مثلاً)¦No results — try another word (e.g. English)¦Geen resultaten — probeer een ander woord (bijv. Engels)¦Keine Ergebnisse — anderes Wort versuchen (z. B. Englisch)¦Sonuç yok — başka bir kelime deneyin (örn. İngilizce)¦نتیجه‌ای نیست — کلمه دیگری امتحان کنید (مثلاً انگلیسی)
تعذّر الاتصال بالإنترنت¦Could not connect to the internet¦Geen verbinding met internet¦Keine Internetverbindung¦İnternet bağlantısı kurulamadı¦اتصال اینترنت ممکن نشد
جاري البحث¦Searching¦Bezig met zoeken¦Suche läuft¦Aranıyor¦در حال جستجو
أسماء المادة بلغات أخرى (تظهر للمستخدم بلغته، وللزبون بالهولندية)¦Item names in other languages (shown to the user in their language, to the customer in Dutch)¦Artikelnamen in andere talen (gebruiker ziet eigen taal, klant Nederlands)¦Artikelnamen in anderen Sprachen (Benutzer sieht seine Sprache, Kunde Niederländisch)¦Diğer dillerde ürün adları (kullanıcıya kendi dilinde, müşteriye Hollandaca)¦نام کالا به زبان‌های دیگر (به کاربر با زبان خودش، به مشتری هلندی)
خيارات الموقع (زعفران)¦Website options (Saffraan)¦Website-opties (Saffraan)¦Website-Optionen (Saffraan)¦Web sitesi seçenekleri (Saffraan)¦گزینه‌های سایت (زعفران)
مخفية عن الموقع¦Hidden from website¦Verborgen op website¦Auf Website ausgeblendet¦Sitede gizli¦پنهان از سایت
منتج مختار¦Featured product¦Uitgelicht product¦Hervorgehobenes Produkt¦Öne çıkan ürün¦کالای منتخب
متوفر¦In stock¦Op voorraad¦Auf Lager¦Stokta¦موجود
قريباً¦Coming soon¦Binnenkort¦Demnächst¦Yakında¦به‌زودی
ملصقات¦Labels¦Labels¦Etiketten¦Etiketler¦برچسب‌ها
أسماء بلغات أخرى¦Names in other languages¦Namen in andere talen¦Namen in anderen Sprachen¦Diğer dillerde adlar¦نام‌ها به زبان‌های دیگر
🔐 رقمي السري وكرتي¦🔐 My PIN and card¦🔐 Mijn pincode en kaart¦🔐 Meine PIN und Karte¦🔐 PIN ve kartım¦🔐 رمز و کارت من
شاشة الزبون تعمل¦Customer display on¦Klantscherm aan¦Kundendisplay an¦Müşteri ekranı açık¦صفحه مشتری روشن
شاشة الزبون متوقفة¦Customer display off¦Klantscherm uit¦Kundendisplay aus¦Müşteri ekranı kapalı¦صفحه مشتری خاموش
📊 تقارير المبيعات¦📊 Sales reports¦📊 Verkooprapporten¦📊 Verkaufsberichte¦📊 Satış raporları¦📊 گزارش فروش
تالف¦Damaged¦Beschadigd¦Beschädigt¦Hasarlı¦خراب
الحالة¦Status¦Status¦Status¦Durum¦وضعیت
يُسترد¦Refund¦Terug¦Erstattung¦İade tutarı¦بازپرداخت
الإجمالي المسترد:¦Total refund:¦Totaal terug:¦Gesamterstattung:¦Toplam iade:¦کل بازپرداخت:
حسب المستخدم¦By user¦Per gebruiker¦Nach Benutzer¦Kullanıcıya göre¦بر اساس کاربر
حسب طريقة الدفع¦By payment method¦Per betaalmethode¦Nach Zahlungsart¦Ödeme yöntemine göre¦بر اساس روش پرداخت
الأصناف المباعة¦Items sold¦Verkochte artikelen¦Verkaufte Artikel¦Satılan ürünler¦کالاهای فروخته‌شده
المبيعات الشهرية¦Monthly sales¦Maandverkoop¦Monatsumsatz¦Aylık satışlar¦فروش ماهانه
المبيعات اليومية¦Daily sales¦Dagverkoop¦Tagesumsatz¦Günlük satışlar¦فروش روزانه
المرتجعات¦Returns¦Retouren¦Retouren¦İadeler¦مرجوعی‌ها
الصافي¦Net¦Netto¦Netto¦Net¦خالص
كل المستخدمين¦All users¦Alle gebruikers¦Alle Benutzer¦Tüm kullanıcılar¦همه کاربران
إعادة إرسال الكل¦Resend all¦Alles opnieuw sturen¦Alle erneut senden¦Hepsini yeniden gönder¦ارسال دوباره همه
رفع الفواتير والمبيعات للموقع (تقارير حسب المستخدم/اليوم/الشهر)¦Upload invoices and sales to the website (reports per user/day/month)¦Facturen en verkopen naar de website uploaden (rapporten per gebruiker/dag/maand)¦Rechnungen und Verkäufe zur Website hochladen (Berichte pro Benutzer/Tag/Monat)¦Faturaları ve satışları web sitesine yükle (kullanıcı/gün/ay raporları)¦بارگذاری فاکتورها و فروش در سایت (گزارش بر اساس کاربر/روز/ماه)
العنوان (ابدأ بكتابة الشارع وسيُقترح الباقي)¦Address (start typing the street, the rest is suggested)¦Adres (begin met de straat, de rest wordt voorgesteld)¦Adresse (Straße eingeben, der Rest wird vorgeschlagen)¦Adres (sokağı yazmaya başlayın, gerisi önerilir)¦آدرس (نام خیابان را بنویسید، بقیه پیشنهاد می‌شود)
العنوان (الشارع ورقم البناء)¦Address (street and number)¦Adres (straat en huisnummer)¦Adresse (Straße und Hausnummer)¦Adres (sokak ve numara)¦آدرس (خیابان و پلاک)
الرمز البريدي¦Postcode¦Postcode¦Postleitzahl¦Posta kodu¦کد پستی¦Poskod
✉ إرسال الطلب بالبريد للإدارة¦✉ Send the request to the admin by email¦✉ Aanvraag per e-mail naar de beheerder sturen¦✉ Anfrage per E-Mail an die Verwaltung senden¦✉ Talebi yönetime e-postayla gönder¦✉ ارسال درخواست با ایمیل به مدیریت
سيفتح برنامج البريد على جهازك والطلب جاهز، اضغط إرسال. وإن لم يفتح، انسخ الطلب وأرسله إلى:¦Your mail app will open with the request ready, press send. If it does not open, copy the request and send it to:¦Uw e-mailprogramma opent met de aanvraag klaar, druk op verzenden. Opent het niet, kopieer de aanvraag en stuur hem naar:¦Ihr Mailprogramm öffnet sich mit der fertigen Anfrage, auf Senden drücken. Falls nicht, Anfrage kopieren und senden an:¦E-posta uygulaması hazır talepla açılır, gönder'e basın. Açılmazsa talebi kopyalayıp şuraya gönderin:¦برنامه ایمیل با درخواست آماده باز می‌شود، ارسال را بزنید. اگر باز نشد، درخواست را کپی کنید و بفرستید به:
مرتجع بفاتورة¦Return by receipt¦Retour met bon¦Retoure mit Beleg¦Fişle iade¦مرجوعی با رسید
🧾↩ مرتجع بفاتورة¦🧾↩ Return by receipt¦🧾↩ Retour met bon¦🧾↩ Retoure mit Beleg¦🧾↩ Fişle iade¦🧾↩ مرجوعی با رسید
↩ سطر مرتجع¦↩ Return line¦↩ Retourregel¦↩ Retourenzeile¦↩ İade satırı¦↩ سطر مرجوعی
تأكيد المرتجع¦Confirm return¦Retour bevestigen¦Retoure bestätigen¦İadeyi onayla¦تأیید مرجوعی
↩ مرتجع أصناف من هذه الفاتورة¦↩ Return items from this receipt¦↩ Artikelen retourneren van deze bon¦↩ Artikel dieses Belegs retournieren¦↩ Bu fişten ürün iade et¦↩ مرجوعی کالا از این رسید
إرجاع الكل¦Return all¦Alles retourneren¦Alles retournieren¦Hepsini iade et¦برگرداندن همه
مُرجَع سابقاً¦Returned before¦Eerder geretourneerd¦Bereits retourniert¦Daha önce iade edilen¦قبلاً مرجوع شده
كمية المرتجع¦Return quantity¦Retouraantal¦Retourenmenge¦İade miktarı¦تعداد مرجوعی
المباع¦Sold¦Verkocht¦Verkauft¦Satılan¦فروخته‌شده
سعر الوحدة¦Unit price¦Stukprijs¦Einzelpreis¦Birim fiyat¦قیمت واحد
المبلغ المستحق للزبون¦Amount due to the customer¦Te betalen aan de klant¦Dem Kunden zustehender Betrag¦Müşteriye ödenecek tutar¦مبلغ قابل پرداخت به مشتری
استرداد للزبون¦Refund to customer¦Terugbetaling aan klant¦Rückerstattung an Kunden¦Müşteriye iade¦بازپرداخت به مشتری
المبلغ المسترد للزبون:¦Refunded to customer:¦Terugbetaald aan klant:¦An Kunden erstattet:¦Müşteriye iade edilen:¦بازپرداخت‌شده به مشتری:
إلى البطاقة¦To card¦Naar pinpas¦Auf Karte¦Karta¦به کارت
الفاتورة غير موجودة¦Receipt not found¦Bon niet gevonden¦Beleg nicht gefunden¦Fiş bulunamadı¦رسید یافت نشد
اكتب كمية المرتجع¦Enter the return quantity¦Voer het retouraantal in¦Retourenmenge eingeben¦İade miktarını girin¦تعداد مرجوعی را بنویسید
مرتجعات سابقة:¦Previous returns:¦Eerdere retouren:¦Frühere Retouren:¦Önceki iadeler:¦مرجوعی‌های قبلی:`;
  PACK.split('\n').forEach(line=>{ const p=line.split('¦'); if(p.length<2) return; const k=p[0].trim(); if(!k) return;
    PACK_COLS.forEach((c,i)=>{ const v=(p[i+1]||'').trim(); if(v) I18N.maps[c].set(k,v); }); });
})();
function addLang(c,n,rtl,map){ if(!LANGS.some(l=>l.c===c)) LANGS.push({c,n,rtl:rtl?1:0}); I18N.maps[c]=new Map(Object.entries(map||{})); delete I18N.re[c]; }
const langName=c=>(LANGS.find(l=>l.c===c)||{n:c}).n;
const langRtl=c=>!!(LANGS.find(l=>l.c===c)||{}).rtl;
const curL=()=>((typeof db!=='undefined')&&db.settings&&db.settings.lang)||'ar';
const AR=/[؀-ۿ]/;
function i18nRe(l){ const m=I18N.maps[l]; const ks=[...m.keys()].sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
  return I18N.re[l]=new RegExp('(?<![\\u0600-\\u06FF])(?:'+ks.join('|')+')(?![\\u0600-\\u06FF])','g'); }
function trS(str,l){ l=l||curL(); if(l==='ar'||typeof str!=='string'||!AR.test(str)) return str; const m=I18N.maps[l]; if(!m) return str;
  const re=I18N.re[l]||i18nRe(l), en=I18N.maps.en; return str.replace(re,k=>m.get(k)||en.get(k)||k); }
/* ملاحظة: تُترجم نصوص الواجهة فقط؛ بيانات المستخدم (أسماء المواد...) لا تُمس لأنها لا تطابق المفاتيح */
const _o=new WeakMap(),_ou=new WeakMap();
function inSkip(n){ for(let e=n.nodeType===1?n:n.parentNode;e;e=e.parentNode){ if(e.id==='printarea'||(e.classList&&e.classList.contains('noi18n'))||e.tagName==='SCRIPT'||e.tagName==='STYLE') return true; } return false; }
function trNode(n){
  if(n.nodeType===3){ if(inSkip(n)) return; const l=curL(), cur=n.data, base=(_ou.get(n)===cur)?_o.get(n):cur;
    if(l==='ar'){ if(_ou.get(n)===cur){ n.data=base; _ou.delete(n); } return; }
    const o=trS(base,l); if(o!==base){ _o.set(n,base); _ou.set(n,o); if(n.data!==o) n.data=o; } else _ou.delete(n); return; }
  if(n.nodeType===1){ if(inSkip(n)) return; ['placeholder','title'].forEach(a=>{ if(!n.hasAttribute(a)) return; const st=n._ai=n._ai||{}, cur=n.getAttribute(a), s=st[a], base=(s&&s.out===cur)?s.orig:cur, l=curL();
      const o=l==='ar'?base:trS(base,l); if(o!==cur) n.setAttribute(a,o); st[a]={orig:base,out:o}; }); }
}
function trTree(root){ if(!root) return; trNode(root); if(root.nodeType!==1&&root.nodeType!==11) return; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT); let n; while(n=w.nextNode()) trNode(n); }
let _obs=null;
function applyLang(){
  const l=curL(), rtl=langRtl(l); document.documentElement.lang=l; document.documentElement.dir=rtl?'rtl':'ltr';
  if(!_obs&&window.MutationObserver){ _obs=new MutationObserver(rs=>{ for(const r of rs){ if(r.type==='childList') r.addedNodes.forEach(trTree); else if(r.type==='characterData') trNode(r.target); else trNode(r.target); } });
    _obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','title']}); }
  trTree(document.body);
}
const _al=window.alert.bind(window), _cf=window.confirm.bind(window);
window.alert=m=>_al(trS(String(m))); window.confirm=m=>_cf(trS(String(m)));
function setLangQuiet(l){ db.settings.lang=l; applyLang(); }
function setLang(l){ db.settings.lang=l; db.settings.langSet=true; save(); applyLang(); if(session){ renderTop(); renderView(); } else boot(); }
function langPick(){ modal('اللغة / Language',`<div class="ltiles">${LANGS.map(l=>`<button class="ltile noi18n ${curL()===l.c?'on':''}" onclick="closeModal();setLang('${l.c}')"><b>${l.n}</b></button>`).join('')}</div>`,[{t:'إغلاق'}]); }
function langGate(){ gate(`<h2 class="center noi18n">🌐 Language / اللغة</h2><div class="ltiles noi18n">${LANGS.map(l=>`<button class="ltile" onclick="setLang('${l.c}')"><b>${l.n}</b></button>`).join('')}</div>`); }
const _bootOrig=boot;
boot=function(){ if((typeof db!=='undefined')&&db.settings&&!db.settings.langSet&&!db.account&&!window._langAsked){ window._langAsked=1; applyLang(); return langGate(); } applyLang(); return _bootOrig(); };
/* نصوص الإيصال */
Object.assign(RL,{
 de:{dir:'ltr',time:'Zeit',no:'Beleg',cust:'Kunde',tax:'USt-IdNr.',item:'Artikel',tot:'Gesamt inkl. MwSt.',sub:'Zwischensumme',disc:'Rabatt',vat:'MwSt.',rate:'MwSt.%',net:'Netto',vatv:'MwSt.',cash:'Bar',card:'Karte',mixed:'Gemischt',credit:'Auf Rechnung',round:'Rundung',change:'Rückgeld',debt:'Offen',by:'Sie wurden bedient von',thanks:'Vielen Dank für Ihren Besuch',ret:'Retoure'},
 tr:{dir:'ltr',time:'Saat',no:'Fiş No',cust:'Müşteri',tax:'Vergi No',item:'Ürün',tot:'Toplam (KDV dahil)',sub:'Ara toplam',disc:'İndirim',vat:'KDV',rate:'KDV%',net:'Matrah',vatv:'KDV',cash:'Nakit',card:'Kart',mixed:'Karışık',credit:'Veresiye',round:'Yuvarlama',change:'Para üstü',debt:'Kalan borç',by:'Size hizmet eden',thanks:'Bizi tercih ettiğiniz için teşekkürler',ret:'İade'},
 fa:{dir:'rtl',time:'زمان',no:'رسید',cust:'مشتری',tax:'شماره مالیاتی',item:'کالا',tot:'جمع (با مالیات)',sub:'جمع جزء',disc:'تخفیف',vat:'مالیات',rate:'مالیات %',net:'خالص',vatv:'مالیات',cash:'نقد',card:'کارت',mixed:'ترکیبی',credit:'نسیه',round:'گرد کردن',change:'باقی‌مانده',debt:'بدهی',by:'خدمت‌گزار',thanks:'از خرید شما سپاسگزاریم',ret:'مرجوعی'},
 ms:{dir:'ltr',time:'Masa',no:'Resit',cust:'Pelanggan',tax:'No. cukai',item:'Item',tot:'Jumlah (termasuk cukai)',sub:'Jumlah kecil',disc:'Diskaun',vat:'Cukai',rate:'Cukai %',net:'Bersih',vatv:'Cukai',cash:'Tunai',card:'Kad',mixed:'Campuran',credit:'Kredit',round:'Pembundaran',change:'Baki',debt:'Tertunggak',by:'Dilayan oleh',thanks:'Terima kasih atas lawatan anda',ret:'Pulangan'},
 ckb:{dir:'rtl',time:'کات',no:'وەسڵ',cust:'کڕیار',tax:'ژمارەی باج',item:'کاڵا',tot:'کۆ (بە باجەوە)',sub:'کۆی بچووک',disc:'داشکاندن',vat:'باج',rate:'باج %',net:'پوختە',vatv:'باج',cash:'نەقد',card:'کارت',mixed:'تێکەڵ',credit:'قەرز',round:'خڕکردنەوە',change:'ماوە بۆ کڕیار',debt:'ماوەی قەرز',by:'خزمەتکارتان',thanks:'سوپاس بۆ سەردانەکەتان',ret:'گەڕاوە'},
 ku:{dir:'ltr',time:'Dem',no:'Fîş',cust:'Kiriyar',tax:'Hejmara bacê',item:'Tişt',tot:'Tevahî (bi bac)',sub:'Binerê',disc:'Daxistin',vat:'Bac',rate:'Bac %',net:'Net',vatv:'Bac',cash:'Pere',card:'Kart',mixed:'Têkel',credit:'Deyn',round:'Girêdan',change:'Mayî ji bo kiriyar',debt:'Deynê mayî',by:'Xizmetkarê we',thanks:'Spas ji bo serdana we',ret:'Vegerî'}});
