/**
 * config/database.js
 * ------------------------------------------------------------
 * MongoDB bağlantısını idarə edən modul (Mongoose vasitəsilə).
 *
 * Bu fayldakı funksiyalar:
 *  - connectDB()     — server başlayanda bazaya qoşulur. Alınmasa, artan
 *                      fasilələrlə (exponential backoff) yenidən cəhd edir.
 *                      Məs. Docker-də baza serverdən bir neçə saniyə gec
 *                      qalxsa, tətbiq çökmür — gözləyib yenidən yoxlayır.
 *  - disconnectDB()  — server dayananda (graceful shutdown) bağlantını
 *                      səliqəli bağlayır.
 *  - isDBConnected() — "baza hazırdırmı?" sualına cavab verir
 *                      (GET /health/ready bunu istifadə edir).
 *
 * Əlavə olaraq:
 *  - Connection pool və timeout-lar qurulur — sorğular sonsuza qədər
 *    "asılı" qalmır.
 *  - Bağlantı hadisələri (disconnected / reconnected / error) loglanır.
 *
 * Kim istifadə edir: app.js (start və shutdown), routers/health.js
 */

const mongoose = require("mongoose");
const config = require("./env"); // yoxlanmış konfiqurasiya (MONGO_URI buradan gəlir)
const logger = require("./logger"); // console.log əvəzinə strukturlu logger

// strictQuery: filtrdə sxemdə OLMAYAN sahə varsa, Mongoose onu sorğudan atır.
// Bu, Mongoose versiyaları arasında davranış dəyişməsin deyə açıq yazılıb.
mongoose.set("strictQuery", true);

// İlk qoşulma üçün maksimum cəhd sayı. 5-ci cəhd də alınmasa, xəta atılır
// və app.js serveri ümumiyyətlə işə salmır.
const MAX_RETRIES = 5;

// İki cəhd arasındakı gözləmənin yuxarı həddi (15 saniyə)
const MAX_DELAY_MS = 15_000;

// MongoDB driver-inin bağlantı parametrləri
const connectionOptions = {
  maxPoolSize: 20, // eyni anda maksimum 20 açıq bağlantı (paralel sorğular bunları bölüşür)
  minPoolSize: 2, // ən azı 2 bağlantı hər zaman açıq saxlanılır — ilk sorğu gözləmir
  serverSelectionTimeoutMS: 5_000, // DB tapılmasa 5 san sonra xəta (donma yox)
  socketTimeoutMS: 45_000, // 45 san cavab gəlməyən soketi bağla (ilişib qalmış sorğu)
  heartbeatFrequencyMS: 10_000, // driver hər 10 san serverin "sağ" olub-olmadığını yoxlayır
};

// Hadisə dinləyiciləri yalnız BİR dəfə qoşulsun deyə bayraq.
// (Yoxsa connectDB hər dəfə çağırılanda eyni log iki-üç dəfə yazılardı.)
let listenersAttached = false;

/**
 * Mongoose bağlantısının hadisələrini loglayır.
 *
 *  - "disconnected" — bağlantı qopdu (şəbəkə problemi, Atlas restart və s.)
 *  - "reconnected"  — Mongoose bağlantını ÖZÜ bərpa etdi
 *  - "error"        — bağlantı zamanı xəta baş verdi
 *
 * Qopan bağlantını bərpa etmək üçün bizim heç nə etməyimizə ehtiyac yoxdur —
 * Mongoose bunu avtomatik edir. Biz sadəcə nə baş verdiyini loglarda görürük.
 */
function attachConnectionListeners() {
  if (listenersAttached) return; // artıq qoşulubsa, təkrar etmə
  listenersAttached = true;

  const { connection } = mongoose; // default (tək) bağlantı obyekti
  connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
  connection.on("reconnected", () => logger.info("MongoDB reconnected"));
  connection.on("error", (err) =>
    logger.error({ err }, "MongoDB connection error"),
  );
}

/**
 * Verilən millisaniyə qədər gözləyən köməkçi funksiya.
 * İstifadə: `await sleep(2000)` → 2 saniyə fasilə.
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * MongoDB-yə qoşulur; alınmasa yenidən cəhd edir (retry).
 *
 * Cəhdlər arası gözləmə = 1000 * 2^cəhd millisaniyə (maks. 15 san):
 *   1-ci uğursuz cəhddən sonra → 2 san
 *   2-ci → 4 san, 3-cü → 8 san, 4-cü → 15 san
 *   5-ci uğursuz cəhd → xəta yuxarı atılır (app.js serveri dayandırır)
 *
 * @returns {Promise<import("mongoose").Connection>} aktiv bağlantı
 * @throws  5 cəhddən sonra da qoşulmaq alınmasa — sonuncu xəta
 */
async function connectDB() {
  // Şərtsiz for dövrü: dövrdən yalnız `return` (uğur) və ya `throw` (son cəhd) ilə çıxılır
  for (let attempt = 1; ; attempt += 1) {
    try {
      await mongoose.connect(config.mongo.uri, connectionOptions);
      attachConnectionListeners(); // ilk uğurlu qoşulmadan sonra (retry zamanı səs-küy olmasın)
      logger.info(
        { host: mongoose.connection.host, db: mongoose.connection.name },
        "MongoDB connected",
      );
      return mongoose.connection;
    } catch (err) {
      // Yalnız mesajı loglayırıq — tam stack hər cəhddə terminalı doldurmasın
      logger.error(
        { err: { message: err.message }, attempt },
        "MongoDB connection attempt failed",
      );
      if (attempt >= MAX_RETRIES) throw err; // cəhdlər bitdi → imtina et

      // Exponential backoff: gözləmə hər dəfə iki qat artır, amma 15 san-dən çox olmur
      const delay = Math.min(1000 * 2 ** attempt, MAX_DELAY_MS);
      logger.info(`Retrying MongoDB connection in ${delay / 1000}s...`);
      await sleep(delay);
    }
  }
}

/**
 * Bağlantını səliqəli bağlayır (graceful shutdown zamanı app.js çağırır).
 * readyState dəyərləri: 0 = bağlı deyil, 1 = qoşulub, 2 = qoşulur, 3 = ayrılır.
 * Bağlantı onsuz da bağlıdırsa (0), heç nə etmirik.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    logger.info("MongoDB connection closed");
  }
}

/**
 * Baza hazırdırmı? (readyState === 1 → qoşulub)
 * GET /health/ready bunu yoxlayır: false olsa 503 qaytarır və load balancer
 * bu instansiyaya trafik göndərməyi dayandırır.
 */
function isDBConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDB, disconnectDB, isDBConnected };
