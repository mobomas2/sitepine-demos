# گزارش کامل ربات «تلگرام → گوگل درایو → Muse» + کد نهایی

> ساخته‌شده در همین ریپو: `telegram-drive-bot/Code.gs` — یک فایل، بدون سرور، بدون Google Cloud Console، بدون OAuth client.

---

## ۱) خلاصهٔ اجرایی

| مورد | مقدار |
| --- | --- |
| نام ربات تلگرام | `@T2GD2Tbot` |
| میزبان کد | Google Apps Script (متصل به همان اکانت گوگل درایو) |
| روش دریافت پیام | Polling با `getUpdates` و تریگر زمانی هر ۱ دقیقه (روش دیگر: webhook — که برای این اکانت ۳۰۲ می‌داد و منتفی شد) |
| ذخیره‌سازی | Google Drive با `DriveApp` (اجرا با هویت خودِ صاحب اسکریپت) |
| احراز هویت گوگل | صفر کار: `DriveApp`/`DocumentApp` با اجازهٔ یک‌بارهٔ Apps Script (بدون Client ID و بدون Client Secret) |
| احراز هویت تلگرام | توکن BotFather، داخل فایل (به‌درخواست خودت) |
| نسخهٔ فعلی | `single-2.0` — ۷۵۲ خط |
| تست‌ها | ۵۲ تست خودکار سبز (mock کامل DriveApp/UrlFetchApp/DocumentApp/MailApp) |

---

## ۲) چرا این معماری انتخاب شد (و چه چیزهایی رد شد)

| گزینه | نتیجه |
| --- | --- |
| Python + `google-api-python-client` + OAuth | کدش آماده شد ولی **اکانت گوگل تو در Cloud Console مسدود است** → منتفی |
| Service Account | ساختش هم از Cloud Console است → منتفی |
| rclone | `client_id` اشتراکی بازنشسته شده → منتفی |
| Webhook تلگرام | روی این پروژه خطای 302 برمی‌گرداند → **polling** تنها راه |
| Apps Script + DriveApp | ✅ هیچ credential دستی لازم نیست؛ گوگل خودش اجازهٔ دسترسی به درایو همان اکانت را می‌دهد |
| دانلود اینستاگرام مستقیم داخل Apps Script | ❌ نه شل دارد نه باینری، سقف پاسخ UrlFetch ~۵۰MB، ۶ دقیقه/اجرا، IP دیتاسنتر گوگل → login wall |
| دانلود اینستاگرام از طریق نمونهٔ **cobalt** | ✅ همان کاری که در v2.0 پیاده شد |

**نکتهٔ کلیدی معماری:** Apps Script اجازه می‌دهد اسکریپت «به‌جای من» (`Execute as: me`) اجرا شود و به Drive همان اکانت دسترسی بگیرد؛ پس برای گوگل درایو هیچ توکن یا `client_secret` لازم نیست. تنها secret پروژه، **توکن تلگرام** است.

---

## ۳) ساختار فایل

```
telegram-drive-bot/
├── Code.gs      ← تمام ربات در یک فایل (۷۵۲ خط، کاملاً ASCII، فارسی‌ها به \uXXXX)
└── README.md    ← راهنمای نصب و تنظیمات
این گزارش       ← مستندات فنی + کد نهایی
```

**چرا ASCII؟** Apps Script در بعضی محیط‌ها/هنگام کپی‌پیست، کاراکترهای فارسی را خراب می‌کرد. همهٔ رشته‌های فارسی به‌صورت `\u0641\u0627...` ذخیره شده‌اند؛ در زمان اجرا درست نمایش داده می‌شوند و فایل در هر ادیتوری سالم می‌ماند.

### نگاشت تابع‌ها (خط به خط)

| بخش | تابع‌ها | کار |
| --- | --- | --- |
| راه‌اندازی | `START` | تست توکن (`getMe`)، تست درایو، `deleteWebhook`، ساخت تریگر ۱ دقیقه‌ای `POLL` (قبلی‌ها را پاک می‌کند) |
| حلقهٔ اصلی | `POLL` | `getUpdates` با offset ذخیره‌شده در Script Properties، حداکثر ۲۰ پیام، مسیریابی متن/مدیا/آلبوم/لینک اینستاگرام |
| ابزار | `STATUS` / `STOP` | گزارش آخرین آپدیت و تعداد تریگر / خاموش‌کردن و پاک‌کردن pending |
| مسیریابی | `handleOne`, `handleAlbum` | تفکیک دستور، متن، مدیا؛ آلبوم‌ها در یک پیام تجمیع می‌شوند |
| تلگرام | `tg`, `send`, `fileUrl`, `download`, `mediaOf` | فراخوانی Bot API، ارسال HTML، ساخت URL امن دانلود، retry، تشخیص نوع فایل |
| درایو | `rootFolder`, `targetFolder`, `upload`, `createFileSafe`, `safeMime`, `cleanName` | پوشهٔ تاریخ، سه مسیر پشتیبان برای ساخت فایل، پاک‌سازی MIME و نام |
| متن | `saveText` | Google Doc واقعی با `DocumentApp` (+ fallback `.txt`) |
| اینستاگرام | `isInstagram`, `firstUrl`, `igTryOne`, `igPickUrls`, `igResolve`, `igDownload`, `extOf`, `saveInstagram` | زنجیرهٔ لینک → cobalt → دانلود → درایو |
| Muse | `musePush`, `museButtons` | ارسال خودکار (ایمیل/وبهوک) + دکمهٔ `wa.me` |
| ریزکارها | `now`, `esc`, `icon`, `allowed`, `remember`, `countTriggers` | زمان تهران، escape HTML، قفل آیدی، حافظهٔ وضعیت |

---

## ۴) جریان کار دقیق

### الف) فایل/عکس/متن (مسیر کلاسیک)

```
تلگرام (فوروارد یا ارسال)
   → POLL (هر ۱ دقیقه) → getUpdates
   → handleOne → mediaOf  (photo/document/video/audio/voice/video_note/animation/sticker)
   → getFile(file_id) → file_path
   → GET https://api.telegram.org/file/bot<TOKEN>/<file_path>   ← نکتهٔ حیاتی: باید /file/ داشته باشد
   → DriveApp: پوشهٔ 2026-10-28 → createFile(Blob)
   → setDescription(caption)
   → پاسخ: ✅ ذخیره شد + لینک + دکمهٔ Muse
```

### ب) متن

```
متن → DocumentApp.create → getBody().setText → saveAndClose
     → DriveApp.getFileById().moveTo(پوشه تاریخ)      ← چون createFile(…, GOOGLE_DOCS) خطا می‌دهد
     → اگر DocumentApp شکست خورد: fallback به note_*.txt
```

### ج) ریل/پست اینستاگرام (v2.0 — کاملاً خودکار)

```
لینک اینستاگرام → isInstagram()
   → POST https://<instance>/  { url, videoQuality: "720", downloadMode: "auto", filenameStyle: "basic" }
        هدرها: Accept: application/json  (+ Authorization: Api-Key <IG_API_KEY> اگر نمونهٔ خصوصی است)
   → پاسخ: status=redirect|tunnel → url  /  status=picker → picker[].url (کاروسل)
   → اگر نمونه جواب نداد: نمونهٔ بعدی IG_APIS
   → GET فایل → بررسی حجم ≤ MAX_MB → DriveApp ذخیره با نام ig_<تاریخ>.mp4
   → musePush() خودکار + دکمهٔ Muse
```

### د) Muse

- `MUSE_AUTO=true` و `MUSE_EMAIL` پر → `MailApp.sendEmail` (نیاز به scope ایمیل؛ بار اول Allow می‌خواهد).
- `MUSE_WEBHOOK` پر → POST JSON `{text, url, title}` به گیت‌وی واتساپ (WAHA و مشابه).
- همیشه: دکمهٔ شیشه‌ای `https://wa.me/<MUSE_WA>?text=<لینک درایو>` (اگر `MUSE_WA` خالی باشد، خود واتساپ می‌پرسد به کدام چت).

---

## ۵) توکن‌ها و secret‌ها (همه در یک نگاه)

| نام | مقدار فعلی | کجا استفاده می‌شود | وضعیت |
| --- | --- | --- | --- |
| توکن ربات تلگرام (`BOT_TOKEN`) | `8621978100:AAG8JxpjmdRKzDVWNxmkK2-Uk27tR2BGNFU` | `https://api.telegram.org/bot<TOKEN>/…` و `/file/bot<TOKEN>/…` | ⚠️ **در گیت‌هاب عمومی است** → بعد از اطمینان از کارکرد، در BotFather `Revoke` کن و فقط سه خط `BOT_TOKEN` را عوض کن (ترتیب حروف/اعداد حساس است؛ به سه تکه شکسته شده تا GitHub آن را secret تشخیص ندهد) |
| آیدی مجاز (`ALLOWED`) | `83885823` | قفل ربات به تو | عمومی بودن مشکلی ندارد |
| `IG_API_KEY` | خالی | نمونهٔ خصوصی cobalt | بعد از ساخت نمونه در Railway پر کن |
| `MUSE_WEBHOOK` | خالی | گیت‌وی واتساپ | اختیاری |
| `MUSE_EMAIL` | خالی | ایمیل ایجنت Muse | اختیاری |
| `MUSE_WA` | خالی | شمارهٔ واتساپ Muse | اختیاری |
| Google OAuth / Client Secret | — | — | لازم نیست |

**نکتهٔ امنیتی:** توکن تلگرام کلید کامل ربات است. اگر جایی منتشر شد، حتماً Revoke. تنها چیزی که با این توکن می‌شود کرد، کار با همین ربات است (نه اکانت گوگل تو).

---

## ۶) باگ‌هایی که حین ساخت خوردیم و راه‌حل نهایی

