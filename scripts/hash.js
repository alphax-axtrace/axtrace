const bcrypt = require("bcryptjs");

async function run() {
  const password = "axtracePwd123$"; // 👈 change this

  const hash = await bcrypt.hash(password, 10);

  console.log("\nPassword:", password);
  console.log("Hash:\n", hash, "\n");
}

run();