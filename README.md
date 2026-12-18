# SaveVideos — تنزيل الفيديو والصوت

**الحالة: PARTIAL.** التطبيق يعمل وينزّل ملفات حقيقية من المصادر المختبرة، لكنه ليس إعادة إنتاج كاملة لكل خدمات SaveFrom.

تحديث البناء 24 أكتوبر 2026: نُفذت المحولات الستة فعليًا: MP4 وMP4 إلى MP3 وMOV إلى MP4 وMP4 إلى GIF وMKV إلى MP4 وWEBM إلى MP4. اجتازت جميعها رفع الملف من المتصفح، وتحويله، وتنزيله وفك ترميز الناتج. أضيف TikTok إلى MP3، وتكاملات Facebook وPinterest وVimeo وDailymotion وVK العامة. وتبقى بعض المنصات والوظائف المتقدمة خارج الدعم المكتمل.

تحديث SEO: التركيز الحالي هو الإنجليزية والسوق الأمريكي. تتضمن الواجهة الإنجليزية صفحات مخصصة للمسارات المدعومة. الفهرسة المحلية معطلة عمدًا؛ تُستبعد الصفحات من الخريطة والنتائج إذا كانت الأداة أو ملفاتها المطلوبة معطلة في إعداد الخادم.

ملفا [robots.txt](public/robots.txt) و[sitemap.xml](public/sitemap.xml) يحتويان روابط الإنتاج الواضحة. حدّثهما بعد تغيير المسارات عبر `npm run seo:files`. الخادم يقدّم `/robots.txt` و`/sitemap.xml` ديناميكيًا حتى يستبعد الصفحات المعطلة، ويحمي النسخة المحلية من الفهرسة. في الإنتاج اضبط `PUBLIC_ORIGIN` على المضيف النهائي عبر HTTPS وفعّل `INDEXABLE=true` بعد النشر.

الدعم الموثق: وسائط HTTPS مباشرة، وفيديو YouTube عام، وInstagram لفيديو مفرد، وTikTok برابط كامل. تختلف الإتاحة حسب المنصة والفيديو والمنطقة؛ لا تُعرض أي نتيجة على أنها تنزيل ناجح إلا بعد التحقق من الملف الفعلي.

## التشغيل على Windows

المتطلبات المجربة: Node.js 24.16.0 وnpm 11.13.0، وPython 3.13 لـYouTube وInstagram، وChrome 156 لـTikTok والاختبارات. جودات YouTube المنفصلة تستخدم FFmpeg محليًا لدمج الصوت والفيديو دون إعادة ترميز؛ MP4 المدمج يعمل بدونه.

```powershell
Set-Location 'C:\Users\rochdi\Desktop\proj'
npm install --no-audit --no-fund
python -m pip install --target .runtime/yt-dlp -r requirements-media.lock.txt
python -m pip install --target .runtime/ffmpeg -r requirements-processing.txt
npm start
```

