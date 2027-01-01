// Local UI translations. Stop names, user input and official incident reports stay verbatim.
const translateUI = (() => {
  const picker = $("locale");
  const locales = ["en","zh-Hans","ms","ta"];
  let index = 0;
  try { index = Math.max(0,locales.indexOf(localStorage.getItem("cango.locale"))); } catch {}
  const dictionary = new Map();
  const add = rows => rows.trim().split("\n").forEach(line=>{
    const row=line.trim().split("|");
    dictionary.set(row[0].toLowerCase(),row);
  });
  add(`Home|首页|Utama|முகப்பு
Nearby|附近|Sekitar|அருகில்
Favourites|收藏|Pilihan|விருப்பம்
Map|地图|Peta|வரைபடம்
Profile|个人|Profil|கணக்கு
Good morning|早上好|Selamat pagi|காலை வணக்கம்
Good afternoon|下午好|Selamat petang|மதிய வணக்கம்
Good evening|晚上好|Selamat malam|மாலை வணக்கம்
Late night|深夜了|Lewat malam|நள்ளிரவு
Most buses are asleep|大部分巴士已停驶|Kebanyakan bas sudah tamat perkhidmatan|பெரும்பாலான பேருந்து சேவைகள் முடிந்தன
Happy New Year|新年快乐|Selamat Tahun Baharu|புத்தாண்டு வாழ்த்துகள்
Peak hour, give yourself a few extra min|高峰时段，请预留几分钟|Waktu puncak, luangkan sedikit masa tambahan|நெரிசல் நேரம், சில நிமிடங்கள் முன்னதாகக் கிளம்புங்கள்
Let's get you moving|准备出发吧|Jom bergerak|புறப்படலாம்
Where are we off to?|今天去哪儿？|Nak ke mana?|எங்கே செல்லலாம்?
Heading home?|准备回家吗？|Nak balik?|வீட்டிற்கா?
Where to?|去哪儿？|Ke mana?|எங்கே?
You're offline. Showing the last timings saved on this phone.|已离线，显示手机上次保存的时间。|Anda di luar talian. Waktu terakhir yang disimpan dipaparkan.|இணையம் இல்லை. சேமிக்கப்பட்ட நேரங்கள் காட்டப்படுகின்றன.
Checking MRT status…|正在查询地铁状态…|Menyemak status MRT…|MRT நிலை சரிபார்க்கப்படுகிறது…
✓ MRT and LRT running normally|✓ 地铁和轻轨服务正常|✓ MRT dan LRT beroperasi seperti biasa|✓ MRT, LRT சேவைகள் சீராக உள்ளன
Stop name, road or code|巴士站名、路名或编号|Nama hentian, jalan atau kod|நிறுத்தம், சாலை அல்லது எண்
Find a stop by name, road or code|按站名、路名或编号查找|Cari ikut hentian, jalan atau kod|நிறுத்தம், சாலை அல்லது எண் மூலம் தேடவும்
Clear search|清除搜索|Padam carian|தேடலை அழி
Search for your alert stop|搜索要设置提醒的车站|Cari hentian untuk peringatan|நினைவூட்டலுக்கான நிறுத்தத்தைத் தேடவும்
My commute|我的通勤|Perjalanan saya|என் பயணம்
Live arrivals|实时到站|Ketibaan langsung|நேரடி வருகைகள்
Find your next bus|查找下一班巴士|Cari bas seterusnya|அடுத்த பேருந்தைத் தேடுங்கள்
See nearby arrivals, or search for a stop without sharing your location.|查看附近巴士到站时间，也可不分享位置直接搜索车站。|Lihat waktu ketibaan berdekatan atau cari hentian tanpa berkongsi lokasi.|அருகிலுள்ள வருகைகளைப் பாருங்கள் அல்லது இருப்பிடத்தைப் பகிராமல் நிறுத்தத்தைத் தேடுங்கள்.
Use my location|使用我的位置|Guna lokasi saya|என் இருப்பிடத்தைப் பயன்படுத்து
Try|试试|Cuba|முயலவும்
Search by stop name or code|按站名或编号搜索|Cari nama atau kod hentian|பெயர் அல்லது எண் மூலம் தேடவும்
Near you|你附近的车站|Berhampiran anda|உங்களுக்கு அருகில்
Let's find your stop|查找附近车站|Cari hentian anda|உங்கள் நிறுத்தத்தைக் கண்டறியலாம்
We only use your location to show stops around you.|我们只用你的位置显示附近车站。|Lokasi anda hanya digunakan untuk memaparkan hentian berdekatan.|அருகிலுள்ள நிறுத்தங்களைக் காட்ட மட்டுமே உங்கள் இருப்பிடத்தைப் பயன்படுத்துகிறோம்.
Saved journeys|已存行程|Perjalanan disimpan|சேமித்த பயணங்கள்
Plan a route, then tap Save journey for a shortcut on Home.|规划路线后，点“保存行程”即可在首页快速查看。|Rancang laluan dan tekan Simpan perjalanan untuk pintasan di laman utama.|வழியைத் திட்டமிட்டு பயணத்தைச் சேமித்தால் முகப்பில் காணலாம்.
Saved stops|已存车站|Hentian disimpan|சேமித்த நிறுத்தங்கள்
No saved stops yet|尚未收藏车站|Belum ada hentian disimpan|சேமித்த நிறுத்தங்கள் இல்லை
Tap ☆ on any stop and it'll live on your Home screen.|点车站旁的 ☆ 即可加入首页。|Tekan ☆ pada hentian untuk menambahnya ke laman utama.|முகப்பில் சேர்க்க நிறுத்தத்தின் ☆ குறியைத் தட்டவும்.
Saved places|已存地点|Tempat disimpan|சேமித்த இடங்கள்
Plan a trip and tap ☆ next to the destination to save it here.|规划行程，点目的地旁的 ☆ 即可保存。|Tekan ☆ di sebelah destinasi untuk menyimpannya di sini.|இலக்கின் அருகே உள்ள ☆ குறியைத் தட்டிச் சேமிக்கவும்.
Your trips|你的行程|Perjalanan anda|உங்கள் பயணங்கள்
Buses move live · tap one for details|实时巴士位置 · 点按查看详情|Bas bergerak secara langsung · tekan untuk butiran|நகரும் பேருந்தைத் தட்டினால் விவரம் தெரியும்
Your live map|实时地图|Peta langsung|நேரடி வரைபடம்
See stops around you and buses gliding towards them.|查看附近车站和即将到站的巴士。|Lihat hentian berdekatan dan bas yang menghampiri.|அருகிலுள்ள நிறுத்தங்களையும் வரும் பேருந்துகளையும் காணுங்கள்.
Show around me|查看附近|Lihat sekitar saya|அருகில் காட்டு
Profile & settings|个人与设置|Profil dan tetapan|சுயவிவரமும் அமைப்புகளும்
Accent colour|主题颜色|Warna tema|கருப்பொருள் நிறம்
Teal|蓝绿|Hijau kebiruan|நீலப்பச்சை
Orchid|兰紫|Orkid|ஊதா
Marina|海蓝|Biru laut|கடல் நீலம்
Sunset|夕阳|Senja|அந்தி
Comfort|显示与触感|Keselesaan|வசதி
Larger text|放大文字|Teks lebih besar|பெரிய எழுத்து
Bigger timings and buttons|放大时间和按钮|Waktu dan butang lebih besar|பெரிய நேரக் காட்சியும் பொத்தான்களும்
Vibrate on tap|点按振动|Getar apabila ditekan|தட்டும்போது அதிர்வு
A tiny buzz when you press buttons (Android phones)|点按按钮时轻微振动（安卓手机）|Getaran ringan apabila butang ditekan (Android)|பொத்தானைத் தட்டும்போது சிறு அதிர்வு (Android)
Trips|出行|Perjalanan|பயணங்கள்
Accessible travel|无障碍出行|Perjalanan mudah akses|தடையற்ற பயணம்
Mark wheelchair-accessible buses ♿ and prefer routes with less walking|标示轮椅可乘巴士 ♿，优先少步行路线|Tandakan bas mesra kerusi roda ♿ dan utamakan laluan kurang berjalan|சக்கர நாற்காலிக்கு ஏற்ற பேருந்துகள் ♿ மற்றும் நடை குறைந்த வழிகள்
Fewer transfers|减少换乘|Kurang pertukaran|குறைந்த மாற்றங்கள்
Prefer direct buses over faster routes with changes|优先选择直达巴士|Utamakan bas terus walaupun lebih lama|நேரடிப் பேருந்துகளுக்கு முன்னுரிமை
Get the app|安装应用|Dapatkan aplikasi|செயலியைப் பெறுக
Add CanGo SG to your home screen. It opens instantly, like a real app.|将 CanGo SG 添加到主屏幕，点按即可打开。|Tambah CanGo SG pada skrin utama untuk akses pantas.|உடனே திறக்க CanGo SG ஐ முகப்புத் திரையில் சேர்க்கவும்.
Install CanGo SG|安装 CanGo SG|Pasang CanGo SG|CanGo SG நிறுவவும்
Traffic updates|实时路况|Info trafik|போக்குவரத்து நிலவரம்
Checking traffic…|正在查询路况…|Menyemak trafik…|போக்குவரத்து நிலவரம் பெறப்படுகிறது…
Traffic updates unavailable|暂时无法获取路况|Info trafik tidak tersedia|போக்குவரத்துத் தகவல் கிடைக்கவில்லை
No incidents reported|暂无事故报告|Tiada insiden dilaporkan|சம்பவங்கள் எதுவும் பதிவாகவில்லை
Heavy Traffic|交通拥堵|Trafik sesak|போக்குவரத்து நெரிசல்
Accident|交通事故|Kemalangan|விபத்து
Roadwork|道路施工|Kerja jalan|சாலைப் பணி
Vehicle breakdown|车辆故障|Kenderaan rosak|வாகனப் பழுது
Obstacle|路面障碍|Halangan|தடை
Road Closure|道路封闭|Jalan ditutup|சாலை மூடல்
Road Block|路障|Sekatan jalan|சாலைத் தடை
Misc.|其他|Lain-lain|மற்றவை
Search roads or areas|搜索道路或地区|Cari jalan atau kawasan|சாலை அல்லது பகுதியைத் தேடவும்
No matching reports|没有相关报告|Tiada laporan sepadan|பொருத்தமான அறிக்கைகள் இல்லை
View on map ↗|在地图查看 ↗|Lihat pada peta ↗|வரைபடத்தில் காண்க ↗
Refresh|刷新|Muat semula|புதுப்பி
From|起点|Dari|இருந்து
To|终点|Ke|சேருமிடம்
Here|这里|Sini|இங்கே
Current location|当前位置|Lokasi semasa|தற்போதைய இடம்
Use my current location|使用我的当前位置|Guna lokasi semasa saya|என் இருப்பிடத்தைப் பயன்படுத்து
Start from where you are now|从当前位置出发|Bertolak dari sini|இங்கிருந்து புறப்படவும்
Place, MRT or postal code|地点、地铁站或邮编|Tempat, MRT atau poskod|இடம், MRT அல்லது அஞ்சல் எண்
Now|现在|Kini|இப்போது
Leave at|出发时间|Bertolak|புறப்படும் நேரம்
Arrive by|到达时间|Tiba pada|சேரும் நேரம்
All|全部|Semua|அனைத்தும்
Train|地铁|MRT|MRT
Route options|路线选项|Pilihan laluan|வழி விருப்பங்கள்
Includes wait|含等候时间|Termasuk menunggu|காத்திருப்பு உட்பட
Connection uncertain. Check another route.|可能赶不上，请查看其他路线。|Sambungan tidak pasti. Semak laluan lain.|இணைப்பு உறுதியில்லை. வேறு வழியைப் பார்க்கவும்.
View route|查看路线|Lihat laluan|வழியைக் காண்க
New route available|有新路线|Laluan baharu tersedia|புதிய வழி உள்ளது
Show more routes|查看更多路线|Lihat lebih banyak laluan|மேலும் வழிகளைக் காட்டு
Show steps|查看路线|Lihat langkah|படிகளைக் காட்டு
Hide steps|收起路线|Sembunyikan langkah|படிகளை மறை
Fewest transfers|最少换乘|Pertukaran paling sedikit|மிகக் குறைந்த மாற்றங்கள்
Least walking|步行最少|Paling kurang berjalan|குறைந்த நடை
Direct|直达|Terus|நேரடி
Sort by|排序|Susun mengikut|வரிசை
Earliest arrival|最早到达|Tiba paling awal|முதலில் சேரும்
Latest departure|最晚出发|Bertolak paling lewat|கடைசியாகப் புறப்படும்
Less walking|少步行|Kurang berjalan|குறைந்த நடை
Walk|步行|Jalan|நடை
Ride|乘车|Naik|பயணம்
Wait|等候|Tunggu|காத்திருப்பு
Some routes could not be checked. Try again shortly.|部分路线暂时无法查询，请稍后再试。|Sesetengah laluan tidak dapat disemak. Cuba sebentar lagi.|சில வழிகளைச் சரிபார்க்க முடியவில்லை. பிறகு முயலவும்.
Bus + MRT|巴士 + 地铁|Bas + MRT|பஸ் + MRT
Bus only|仅巴士|Bas sahaja|பஸ் மட்டும்
MRT only|仅地铁|MRT sahaja|MRT மட்டும்
Bus|巴士|Bas|பஸ்
Mixed|混合|Gabungan|கலப்பு
Save destination as|保存目的地为|Simpan destinasi sebagai|இலக்கைச் சேமிக்க
Work|公司|Kerja|வேலை
Save journey|保存行程|Simpan perjalanan|பயணத்தைச் சேமி
Journey saved|已保存行程|Perjalanan disimpan|பயணம் சேமிக்கப்பட்டது
Time to spare at each stop|每站预留时间|Masa tambahan di setiap hentian|ஒவ்வொரு நிறுத்தத்திலும் கூடுதல் நேரம்
Compare connections after walking. Trip totals use the original timetable.|计入步行时间后比较换乘。总时长按原定时刻表计算。|Bandingkan sambungan selepas berjalan. Jumlah masa mengikut jadual asal.|நடந்த பின் இணைப்புகளை ஒப்பிடவும். மொத்த நேரம் அசல் அட்டவணைப்படி.
Find routes|查找路线|Cari laluan|வழிகளைத் தேடு
Pick a starting point, or allow location.|请选择起点或允许定位。|Pilih tempat mula atau benarkan lokasi.|தொடக்க இடத்தைத் தேர்வு செய்யவும் அல்லது இருப்பிட அனுமதி வழங்கவும்.
Pick a destination from the suggestions.|请从建议中选择目的地。|Pilih destinasi daripada cadangan.|பரிந்துரைகளிலிருந்து இலக்கைத் தேர்ந்தெடுக்கவும்.
No MRT-only route found for this time and walking distance. Try a different time or choose All.|此时间和步行距离内没有纯地铁路线。请换个时间或选择全部。|Tiada laluan MRT sahaja untuk waktu dan jarak berjalan ini. Cuba masa lain atau pilih Semua.|இந்த நேரத்திற்கும் நடை தூரத்திற்கும் MRT வழி இல்லை. வேறு நேரம் அல்லது அனைத்தும் தேர்வு செய்யவும்.
No routes at this time. Buses and MRT may have stopped for the night. Try "Leave at" a later time, or a nearby landmark.|此时没有路线。巴士或地铁可能已停驶，请更改出发时间或地点。|Tiada laluan sekarang. Cuba waktu lain atau lokasi berdekatan.|இப்போது வழிகள் இல்லை. வேறு நேரம் அல்லது அருகிலுள்ள இடத்தை முயலவும்.
‹ Swipe a route sideways to switch options ›|‹ 左右滑动切换路线 ›|‹ Leret untuk tukar laluan ›|‹ வழியை மாற்றப் பக்கவாட்டில் நகர்த்தவும் ›
No transfers|无需换乘|Tanpa pertukaran|மாற்றம் இல்லை
Crowd forecast|拥挤程度预测|Ramalan kesesakan|கூட்ட நெரிசல் கணிப்பு
Not crowded|不拥挤|Tidak sesak|கூட்டமில்லை
Crowded|拥挤|Sesak|கூட்டம்
to your destination|前往目的地|ke destinasi anda|இலக்கை நோக்கி
I'm taking this route|选择这条路线|Pilih laluan ini|இந்த வழியைத் தேர்வு செய்
Start ride mode|开始乘车模式|Mulakan mod perjalanan|பயண முறையைத் தொடங்கு
End ride|结束乘车|Tamat perjalanan|பயணத்தை முடி
Next step ›|下一步 ›|Seterusnya ›|அடுத்து ›
least walking|步行最少|Kurang berjalan|குறைந்த நடை
direct|直达|Terus|நேரடி
uses disrupted line|途经受影响线路|Laluan terganggu|பாதிக்கப்பட்ட சேவை
Departure alerts|出发提醒|Peringatan bertolak|புறப்படும் நினைவூட்டல்
Get a reminder based on your walk to the stop|根据步行到车站的时间提醒你|Ikut masa berjalan ke hentian|நிறுத்தத்திற்குச் செல்லும் நடை நேரப்படி நினைவூட்டல்
When should I leave?|我该何时出发？|Bila perlu bertolak?|எப்போது கிளம்புவது?
Pick a bus and tell us your walk time. Get a heads-up about five minutes before you need to leave, then another alert when it’s time.|选择巴士和步行时间。出发前约五分钟和出发时各提醒一次。|Pilih bas dan masa berjalan. Dapatkan peringatan kira-kira lima minit sebelum bertolak dan apabila tiba masanya.|பேருந்தையும் நடை நேரத்தையும் தேர்வு செய்யுங்கள். புறப்பட ஐந்து நிமிடங்களுக்கு முன்னும் புறப்படும் நேரத்திலும் நினைவூட்டல் கிடைக்கும்.
EXAMPLE · BUS 156|示例 · 巴士 156|CONTOH · BAS 156|உதாரணம் · பஸ் 156
Leave in 5 minutes|5 分钟后出发|Bertolak dalam 5 minit|5 நிமிடங்களில் புறப்படவும்
4 min walk · 1 min to spare|步行 4 分钟 · 预留 1 分钟|Jalan 4 minit · 1 minit tambahan|4 நிமிட நடை · 1 நிமிடம் கூடுதல்
Choose a bus stop|选择巴士站|Pilih hentian bas|நிறுத்தத்தைத் தேர்வு செய்
Try sound & vibration|测试声音和振动|Cuba bunyi dan getaran|ஒலி மற்றும் அதிர்வைச் சோதிக்கவும்
This sample plays on this page. Sound and vibration depend on your device settings.|示例在此页面播放。声音和振动取决于设备设置。|Contoh dimainkan di sini. Bunyi dan getaran bergantung pada tetapan peranti.|ஒலியும் அதிர்வும் சாதன அமைப்புகளைப் பொறுத்தது.
Sample alert · Leave in 5 minutes for bus 156.|示例提醒 · 5 分钟后出发搭乘 156 号巴士。|Contoh · Bertolak dalam 5 minit untuk bas 156.|மாதிரி · பஸ் 156க்கு 5 நிமிடங்களில் கிளம்பவும்.
Keep Focus mode visible. Alerts pause if you switch apps or lock your screen.|请保持专注模式在屏幕上。切换应用或锁屏后提醒将暂停。|Kekalkan mod fokus di skrin. Peringatan dijeda jika anda beralih aplikasi atau mengunci skrin.|கவன முறையைத் திரையில் வைத்திருங்கள். செயலியை மாற்றினால் அல்லது திரையைப் பூட்டினால் நினைவூட்டல் நிற்கும்.
Not now|暂时不用|Bukan sekarang|இப்போது வேண்டாம்
Focus mode|专注模式|Mod fokus|கவன முறை
Done|完成|Selesai|முடிந்தது
Walk to stop|步行到车站|Jalan ke hentian|நிறுத்தம் வரை நடை
Extra time|预留时间|Masa tambahan|கூடுதல் நேரம்
Off|关闭|Tutup|இல்லை
Open only|仅前台|Ketika dibuka|திரையில் மட்டும்
Get a heads-up five minutes before leaving, major timing changes and a departure reminder.|出发前五分钟、时间明显变化和出发时提醒。|Peringatan lima minit sebelum bertolak, perubahan besar dan waktu bertolak.|ஐந்து நிமிடங்களுக்கு முன், நேர மாற்றம் மற்றும் புறப்படும் நேரத்தில் நினைவூட்டல்.
Keep Focus mode visible for up to one hour. Alerts pause if you switch apps or lock your screen.|保持专注模式可见，最长一小时。换应用或锁屏后提醒暂停。|Kekalkan mod fokus di skrin sehingga sejam. Peringatan dijeda jika aplikasi ditukar atau skrin dikunci.|ஒரு மணி நேரம் வரை கவன முறையைத் திறந்து வைக்கவும். திரையைப் பூட்டினால் அல்லது செயலியை மாற்றினால் நினைவூட்டல் நிற்கும்.
Start on-screen alert|开启屏幕提醒|Mula peringatan skrin|திரை நினைவூட்டலைத் தொடங்கு
Update on-screen alert|更新屏幕提醒|Kemas kini peringatan|நினைவூட்டலைப் புதுப்பி
Turn off alerts|关闭提醒|Matikan peringatan|நினைவூட்டலை நிறுத்து
On-screen alerts on. Keep Focus mode open and visible.|已开启屏幕提醒。请让专注模式保持可见。|Peringatan aktif. Kekalkan mod fokus di skrin.|நினைவூட்டல் தொடங்கியது. கவன முறையைத் திறந்து வைக்கவும்.
Departure alerts are off.|出发提醒已关闭。|Peringatan dimatikan.|நினைவூட்டல் நிறுத்தப்பட்டது.
Arrival times are estimates. Check before leaving.|到站时间仅供参考，请在出发前确认。|Waktu ketibaan ialah anggaran. Semak sebelum bertolak.|வருகை நேரம் மதிப்பீடு மட்டுமே. புறப்படும் முன் சரிபார்க்கவும்.
Set alert|设置提醒|Tetapkan peringatan|நினைவூட்டு
Save|保存|Simpan|சேமி
Saved|已保存|Disimpan|சேமித்தது
Remind me|提醒我|Ingatkan saya|நினைவூட்டு
My walk to this stop|步行到此站|Masa berjalan ke sini|இந்த நிறுத்தம் வரை நடை
Used for departure estimates on Home. Saved on this device.|用于首页出发时间估算。仅保存在本机。|Untuk anggaran waktu bertolak. Disimpan pada peranti ini.|புறப்படும் நேரக் கணிப்புக்காக இந்தச் சாதனத்தில் சேமிக்கப்படும்.
Set departure alert|设置出发提醒|Tetapkan peringatan bertolak|புறப்பட நினைவூட்டு
Start Focus mode|开启专注模式|Mula mod fokus|கவன முறையைத் தொடங்கு
Cancel|取消|Batal|ரத்து
Pull to refresh|下拉刷新|Tarik untuk muat semula|புதுப்பிக்க இழுக்கவும்
Leave in|距离出发|Bertolak dalam|புறப்பட இன்னும்
Leave now|现在出发|Bertolak kini|இப்போதே கிளம்பவும்
Get ready|准备好|Bersedia|தயாராகவும்
Set walk time|设置步行时间|Tetapkan masa berjalan|நடை நேரம் அமைக்கவும்
Choose how long it takes to reach this stop.|请选择前往此站的步行时间。|Pilih masa berjalan ke hentian ini.|நிறுத்தத்திற்கான நடை நேரத்தைத் தேர்வு செய்யவும்.
Countdown paused|倒计时暂停|Kiraan dijeda|எண்ணிக்கை நிறுத்தப்பட்டது
Checking arrivals…|正在查询到站时间…|Menyemak ketibaan…|வருகை சரிபார்க்கப்படுகிறது…
No live bus|暂无实时巴士|Tiada bas langsung|நேரடித் தகவல் இல்லை
No live prediction for this service right now.|此线路暂无实时预测。|Tiada anggaran langsung bagi bas ini.|இச்சேவைக்கு நேரடிக் கணிப்பு இல்லை.
Offline|已离线|Luar talian|இணையம் இல்லை
Tight|时间紧|Suntuk|நேரம் குறைவு
Too close|时间不足|Terlalu dekat|நேரம் போதாது
Tight connection|换乘时间紧|Masa pertukaran singkat|மாற்ற நேரம் குறைவு
unstable|不稳定|Tidak stabil|நிலையற்றது`);
  add(`Where to? 🧭|去哪儿？ 🧭|Ke mana? 🧭|எங்கே? 🧭
Done ×|完成 ×|Selesai ×|முடிந்தது ×
Select…|请选择…|Pilih…|தேர்வு…
At stop|已到站|Di hentian|நிறுத்தத்தில்
CANGO SG / DEPARTURE ALERTS|CANGO SG / 出发提醒|CANGO SG / PERINGATAN|CANGO SG / நினைவூட்டல்
Live bus|实时巴士|Bas langsung|நேரடிப் பேருந்து
Timetable|时刻表|Jadual|அட்டவணை
Refresh bus times|刷新巴士时间|Muat semula waktu bas|நேரத்தைப் புதுப்பி
Close alerts|关闭提醒窗口|Tutup peringatan|மூடு
Dismiss|忽略|Tutup|மூடு
No recent data|暂无最新数据|Tiada data terkini|சமீபத்திய தகவல் இல்லை
No live arrival fits your walk and extra time yet.|暂无符合步行和预留时间的实时班次。|Belum ada bas sesuai dengan masa berjalan dan masa tambahan anda.|நடை நேரத்திற்கும் கூடுதல் நேரத்திற்கும் ஏற்ற வருகை இன்னும் இல்லை.
When it's 2 min away|还有 2 分钟时|2 minit sebelum tiba|2 நிமிடம் முன்
3 min away|还有 3 分钟时|3 minit sebelum tiba|3 நிமிடம் முன்
5 min away|还有 5 分钟时|5 minit sebelum tiba|5 நிமிடம் முன்
Keep CanGo SG open on screen. We'll keep the screen on, then buzz and beep. Alerts can pause when your phone locks.|请让 CanGo SG 保持在屏幕上。提醒时会振动并响铃，锁屏可能暂停提醒。|Biarkan CanGo SG pada skrin untuk getaran dan bunyi. Peringatan boleh dijeda jika skrin dikunci.|CanGo SG திரையில் இருந்தால் ஒலியும் அதிர்வும் வரும். திரையைப் பூட்டினால் நினைவூட்டல் நிற்கலாம்.
OK, going|好，出发|Baik, jom|சரி, கிளம்புகிறேன்
Checking background delivery…|正在检查后台通知…|Menyemak pemberitahuan…|அறிவிப்புகள் சரிபார்க்கப்படுகின்றன…
Notifications are blocked. Allow them in your browser and device settings to receive background alerts.|通知已被阻止。请在浏览器和设备设置中允许通知以接收后台提醒。|Benarkan pemberitahuan dalam pelayar dan tetapan peranti untuk peringatan latar.|பின்னணி அறிவிப்புகளுக்கு உலாவியிலும் சாதனத்திலும் அனுமதி வழங்கவும்.`);
  add(`Suggest regular trips|推荐常用行程|Cadangkan perjalanan biasa|வழக்கமான பயணப் பரிந்துரைகள்
Remember routes you take on this device for 30 days. After two similar days, check for traffic around your usual time while Home is open. Turn off to erase learned routes.|在此设备保存最近30天所选路线。两天有相似出行后，打开首页时会在常用时段查询路况。关闭此选项可删除学习记录。|Simpan laluan pada peranti ini selama 30 hari. Selepas dua hari serupa, trafik disemak pada waktu biasa di halaman utama. Matikan untuk memadam rekod ini.|30 நாட்களுக்கு இந்தச் சாதனத்தில் வழிகளைச் சேமிக்கும். இரண்டு ஒத்த நாட்களுக்குப் பிறகு வழக்கமான நேரத்தில் முகப்பைத் திறந்தால் நிலவரம் தெரியும். அணைத்தால் கற்ற வழிகள் அழியும்.
Previous report|上一条路况|Laporan sebelumnya|முந்தைய தகவல்
Next report|下一条路况|Laporan seterusnya|அடுத்த தகவல்
Diversion|改道|Lencongan|மாற்றுப்பாதை
Miscellaneous|其他|Lain-lain|மற்றவை
Unattended Vehicle|无人看管的车辆|Kenderaan ditinggalkan|கைவிடப்பட்ட வாகனம்
Fire|火灾|Kebakaran|தீ
Weather|天气|Cuaca|வானிலை
Plant Failure|设备故障|Kerosakan peralatan|கருவிக் கோளாறு
Reverse Flow|逆向通行|Aliran songsang|எதிர்த் திசை போக்குவரத்து`);
  add(`Festive skyline|节日天际线|Hiasan perayaan|விழாக்கால அலங்காரம்
Automatic|自动|Automatik|தானியங்கி
Christmas|圣诞节|Krismas|கிறிஸ்துமஸ்
New Year|元旦|Tahun Baharu|புத்தாண்டு
Chinese New Year|农历新年|Tahun Baharu Cina|சீனப் புத்தாண்டு
Hari Raya Puasa|开斋节|Hari Raya Puasa|நோன்புப் பெருநாள்
National Day|国庆日|Hari Kebangsaan|தேசிய நாள்
Deepavali|屠妖节|Deepavali|தீபாவளி`);
  add(`Too late|来不及|Terlepas|தாமதம்
Edit|编辑|Sunting|திருத்து
First and last buses|首末班车|Bas pertama dan terakhir|முதல், கடைசி பேருந்துகள்
Finished for today|今日已收车|Tamat untuk hari ini|இன்று முடிந்தது
Not running|不运行|Tidak beroperasi|இயங்காது
Weekday|平日|Hari bekerja|வார நாள்
Saturday|星期六|Sabtu|சனி
Sunday, holiday|星期日、假日|Ahad, cuti umum|ஞாயிறு, விடுமுறை
First|首班|Pertama|முதல்
Last|末班|Terakhir|கடைசி
From LTA's timetable. Be there a few minutes early.|根据陆交局时刻表，请提早几分钟到站。|Mengikut jadual LTA. Tiba beberapa minit lebih awal.|LTA கால அட்டவணைப்படி. சில நிமிடங்கள் முன்னதாக வாருங்கள்.
Undo|撤销|Buat asal|செயல்தவிர்
Or buzz me when the bus is|或在巴士还有以下时间时提醒我|Atau ingatkan saya apabila bas tinggal|அல்லது பேருந்து இவ்வளவு தொலைவில் நினைவூட்டு
2 min away|还有 2 分钟时|2 minit sebelum tiba|2 நிமிடம் முன்
What do these mean?|这些符号是什么意思？|Apakah maksudnya?|இவற்றின் பொருள் என்ன?
Report a wrong timing|报告时间有误|Lapor masa yang salah|தவறான நேரத்தைத் தெரிவிக்க
Plan a trip here|前往此处|Rancang perjalanan ke sini|இங்கே செல்லத் திட்டமிடுக
◉ Focus mode|◉ 专注模式|◉ Mod fokus|◉ கவன முறை
Ends here|终点站|Tamat di sini|இங்கே முடிகிறது
Go now|现在出发|Gerak kini|இப்போது செல்க
then|之后|kemudian|பின்
Seats|有座位|Duduk|இருக்கை
Standing|仅站位|Berdiri|நிற்க
Full|已满|Penuh|நிறைவு
Single|单层|1 tingkat|ஒற்றை
Double|双层|2 tingkat|இரட்டை
Bendy|铰接|Gandeng|இணைப்பு
You're here|您在此站|Anda di sini|இங்கே உள்ளீர்கள்
✓ Trains normal|✓ 地铁正常|✓ MRT normal|✓ ரயில்கள் இயல்பு
⚠ MRT disruption|⚠ 地铁受阻|⚠ Gangguan MRT|⚠ MRT தடை
Checking MRT…|正在查询地铁…|Menyemak MRT…|MRT சரிபார்க்கிறது…
MRT status unavailable|地铁状态不可用|Status MRT tiada|MRT நிலை தெரியவில்லை
📍 Near me|📍 我附近|📍 Dekat saya|📍 என் அருகில்
Tap a bus to see it on the map. Hold it to set an alert or pin it.|点按巴士可在地图上查看；长按可设置提醒或置顶。|Ketik bas untuk lihat di peta. Tekan lama untuk peringatan atau pin.|வரைபடத்தில் பார்க்கத் தட்டவும். நினைவூட்டல் அல்லது பின் செய்ய அழுத்திப் பிடிக்கவும்.
📌 Pin to the top|📌 置顶|📌 Pin di atas|📌 மேலே பின் செய்க
Unpin from the top|取消置顶|Nyahpin|பின்னை நீக்கு
Crossed out: leaves before you can walk there|划线：步行赶不上的班次|Dipotong: bertolak sebelum anda sempat tiba|கோடிட்டவை: நீங்கள் நடந்து சேரும் முன் புறப்படும்
Stop, bus number or place|车站、巴士号码或地点|Hentian, nombor bas atau tempat|நிறுத்தம், பேருந்து எண், இடம்
Bus stop, bus number or place|巴士站、巴士号码或地点|Hentian bas, nombor bas atau tempat|நிறுத்தம், பேருந்து எண் அல்லது இடம்
Find a bus stop, bus number or place|查找巴士站、巴士号码或地点|Cari hentian bas, nombor bas atau tempat|நிறுத்தம், பேருந்து எண் அல்லது இடத்தைத் தேடுக
Search stops, buses and places|搜索车站、巴士和地点|Cari hentian, bas dan tempat|நிறுத்தம், பேருந்து, இடங்களைத் தேடுக
Search|搜索|Cari|தேடல்
Your stops|您的车站|Hentian anda|உங்கள் நிறுத்தங்கள்
Buses|巴士|Bas|பேருந்துகள்
Bus stops|巴士站|Hentian bas|பேருந்து நிறுத்தங்கள்
Places|地点|Tempat|இடங்கள்
Plan a trip|规划行程|Rancang perjalanan|பயணத்தைத் திட்டமிடுக
Share|分享|Kongsi|பகிர்
Share a link to this stop|分享此站链接|Kongsi pautan hentian ini|இந்த நிறுத்தத்தின் இணைப்பைப் பகிர்க
Link copied. Bookmark it to open this stop directly|链接已复制。加入书签可直接打开此站|Pautan disalin. Tandakannya untuk buka hentian ini terus|இணைப்பு நகலெடுக்கப்பட்டது. நேரடியாகத் திறக்கப் புத்தகக்குறியிடுங்கள்
We couldn't find that bus stop|找不到该巴士站|Hentian bas itu tidak ditemui|அந்த நிறுத்தம் கிடைக்கவில்லை
Times at stops near you|附近车站的到站时间|Masa di hentian berdekatan|அருகிலுள்ள நிறுத்தங்களில் நேரம்
See where this bus stops near you|查看此巴士在您附近的车站|Lihat hentian bas ini berdekatan anda|இப்பேருந்து அருகில் நிற்கும் இடங்கள்
Checking stops near you…|正在查询附近车站…|Menyemak hentian berdekatan…|அருகிலுள்ள நிறுத்தங்கள் சரிபார்க்கப்படுகின்றன…
Searching places…|正在搜索地点…|Mencari tempat…|இடங்கள் தேடப்படுகின்றன…
No match. Check the spelling, or try a postal code.|没有匹配。请检查拼写或输入邮政编码。|Tiada padanan. Semak ejaan atau cuba poskod.|பொருத்தமில்லை. எழுத்துகளைச் சரிபார்க்கவும் அல்லது அஞ்சல் குறியீட்டை முயலவும்.
Couldn't search places. Try again when online.|无法搜索地点。请联网后重试。|Tidak dapat mencari tempat. Cuba lagi apabila dalam talian.|இடங்களைத் தேட முடியவில்லை. இணையம் வந்ததும் முயலவும்.
Couldn't load bus times. Try again when online.|无法加载巴士时间。请联网后重试。|Tidak dapat memuat masa bas. Cuba lagi apabila dalam talian.|பேருந்து நேரங்களைப் பெற முடியவில்லை. இணையம் வந்ததும் முயலவும்.
Couldn't load times|无法加载时间|Gagal memuat masa|நேரம் கிடைக்கவில்லை
Type a stop name, road, bus number, place or postal code.|输入站名、路名、巴士号码、地点或邮政编码。|Taip nama hentian, jalan, nombor bas, tempat atau poskod.|நிறுத்தம், சாலை, பேருந்து எண், இடம் அல்லது அஞ்சல் குறியீட்டை உள்ளிடுக.`);
  function translate(value) {
    if (!index || !value) return value;
    const key=value.replace(/\s+/g," ").trim();
    const simple=dictionary.get(key.toLowerCase());
    if(simple) return simple[index];
    const prefix=key.match(/^((?:📍|🗺|🔔|☆|★|🏠|💼|◉|↻|▶|⬇|↓|🧭)\s*)(.+)$/u);
    if(prefix) return prefix[1]+translate(prefix[2]);
    const pick=(zh,ms,ta)=>[null,zh,ms,ta][index];
    return key
      .replace(/^Arrive (\d+) min earlier$/,(_,n)=>pick("早 "+n+" 分钟到达","Tiba "+n+" min lebih awal",n+" நிமிடம் முன்னதாகச் சேரலாம்"))
      .replace(/^From (.+) · (All|Bus|Train)$/,(_,a,b)=>{const t=x=>dictionary.get(x.toLowerCase())?.[index]||x;return pick("从 ","Dari ","தொடக்கம்: ")+t(a)+" · "+t(b);})
      .replace(/^Last bus (.+)$/,(_,t)=>pick("末班车 ","Bas terakhir ","கடைசி பேருந்து ")+t)
      .replace(/^First bus: (\S+) at (.+)$/,(_,b,t)=>pick("首班车："+b+" 路，","Bas pertama: "+b+", ","முதல் பேருந்து: "+b+", ")+t)
      .replace(/^Leave (\d+) min later$/,(_,n)=>pick("晚 "+n+" 分钟出发","Bertolak "+n+" min kemudian",n+" நிமிடம் தாமதமாகப் புறப்படலாம்"))
      .replace(" · Leave in ",pick(" · 出发倒计时 "," · Bertolak dalam "," · புறப்பட இன்னும் "))
      .replace(" · Leave now"," · "+dictionary.get("leave now")[index])
      .replace(/(\d+) min to spare/,(_,n)=>pick("剩余 "+n+" 分钟",n+" min tambahan",n+" நிமிடம் மீதம்"))
      .replace("Transfer at ",pick("换乘站 ","Tukar di ","மாறும் இடம் "))
      .replace("Earliest at ",pick("最早到达 ","Paling awal di ","முதலில் "))
      .replace("Earlier bus too close. ",pick("上一班来不及。","Bas awal terlalu dekat. ","முந்தைய பேருந்துக்கு நேரம் போதாது. "))
      .replace("Leave by ",pick("最迟出发时间 ","Bertolak sebelum ","புறப்படும் நேரம் "))
      .replace("Your extra time is running down.",pick("预留时间即将用完。","Masa tambahan hampir habis.","கூடுதல் நேரம் முடியப் போகிறது."))
      .replace("Next bus ",pick("下一班 ","Bas seterusnya ","அடுத்த பஸ் "))
      .replace("Next option ",pick("下一班 ","Seterusnya ","அடுத்து "))
      .replace(/^Walk (\d+) min$/,(_,n)=>pick("步行 "+n+" 分钟","Jalan "+n+" min",n+" நிமிட நடை"))
      .replace(/^(\d+) m walk$/,(_,n)=>pick("步行 "+n+" 米","Jalan "+n+" m",n+" மீ நடை"))
      .replace(/^(\d+) transfers?$/,(_,n)=>pick("换乘 "+n+" 次",n+" pertukaran",n+" மாற்றங்கள்"))
      .replace(/^Updated (\d+)s ago$/,(_,n)=>pick(n+" 秒前更新","Dikemas kini "+n+"s lalu",n+" வி முன் புதுப்பிப்பு"))
      .replace(/^Leave in (\d+)m$/,(_,n)=>pick(n+"分钟后出发","Gerak "+n+"m",n+" நிமி"))
      .replace(/^Leave /,pick("出发 ","Bertolak ","புறப்பாடு "))
      .replace("→ arrive ",pick("→ 到达 ","→ tiba ","→ வருகை "))
      .replace(/^Ends here · /,()=>dictionary.get("ends here")[index]+" · ")
      .replace(/^Loop, back to /,pick("环线，返回 ","Gelung, kembali ke ","சுற்று, மீண்டும் "))
      .replace(/^to the bus stop/,pick("前往巴士站","ke hentian bas","பேருந்து நிறுத்தம்"))
      .replace(/^to /,pick("前往 ","ke ","இலக்கு "))
      .replace(/, (\d+) stops?/,(_,n)=>pick("，"+n+" 站",", "+n+" hentian",", "+n+" நிறுத்தங்கள்"))
      .replace(/, about /,pick("，约 ",", kira-kira ",", சுமார் "))
      .replace(/(\d+) min walk/,(_,n)=>pick("步行 "+n+" 分钟","jalan "+n+" min",n+" நிமிட நடை"))
      .replace(/(\d) km away/,(_,n)=>n+pick(" 公里外"," km jauhnya"," கிமீ தொலைவு"))
      .replace(/^Show all (\d+) buses$/,(_,n)=>pick("显示全部 "+n+" 路巴士","Tunjuk semua "+n+" bas","எல்லா "+n+" பேருந்துகளும்"))
      .replace(/^Bus (\w+) near you$/,(_,n)=>pick("附近的 "+n+" 路巴士","Bas "+n+" berdekatan","அருகில் பேருந்து "+n))
      .replace(/(\d+) min\b/g,(_,n)=>pick(n+" 分钟",n+" min",n+" நிமி"))
      .replace(/^Live bus /,pick("实时巴士 ","Bas langsung ","நேரடிப் பேருந்து "))
      .replace(/^BUS (?=\d)/i,translateBus()+" ")
      .replace("Tight connection",dictionary.get("tight connection")[index]);
  }
  function translateBus(){return dictionary.get("bus")[index];}
  // Remember the English source when switching languages without resetting a trip.
  const original=new WeakMap();
  function update(node,attr="text") {
    const value=attr==="text"?node.data:node.getAttribute(attr);
    if(!value?.trim()) return;
    const previous=original.get(node)?.[attr];
    const source=previous?.shown===value?previous.source:value;
    const shown=source.replace(/\S(?:[\s\S]*\S)?/,s=>translate(s));
    if(shown===value)return;
    const record=original.get(node)||{};
    record[attr]={source,shown};
    original.set(node,record);
    if(attr==="text")node.data=shown;
    else node.setAttribute(attr,shown);
  }
  function walk(node){
    if(node.nodeType===3){update(node);return;}
    if(node.nodeType!==1 || node.matches("script,style,svg,#locale,.leaflet-container,[lang=en],#clock,#roadLead,#roadItems article")) return;
    for(const attr of ["placeholder","aria-label","title"]) if(node.hasAttribute(attr))update(node,attr);
    for(const child of node.childNodes)walk(child);
  }
  const observer=new MutationObserver(changes=>{
    for(const change of changes){
      if(change.target.parentElement?.closest(".leaflet-container,#locale,[lang=en],#roadItems article,#roadLead") || change.target.closest?.(".leaflet-container,#locale,[lang=en],#roadItems article,#roadLead"))continue;
      if(change.type==="attributes")update(change.target,change.attributeName);
      else if(change.type==="characterData")update(change.target);
      else for(const child of change.addedNodes)walk(child);
    }
  });
  function apply(){
    observer.disconnect();
    document.documentElement.lang=picker.value=locales[index];
    $("localeCode").textContent=["EN","中","MS","த"][index];
    walk(document.body);
    if(index)observer.observe(document.body,{subtree:true,characterData:true,childList:true,attributes:true,attributeFilter:["placeholder","aria-label","title"]});
  }
  picker.onchange=()=>{
    index=locales.indexOf(picker.value);
    try{localStorage.setItem("cango.locale",picker.value);}catch{}
    apply();
    document.dispatchEvent(new Event("language-change"));
    window.dispatchEvent(new Event("resize"));
  };
  apply();
  return translate;
})();