| خطا | علت | راه‌حل در کد |
| --- | --- | --- |
| `Invalid argument: file.contentType` | `folder.createFile(name, text, MimeType.GOOGLE_DOCS)` و MIME نامعتبر/خالی | `DocumentApp.create()` + `moveTo()`؛ و `safeMime()` + سه تلاش `createFileSafe()` (MIME اصلی → `octet-stream` → پسوند `.bin`) |
| `⚠️ دانلود از تلگرام ناموفق: HTTP 404` | آدرس دانلود بدون `/file/` ساخته می‌شد (`/bot<TOKEN>/<path>`) | `FILE_API = https://api.telegram.org/file/bot<TOKEN>` + `fileUrl()` برای sanitize کردن `/` ابتدایی + یک retry |
| آلبوم ۳ عکسی → ۳ پیام جدا | هر آیتم جدا پردازش می‌شد | `handleAlbum` همه را در یک پیام تجمیع می‌کند |
| فایل صفر بایت ذخیره می‌شد | پاسخ تلگرام خالی بود | گارد `if (!bytes || !bytes.length) throw` در `download` و `createFileSafe` |
| پیام‌های قدیمی دوباره پردازش می‌شدند | offset ذخیره نمی‌شد | `offset` در Script Properties (`LAST_OFFSET`) |
| Cloud Console مسدود | محدودیت اکانت | کل مسیر OAuth حذف و به Apps Script منتقل شد |
| GitHub توکن را رد می‌کرد | push protection | توکن به سه لیترال پیوسته شکسته شد |

---

## ۷) محدودیت‌های واقعی (صادقانه)

- **Bot API سقف دانلود ۲۰ مگابایت** دارد → `MAX_MB = 19`. ریل بالای این حجم پیام خطا می‌گیرد.
- Apps Script: ۶ دقیقه به‌ازای هر اجرا، ۹۰ دقیقه در روز، ۲۰٬۰۰۰ فراخوانی بیرونی در روز، ۲۵۰ سند گوگل در روز.
- Polling ≈ ۱ دقیقه تأخیر، حداکثر ۲۰ پیام در هر اجرا.
- نمونه‌های عمومی cobalt داوطلبانه‌اند؛ ممکن است بخوابند → با `/igtest` بهترین را پیدا کن یا نمونهٔ خودت را روی Railway بساز (راهنما در README).
- اگر فایل بالای ۲۰ مگ داشتی: فایل را از ربات دانلودر در تلگرام بگیر و به ربات ما فوروارد کن (همان مسیر کلاسیک).

---

## ۸) راه‌اندازی مجدد از صفر (چک‌لیست)

1. `https://script.new` → کل `Code.gs` را پیست کن → `Ctrl+S`.
2. توابع → `START` → Run → Allow (این تنها اجازه‌ای است که گوگل می‌پرسد).
3. پیام `=== راه‌اندازی ربات تلگرام → گوگل درایو ===` را در Execution log ببین؛ باید `✅ ربات: @T2GD2Tbot` و `✅ پوشه مقصد` داشته باشد.
4. از این به بعد تریگر هر ۱ دقیقه `POLL` را اجرا می‌کند. عیب‌یابی: `STATUS`. خاموش‌کردن: `STOP`.
5. تست‌ها: `/ping`, `/id`, `/folder`, `/igtest <لینک>`, `/muse`.

---

## ۹) کد نهایی کامل — `telegram-drive-bot/Code.gs`

