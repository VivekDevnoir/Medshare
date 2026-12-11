import bcrypt from "bcryptjs";

const day = (offset) => {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
};

const PASSWORD = "demo1234";

export async function seed(conn, { force = false } = {}) {
  const [[countRow]] = await conn.query("SELECT COUNT(*) AS n FROM users");
  if (Number(countRow.n) > 0 && !force) {
    return { skipped: true, reason: "Database already contains data." };
  }

  if (force) {
    await conn.query("SET FOREIGN_KEY_CHECKS = 0");
    for (const table of [
      "account_badges",
      "ledger_entries",
      "reward_accounts",
      "reward_items",
      "badges",
      "medicine_destinations",
      "medicine_requests",
      "patients",
      "consultations",
      "volunteers",
      "medicines",
      "destinations",
      "users",
    ]) {
      await conn.query(`TRUNCATE TABLE \`${table}\``);
    }
    await conn.query("SET FOREIGN_KEY_CHECKS = 1");
  }

  const hash = await bcrypt.hash(PASSWORD, 10);
  const insertUser = async (name, email, role, city, phone) => {
    const [r] = await conn.query(
      "INSERT INTO users (name, email, password_hash, role, city, phone) VALUES (?, ?, ?, ?, ?, ?)",
      [name, email, hash, role, city, phone]
    );
    return r.insertId;
  };

  const demoId = await insertUser("Anita Sharma", "demo@medshare.org", "admin", "Pune", "+91 98220 11001");
  const donorId = await insertUser("Vikram Rao", "donor@medshare.org", "donor", "Pune", "+91 98220 11002");
  const volunteerUserId = await insertUser("Rahul Kulkarni", "volunteer@medshare.org", "volunteer", "Pune", "+91 98220 11003");
  const ngoId = await insertUser("Sahyog Foundation", "ngo@medshare.org", "ngo", "Mumbai", "+91 98220 11004");

  // ---------------------------------------------------------------- destinations
  const dest = {};
  for (const name of ["NGO", "Government", "Patient"]) {
    const [r] = await conn.query("INSERT INTO destinations (name) VALUES (?)", [name]);
    dest[name] = r.insertId;
  }

  // -------------------------------------------------------------------- medicines
  const medicines = [
    {
      name: "Metformin SR", generic: "Metformin hydrochloride", strength: "500 mg", form: "Tablets",
      category: "Diabetes", quantity: 180, batch: "MET-24A", mfg: day(-420), expiry: day(150),
      donor: "Sunrise Pharmacy", donorType: "Pharmacy", location: "Pune, MH",
      destinations: ["NGO", "Government", "Patient"], condition: "Sealed blister strips, room temperature",
      description: "Extended-release tablets for type 2 diabetes. Original sealed strips with batch traceability.",
      by: donorId,
    },
    {
      name: "Amoxicillin", generic: "Amoxicillin trihydrate", strength: "500 mg", form: "Capsules",
      category: "Antibiotic", quantity: 96, batch: "AMX-118", mfg: day(-500), expiry: day(62),
      donor: "CityCare Hospital", donorType: "Hospital", location: "Pune, MH",
      destinations: ["NGO", "Government"], condition: "Sealed strips, stored below 25°C",
      description: "Broad-spectrum antibiotic. Short-dated stock — priority dispatch to partner clinics.",
      by: donorId,
    },
    {
      name: "Salbutamol Inhaler", generic: "Salbutamol sulphate", strength: "100 mcg", form: "Inhaler",
      category: "Respiratory", quantity: 24, batch: "SAL-77", mfg: day(-300), expiry: day(210),
      donor: "Nurture Foundation", donorType: "NGO", location: "Mumbai, MH",
      destinations: ["Patient", "NGO"], condition: "Sealed canisters with dose counter",
      description: "Reliever inhaler for asthma. Each unit is checked for seal integrity before dispatch.",
      by: ngoId,
    },
    {
      name: "Vitamin D3", generic: "Cholecalciferol", strength: "60,000 IU", form: "Sachets",
      category: "Supplement", quantity: 120, batch: "VD3-09", mfg: day(-200), expiry: day(320),
      donor: "Vikram Rao", donorType: "Individual", location: "Pune, MH",
      destinations: ["Patient"], condition: "Sealed sachets, dry storage",
      description: "Weekly vitamin D sachets donated from an unused household prescription.",
      by: donorId,
    },
    {
      name: "Atorvastatin", generic: "Atorvastatin calcium", strength: "10 mg", form: "Tablets",
      category: "Cardiac", quantity: 150, batch: "ATO-45", mfg: day(-240), expiry: day(120),
      donor: "Aarogya Pharmacies", donorType: "Pharmacy", location: "Pune, MH",
      destinations: ["Government", "Patient"], condition: "Sealed strips, room temperature",
      description: "Cholesterol-lowering tablets for cardiac patients in public hospital care.",
      by: donorId,
    },
    {
      name: "Insulin Glargine", generic: "Insulin glargine", strength: "100 IU/mL", form: "Injection",
      category: "Diabetes", quantity: 18, batch: "INS-33", mfg: day(-150), expiry: day(46),
      donor: "Sahyog Foundation", donorType: "NGO", location: "Mumbai, MH",
      destinations: ["Government", "NGO", "Patient"], condition: "Cold chain maintained at 2–8°C",
      description: "Long-acting insulin pens. Cold-chain verified with data logger; priority dispatch only.",
      by: ngoId,
    },
    {
      name: "ORS Powder", generic: "Oral rehydration salts", strength: "21.8 g", form: "Sachets",
      category: "Hydration", quantity: 300, batch: "ORS-12", mfg: day(-120), expiry: day(400),
      donor: "District Health Office", donorType: "Government", location: "Pune, MH",
      destinations: ["NGO", "Government", "Patient"], condition: "Sealed sachets, dry storage",
      description: "WHO-formula oral rehydration salts for diarrhoea and dehydration.",
      by: ngoId,
    },
    {
      name: "Paracetamol", generic: "Acetaminophen", strength: "650 mg", form: "Tablets",
      category: "Analgesic", quantity: 400, batch: "PCM-88", mfg: day(-360), expiry: day(74),
      donor: "Sunrise Pharmacy", donorType: "Pharmacy", location: "Pune, MH",
      destinations: ["NGO", "Government", "Patient"], condition: "Sealed strips, room temperature",
      description: "Fever and pain relief tablets for community clinics and mobile camps.",
      by: donorId,
    },
  ];

  const medIds = [];
  for (const m of medicines) {
    const [r] = await conn.query(
      `INSERT INTO medicines
        (code, name, generic, strength, form, category, quantity, batch, manufactured_on, expiry,
         donor, donor_type, location, status, condition_note, description, added_on, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'available', ?, ?, ?, ?)`,
      [
        `MED-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        m.name, m.generic, m.strength, m.form, m.category, m.quantity, m.batch, m.mfg, m.expiry,
        m.donor, m.donorType, m.location, m.condition, m.description, day(-3), m.by,
      ]
    );
    medIds.push(r.insertId);
    for (const dName of m.destinations) {
      await conn.query(
        "INSERT INTO medicine_destinations (medicine_id, destination_id) VALUES (?, ?)",
        [r.insertId, dest[dName]]
      );
    }
  }

  // -------------------------------------------------------------------- volunteers
  const volunteers = [
    ["Rahul Kulkarni", "Delivery volunteer", "Pune", "Weekends", 128, volunteerUserId],
    ["Sneha Patil", "Care companion", "Pune", "Weekday evenings", 96, null],
    ["Imran Qureshi", "Pharmacy assistant", "Mumbai", "Flexible", 74, null],
    ["Divya Menon", "Community outreach", "Pune", "Mon & Thu", 61, null],
    ["Arjun Deshmukh", "Driver", "Pune", "Weekends", 45, null],
  ];
  const volIds = [];
  for (const [name, role, city, availability, hours, userId] of volunteers) {
    const [r] = await conn.query(
      `INSERT INTO volunteers (code, user_id, name, role, city, availability, hours, joined)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [`VOL-${Math.random().toString(36).slice(2, 6).toUpperCase()}`, userId, name, role, city, availability, hours, day(-80)]
    );
    volIds.push(r.insertId);
  }

  // --------------------------------------------------------------------- patients
  const patients = [
    [demoId, "Anita Sharma", 54, "Female", "Pune", "Type 2 Diabetes", "Metformin SR 500 mg, Vitamin D3 60,000 IU", 82, day(8), 88, volIds[0], "Prefers morning delivery. Lives alone; call before visiting.", "stable"],
    [demoId, "Ramesh Iyer", 67, "Male", "Pune", "Hypertension", "Atorvastatin 10 mg, Telmisartan 40 mg", 64, day(3), 92, volIds[1], "Needs a BP check at every visit.", "attention"],
    [demoId, "Fatima Shaikh", 39, "Female", "Mumbai", "Asthma", "Salbutamol Inhaler 100 mcg", 91, day(2), 21, volIds[2], "Inhaler technique reviewed. Two refills requested.", "stable"],
    [demoId, "Mohan Das", 72, "Male", "Pune", "Type 2 Diabetes", "Insulin Glargine, Metformin SR", 58, day(-2), 4, volIds[0], "Insulin stored in fridge. Volunteer checks cold chain weekly.", "attention"],
  ];
  for (const [userId, name, age, gender, city, condition, meds, adherence, lastVisit, refill, vol, notes, status] of patients) {
    await conn.query(
      `INSERT INTO patients
        (code, user_id, name, age, gender, phone, city, \`condition\`, medicines, adherence,
         last_visit, next_refill, volunteer_id, notes, status, consent, created)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
      [
        `PT-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        userId, name, age, gender, "+91 90000 00000", city, condition, meds, adherence,
        lastVisit, day(refill), vol, notes, status, day(-30),
      ]
    );
  }

  // ------------------------------------------------------------------ consultations
  await conn.query(
    `INSERT INTO consultations
      (code, user_id, doctor, specialty, patient_name, phone, \`date\`, slot, mode, concern, status, created)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)`,
    ["CON-A1B2", demoId, "Dr. Meera Joshi", "General Physician", "Anita Sharma", "+91 98220 11001", day(2), "10:30", "Video call", "Review diabetes medication and refill plan.", day(-1)]
  );
  await conn.query(
    `INSERT INTO consultations
      (code, user_id, doctor, specialty, patient_name, phone, \`date\`, slot, mode, concern, status, created)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed', ?)`,
    ["CON-C3D4", demoId, "Dr. Ayesha Khan", "Paediatrician", "Mohan Das", "+91 98220 11001", day(6), "17:00", "Phone call", "Follow-up on insulin adherence.", day(-1)]
  );

  // --------------------------------------------------------------- request history
  await conn.query(
    `INSERT INTO medicine_requests
      (code, user_id, medicine_id, medicine_name, quantity, patient_name, phone, city, urgency, status, mode, note, created)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ["REQ-H7K2", demoId, medIds[0], "Metformin SR 500 mg", 30, "Anita Sharma", "+91 98220 11001", "Pune", "Standard", "Delivered", "Home delivery", "Monthly diabetes refill.", day(-18)]
  );
  await conn.query(
    `INSERT INTO medicine_requests
      (code, user_id, medicine_id, medicine_name, quantity, patient_name, phone, city, urgency, status, mode, note, created)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ["REQ-M4P8", demoId, medIds[3], "Vitamin D3 60,000 IU", 8, "Ramesh Iyer", "+91 98220 11001", "Pune", "Urgent", "Approved", "Pickup point", "Requested by caregiver after prescription review.", day(-2)]
  );

  // ----------------------------------------------------------------- rewards wallet
  const [wallet] = await conn.query(
    "INSERT INTO reward_accounts (user_id, points, lifetime, redeemed) VALUES (?, 640, 1640, 1000)",
    [demoId]
  );
  const [donorWallet] = await conn.query(
    "INSERT INTO reward_accounts (user_id, points, lifetime, redeemed) VALUES (?, 210, 210, 0)",
    [donorId]
  );

  const badges = [
    ["First donor", "Completed your first verified medicine donation", "🌱"],
    ["Wellness warrior", "Crossed 500 lifetime care points", "🛡️"],
    ["Community champion", "Crossed 1,500 lifetime care points", "🏆"],
    ["Cold-chain hero", "Handled temperature-sensitive medicine safely", "❄️"],
  ];
  const badgeIds = [];
  for (const [name, description, emoji] of badges) {
    const [r] = await conn.query("INSERT INTO badges (name, description, emoji) VALUES (?, ?, ?)", [name, description, emoji]);
    badgeIds.push(r.insertId);
  }
  for (const badgeId of badgeIds) {
    await conn.query("INSERT INTO account_badges (account_id, badge_id, earned_on) VALUES (?, ?, ?)", [wallet.insertId, badgeId, day(-10)]);
  }
  await conn.query("INSERT INTO account_badges (account_id, badge_id, earned_on) VALUES (?, ?, ?)", [donorWallet.insertId, badgeIds[0], day(-20)]);

  const ledger = [
    ["Donation verified", "Metformin SR 500 mg · 180 units", 90, "earn", -20],
    ["Volunteer shift", "Community clinic delivery", 60, "earn", -14],
    ["Consultation booked", "Dr. Meera Joshi · Video call", 25, "earn", -9],
    ["Care logged", "Anita Sharma · dose recorded", 2, "earn", -6],
    ["Donation verified", "Paracetamol 650 mg · 400 units", 120, "earn", -3],
    ["Reward redeemed", "First-aid kit", -100, "spend", -2],
  ];
  for (const [label, note, points, type, offset] of ledger) {
    await conn.query(
      "INSERT INTO ledger_entries (account_id, label, note, points, `date`, type) VALUES (?, ?, ?, ?, ?, ?)",
      [wallet.insertId, label, note, points, day(offset), type]
    );
  }

  const rewardItems = [
    ["First-aid kit", "Compact home and travel kit with sterile dressings", 250, "Health", "🩹", "r2", 40],
    ["Full blood panel", "CBC, lipid profile and glucose at a partner lab", 500, "Diagnostics", "🧪", "r3", 25],
    ["30-min doctor consult", "Priority video consultation with a physician", 300, "Care", "🩺", "r4", 0],
    ["MedShare tote bag", "Organic cotton tote that funds two patient deliveries", 120, "Merch", "🎒", "r5", 0],
    ["Donate 50 meals", "Points converted into meals at a partner shelter", 200, "Giving", "🍲", "r6", 0],
    ["Home BP monitor", "Digital monitor with a volunteer-led training visit", 400, "Health", "🫀", "r2", 15],
  ];
  for (const [name, description, cost, category, emoji, art, stock] of rewardItems) {
    await conn.query(
      "INSERT INTO reward_items (name, description, cost, category, emoji, art_class, active, stock) VALUES (?, ?, ?, ?, ?, ?, 1, ?)",
      [name, description, cost, category, emoji, art, stock]
    );
  }

  return { skipped: false };
}
