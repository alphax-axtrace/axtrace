/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],

  theme: {
    extend: {},
  },

  safelist: [
    // text
    "text-white",
    "text-slate-800",

    // 🟢 assigned
    "bg-[#3f9442]",
    "border-[#3f9442]",

    // 🟩 OFF
    "bg-[#8fa9a0]",
    "border-[#8fa9a0]",

    // 🔵 SCHOOL
    "bg-[#4b5fb3]",
    "border-[#4b5fb3]",

    // 🔵 STANDBY
    "bg-[#5b5bd6]",
    "border-[#5b5bd6]",

    // 🟫 outlet / training
    "bg-[#a68b6b]",
    "border-[#a68b6b]",
    "bg-[#9b8f86]",
    "border-[#9b8f86]",

    // 🟣 leave
    "bg-[#6f63c6]",
    "border-[#6f63c6]",
    "bg-[#9b59b6]",
    "border-[#9b59b6]",

    // 🔴 critical
    "bg-[#ef5a5a]",
    "border-[#ef5a5a]",

    // 🟠 issues
    "bg-[#f28c48]",
    "border-[#f28c48]",

    // 🟡 first day
    "bg-[#c89b5b]",
    "border-[#c89b5b]",

    // 🟢 overtime
    "bg-[#3fa34d]",
    "border-[#3fa34d]",

    // 🟢 teal
    "bg-[#14b8a6]",
    "border-[#14b8a6]",

    // 🔵 misc
    "bg-[#4a67c2]",
    "border-[#4a67c2]",
    "bg-[#5aa7c7]",
    "border-[#5aa7c7]",
  ],

  plugins: [],
};