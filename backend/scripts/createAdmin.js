"use strict";

/**
 * scripts/createAdmin.js
 * ------------------------------------------------------------
 * İlk admin istifadəçini yaradır (və ya mövcud istifadəçini admin edir).
 *
 * İstifadə:
 *   npm run create-admin -- --email admin@example.com --password Admin12345 --name "Admin"
 */

const { parseArgs } = require("node:util");
const mongoose = require("mongoose");
const config = require("../config/env");
const User = require("../models/User");

async function main() {
  const { values } = parseArgs({
    options: {
      email: { type: "string" },
      password: { type: "string" },
      name: { type: "string", default: "Admin" },
    },
  });

  const email = values.email?.trim().toLowerCase();
  if (!email) throw new Error("--email is required");

  await mongoose.connect(config.mongo.uri, { serverSelectionTimeoutMS: 5000 });

  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = User.ROLES.ADMIN;
    existing.isActive = true;
    await existing.save();
    console.log(`✔ Existing user ${email} is now an admin`);
    return;
  }

  if (!values.password || values.password.length < 8) {
    throw new Error("--password is required for a new user (min 8 characters)");
  }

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
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