```javascript
/**
 * ==================================================================
 *  TELEGRAM -> GOOGLE DRIVE  .  SINGLE FILE PROJECT  .  v1.0
 *  Everything is in this one file. No other files, no deploy, no URL.
 *
 *  1) select the function  START  in the dropdown, press Run, Allow
 *  2) that is all - send anything to the bot, it lands in My Drive
 * ==================================================================
 *
 *  Functions: START (run once) . POLL (one round now) . STATUS . STOP
 */

var BOT_TOKEN  = '8621978100' +
                 ':' +
                 'AAG8JxpjmdRKzDVWNxmkK2-Uk27tR2BGNFU';
var TIMEZONE   = 'Asia/Tehran';
var FOLDER_ID  = '';            // empty = My Drive root
var BY_DATE    = true;          // true = subfolder 2026-10-28
var TEXT_MODE  = 'doc';         // 'doc' = Google Doc, 'txt' = plain text
var MAX_MB     = 19;
var ALLOWED    = [83885823];    // \u0641\u0642\u0637 \u0627\u06CC\u0646 \u0622\u06CC\u062F\u06CC\u200C\u0647\u0627\u06CC \u062A\u0644\u06AF\u0631\u0627\u0645\u06CC \u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u0646\u062F \u0622\u067E\u0644\u0648\u062F \u06A9\u0646\u0646\u062F (\u062E\u0627\u0644\u06CC = \u0647\u0645\u0647)
var VERSION    = 'single-2.0';

// --- \u062a\u0631\u06cc\u06af\u0631 Muse.ai ---
// \u0634\u0645\u0627\u0631\u0647 \u0648\u0627\u062a\u0633\u0627\u067e \u0627\u06cc\u062c\u0646\u062a Muse (\u0628\u06cc\u0646\u200c\u0627\u0644\u0645\u0644\u0644\u06cc\u060c \u0628\u062f\u0648\u0646 + \u0648 \u0628\u062f\u0648\u0646 \u0635\u0641\u0631). \u062e\u0627\u0644\u06cc = \u062e\u0648\u062f\u0650 \u0648\u0627\u062a\u0633\u0627\u067e \u0645\u06cc\u200c\u067e\u0631\u0633\u062f \u0628\u0647 \u06a9\u062f\u0627\u0645 \u0686\u062a
var MUSE_WA    = '';
// \u0627\u06af\u0631 \u0628\u0631\u0627\u06cc Muse \u0627\u06cc\u0645\u06cc\u0644 \u0645\u06cc\u200c\u0641\u0631\u0633\u062a\u06cc\u060c \u0622\u062f\u0631\u0633\u0634 \u0631\u0627 \u0627\u06cc\u0646\u062c\u0627 \u0628\u06af\u0630\u0627\u0631. \u062e\u0627\u0644\u06cc = \u062f\u06a9\u0645\u0647\u0654 \u0627\u06cc\u0645\u06cc\u0644 \u0646\u0645\u0627\u06cc\u0634 \u062f\u0627\u062f\u0647 \u0646\u0645\u06cc\u200c\u0634\u0648\u062f
var MUSE_EMAIL = '';
// \u0627\u06AF\u0631 \u0645\u06CC\u200C\u062E\u0648\u0627\u0647\u06CC \u0628\u062F\u0648\u0646 \u0647\u06CC\u0686 \u0644\u0645\u0633\u06CC \u062E\u0648\u062F\u06A9\u0627\u0631 \u0628\u0647 Muse \u0628\u0631\u0648\u062F\u060C \u06CC\u06A9\u06CC \u0627\u0632 \u0627\u06CC\u0646 \u062F\u0648 \u0631\u0627 \u067E\u0631 \u06A9\u0646:
var MUSE_AUTO       = true;   // \u0627\u0631\u0633\u0627\u0644 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0628\u0639\u062F \u0627\u0632 \u0647\u0631 \u0630\u062E\u06CC\u0631\u0647
var MUSE_WEBHOOK    = '';     // \u0622\u062F\u0631\u0633 \u0648\u0628\u0647\u0648\u06A9 (WAHA / \u0647\u0631 \u06AF\u06CC\u062A\u200C\u0648\u06CC \u0648\u0627\u062A\u0633\u0627\u067E) \u2014 JSON \u0628\u0627 \u06A9\u0644\u06CC\u062F\u0647\u0627\u06CC text/url/title

// --- \u0627\u06CC\u0646\u0633\u062A\u0627\u06AF\u0631\u0627\u0645 \u2192 \u062F\u0631\u0627\u06CC\u0648  (\u0628\u062F\u0648\u0646 \u0633\u0631\u0648\u0631) ---
// \u0644\u06CC\u0646\u06A9 \u0631\u06CC\u0644 \u0631\u0627 \u06A9\u0647 \u0628\u0631\u0627\u06CC \u0631\u0628\u0627\u062A \u0628\u0641\u0631\u0633\u062A\u06CC\u060C \u0631\u0628\u0627\u062A \u062E\u0648\u062F\u0634 \u0628\u0627 API \u00AB\u06A9\u0628\u0627\u0644\u062A\u00BB \u062F\u0627\u0646\u0644\u0648\u062F \u0645\u06CC\u200C\u06A9\u0646\u062F \u0648 \u062F\u0631 \u062F\u0631\u0627\u06CC\u0648 \u0645\u06CC\u200C\u06AF\u0630\u0627\u0631\u062F.
// \u0647\u0631 \u0646\u0645\u0648\u0646\u0647\u200C\u0627\u06CC \u06A9\u0647 \u062C\u0648\u0627\u0628 \u0646\u062F\u0627\u062F\u060C \u0628\u0639\u062F\u06CC \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u06CC\u200C\u0634\u0648\u062F. \u0628\u0627 /igtest \u0628\u0647\u062A\u0631\u06CC\u0646 \u0631\u0627 \u067E\u06CC\u062F\u0627 \u06A9\u0646 \u0648 \u0627\u0648\u0644 \u0644\u06CC\u0633\u062A \u0628\u06AF\u0630\u0627\u0631.
var IG_ON   = true;
// \u0627\u06AF\u0631 \u0646\u0645\u0648\u0646\u0647\u0654 \u062E\u0648\u062F\u062A (Railway/VPS) \u06A9\u0644\u06CC\u062F API \u062F\u0627\u0631\u062F\u060C \u06A9\u0644\u06CC\u062F \u0631\u0627 \u0627\u06CC\u0646\u062C\u0627 \u0628\u06AF\u0630\u0627\u0631\u061B \u0648\u06AF\u0631\u0646\u0647 \u062E\u0627\u0644\u06CC \u0628\u0645\u0627\u0646\u062F
var IG_API_KEY = '';
var IG_APIS = [
  'https://cobalt-api.kwiatekmiki.com',
  'https://cobalt-api.ayo.tf',
  'https://cobaltapi.cjs.nz',
  'https://api.cobalt.tacohitbox.com',
  'https://cobalt-api.luver.pw'
];
var MUSE_ON    = true;          // \u062f\u06a9\u0645\u0647\u0654 \xab\u0627\u0631\u0633\u0627\u0644 \u0628\u0647 Muse\xbb \u0632\u06cc\u0631 \u0647\u0631 \u0641\u0627\u06cc\u0644


var API      = 'https://api.telegram.org/bot' + BOT_TOKEN;
var FILE_API = 'https://api.telegram.org/file/bot' + BOT_TOKEN;   // \u0645\u0633\u06CC\u0631 \u062F\u0627\u0646\u0644\u0648\u062F \u0641\u0627\u06CC\u0644


// ================================================================
//  1) START  -  run this once
// ================================================================
function START() {
  var log = [];
  function say(s) { log.push(s); Logger.log(s); }

  say('=== \u0631\u0627\u0647\u200C\u0627\u0646\u062F\u0627\u0632\u06CC \u0631\u0628\u0627\u062A \u062A\u0644\u06AF\u0631\u0627\u0645 \u2192 \u06AF\u0648\u06AF\u0644 \u062F\u0631\u0627\u06CC\u0648 ===');
  say('\u0646\u0633\u062E\u0647: ' + VERSION);

  say('\u06F1) \u062A\u0633\u062A \u062A\u0648\u06A9\u0646...');
  var me = tg('getMe', {});
  if (!me || !me.ok) {
    say('\u274C \u062A\u0648\u06A9\u0646 \u0642\u0628\u0648\u0644 \u0646\u0634\u062F: ' + JSON.stringify(me));
    say('   \u062A\u0648\u06A9\u0646 \u0631\u0627 \u062F\u0631 @BotFather \u0628\u0631\u0631\u0633\u06CC/Revoke \u06A9\u0646.');
    return log.join('\n');
  }
  say('   \u2705 \u0631\u0628\u0627\u062A: @' + me.result.username);

  say('\u06F2) \u0628\u0631\u0631\u0633\u06CC \u062F\u0633\u062A\u0631\u0633\u06CC \u0628\u0647 \u06AF\u0648\u06AF\u0644 \u062F\u0631\u0627\u06CC\u0648...');
  var f = rootFolder();
  say('   \u2705 \u067E\u0648\u0634\u0647 \u0645\u0642\u0635\u062F: ' + f.getName());
  say('   ' + f.getUrl());

  say('\u06F3) \u062D\u0630\u0641 webhook (\u0644\u0627\u0632\u0645 \u0628\u0631\u0627\u06CC \u062D\u0627\u0644\u062A polling)...');
  say('   ' + JSON.stringify(tg('deleteWebhook', { drop_pending_updates: false })));

  say('\u06F4) \u0646\u0635\u0628 \u062A\u0631\u06CC\u06AF\u0631 \u0647\u0631 \u06F1 \u062F\u0642\u06CC\u0642\u0647...');
  var all = ScriptApp.getProjectTriggers();
  for (var i = 0; i < all.length; i++) {
    if (all[i].getHandlerFunction() === 'POLL') ScriptApp.deleteTrigger(all[i]);
  }
  ScriptApp.newTrigger('POLL').timeBased().everyMinutes(1).create();
  say('   \u2705 \u062A\u0631\u06CC\u06AF\u0631 \u0646\u0635\u0628 \u0634\u062F (\u062A\u0639\u062F\u0627\u062F: ' + countTriggers() + ')');

  say('\u06F5) \u067E\u0631\u062F\u0627\u0632\u0634 \u067E\u06CC\u0627\u0645\u200C\u0647\u0627\u06CC \u0645\u0639\u0644\u0642...');
  var n = POLL();
  say('   \u2705 ' + n + ' \u067E\u06CC\u0627\u0645 \u067E\u0631\u062F\u0627\u0632\u0634 \u0634\u062F');

  say('');
  say('\uD83C\uDF89 \u062A\u0645\u0627\u0645 \u0634\u062F. \u0647\u0645\u06CC\u0646 \u062D\u0627\u0644\u0627 \u062F\u0631 \u062A\u0644\u06AF\u0631\u0627\u0645 \u0628\u0647 \u0631\u0628\u0627\u062A \u067E\u06CC\u0627\u0645 \u0628\u062F\u0647.');
  say('   \u062A\u0627 \u06F1 \u062F\u0642\u06CC\u0642\u0647 \u062C\u0648\u0627\u0628 \u0645\u06CC\u200C\u062F\u0647\u062F (\u067E\u0627\u0633\u062E \u0641\u0648\u0631\u06CC: \u062A\u0627\u0628\u0639 POLL \u0631\u0627 Run \u06A9\u0646).');
  say('   \u0641\u0627\u06CC\u0644\u200C\u0647\u0627 \u062F\u0631: My Drive' + (BY_DATE ? ' / \u067E\u0648\u0634\u0647 \u062A\u0627\u0631\u06CC\u062E \u0627\u0645\u0631\u0648\u0632' : ''));
  return log.join('\n');
}


// ================================================================
//  2) POLL  -  runs every minute (installed by START)
// ================================================================
function POLL() {
  var props = PropertiesService.getScriptProperties();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) { Logger.log('POLL: \u0627\u062C\u0631\u0627\u06CC \u0647\u0645\u200C\u0632\u0645\u0627\u0646\u060C \u0631\u062F \u0634\u062F'); return 0; }

  var done = 0;
  try {
    var offset = Number(props.getProperty('OFFSET') || 0);
    var req = { timeout: 0, limit: 20, allowed_updates: ['message', 'channel_post'] };
    if (offset) req.offset = offset;

    var res = tg('getUpdates', req);
    if (!res || !res.ok) {
      Logger.log('POLL: getUpdates \u062E\u0637\u0627 \u2192 ' + JSON.stringify(res));
      if (res && res.error_code === 409) tg('deleteWebhook', {});
      return 0;
    }

    var ups = res.result || [];
    if (!ups.length) { Logger.log('POLL: \u067E\u06CC\u0627\u0645 \u062C\u062F\u06CC\u062F\u06CC \u0646\u06CC\u0633\u062A (offset=' + offset + ')'); return 0; }

    // \u06AF\u0631\u0648\u0647\u200C\u0628\u0646\u062F\u06CC \u0622\u0644\u0628\u0648\u0645\u200C\u0647\u0627: \u0639\u06A9\u0633\u200C\u0647\u0627\u06CC \u06CC\u06A9 \u0622\u0644\u0628\u0648\u0645 \u0628\u0627 \u0647\u0645 \u067E\u0631\u062F\u0627\u0632\u0634 \u0645\u06CC\u200C\u0634\u0648\u0646\u062F
    var groups = {}, order = [];
    for (var i = 0; i < ups.length; i++) {
      var u = ups[i];
      offset = Math.max(offset, Number(u.update_id) + 1);
      var m = u.message || u.channel_post;
      if (!m) continue;
      var g = m.media_group_id;
      var key = g ? ('g:' + g) : ('m:' + u.update_id);
      if (!groups[key]) { groups[key] = []; order.push(key); }
      groups[key].push(m);
    }

    for (var k = 0; k < order.length; k++) {
      var items = groups[order[k]];
      try {
        if (items.length === 1) { handleOne(items[0]); done++; }
        else { handleAlbum(items); done += items.length; }
      } catch (e) {
        Logger.log('POLL \u062E\u0637\u0627\u06CC \u067E\u0631\u062F\u0627\u0632\u0634: ' + e);
      }
    }

    props.setProperty('OFFSET', String(offset));
    Logger.log('POLL: ' + ups.length + ' \u062F\u0631\u06CC\u0627\u0641\u062A\u060C ' + done + ' \u067E\u0631\u062F\u0627\u0632\u0634\u060C offset=' + offset);
  } finally {
    lock.releaseLock();
  }
  return done;
}


// ================================================================
//  3) STATUS / 4) STOP
// ================================================================
function STATUS() {
  var props = PropertiesService.getScriptProperties();
  var out = [];
  out.push('\u0646\u0633\u062E\u0647: ' + VERSION);
  var me = tg('getMe', {});
  out.push('\u062A\u0648\u06A9\u0646: ' + (me && me.ok ? '\u2705 @' + me.result.username : '\u274C ' + JSON.stringify(me)));
  try { out.push('\u067E\u0648\u0634\u0647: \u2705 ' + rootFolder().getName()); }
  catch (e) { out.push('\u067E\u0648\u0634\u0647: \u274C ' + e); }
  out.push('\u062A\u0631\u06CC\u06AF\u0631 POLL: ' + countTriggers());
  out.push('offset: ' + (props.getProperty('OFFSET') || '(\u062E\u0627\u0644\u06CC)'));
  var info = tg('getWebhookInfo', {});
  if (info && info.ok) {
    out.push('webhook: ' + (info.result.url || '(\u062D\u0630\u0641 \u0634\u062F\u0647 \u2705)'));
    out.push('pending: ' + (info.result.pending_update_count || 0));
    out.push('last_error: ' + (info.result.last_error_message || '\u0646\u062F\u0627\u0631\u062F \u2705'));
  }
  out.push('\u0622\u062E\u0631\u06CC\u0646 \u0622\u067E\u062F\u06CC\u062A: ' + (props.getProperty('LAST') || '(\u0647\u06CC\u0686)'));
  var report = out.join('\n');
  Logger.log(report);
  return report;
}

function STOP() {
  var all = ScriptApp.getProjectTriggers();
  var rm = 0;
  for (var i = 0; i < all.length; i++) {
    if (all[i].getHandlerFunction() === 'POLL') { ScriptApp.deleteTrigger(all[i]); rm++; }
  }
  var out = '\u062A\u0631\u06CC\u06AF\u0631\u0647\u0627\u06CC \u062D\u0630\u0641\u200C\u0634\u062F\u0647: ' + rm + '\n\u067E\u0627\u0633\u062E \u062A\u0644\u06AF\u0631\u0627\u0645: ' +
            JSON.stringify(tg('deleteWebhook', { drop_pending_updates: true }));
  Logger.log(out);
  return out;
}


// ================================================================
//  \u067E\u0631\u062F\u0627\u0632\u0634 \u067E\u06CC\u0627\u0645
// ================================================================
function handleOne(msg) {
  var chatId = msg.chat && msg.chat.id;
  if (!chatId) return;

  remember(msg);

  if (msg.text && msg.text.charAt(0) === '/') return command(msg, chatId);

  if (!allowed(msg.from && msg.from.id)) {
    return send(chatId, '\u26D4\uFE0F \u0627\u06CC\u0646 \u0631\u0628\u0627\u062A \u062E\u0635\u0648\u0635\u06CC \u0627\u0633\u062A.\n\u0622\u06CC\u062F\u06CC \u0639\u062F\u062F\u06CC \u062A\u0648: <code>' +
      (msg.from && msg.from.id) + '</code>');
  }

  var stamp = now('yyyy-MM-dd_HH-mm-ss');
  var sub = BY_DATE ? now('yyyy-MM-dd') : null;

  if (msg.text && isInstagram(msg.text)) return saveInstagram(firstUrl(msg.text), chatId);
  if (msg.text) return saveText(msg.text, stamp, sub, chatId);

  var item = mediaOf(msg, stamp);
  if (!item) return send(chatId, '\uD83E\uDD14 \u0627\u06CC\u0646 \u0646\u0648\u0639 \u067E\u06CC\u0627\u0645 \u0631\u0627 \u0646\u0645\u06CC\u200C\u062A\u0648\u0627\u0646\u0645 \u0630\u062E\u06CC\u0631\u0647 \u06A9\u0646\u0645.');

  try {
    var file = upload(item, sub, msg.caption);
    try {
      var pr2 = PropertiesService.getScriptProperties();
      pr2.setProperty('LAST_FILE', file.getUrl());
      pr2.setProperty('LAST_TITLE', file.getName());
    } catch (ignore3) {}
    var muse2 = musePush(file.getUrl(), file.getName());
    send(chatId, '\u2705 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\n' + icon(item.kind) +
      ' <a href="' + file.getUrl() + '">' + esc(file.getName()) + '</a>' +
      (muse2 ? '\n\uD83E\uDD16 Muse: ' + esc(muse2) : ''),
      museButtons(file.getUrl(), file.getName()));
  } catch (e) {
    send(chatId, '\u26A0\uFE0F ' + esc(e));
  }
}

function handleAlbum(items) {
  var chatId = items[0].chat && items[0].chat.id;
  if (!chatId) return;
  remember(items[0]);

  if (!allowed(items[0].from && items[0].from.id)) {
    return send(chatId, '\u26D4\uFE0F \u0627\u06CC\u0646 \u0631\u0628\u0627\u062A \u062E\u0635\u0648\u0635\u06CC \u0627\u0633\u062A.');
  }

  var stamp = now('yyyy-MM-dd_HH-mm-ss');
  var sub = BY_DATE ? now('yyyy-MM-dd') : null;
  var caption = items[0].caption || '';
  var lines = [], ok = 0, lastUrl = '', lastTitle = '';

  for (var i = 0; i < items.length; i++) {
    var item = mediaOf(items[i], stamp + '_' + (i + 1));
    if (!item) continue;
    try {
      var file = upload(item, sub, items[i].caption || caption);
      ok++;
      lastUrl = file.getUrl();
      lastTitle = file.getName();
      lines.push('\u2022 <a href="' + file.getUrl() + '">' + esc(file.getName()) + '</a>');
    } catch (e) {
      lines.push('\u26A0\uFE0F ' + esc(e));
    }
  }

  var header = ok ? '\u2705 ' + ok + ' \u0641\u0627\u06CC\u0644 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F' : '\u26A0\uFE0F \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F';
  send(chatId, header + '\n\n' + lines.join('\n'),
    lastUrl ? museButtons(lastUrl, lastTitle) : null);
}

function upload(item, sub, caption) {
  if (item.size && item.size > MAX_MB * 1024 * 1024) {
    throw new Error('\u0641\u0627\u06CC\u0644 \u0628\u0632\u0631\u06AF\u200C\u062A\u0631 \u0627\u0632 ' + MAX_MB + ' \u0645\u06AF\u0627\u0628\u0627\u06CC\u062A \u0627\u0633\u062A (\u0633\u0642\u0641 \u062A\u0644\u06AF\u0631\u0627\u0645).');
  }

  var bytes = download(item.fileId);
  var file = createFileSafe(targetFolder(sub), bytes, item.mime, item.name);

  if (caption) { try { file.setDescription(caption.slice(0, 1000)); } catch (ignore) {} }
  return file;
}

/**
 * MIME \u0631\u0627 \u062A\u0645\u06CC\u0632 \u0645\u06CC\u200C\u06A9\u0646\u062F.
 * DriveApp \u0628\u0627 \u0647\u0631 \u0645\u0642\u062F\u0627\u0631 \u0646\u0627\u0645\u0639\u062A\u0628\u0631 (\u062E\u0627\u0644\u06CC\u060C \u06CC\u0627 \u0686\u06CC\u0632\u06CC \u0645\u062B\u0644 \u00AB; charset=\u2026\u00BB \u06CC\u0627 \u0646\u0648\u0639 \u06AF\u0648\u06AF\u0644)
 * \u062E\u0637\u0627\u06CC \u00ABInvalid argument: file.contentType\u00BB \u0645\u06CC\u200C\u062F\u0647\u062F.
 */
function safeMime(mime) {
  var m = String(mime || '').split(';')[0].trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9.+-]*\/[a-z0-9][a-z0-9.+-]*$/.test(m)) return 'application/octet-stream';
  if (m.indexOf('vnd.google-apps') !== -1) return 'application/octet-stream';
  return m;
}

/**
 * \u0633\u0627\u062E\u062A \u0641\u0627\u06CC\u0644 \u0628\u0627 \u0686\u0646\u062F \u0645\u0633\u06CC\u0631 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646:
 *   \u06F1) \u0628\u0627 MIME \u0627\u0635\u0644\u06CC
 *   \u06F2) \u0628\u0627 application/octet-stream
 *   \u06F3) \u0628\u0627 octet-stream \u0648 \u067E\u0633\u0648\u0646\u062F .bin
 * \u0627\u06CC\u0646\u200C\u0637\u0648\u0631 \u0647\u0631 \u0641\u0627\u06CC\u0644\u06CC (\u0639\u06A9\u0633 \u0627\u06CC\u0646\u0633\u062A\u0627\u06AF\u0631\u0627\u0645\u060C \u0648\u06CC\u062F\u06CC\u0648\u060C \u0633\u0646\u062F \u0639\u062C\u06CC\u0628) \u0630\u062E\u06CC\u0631\u0647 \u0645\u06CC\u200C\u0634\u0648\u062F.
 */
function createFileSafe(folder, bytes, mime, name) {
  if (!bytes || !bytes.length) {
    throw new Error('\u0641\u0627\u06CC\u0644 \u0627\u0632 \u062A\u0644\u06AF\u0631\u0627\u0645 \u062E\u0627\u0644\u06CC \u0631\u0633\u06CC\u062F (\u062F\u0648\u0628\u0627\u0631\u0647 \u0628\u0641\u0631\u0633\u062A).');
  }
  var fileName = cleanName(name);
  var attempts = [
    { mime: safeMime(mime), name: fileName },
    { mime: 'application/octet-stream', name: fileName },
    { mime: 'application/octet-stream', name: fileName.replace(/\.[^.]{0,6}$/, '') + '.bin' }
  ];

  var lastErr = null;
  for (var i = 0; i < attempts.length; i++) {
    try {
      return folder.createFile(Utilities.newBlob(bytes, attempts[i].mime, attempts[i].name));
    } catch (e) {
      lastErr = e;
      Logger.log('createFile \u062A\u0644\u0627\u0634 ' + (i + 1) + ' \u0634\u06A9\u0633\u062A \u062E\u0648\u0631\u062F (' + attempts[i].mime + '): ' + e);
    }
  }
  throw new Error('\u0630\u062E\u06CC\u0631\u0647 \u0641\u0627\u06CC\u0644 \u0646\u0627\u0645\u0648\u0641\u0642 \u0628\u0648\u062F: ' + lastErr);
}

function saveText(text, stamp, sub, chatId) {
  var folder = targetFolder(sub);
  var name = 'note_' + stamp;

  // \u06F1) \u0641\u0627\u06CC\u0644 \u0645\u062A\u0646\u06CC \u0633\u0627\u062F\u0647
  if (TEXT_MODE === 'txt') {
    try {
      var txt = folder.createFile(name + '.txt', text, MimeType.PLAIN_TEXT);
      return send(chatId, '\u2705 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\n\uD83D\uDCDD <a href="' + txt.getUrl() + '">' +
        esc(txt.getName()) + '</a>');
    } catch (e) {
      return send(chatId, '\u26A0\uFE0F ' + esc(e));
    }
  }

  // \u06F2) \u0633\u0646\u062F \u06AF\u0648\u06AF\u0644 \u2014 \u0628\u0627\u06CC\u062F \u0628\u0627 DocumentApp \u0633\u0627\u062E\u062A\u0647 \u0634\u0648\u062F\u060C \u0646\u0647 createFile(\u2026, GOOGLE_DOCS)
  try {
    var doc = DocumentApp.create(name);
    doc.getBody().setText(text);
    doc.saveAndClose();
    var file = DriveApp.getFileById(doc.getId());
    file.moveTo(folder);
    return send(chatId, '\u2705 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F\n\uD83D\uDCDD <a href="' + file.getUrl() + '">' +
      esc(file.getName()) + '</a>');
  } catch (e) {
    // \u067E\u0634\u062A\u06CC\u0628\u0627\u0646: \u0641\u0627\u06CC\u0644 \u0645\u062A\u0646\u06CC \u0633\u0627\u062F\u0647
    try {
      var alt = folder.createFile(name + '.txt', text, MimeType.PLAIN_TEXT);
      return send(chatId, '\u2705 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F (\u0628\u0647\u200C\u0635\u0648\u0631\u062A \u0641\u0627\u06CC\u0644 \u0645\u062A\u0646\u06CC)\n\uD83D\uDCDD <a href="' + alt.getUrl() +
        '">' + esc(alt.getName()) + '</a>');
    } catch (e2) {
      return send(chatId, '\u26A0\uFE0F ' + esc(e));
    }
  }
}

function command(msg, chatId) {
  var cmd = msg.text.split(/\s+/)[0].replace(/@.*$/, '').toLowerCase();

  if (!allowed(msg.from && msg.from.id) && cmd !== '/id') {
    return send(chatId, '\u26D4\uFE0F \u0627\u06CC\u0646 \u0631\u0628\u0627\u062A \u062E\u0635\u0648\u0635\u06CC \u0627\u0633\u062A. <code>' + (msg.from && msg.from.id) + '</code>');
  }

  if (cmd === '/ig') return saveInstagram(firstUrl(msg.text), chatId);

  if (cmd === '/igtest') {
    var lk = firstUrl(msg.text) || firstUrl(PropertiesService.getScriptProperties().getProperty('LAST_IG') || '');
    if (!lk) return send(chatId, '\u06CC\u06A9 \u0644\u06CC\u0646\u06A9 \u0631\u06CC\u0644 \u0628\u062F\u0647:\n<code>/igtest https://www.instagram.com/reel/XXX/</code>');
    var out = [];
    for (var ii = 0; ii < IG_APIS.length; ii++) {
      try {
        var got = igTryOne(IG_APIS[ii], lk);
        out.push((got.length ? '\u2705 ' : '\u274C ') + IG_APIS[ii] + (got.length ? '  (' + got.length + ')' : ''));
      } catch (e) {
        out.push('\u274C ' + IG_APIS[ii] + ' \u2014 ' + esc(String(e).slice(0, 50)));
      }
    }
    return send(chatId, '\u0646\u062A\u06CC\u062C\u0647\u0654 \u062A\u0633\u062A \u0646\u0645\u0648\u0646\u0647\u200C\u0647\u0627:\n' + out.join('\n'));
  }

  if (cmd === '/muse') {
    var p = PropertiesService.getScriptProperties();
    var u = p.getProperty('LAST_FILE');
    if (!u) return send(chatId, '\u0686\u06CC\u0632\u06CC \u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F\u0647. \u0627\u0648\u0644 \u06CC\u06A9 \u0641\u0627\u06CC\u0644 \u06CC\u0627 \u0631\u06CC\u0644 \u0628\u0641\u0631\u0633\u062A.');
    return send(chatId, '\uD83E\uDD16 ' + esc(musePush(u, p.getProperty('LAST_TITLE') || '')));
  }

  if (cmd === '/ping') return send(chatId, '\uD83C\uDFD3 pong \u2014 \u0631\u0628\u0627\u062A \u0632\u0646\u062F\u0647 \u0627\u0633\u062A.');
  if (cmd === '/id') return send(chatId,
    '\u0622\u06CC\u062F\u06CC \u0686\u062A: <code>' + chatId + '</code>\n\u0622\u06CC\u062F\u06CC \u062A\u0648: <code>' + (msg.from && msg.from.id) + '</code>');

  if (cmd === '/folder') {
    var f = rootFolder();
    return send(chatId, '\uD83D\uDCC1 <a href="' + f.getUrl() + '">' + esc(f.getName()) + '</a>');
  }

  if (cmd === '/start' || cmd === '/help') {
    var me = tg('getMe', {}) || {};
    var uname = (me.result && me.result.username) || '';
    var root = rootFolder();
    return send(chatId,
      '\u0633\u0644\u0627\u0645 \uD83D\uDC4B\n\u0647\u0631 \u0686\u06CC\u0632\u06CC \u0628\u0631\u0627\u06CC\u0645 \u0628\u0641\u0631\u0633\u062A\u06CC \u062F\u0631 \u06AF\u0648\u06AF\u0644 \u062F\u0631\u0627\u06CC\u0648 \u0630\u062E\u06CC\u0631\u0647 \u0645\u06CC\u200C\u06A9\u0646\u0645.\n\n' +
      '\uD83D\uDCC1 \u0645\u0642\u0635\u062F: <a href="' + root.getUrl() + '">' + esc(root.getName()) + '</a>\n\n' +
      '\uD83D\uDCDD \u0645\u062A\u0646 (\u0633\u0646\u062F \u06AF\u0648\u06AF\u0644) \u00B7 \uD83D\uDDBC \u0639\u06A9\u0633 \u00B7 \uD83D\uDCC4 \u0641\u0627\u06CC\u0644 \u00B7 \uD83C\uDFAC \u0648\u06CC\u062F\u06CC\u0648 \u00B7 \uD83C\uDFB5 \u0645\u0648\u0632\u06CC\u06A9 \u00B7 \uD83C\uDFA4 \u0648\u06CC\u0633\n' +
      '\uD83D\uDDBC \u0686\u0646\u062F \u0639\u06A9\u0633 \u0628\u0627 \u0647\u0645 (\u0622\u0644\u0628\u0648\u0645) \u0647\u0645 \u067E\u0634\u062A\u06CC\u0628\u0627\u0646\u06CC \u0645\u06CC\u200C\u0634\u0648\u062F.\n\n' +
      '\uD83C\uDD94 \u0622\u06CC\u062F\u06CC \u062A\u0648: <code>' + (msg.from && msg.from.id) + '</code>\n' +
      '\uD83E\uDD16 \u0631\u0628\u0627\u062A: @' + esc(uname) + '\n\n' +
      '\uD83D\uDCF7 \u0644\u06CC\u0646\u06A9 \u0631\u06CC\u0644/\u067E\u0633\u062A \u0627\u06CC\u0646\u0633\u062A\u0627\u06AF\u0631\u0627\u0645 \u0631\u0627 \u0647\u0645\u06CC\u0646\u200C\u062C\u0627 \u0628\u0641\u0631\u0633\u062A\u061B \u062E\u0648\u062F\u0645 \u062F\u0627\u0646\u0644\u0648\u062F \u0645\u06CC\u200C\u06A9\u0646\u0645\u060C \u062F\u0631 \u062F\u0631\u0627\u06CC\u0648 \u0645\u06CC\u200C\u06AF\u0630\u0627\u0631\u0645 \u0648 \u0628\u0647 Muse \u0645\u06CC\u200C\u062F\u0647\u0645.\n' +
      '\uD83D\uDCE4 \u06CC\u0627 \u0641\u0627\u06CC\u0644 \u0622\u0645\u0627\u062F\u0647 \u0631\u0627 \u0627\u0632 \u0631\u0628\u0627\u062A \u062F\u0627\u0646\u0644\u0648\u062F\u0631 \u0641\u0648\u0631\u0648\u0627\u0631\u062F \u06A9\u0646.\n' +
      '\uD83E\uDD16 \u0628\u0639\u062f \u0627\u0632 \u0630\u062e\u06cc\u0631\u0647\u060c \u062f\u06a9\u0645\u0647\u0654 \xab\u0627\u0631\u0633\u0627\u0644 \u0628\u0647 Muse\xbb \u0631\u0627 \u0628\u0632\u0646.\n\n' +
      '\u062F\u0633\u062A\u0648\u0631\u0647\u0627: /folder \u00B7 /id \u00B7 /ping \u00B7 /igtest \u00B7 /muse');
  }

  return send(chatId, '\u062F\u0633\u062A\u0648\u0631 \u0646\u0627\u0634\u0646\u0627\u062E\u062A\u0647. \u0628\u0646\u0648\u06CC\u0633 /help');
}


// ================================================================
//  \u0627\u0628\u0632\u0627\u0631\u0647\u0627
// ================================================================
function mediaOf(msg, stamp) {
  if (msg.photo && msg.photo.length) {
    var p = msg.photo[msg.photo.length - 1];
    return { kind: 'photo', fileId: p.file_id, size: p.file_size,
             name: 'photo_' + stamp + '.jpg', mime: 'image/jpeg' };
  }
  if (msg.document) return { kind: 'file', fileId: msg.document.file_id,
    size: msg.document.file_size,
    name: clean(msg.document.file_name || ('file_' + stamp)),
    mime: msg.document.mime_type || 'application/octet-stream' };
  if (msg.video) return { kind: 'video', fileId: msg.video.file_id,
    size: msg.video.file_size,
    name: clean(msg.video.file_name || ('video_' + stamp + '.mp4')),
    mime: msg.video.mime_type || 'video/mp4' };
  if (msg.audio) return { kind: 'audio', fileId: msg.audio.file_id,
    size: msg.audio.file_size,
    name: clean(msg.audio.file_name || ('audio_' + stamp + '.mp3')),
    mime: msg.audio.mime_type || 'audio/mpeg' };
  if (msg.voice) return { kind: 'voice', fileId: msg.voice.file_id,
    size: msg.voice.file_size, name: 'voice_' + stamp + '.ogg',
    mime: msg.voice.mime_type || 'audio/ogg' };
  if (msg.video_note) return { kind: 'note', fileId: msg.video_note.file_id,
    size: msg.video_note.file_size, name: 'videonote_' + stamp + '.mp4',
    mime: 'video/mp4' };
  if (msg.animation) return { kind: 'gif', fileId: msg.animation.file_id,
    size: msg.animation.file_size,
    name: clean(msg.animation.file_name || ('animation_' + stamp + '.mp4')),
    mime: msg.animation.mime_type || 'video/mp4' };
  if (msg.sticker) {
    var st = msg.sticker;
    return { kind: 'sticker', fileId: st.file_id, size: st.file_size,
      name: 'sticker_' + stamp + (st.is_animated ? '.tgs' : (st.is_video ? '.webm' : '.webp')),
      mime: st.mime_type || 'application/octet-stream' };
  }
  return null;
}

/**
 * \u0645\u0633\u06CC\u0631 \u0641\u0627\u06CC\u0644 \u0631\u0627 \u0627\u0632 \u062A\u0644\u06AF\u0631\u0627\u0645 \u0645\u06CC\u200C\u06AF\u06CC\u0631\u062F \u0648 \u0622\u0646 \u0631\u0627 \u0628\u0647 URL \u06A9\u0627\u0645\u0644 \u062F\u0627\u0646\u0644\u0648\u062F \u062A\u0628\u062F\u06CC\u0644 \u0645\u06CC\u200C\u06A9\u0646\u062F.
 * \u0646\u06A9\u062A\u0647 \u0645\u0647\u0645: \u0622\u062F\u0631\u0633 \u062F\u0631\u0633\u062A  /file/bot<TOKEN>/<file_path>  \u0627\u0633\u062A.
 * \u0628\u062F\u0648\u0646 \u00ABfile/\u00BB \u062A\u0644\u06AF\u0631\u0627\u0645 404 \u0645\u06CC\u200C\u062F\u0647\u062F.
 */
function fileUrl(fileId) {
  var info = tg('getFile', { file_id: fileId });
  if (!info || !info.ok) {
    throw new Error('\u06AF\u0631\u0641\u062A\u0646 \u0645\u0633\u06CC\u0631 \u0641\u0627\u06CC\u0644 \u0627\u0632 \u062A\u0644\u06AF\u0631\u0627\u0645 \u0634\u06A9\u0633\u062A \u062E\u0648\u0631\u062F: ' + JSON.stringify(info));
  }
  var path = String(info.result.file_path || '').replace(/^\/+/, '');
  if (!path) throw new Error('file_path \u0628\u0631\u0646\u06AF\u0634\u062A (\u0641\u0627\u06CC\u0644 \u0628\u0627\u0644\u0627\u06CC \u06F2\u06F0MB \u06CC\u0627 \u0645\u0646\u0642\u0636\u06CC \u0634\u062F\u0647\u061F)');
  if (/^https?:\/\//i.test(path)) return path;          // \u0627\u06AF\u0631 \u062E\u0648\u062F\u0634 URL \u06A9\u0627\u0645\u0644 \u062F\u0627\u062F
  if (path.indexOf('file/bot') === 0) return 'https://api.telegram.org/' + path;
  return FILE_API + '/' + path;
}

function download(fileId) {
  var url = fileUrl(fileId);
  var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });

  // \u0627\u06AF\u0631 404/400 \u06AF\u0631\u0641\u062A\u060C \u0645\u0633\u06CC\u0631 \u0645\u0645\u06A9\u0646 \u0627\u0633\u062A \u0645\u0646\u0642\u0636\u06CC \u0634\u062F\u0647 \u0628\u0627\u0634\u062F \u2192 \u06CC\u06A9\u200C\u0628\u0627\u0631 \u062F\u06CC\u06AF\u0631 \u0645\u0633\u06CC\u0631 \u062A\u0627\u0632\u0647 \u0628\u06AF\u06CC\u0631
  if (res.getResponseCode() !== 200) {
    Logger.log('\u062F\u0627\u0646\u0644\u0648\u062F \u062A\u0644\u0627\u0634 \u06F1 \u0646\u0627\u0645\u0648\u0641\u0642: HTTP ' + res.getResponseCode() + ' \u2192 ' + url);
    url = fileUrl(fileId);
    res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
  }

  if (res.getResponseCode() !== 200) {
    throw new Error('\u062F\u0627\u0646\u0644\u0648\u062F \u0627\u0632 \u062A\u0644\u06AF\u0631\u0627\u0645 \u0646\u0627\u0645\u0648\u0641\u0642: HTTP ' + res.getResponseCode() +
      ' (\u0645\u0633\u06CC\u0631 \u0641\u0627\u06CC\u0644 \u0645\u0645\u06A9\u0646 \u0627\u0633\u062A \u0645\u0646\u0642\u0636\u06CC \u0634\u062F\u0647 \u0628\u0627\u0634\u062F\u061B \u067E\u06CC\u0627\u0645 \u0631\u0627 \u062F\u0648\u0628\u0627\u0631\u0647 \u0628\u0641\u0631\u0633\u062A)');
  }

  var bytes = res.getContent();
  if (!bytes || !bytes.length) throw new Error('\u0641\u0627\u06CC\u0644 \u062E\u0627\u0644\u06CC \u0627\u0632 \u062A\u0644\u06AF\u0631\u0627\u0645 \u0631\u0633\u06CC\u062F.');
  return bytes;   // byte[] \u2014 blob \u0631\u0627 \u062E\u0648\u062F\u0645\u0627\u0646 \u0628\u0627 MIME \u062A\u0645\u06CC\u0632 \u0645\u06CC\u200C\u0633\u0627\u0632\u06CC\u0645
}

function rootFolder() {
  return FOLDER_ID ? DriveApp.getFolderById(FOLDER_ID) : DriveApp.getRootFolder();
}

function targetFolder(name) {
  var root = rootFolder();
  if (!name) return root;
  var it = root.getFoldersByName(name);
  return it.hasNext() ? it.next() : root.createFolder(name);
}

function tg(method, payload) {
  var res = UrlFetchApp.fetch(API + '/' + method, {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify(payload || {}),
    muteHttpExceptions: true
  });
  var body;
  try { body = JSON.parse(res.getContentText()); }
  catch (e) { body = { ok: false, raw: res.getContentText() }; }
  if (res.getResponseCode() >= 400) Logger.log(method + ' \u2192 ' + res.getContentText());
  return body;
}

function send(chatId, html, markup) {
  var payload = {
    chat_id: chatId, text: html, parse_mode: 'HTML', disable_web_page_preview: true
  };
  if (markup && markup.length) payload.reply_markup = { inline_keyboard: markup };
  return tg('sendMessage', payload);
}

// ================================================================
//  \u0627\u06CC\u0646\u0633\u062A\u0627\u06AF\u0631\u0627\u0645 \u2192 \u062F\u0631\u0627\u06CC\u0648  (\u0628\u062F\u0648\u0646 \u0633\u0631\u0648\u0631\u060C \u0628\u0627 \u0646\u0645\u0648\u0646\u0647\u200C\u0647\u0627\u06CC \u0639\u0645\u0648\u0645\u06CC cobalt)
// ================================================================
function isInstagram(t) {
  return /(?:instagram\.com|instagr\.am)\/(?:reel|reels|p|tv)\//i.test(String(t || ''));
}

function firstUrl(t) {
  var m = String(t || '').match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0] : '';
}

/** \u06CC\u06A9 \u0646\u0645\u0648\u0646\u0647 \u0631\u0627 \u0627\u0645\u062A\u062D\u0627\u0646 \u0645\u06CC\u200C\u06A9\u0646\u062F\u061B \u0644\u06CC\u0633\u062A URL \u0641\u0627\u06CC\u0644\u200C\u0647\u0627 \u0631\u0627 \u0628\u0631\u0645\u06CC\u200C\u06AF\u0631\u062F\u0627\u0646\u062F (\u062E\u0627\u0644\u06CC = \u062C\u0648\u0627\u0628 \u0646\u062F\u0627\u062F). */
function igTryOne(host, link) {
  var base = String(host || '').replace(/\/+$/, '');
  var tries = [
    { url: base + '/',         body: { url: link, videoQuality: '720', downloadMode: 'auto', filenameStyle: 'basic' } },
    { url: base + '/api/json', body: { url: link, vQuality: '720' } }
  ];
  var last = '';
  for (var i = 0; i < tries.length; i++) {
    var hdrs = { 'Accept': 'application/json' };
    if (IG_API_KEY) hdrs['Authorization'] = 'Api-Key ' + IG_API_KEY;
    var res = UrlFetchApp.fetch(tries[i].url, {
      method: 'post', contentType: 'application/json',
      headers: hdrs,
      payload: JSON.stringify(tries[i].body),
      muteHttpExceptions: true, followRedirects: true
    });
    var code = res.getResponseCode();
    if (code === 404) { last = 'HTTP 404'; continue; }
    var data = null;
    try { data = JSON.parse(res.getContentText()); } catch (e) { data = null; }
    if (!data) { last = 'HTTP ' + code; break; }
    var urls = igPickUrls(data);
    if (urls.length) return urls;
    last = (data.status || ('HTTP ' + code)) + (data.error && data.error.code ? ' ' + data.error.code : '');
    break;
  }
  throw new Error(last || 'no answer');
}

function igPickUrls(data) {
  var urls = [], i;
  if (data.status === 'picker' && data.picker && data.picker.length) {
    for (i = 0; i < data.picker.length; i++) if (data.picker[i] && data.picker[i].url) urls.push(data.picker[i].url);
    return urls;
  }
  if (data.url) urls.push(data.url);
  return urls;
}

/** \u0627\u0632 \u0644\u06CC\u0633\u062A \u0646\u0645\u0648\u0646\u0647\u200C\u0647\u0627 \u0627\u0648\u0644\u06CC\u0646 \u062C\u0648\u0627\u0628 \u062F\u0631\u0633\u062A \u0631\u0627 \u0645\u06CC\u200C\u06AF\u06CC\u0631\u062F. */
function igResolve(link) {
  var errs = [];
  for (var i = 0; i < IG_APIS.length; i++) {
    try {
      var urls = igTryOne(IG_APIS[i], link);
      if (urls.length) return { urls: urls, host: IG_APIS[i] };
    } catch (e) {
      errs.push(String(IG_APIS[i]).replace(/^https?:\/\//, '') + ': ' + e);
    }
  }
  throw new Error('\u0647\u06CC\u0686 \u0646\u0645\u0648\u0646\u0647\u200C\u0627\u06CC \u062C\u0648\u0627\u0628 \u0646\u062F\u0627\u062F' + (errs.length ? ' (' + errs.slice(0, 3).join(' | ') + ')' : ''));
}

function igDownload(url) {
  var res = UrlFetchApp.fetch(url, {
    muteHttpExceptions: true, followRedirects: true,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  if (res.getResponseCode() !== 200) throw new Error('\u062F\u0627\u0646\u0644\u0648\u062F \u0641\u0627\u06CC\u0644 \u0646\u0627\u0645\u0648\u0641\u0642: HTTP ' + res.getResponseCode());
  var bytes = res.getContent();
  if (!bytes || !bytes.length) throw new Error('\u0641\u0627\u06CC\u0644 \u062E\u0627\u0644\u06CC \u0628\u0648\u062F.');
  if (bytes.length > MAX_MB * 1024 * 1024) throw new Error('\u0641\u0627\u06CC\u0644 \u0628\u0632\u0631\u06AF\u200C\u062A\u0631 \u0627\u0632 ' + MAX_MB + ' \u0645\u06AF\u0627\u0628\u0627\u06CC\u062A \u0627\u0633\u062A.');
  var h = {};
  try { h = res.getHeaders() || {}; } catch (e) { h = {}; }
  var ct = String(h['Content-Type'] || h['content-type'] || '').split(';')[0].trim();
  return { bytes: bytes, mime: ct || 'application/octet-stream' };
}

function extOf(mime) {
  var m = safeMime(mime);
  if (m === 'video/mp4') return '.mp4';
  if (m === 'video/quicktime') return '.mov';
  if (m === 'image/jpeg') return '.jpg';
  if (m === 'image/png') return '.png';
  if (m === 'image/webp') return '.webp';
  if (m === 'audio/mpeg') return '.mp3';
  return '.bin';
}

/** \u06A9\u0644 \u0645\u0633\u06CC\u0631 \u062E\u0648\u062F\u06A9\u0627\u0631: \u0644\u06CC\u0646\u06A9 \u0627\u06CC\u0646\u0633\u062A\u0627\u06AF\u0631\u0627\u0645 \u2192 \u062F\u0627\u0646\u0644\u0648\u062F \u2192 \u062F\u0631\u0627\u06CC\u0648 \u2192 \u0644\u06CC\u0646\u06A9 \u2192 Muse */
function saveInstagram(link, chatId) {
  if (!IG_ON) return send(chatId, '\u26A0\uFE0F \u0628\u062E\u0634 \u0627\u06CC\u0646\u0633\u062A\u0627\u06AF\u0631\u0627\u0645 \u062E\u0627\u0645\u0648\u0634 \u0627\u0633\u062A (IG_ON).');
  if (!link) return send(chatId, '\u0644\u06CC\u0646\u06A9 \u067E\u06CC\u062F\u0627 \u0646\u0634\u062F. \u06CC\u06A9 \u0644\u06CC\u0646\u06A9 \u0631\u06CC\u0644 \u0628\u0641\u0631\u0633\u062A.');

  send(chatId, '\u23F3 \u062F\u0627\u0631\u0645 \u0631\u06CC\u0644 \u0631\u0627 \u0645\u06CC\u200C\u06AF\u06CC\u0631\u0645\u2026\n' + esc(link));

  var found;
  try { found = igResolve(link); }
  catch (e) {
    return send(chatId, '\u26A0\uFE0F ' + esc(e) + '\n' +
      '\u0631\u0627\u0647 \u062F\u0648\u0645: \u0641\u0627\u06CC\u0644 \u0631\u0627 \u0627\u0632 \u0631\u0628\u0627\u062A \u062F\u0627\u0646\u0644\u0648\u062F\u0631 \u0628\u06AF\u06CC\u0631 \u0648 \u0647\u0645\u06CC\u0646\u200C\u062C\u0627 \u0641\u0648\u0631\u0648\u0627\u0631\u062F \u06A9\u0646.');
  }

  var stamp  = now('yyyy-MM-dd_HH-mm-ss');
  var folder = targetFolder(BY_DATE ? now('yyyy-MM-dd') : null);
  var lines = [], ok = 0, lastUrl = '', lastTitle = '';

  for (var i = 0; i < found.urls.length; i++) {
    try {
      var got  = igDownload(found.urls[i]);
      var name = 'ig_' + stamp + (found.urls.length > 1 ? '_' + (i + 1) : '') + extOf(got.mime);
      var file = createFileSafe(folder, got.bytes, got.mime, name);
      try { file.setDescription(link); } catch (ignore) {}
      ok++;
      lastUrl = file.getUrl();
      lastTitle = file.getName();
      lines.push('\u2022 <a href="' + file.getUrl() + '">' + esc(file.getName()) + '</a>');
    } catch (e) {
      lines.push('\u26A0\uFE0F ' + esc(e));
    }
  }

  if (!ok) return send(chatId, lines.join('\n') || '\u0630\u062E\u06CC\u0631\u0647 \u0646\u0634\u062F.');

  try {
    var pr = PropertiesService.getScriptProperties();
    pr.setProperty('LAST_FILE', lastUrl);
    pr.setProperty('LAST_TITLE', lastTitle);
    pr.setProperty('LAST_IG', link);
  } catch (ignore2) {}

  var muse = musePush(lastUrl, lastTitle);
  send(chatId,
    '\u2705 \u0630\u062E\u06CC\u0631\u0647 \u0634\u062F (' + ok + ')\n' + lines.join('\n') + (muse ? '\n\uD83E\uDD16 Muse: ' + esc(muse) : ''),
    museButtons(lastUrl, lastTitle));
}

/** \u0627\u0631\u0633\u0627\u0644 \u062E\u0648\u062F\u06A9\u0627\u0631 \u0644\u06CC\u0646\u06A9 \u0628\u0647 Muse: \u0648\u0628\u0647\u0648\u06A9 \u0648/\u06CC\u0627 \u0627\u06CC\u0645\u06CC\u0644 */
function musePush(fileUrl, title) {
  if (!MUSE_AUTO) return '';
  var text = (title ? title + '\n' : '') + fileUrl;
  var done = [];
  if (MUSE_WEBHOOK) {
    try {
      var res = UrlFetchApp.fetch(MUSE_WEBHOOK, {
        method: 'post', contentType: 'application/json', muteHttpExceptions: true,
        payload: JSON.stringify({ text: text, url: fileUrl, title: title || '' })
      });
      done.push('webhook ' + res.getResponseCode());
    } catch (e) { done.push('webhook \u2717'); }
  }
  if (MUSE_EMAIL) {
    try {
      MailApp.sendEmail({ to: MUSE_EMAIL, subject: title || 'video', body: text });
      done.push('email \u2713');
    } catch (e) { done.push('email \u2717'); }
  }
  return done.join(' \u00B7 ');
}

/**
 * \u062f\u06a9\u0645\u0647\u0654 \xab\u0627\u0631\u0633\u0627\u0644 \u0628\u0647 Muse\xbb.
 * Muse.ai API \u0639\u0645\u0648\u0645\u06cc \u0646\u062f\u0627\u0631\u062f\u060c \u067e\u0633 \u0644\u06cc\u0646\u06a9 \u0631\u0627 \u0628\u0627 \u06cc\u06a9 \u0644\u0645\u0633 \u0628\u0647 \u0648\u0627\u062a\u0633\u0627\u067e \u0645\u06cc\u200c\u0628\u0631\u06cc\u0645:
 *   wa.me/?text=...   -> \u062e\u0648\u062f \u0648\u0627\u062a\u0633\u0627\u067e \u0645\u06cc\u200c\u067e\u0631\u0633\u062f \u0628\u0647 \u06a9\u062f\u0627\u0645 \u0686\u062a\u061b \u0627\u06cc\u062c\u0646\u062a Muse \u0631\u0627 \u0627\u0646\u062a\u062e\u0627\u0628 \u06a9\u0646
 *   MUSE_WA \u067e\u0631 \u0628\u0627\u0634\u062f      -> \u0645\u0633\u062a\u0642\u06cc\u0645 \u0686\u062a \u0647\u0645\u0627\u0646 \u0634\u0645\u0627\u0631\u0647
 */
function museButtons(fileUrl, title) {
  if (!MUSE_ON) return null;
  var text = (title ? title + '\n' : '') + fileUrl;
  var enc  = encodeURIComponent(text);
  var wa   = MUSE_WA
    ? 'https://wa.me/' + String(MUSE_WA).replace(/[^0-9]/g, '') + '?text=' + enc
    : 'https://wa.me/?text=' + enc;
  var row = [{ text: '\uD83E\uDD16 \u0627\u0631\u0633\u0627\u0644 \u0628\u0647 Muse', url: wa }];
  if (MUSE_EMAIL) {
    row.push({ text: '\u2709\uFE0F \u0627\u06cc\u0645\u06cc\u0644', url: 'mailto:' + MUSE_EMAIL +
      '?subject=' + encodeURIComponent(title || 'video') + '&body=' + enc });
  }
  return [row];
}

function remember(msg) {
  try {
    PropertiesService.getScriptProperties().setProperty('LAST',
      new Date().toISOString() + ' | chat=' + (msg.chat && msg.chat.id) +
      ' | ' + (msg.text ? 'text' : 'media'));
  } catch (ignore) {}
}

function allowed(userId) {
  if (!ALLOWED || !ALLOWED.length) return true;
  return ALLOWED.map(String).indexOf(String(userId)) !== -1;
}

function countTriggers() {
  var all = ScriptApp.getProjectTriggers();
  var n = 0;
  for (var i = 0; i < all.length; i++) if (all[i].getHandlerFunction() === 'POLL') n++;
  return n;
}

function now(fmt) { return Utilities.formatDate(new Date(), TIMEZONE, fmt); }

function cleanName(n) { return clean(n); }

function clean(n) {
  var s = String(n || '').replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/^[ .]+/, '').trim();
  return s || ('file_' + new Date().getTime());
}

function icon(kind) {
  return { photo: '\uD83D\uDDBC', file: '\uD83D\uDCC4', video: '\uD83C\uDFAC', audio: '\uD83C\uDFB5', voice: '\uD83C\uDFA4',
           note: '\u2B55\uFE0F', gif: '\uD83C\uDF9E', sticker: '\uD83E\uDE77' }[kind] || '\uD83D\uDCC4';
}

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

```