افتح [التطبيق المحلي](http://127.0.0.1:3000). المكتبات مثبتة بالفعل في هذا المشروع. استُخدم تثبيت محلي لـyt-dlp، ثم حُفظت الإصدارات الفعلية في ملف القفل؛ لا تُثبّت في Python العام. يوجد أيضًا `requirements-media.txt` للاعتمادين الرئيسيين.

لا توجد خطوة build؛ يولّد Node صفحات HTML ويقدّم CSS وJavaScript مستقلين. `npm run dev` يعيد تشغيل الخادم عند التعديل. أوقفه بـCtrl+C.

الإعدادات تعمل بلا `.env`. لتغييرها: `Copy-Item .env.example .env`.

- الربط الافتراضي `127.0.0.1:3000`؛ غيّر `PUBLIC_ORIGIN` مع المنفذ.
- `YTDLP_ENABLED=false` لتعطيل YouTube وInstagram، و`INSTAGRAM_ENABLED=false` لتعطيل Instagram وحده، و`TIKTOK_ENABLED=false` لتعطيل TikTok.
- اضبط `YTDLP_PYTHON` أو`CHROME_PATH` عند اختلاف مواقع البرامج.
- `MEDIA_ALLOWED_HOSTS` قائمة مطابقة تمامًا للوسائط المباشرة؛ لا تسمح تلقائيًا بأي موقع آخر.
- حد النقل المباشر100MiB ومهلته180ثانية. بيانات الوسائط المباشرة لها مهلة30ثانية وعملية yt-dlp55ثانية. معالجة TikTok محدودة90ثانية و32MiB.
- يستخدم TikTok ملفات خاصة تحت `.runtime/media`؛ الحد الإجمالي256MiB. تنتهي المهمة بعد5دقائق وتُحذف ملفاتها، وتُنظف الملفات المتروكة بعد10دقائق أثناء عمل الخادم، بما فيها بقايا تشغيل سابق.
- الفهرسة المحلية معطلة افتراضيًا بـ`INDEXABLE=false`.

## Vercel deployment

`Dockerfile.vercel` packages a Linux HTTP container with Node.js, Python, the pinned yt-dlp dependencies, FFmpeg and Playwright Chromium. Vercel routes requests to the app server, which serves the pages and API. The Windows `.runtime/` directory stays excluded; container scratch files use `/tmp/savevideos`.

Vercel containers are stateless between requests. The download API therefore uses encrypted, browser-session-bound tickets for source URLs and formats. TikTok is re-resolved when the user starts the download so its temporary file is created and streamed within that request. File conversion likewise returns the converted file in its upload request rather than relying on a later request finding a local file. YouTube processing is capped at 200 MiB in this deployment to leave temporary space for FFmpeg inputs and output; local limits remain independently configurable.

Before using this deployment, verify that Vercel built the container and check `/api/health` for the expected adapters. Then test YouTube resolve, video download, MP3, captions, TikTok, and one conversion on the deployed URL. A successful local run alone does not confirm that the public deployment has switched to the container.

## الاستخدام والحدود

الصق رابطًا، اضغط Download، ثم Download file. لا تُختلق جودة أو مدة أو حجم أو نسبة تقدم. قد تتغير إتاحة الفيديو أو يصبح خاصًا.

عينة صغيرة قابلة لإعادة الفحص:

https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4

المضيفان الافتراضيان للوسائط المباشرة هما `interactive-examples.mdn.mozilla.net` و`media.w3.org`. يتعرف الخادم على تواقيع MP4 وWebM وMP3 وOgg. التحويل والدمج يستخدمان FFmpeg محليًا؛ لا ترقية مصطنعة للجودة أو حسابات أو cookies شخصية.

YouTube: فيديو عام مفرد بصوت وفيديو في MP4. يعرض جودات المصدر الفعلية، ويجمع AVC/H.264 مع M4A عند الحاجة إلى FFmpeg. الحد الافتراضي أصبح512MiB لمجموع المسارين وللملف الناتج، ويُضبط مستقلًا عبر `YOUTUBE_MAX_DOWNLOAD_BYTES`. تبقى الوسائط المباشرة والمصادر الأخرى عند100MiB افتراضيًا، والرفع والتحويل عند100MiB. عند معرفة أحجام مساري YouTube تُفحص المساحة اللازمة لهما وللناتج بدل حجز الحد الأعلى لكل فيديو صغير؛ ويُرفض النقل إذا تغير الحجم الفعلي عن بيانات المصدر. لا بث حي أو DRM أو ترقية مصطنعة للدقة. توجد مهمة دمج واحدة متزامنة؛ الملفات مؤقتة وتُحذف بعد النقل، والبقايا الأقدم من10دقائق تُنظّف أثناء تشغيل الخادم.

القائمة الحالية تبدأ من360p فأعلى (المصدر لا يوفر300p)، ويلي خيارات الفيديو خيار `Audio · MP3`. يحوّل FFmpeg مسار الصوت العام إلى MP3 فعليًا؛ لا يعاد تسمية ملف M4A على أنه MP3..

عند رفض CDN طلبات Range لفيديو YouTube، ينتقل التجهيز إلى HLS المطابق للدقة ولغة الصوت عند توفره. يفحص التطبيق المصدر والحجم واكتمال المقاطع، ثم يدمج الملفات محليًا. فشل النقل الكامل المباشر لهذا الفيديو موثق أيضًا؛ لا يُعرض كنجاح.

الصوت يفضّل اللغة الأصلية للفيديو قبل الدبلجة، وتظهر اللغة في خيار MP3. عينة المستخدم تظهر `Audio · MP3 · Arabic (original)`، ويُستخدم المسار الأصلي نفسه للفيديو الذي يحتاج دمجًا..

Instagram: reel أو post لفيديو مفرد. لا مجموعات متعددة العناصر أو محتوى خاص أو قصص.

TikTok: رابط كامل `https://www.tiktok.com/@user/video/ID`. يقرأ Chrome جديد الصفحة العامة مع تعطيل JavaScript وحجب الموارد غير اللازمة، ويستهلك استجابة التنزيل العادية في سياقه المجهول. لا يستخدم ملف متصفحك أو يحل تحديات. يخزن الملف مؤقتًا ويربط التنزيل بجلسة المستخدم.

صفحة YouTube Subtitles تستخرج الترجمات المنشورة وتتيح اختيار اللغة وتنزيل SRT أوVTT أوTXT. صفحة Transcript تعرض النص وتتيح نسخه وتنزيل TXT. لا تُولد ترجمة لفيديو بلا مسارات ترجمة منشورة. تتيح الصفحة تنزيل المسارات المنشورة للفيديو بصيغ الترجمة الثلاث.

Facebook وVimeo وباقي المنصات والتحويلات غير مكتملة. صفحاتها توضح عدم الإتاحة ولا تعرض نموذج فيديو بوصفه وظيفة مختلفة.

## الاختبار

شغّل الخادم في نافذة أخرى، ثم:

```powershell
npm test
node tools/api-check.mjs
npm run test:e2e
node tools/youtube-e2e.mjs
node tools/instagram-e2e.mjs
node tools/tiktok-e2e.mjs
npm run test:accessibility
node tools/page-functions.mjs
npm run test:seo
```

`npm test` مستقل عن الإنترنت. اختبارات المتصفح تحتاج Chrome، والتنزيلات تحتاج شبكة حقيقية. استُخدم `--test-isolation=none` لأن العمليات المعزولة أعادت EPERM في بيئة التنفيذ؛ لا يغيّر ذلك حماية التطبيق.

ملفات المحتوى: `server/seo-pages.js`، وتوليد SEO في `server/seo.js`. لتجهيز الإنتاج، عيّن `PUBLIC_ORIGIN` إلى الدومين العام الحقيقي عبر HTTPS و`INDEXABLE=true`. صفحة Sitemap محليًا فارغة؛ في إعداد الإنتاج تشمل الصفحات المؤهلة ذات canonical ذاتي فقط. صفحات الخدمات غير المنفذة تبقىnoindex. `npm run audit:seo` يجدد التقارير من ملفات البحث المحفوظة دون طلبات DataForSEO جديدة.

تشغيل اختبارات المشروع موضح في القسم التالي. ملفات الوسائط المؤقتة محلية ولا تدخل ضمن الشيفرة المنشورة.\n
للمقارنة: `node tools/compare-ui.mjs`. اضبط `REA_LAUNCHER` على launcher العام المثبت لديك إن اختلف موقعه. لا تحتاج خدمة التنزيل إلى REA أثناء تشغيلها. لتنسيق الكود: `npm run format`.

## المصدر والتقارير

يدير `server/index.js` HTTP والجلسات، ويوجه `source-resolver.js` المصادر. يفحص `security.js` و`egress-proxy.js` DNS ويثبتان وجهة الاتصال. ينقل `media.js` الملفات؛ ومحولات المصادر في `youtube.js` و`instagram.js` و`tiktok.js`. يدير `media-cache.js` الملفات الخاصة.

الواجهة في `server/views.js` و`public/`، والمسارات في `server/catalog.json`. لا يعتمد التشغيل على HTML المنافس أو سكربتاته أو backend الخاص به.

توجد الشيفرة والاختبارات وأدوات الفحص في هذا المستودع؛ ملفات الاختبار والوسائط الخاصة تبقى محلية.

استُخدم REA6.7.0 للفحص والتحليل المحدد ومقارنات pixels. تحليل الحزمة الواسع أوقف دون نتيجة ولا يُنسب إليه نجاح. عادت أدوات MCP أثناء الجلسة ونجح استدعاؤها دون تعديل إعدادات Codex.

المستودع العام يحتوي شيفرة المشروع فقط؛ لا تُضمّن ملفات الوسائط الخاصة أو أسرار البيئة. تعني PARTIAL أن خدمات وفروقًا واختبارات قبول خارج الدعم المنفذ ما زالت تحتاج عملًا؛ لا تعني أن التنزيلات الناجحة كانت محاكاة.
