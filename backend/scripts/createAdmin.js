"use strict";

/**
 * scripts/createAdmin.js
 * ------------------------------------------------------------
 * İlk admin istifadəçini yaradır (və ya mövcud istifadəçini admin edir).
 *
 * Niyə skript? Qeydiyyat endpoint-i həmişə "user" rolu verir (body-dəki
 * role silinir), adminləri isə yalnız başqa admin təyin edə bilər. Deməli,
 * İLK admini API ilə yaratmaq mümkün deyil — bu skript həmin problemi həll edir.
 *
 * İstifadə:
 *   npm run create-admin -- --email admin@example.com --password Admin12345 --name "Admin"
 *   ("--" npm-ə deyir ki, sonrakı parametrləri skriptə ötürsün)
 *
 * Davranış:
 *  - e-poçt artıq varsa  → həmin istifadəçi admin və aktiv edilir (şifrə DƏYİŞMİR)
 *  - e-poçt yoxdursa     → yeni admin yaradılır (--password mütləqdir)
 *
 * Qeyd: burada yalnız şifrənin uzunluğu (min. 8) yoxlanılır — validators/common.js-dəki
 * "hərf + rəqəm" qaydası tətbiq olunmur. Güclü şifrə seçin.
 */

const { parseArgs } = require("node:util"); // Node-un daxili CLI parametr analizatoru
const mongoose = require("mongoose");
const config = require("../config/env"); // config.env oxunur və yoxlanılır
const User = require("../models/User");

async function main() {
  // Terminal parametrlərini oxu: --email, --password, --name
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      password: { type: "string" },
      name: { type: "string", default: "Admin" },
    },
  });

  // Modeldə olduğu kimi normallaşdır (lowercase), yoxsa axtarış tapmaya bilər
  const email = values.email?.trim().toLowerCase();
  if (!email) throw new Error("--email is required");

  // Sadə bağlantı (retry-siz): skript bir dəfəlik işdir
  await mongoose.connect(config.mongo.uri, { serverSelectionTimeoutMS: 5000 });

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = User.ROLES.ADMIN;
    existing.isActive = true;
    await existing.save();
    // CLI skriptidir — burada console.log məqsədəuyğundur (logger yox)
    console.log(`✔ Existing user ${email} is now an admin`);
    return;
  }

  if (!values.password || values.password.length < 8) {
    throw new Error("--password is required for a new user (min 8 characters)");
  }

  // Şifrə User modelinin pre("save") hook-u ilə hash-lənir
  await User.create({
    name: values.name,
    email,
    password: values.password,
    role: User.ROLES.ADMIN,
  });
  console.log(`✔ Admin user created: ${email}`);
}

main()
  .catch((err) => {
    console.error(`✖ ${err.message}`);
    // process.exit(1) yox, exitCode: finally bloku (disconnect) işləyib bitsin,
    // sonra proses 1 kodu ilə (xəta) çıxsın
    process.exitCode = 1;
  })
  // Bağlantı açıq qalsa, Node prosesi bitməz — həmişə bağlayırıq
  .finally(() => mongoose.disconnect());