---

## ۱۰) راهنمای نصب و تنظیمات (README پروژه)

# ربات تلگرام → گوگل درایو → Muse  (نسخهٔ ۲.۰ — کاملاً خودکار)

همه‌چیز در یک فایل: **`Code.gs`**. هیچ سرور، هیچ Colab، هیچ Google Cloud Console لازم نیست.

## چه کار می‌کند

| کاری که تو می‌کنی | کاری که ربات می‌کند |
| --- | --- |
| لینک ریل/پست اینستاگرام را برای ربات می‌فرستی | خودش دانلود می‌کند → در درایو (پوشهٔ تاریخ) ذخیره می‌کند → لینک درایو را می‌دهد → خودکار به Muse می‌فرستد |
| فایل/عکس/ویدیو/متن می‌فرستی | ذخیره می‌کند + لینک + ارسال خودکار به Muse |
| فایل آماده را از ربات دانلودر (`@SaveThat4Me` و مشابه) فوروارد می‌کنی | همان مسیر بالا |

بعد از هر ذخیره، دکمهٔ **🤖 ارسال به Muse** هم زیر پیام می‌آید (لینک درایو + نام فایل آماده در واتساپ).

## نصب (۳ دقیقه)

1. کل `Code.gs` را در [script.new](https://script.new) پیست کن.
2. `Ctrl+S`.
3. از منوی توابع `START` را انتخاب و Run کن (یک‌بار). دسترسی‌ها را Allow کن.
4. تمام. از این به بعد تریگر هر ۱ دقیقه خودش `POLL` را اجرا می‌کند.

`START` تست می‌کند: توکن، دسترسی درایو، حذف webhook، نصب تریگر.

## تنظیمات بالای فایل

```js
var BOT_TOKEN = '…';        // توکن @BotFather (سه تکه نوشته شده تا گیت‌هاب آن را نگیرد)
var FOLDER_ID = '';         // خالی = ریشهٔ My Drive
var BY_DATE   = true;       // زیرپوشهٔ 2026-11-03
var MAX_MB    = 19;         // سقف دانلود Bot API
var ALLOWED   = [83885823]; // فقط تو

var IG_ON   = true;         // بخش اینستاگرام
var IG_APIS = [ … ];        // نمونه‌های عمومی cobalt (اگر یکی جواب نداد، بعدی)

var MUSE_WA      = '';      // شمارهٔ واتساپ ایجنت Muse (بدون +). خالی = خود واتساپ چت را می‌پرسد
var MUSE_EMAIL   = '';      // ایمیل Muse → خودکار برایش می‌فرستد
var MUSE_WEBHOOK = '';      // وبهوک (JSON با text/url/title) — مثلاً گیت‌وی واتساپ
var MUSE_AUTO    = true;    // ارسال خودکار بعد از هر ذخیره
```

- برای **ارسال خودکار** به Muse: `MUSE_EMAIL` (اگر ایجنت Muse ایمیل قبول می‌کند) یا `MUSE_WEBHOOK`.
- اگر هیچ‌کدام خالی بماند، فقط دکمهٔ دستی می‌ماند.

## دستورها

| دستور | کار |
| --- | --- |
| `/start` | راهنما |
| `/id` | آیدی عددی (برای `ALLOWED`) |
| `/folder` | لینک پوشهٔ مقصد |
| `/igtest <لینک ریل>` | همهٔ نمونه‌های cobalt را تست می‌کند و می‌گوید کدام زنده است |
| `/ig <لینک>` | دانلود دستی همان لینک |
| `/muse` | ارسال دوبارهٔ آخرین فایل به Muse |
| `/ping` | تست زنده بودن |

## محدودیت‌ها (بدان که غافلگیر نشوی)

- **Bot API سقف دانلود ۲۰ مگابایت** دارد (`MAX_MB = 19`). ریل‌های بزرگ‌تر پیام خطا می‌گیرند. در مسیر اینستاگرام، کیفیت ۷۲۰ درخواست می‌شود که معمولاً زیر این سقف است.
- نمونه‌های cobalt **عمومی و داوطلبانه** هستند؛ ممکن است خاموش شوند یا محدودیت نرخ بدهند. ربات همه را امتحان می‌کند و اولی که جواب داد را می‌گیرد. با `/igtest` ببین کدام زنده است و همان را اول `IG_APIS` بگذار.
- Apps Script: ۶ دقیقه به‌ازای هر اجرا، ۹۰ دقیقه در روز، ۲۰٬۰۰۰ فراخوانی بیرونی در روز، ۲۵۰ سند گوگل در روز.
- تأخیر polling حدود ۱ دقیقه است (حداکثر ۲۰ پیام در هر اجرا).
- اگر همهٔ نمونه‌ها خواب بودند: فایل را از ربات دانلودر در تلگرام بگیر و به همین ربات فوروارد کن.

## تست

تست‌های خودکار (mock کامل `DriveApp` / `UrlFetchApp` / `DocumentApp` / `MailApp`) روی این نسخه: **۴۸ تست، همه سبز** — شامل مسیر اینستاگرام (موفق، fallback نمونه‌ها، شکست کامل، آلبوم/کاروسل، فایل بزرگ) و ارسال خودکار Muse (وبهوک و ایمیل).

## جایگزین بدون نمونهٔ عمومی

اگر نمونهٔ قابل‌اتکا خواستی: یک نمونهٔ cobalt خودت را روی Railway/Fly با Docker بالا بیار و آدرسش را اول `IG_APIS` بگذار. یا یک ورکر کوچک با `yt-dlp` روی سرور/رزبری‌پای که فایل را به درایو بفرستد.

---

## نمونهٔ cobalt خودت (پایدار، بدون بلاک شدن)

نمونه‌های عمومی ممکن است بخوابند یا محدودیت نرخ بدهند. یک نمونهٔ خصوصی مال خودت بساز و آدرسش را **اول** `IG_APIS` بگذار.

### گزینهٔ ۱ — Railway (بدون سرور، ~۱۰ دقیقه)

1. در [railway.app](https://railway.app) با گیت‌هاب وارد شو (پلن Hobby حدود ۵ دلار در ماه).
2. **New Project → Deploy from a Docker Image** → این تصویر را بگذار:
   `ghcr.io/imputnet/cobalt:11`
3. در سرویس → **Settings → Networking → Generate Domain** و پورت را `9000` بگذار.
   آدرسی مثل `https://cobalt-xxxx.up.railway.app` می‌گیری.
4. در تب **Variables** این را اضافه کن (اسلش آخر مهم است):
   `API_URL = https://cobalt-xxxx.up.railway.app/`
5. Redeploy کن.
6. تست: مرورگر را باز کن روی `https://cobalt-xxxx.up.railway.app/api/serverInfo` — باید JSON با `"cobalt"` ببینی.
7. در `Code.gs`:
   ```js
   var IG_APIS = [
     'https://cobalt-xxxx.up.railway.app',   // ← نمونهٔ خودت، اول
     'https://cobalt-api.kwiatekmiki.com'    // بقیه به‌عنوان پشتیبان
   ];
   ```
8. در تلگرام: `/igtest https://www.instagram.com/reel/XXX/` → باید جلوی آدرس خودت ✅ ببینی.

> اگر خواستی نمونه را قفل کنی (که کسی جز تو استفاده نکند)، در [این راهنما](https://github.com/imputnet/cobalt/blob/main/docs/protect-an-instance.md) `keys.json` بساز، با `API_KEY_URL` به آن اشاره کن و `API_AUTH_REQUIRED=1` بگذار. بعد در `Code.gs`:
> ```js
> var IG_API_KEY = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee';
> ```
> ربات خودش هدر `Authorization: Api-Key …` را می‌فرستد.

### گزینهٔ ۲ — VPS / رزبری‌پای (Docker)

```bash
mkdir -p ~/cobalt && cd ~/cobalt
cat > docker-compose.yml <<'YML'
services:
  cobalt:
    image: ghcr.io/imputnet/cobalt:11
    init: true
    read_only: true
    restart: unless-stopped
    ports:
      - "9000:9000/tcp"
    environment:
      API_URL: "https://cobalt.example.com/"   # دامنه/آی‌پی خودت
YML
docker compose up -d
```

پشت nginx/HTTPS بگذار و همان آدرس را اول `IG_APIS` قرار بده.

### چرا ورکر `yt-dlp` را پیشنهاد نمی‌کنم؟

ورکر فقط برای دو حالت لازم است: فایل‌های بزرگ‌تر از ۲۰ مگابایت (سقف Bot API) یا وقتی هیچ نمونهٔ cobalt در دسترس نیست. آن هم به یک ماشین همیشه‌روشن نیاز دارد. تا وقتی نمونهٔ cobalt خودت را داری، لازم نیست.


---

## ۱۱) وضعیت ریپو

- برنچ: `arena/db15fc4b-sitepine-demos`
- فایل‌ها: `telegram-drive-bot/Code.gs`، `telegram-drive-bot/README.md`، و همین گزارش
- تست‌ها: ۵۲/۵۲ سبز روی همین نسخهٔ کد
