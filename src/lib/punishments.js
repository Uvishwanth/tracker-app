export const PUNISHMENTS = [
  // ── Physical Discipline (Firm but Fair) ──────────
  "🧘 24 rounds of Surya Namaskar with focus.",
  "🏋️ 100 Uthak-Baithak (Squats) immediately.",
  "🤸 5-minute Wall Sit. Stay strong.",
  "🧘‍♂️ 30-minute Pranayama & Meditation session.",
  "🏃 Run 5km at a steady pace. No headphones.",
  "🧗 100 Mountain Climbers.",
  "🦶 4-minute Plank. Maintain a flat back.",
  "🦵 60 Lunges (30 per leg).",
  "🚶 30-minute brisk walk after your next meal.",
  "🧘‍♀️ Sit in Vajrasana for 15 minutes after dinner.",

  // ── Practical Chores (Discipline) ─────────────
  "🧹 Sweep and mop your entire room/PG floor thoroughly.",
  "💨 Clean the ceiling fan and the window panes in your room.",
  "🧺 Hand-wash your most used 5 items of clothing today.",
  "👟 Deep clean and scrub your primary pair of shoes.",
  "🗄️ Re-organize your entire wardrobe/cupboard neatly.",
  "🧼 Clean the entire bathroom — tiles, mirror, and bucket.",
  "🛏️ Change your bedsheets and pillow covers right now.",
  "🍽️ Wash all the dishes in the sink, even if they aren't yours.",
  "💻 Clean your laptop, phone screen, and desk to a shine.",
  "🗃️ Sort through all your loose papers and files.",

  // ── Mental & Mindset (Indian Focus) ─────────
  "🤐 Moun Vrat: Total silence for the next 4 hours. No talking or texting.",
  "📖 Read 15 pages of a self-improvement or philosophy book.",
  "✍️ Write 'Discipline is my path to freedom' 100 times in a diary.",
  "📝 Write a 500-word reflection on 'Why I let myself down today'.",
  "🧐 Sit in silence for 30 minutes. No phone, no music.",
  "👵 Call a family member you haven't spoken to recently and just listen.",
  "🧠 List 25 things you are grateful for. Be specific.",
  "📉 Calculate how much productive time you lost today due to this relapse.",
  "📜 Learn 10 new words and write their meanings and usage.",
  "✒️ Write 3 pages of neat handwriting about your long-term goals.",

  // ── Diet & Lifestyle Deprivation ──────────────
  "☕ No Chai/Coffee for the next 48 hours. Only water or nimbu-paani.",
  "🌶️ Eat a simple meal (Dal-Chawal or Khichdi) without pickle/extra spice for today.",
  "🍫 No sugar, sweets, or junk food for the next 3 days.",
  "📱 No Smartphone use after 8 PM for the next 2 days.",
  "🔌 No Instagram Reels or YouTube for the next 24 hours.",
  "📺 No movies or series for the next 3 days.",
  "🥤 Zero cold drinks or sugary beverages for the next 4 days.",
  "🥘 No outside food (Swiggy/Zomato) for the next 4 days.",
  "🥛 Drink 3 litres of water every day for the next 2 days.",
  "🛌 Sleep on the floor (with a thin mat/chatai) for tonight.",

  // ── Reset & Refocus Tasks ───────────────
  "🧩 Solve two Sudoku puzzles at 'Medium' difficulty.",
  "📅 Plan your entire day tomorrow in 30-minute intervals.",
  "🧹 Organize your computer Desktop and clear out the Downloads folder.",
  "📧 Clear your email inbox to zero by deleting/archiving old mail.",
  "📵 Keep your phone in a drawer for 4 hours while you focus on work.",
  "🚶‍♂️ Go for a 20-minute walk at sunrise without any music.",
  "🧘 20 minutes of silent meditation in a dark room.",
  "🗑️ Find 10 items you don't use and organize them for donation.",
  "🪞 Look in the mirror for 10 mins and acknowledge your mistakes.",
  "🦁 30 Pushups + 30 Squats + 30 Crunches. The basic reset."
];

export function getRandomPunishment() {
  return PUNISHMENTS[Math.floor(Math.random() * PUNISHMENTS.length)];
}
