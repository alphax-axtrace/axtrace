/* ======================================================================
   scripts/hash.js

   PURPOSE
   ----------------------------------------------------------------------
   Utility script to generate a bcrypt hash for a given password.

   This is used for:
   - seeding test users
   - generating secure password hashes for local / staging environments
   - quick manual hashing during development

   Usage:
   - update the password value below
   - run: node scripts/hash.js

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-06
   - ADD: initial bcrypt hash utility script
   - ALIGN: convert require() to ES module import (lint compliant)
   - KEEP: simple CLI output for developer usage
   ====================================================================== */

import * as bcrypt from "bcryptjs";

async function run() {
  const password = "axtracePwd123$"; // 👈 change this

  const hash = await bcrypt.hash(password, 10);

  console.log("\nPassword:", password);
  console.log("Hash:\n", hash, "\n");
}

run();