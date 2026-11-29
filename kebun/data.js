// Kebun — crop, climate and economy data.
// One plot = 0.1 hectare. All money in RM, all quantities per plot.
// Checked against published sources (2025-26): padi floor price and subsidy, oil palm yield and
// FFB price (MPOB), rubber cup-lump price (LGM), durian price slump, minimum wage, Agrobank
// financing rates, NPK bag prices, land asking prices, monthly rain-day patterns.
// Not verified (typical DOA/MARDI guide values): yields and farm-gate prices for kangkung,
// sweet corn, watermelon, chili, pineapple, banana, papaya, coconut; ploughing and irrigation costs.
window.FARM = {
  PLOT_HA: 0.1,
  COST: { till: 25, fertilise: 80, spray: 60, irrigation: 1000 },
  ECON: {
    startMoney: 10000, startPlots: 6,
    living: 900,           // household living costs per month
    wage: 1700, wage2027: 2000,   // minimum wage per month; rises to RM2,000 from June 2027
    workerPlots: 12,        // plots one worker can look after
    loanStep: 10000, loanLimit: 60000, loanRate: 0.03   // Agrobank agro-food financing, per year
  },
  // Hours of work for one person to do one square of land (1/16 of a plot, about 62 m²) with hand
  // tools: parang, cangkul, watering can, knapsack sprayer. Rough field rates, not verified.
  WORK: { clear: 1, till: 2, plant: 0.8, water: 0.25, fert: 0.15, spray: 0.2, harvest: 1.0, remove: 0.5 },
  // Machines. x = how many times faster than by hand. One machine serves one person at a time.
  // Prices are typical Malaysian retail / used-market figures, not verified.
  TOOLS: {
    cutter: { name: 'Brush cutter', ms: 'mesin rumput', price: 900, x: { clear: 5 }, note: 'Clears grass 5× faster than a parang.' },
    sprayer: { name: 'Motorised knapsack sprayer', ms: 'pam racun', price: 800, x: { spray: 4 }, note: 'Sprays 4× faster.' },
    pump: { name: 'Water pump and hose', ms: 'pam air', price: 1500, x: { water: 6 }, note: 'Waters 6× faster than a can.' },
    tiller: { name: 'Power tiller', ms: 'traktor pembajak kecil', price: 7500, x: { till: 8 }, note: 'Walk-behind rotary tiller: tills 8× faster than a cangkul.' },
    tractor: { name: 'Used 40 hp tractor', ms: 'traktor', price: 48000, x: { clear: 20, till: 30 }, note: 'With slasher and rotavator: clears 20× and tills 30× faster.' }
  },
  MONTHS: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  season(m) {
    if (m === 3 || m === 9) return 'Inter-monsoon';
    return (m >= 4 && m <= 8) ? 'Southwest Monsoon' : 'Northeast Monsoon';
  },

  // land  : price of one 0.1 ha plot (about RM48k, RM113k and RM73k per acre).
  // rain  : chance of a rain day for each month, Jan-Dec.
  // flood : months in which a long run of rain days causes flash floods.
  // bonus : yield multiplier for crops the area is known for (or unsuited to).
  // canal : padi fields are supplied by a public irrigation scheme.
  REGIONS: {
    kedah: {
      name: 'Kedah', title: 'Kedah — Muda rice bowl',
      blurb: 'Flat coastal plain fed by the MADA canals. Padi gets free irrigation and yields more, but Jan-Mar is a real dry season. Cheapest land.',
      land: 12000, rain: [0.3, 0.32, 0.4, 0.55, 0.6, 0.55, 0.55, 0.6, 0.75, 0.85, 0.75, 0.42],
      flood: [9, 10, 11], bonus: { padi: 1.15, durian: 0.85 }, canal: true
    },
    johor: {
      name: 'Johor', title: 'Johor — southern lowlands',
      blurb: 'Rain all year and peat soils. The home of Malaysian pineapple and a major oil palm state. Land is expensive, and floods come at the turn of the year.',
      land: 28000, rain: [0.4, 0.3, 0.35, 0.42, 0.38, 0.32, 0.28, 0.33, 0.36, 0.42, 0.73, 0.77],
      flood: [11, 0, 1], bonus: { pineapple: 1.15, oilpalm: 1.05, padi: 0.85 }
    },
    pahang: {
      name: 'Pahang', title: 'Pahang — Raub hills',
      blurb: 'Hilly inland country famous for Musang King durian. Good for fruit trees, poor for padi. Heavy rain and floods Nov-Jan.',
      land: 18000, rain: [0.4, 0.33, 0.4, 0.5, 0.45, 0.33, 0.33, 0.38, 0.45, 0.58, 0.72, 0.68],
      flood: [10, 11, 0], bonus: { durian: 1.2, banana: 1.05, padi: 0.75 }
    }
  },

  // model 'flush'      : crop matures after `days`, gives `harvests` harvests `regrow` days apart.
  // model 'continuous' : starts bearing after `days`, then yields `annual` per year, collected
  //                      every `round` days. `ramp` = years to full yield, `life` = years before decline.
  // water  : minimum soil moisture (0-100) before the crop is stressed.
  // window : days a ready harvest can wait before quality drops.
  // market : 'fixed' (government price), 'world' (commodity price), 'local' (your sales cause a glut).
  CROPS: {
    kangkung: {
      name: 'Kangkung', en: 'water spinach', model: 'flush',
      cost: 250, days: 25, harvests: 1, yield: 1000, unit: 'kg', price: 1.5,
      water: 55, window: 6, fertEvery: 20, pestRate: 1 / 80, market: 'local', wet: true,
      pests: ['Leaf-eating caterpillars (ulat ratus)'],
      note: 'Fastest crop: 3-4 weeks from seed. ~10 t/ha.'
    },
    corn: {
      name: 'Jagung Manis', en: 'sweet corn', model: 'flush',
      cost: 450, days: 72, harvests: 1, yield: 3500, unit: 'ears', price: 0.6,
      water: 45, window: 5, fertEvery: 30, pestRate: 1 / 70, market: 'local',
      pests: ['Fall armyworm (ulat ratus jagung)', 'Corn borer'],
      note: '70-75 days. Sugar turns to starch fast, so harvest on time.'
    },
    watermelon: {
      name: 'Tembikai', en: 'watermelon', model: 'flush',
      cost: 600, days: 70, harvests: 1, yield: 2500, unit: 'kg', price: 1.2,
      water: 40, window: 6, fertEvery: 25, pestRate: 1 / 60, market: 'local',
      pests: ['Fruit fly (lalat buah)', 'Downy mildew'],
      note: '~70 days on sandy soil. Sells best in the hot dry months and before Ramadan.'
    },
    chili: {
      name: 'Cili Kulai', en: 'red chili', model: 'flush',
      cost: 2800, days: 75, regrow: 7, harvests: 14, yield: 110, unit: 'kg', price: 6,
      water: 55, window: 4, fertEvery: 14, pestRate: 1 / 40, market: 'local', swing: 0.04, hi: 1.9,
      pests: ['Anthracnose (antraknos)', 'Thrips and leaf-curl virus', 'Bacterial wilt (layu bakteria)'],
      note: 'First pick ~75 days after transplanting, then weekly for ~3 months. High value, high cost, disease-prone, and the price swings from RM6 to over RM10.'
    },
    padi: {
      name: 'Padi', en: 'rice', model: 'flush',
      cost: 320, days: 110, harvests: 1, yield: 500, unit: 'kg', price: 1.65,
      water: 75, window: 10, fertEvery: 35, pestRate: 1 / 60, market: 'fixed', wet: true,
      pests: ['Brown planthopper (bena perang)', 'Golden apple snail (siput gondang)', 'Rice blast (karah)', 'Rats (tikus)'],
      note: '~110 days, ~5 t/ha. The field must stay flooded. Price is the government floor plus subsidy, less moisture deduction.'
    },
    pineapple: {
      name: 'Nanas MD2', en: 'pineapple', model: 'flush',
      cost: 3000, days: 450, regrow: 360, harvests: 2, yield: 3400, unit: 'fruits', price: 2.5,
      water: 20, window: 10, fertEvery: 90, pestRate: 1 / 250, market: 'local',
      pests: ['Mealybug wilt', 'Bacterial heart rot'],
      note: '~15 months to the first harvest, then one ratoon crop a year later. Drought tolerant.'
    },
    banana: {
      name: 'Pisang Berangan', en: 'banana', model: 'flush',
      cost: 900, days: 300, regrow: 210, harvests: 5, yield: 2700, unit: 'kg', price: 1.8,
      water: 45, window: 7, fertEvery: 60, pestRate: 1 / 200, market: 'local',
      pests: ['Fusarium wilt TR4 (layu Fusarium)', 'Sigatoka leaf spot'],
      note: '~10 months to the first bunch, then ratoon suckers fruit every ~7 months.'
    },
    papaya: {
      name: 'Betik Sekaki', en: 'papaya', model: 'continuous',
      cost: 700, days: 270, annual: 5000, round: 7, ramp: 0.4, life: 2.5, unit: 'kg', price: 1.5,
      water: 45, fertEvery: 30, pestRate: 1 / 150, market: 'local',
      pests: ['Papaya dieback (mati rosak)', 'Papaya ringspot virus'],
      note: 'Fruits from ~9 months, picked weekly. Trees are replanted after 2-3 years.'
    },
    coconut: {
      name: 'Kelapa Matag', en: 'coconut', model: 'continuous',
      cost: 500, days: 1280, annual: 2200, round: 45, ramp: 3, life: 40, unit: 'nuts', price: 1.2,
      water: 35, fertEvery: 120, pestRate: 1 / 400, market: 'local',
      pests: ['Rhinoceros beetle (kumbang badak)', 'Red palm weevil (kumbang merah palma)'],
      note: 'Matag hybrid bears from ~3.5 years and keeps going for decades. Nuts are collected every 6-7 weeks.'
    },
    oilpalm: {
      name: 'Kelapa Sawit', en: 'oil palm', model: 'continuous',
      cost: 600, days: 900, annual: 1400, round: 12, ramp: 4, life: 25, unit: 'kg', price: 0.93,
      water: 30, fertEvery: 120, pestRate: 1 / 400, market: 'world',
      pests: ['Bagworm (ulat bungkus)', 'Rhinoceros beetle (kumbang badak)', 'Ganoderma basal stem rot'],
      note: 'First bunches ~30 months after planting, cut every 10-15 days for ~25 years. Estates average ~18 t FFB/ha, smallholders 10-14.'
    },
    rubber: {
      name: 'Getah', en: 'rubber', model: 'continuous',
      cost: 450, days: 2000, annual: 240, round: 2, ramp: 3, life: 25, unit: 'kg', price: 3.3,
      water: 30, fertEvery: 150, pestRate: 1 / 400, market: 'world', rainStops: true, lowMonths: [1, 2],
      pests: ['White root disease (penyakit akar putih)', 'Leaf fall disease (luruh daun)'],
      note: 'Tapped every other day from ~5.5 years. No tapping on rain days, and yield drops during wintering (Feb-Mar). Sold as cup lump.'
    },
    durian: {
      name: 'Durian Musang King', en: 'durian D197', model: 'continuous',
      cost: 800, days: 1825, annual: 600, round: 5, ramp: 6, life: 60, unit: 'kg', price: 24,
      water: 35, fertEvery: 120, pestRate: 1 / 350, market: 'local', season: [5, 6, 7], swing: 0.05, lo: 0.4, hi: 1.9,
      pests: ['Stem canker (Phytophthora)', 'Fruit borer'],
      note: 'Grafted trees first fruit after ~5 years. Fruit drops only in season (Jun-Aug) and must be collected within days. Prices have swung from RM10 to RM50 a kg in recent years.'
    }
  }
};

// ───────────────────────── grower's guides ─────────────────────────
// What a smallholder actually does for each crop: soil, planting, feeding calendar, pests, harvest.
// `src` says how well each guide is sourced. Rates are per hectare; the game scales them to the field.
// Sources opened: DOA Sarawak crop pages (coconut, pineapple, chilli, durian, sweet corn) and its
// coconut-intercropping guideline (banana, watermelon, corn); DOA "Rice Check Padi 2022"; the
// MARDI-based papaya biology document (biosafety.gov.my). Kangkung, oil palm and rubber guides are
// typical values that were NOT confirmed against a manual. Soil pH per state, the lime response,
// labour rates and all material prices except GML and rock phosphate are estimates.
(function () {
  const F = window.FARM;
  F.MAT = {            // RM per kg
    gml: { name: 'GML lime', price: 0.35 }, npk15: { name: 'NPK 15:15:15', price: 3.8 }, blue: { name: 'NPK 12:12:17:2+TE', price: 3.9 },
    urea: { name: 'urea', price: 2.6 }, padi: { name: 'subsidised padi compound', price: 0 }, manure: { name: 'processed chicken manure', price: 0.5 }
  };
  F.LIME = { rate: 2, rise: 0.5, wait: 14, test: 30 };     // t/ha per dressing, pH gained, days to act, RM per soil test
  F.WORK.lime = 0.3; F.WORK.tend = 0.4; F.WORK.clear = 0.7;
  Object.assign(F.TOOLS.cutter, { x: { clear: 3 }, note: 'Clears grass about 3× faster than a parang.' });
  Object.assign(F.TOOLS.tiller, { x: { till: 12 }, note: 'Walk-behind rotary tiller: tills about 12× faster than a cangkul.' });
  Object.assign(F.TOOLS.tractor, { x: { clear: 20, till: 60 }, note: 'With slasher and rotavator: about 2 ha a day.' });
  F.REGIONS.kedah.soil = { ph: 4.9, name: 'acid marine clay' };
  F.REGIONS.johor.soil = { ph: 4.3, name: 'acid peaty soil' };
  F.REGIONS.pahang.soil = { ph: 4.7, name: 'acid red-yellow hill soil' };
  const SRC = {
    good: 'Based on Malaysian Department of Agriculture guides.',
    mid: 'Partly from Malaysian Department of Agriculture guides; the rest are typical values not yet confirmed.',
    weak: 'Typical values only — not yet confirmed against an official manual.'
  };
  const G = {
    kangkung: {
      src: 'weak', ph: [5.5, 6.8], perHa: 35, unit: 'kg of seed',
      soil: 'Make raised beds 1–1.2 m wide and 15–20 cm high with drains between them. Work well-rotted chicken manure and about 300 kg/ha of NPK 15:15:15 into the bed before sowing.',
      plant: 'Sow seed directly in rows 15–20 cm apart. No nursery needed.',
      water: 'Shallow roots: water lightly every day in dry weather, morning or evening.',
      ripe: 'Ready 25–35 days after sowing, when stems are 25–30 cm and still tender.', how: 'Pull or cut whole plants, bundle and sell the same day — it wilts fast.',
      steps: [
        { id: 'weed', name: 'Weed and thin the rows', at: 9, win: 5, work: 0.4, miss: 0.1, why: 'Seedlings crowded by weeds stay thin and yellow.' },
        { id: 'urea', name: 'Top-dress with urea', at: 11, win: 5, mat: 'urea', rate: 75, miss: 0.2, why: 'Leafy crops need nitrogen; without it the leaves are small and pale.' }
      ],
      pests: [
        { name: 'Leaf-eating caterpillars (ulat ratus)', sign: 'Ragged holes and droppings on the leaves.', fix: 'Hand-pick; spray Bt (Bacillus thuringiensis) in the evening.' },
        { name: 'Flea beetle', sign: 'Many tiny round shot-holes in the leaves.', fix: 'Keep beds clean, rotate crops, cover with insect net.' },
        { name: 'White rust', sign: 'White blisters under the leaves, yellow spots on top.', fix: 'Remove infected leaves, water in the morning, rotate crops.' }
      ]
    },
    corn: {
      src: 'good', ph: [5.5, 7.0], perHa: 27800, unit: 'plants',
      soil: 'Well-drained loam, flat land; drain low spots. Lime about 2 t/ha one to three weeks before planting if acid. Work in 1–2 t/ha of chicken manure or compost.',
      plant: 'Sow direct, 2 seeds per hole at 60 × 60 cm (10–12 kg of seed per ha). Keep it apart from grain corn or other varieties — cross-pollination spoils the sweetness.',
      water: 'Keep the soil moist, above all at tasselling and silking.',
      ripe: 'Ready 65–75 days after planting, when the silks have dried brown and the kernels are full and milky.', how: 'Pick by hand and sell at once — the sugar turns to starch within a day unless chilled.',
      steps: [
        { id: 'f1', name: 'First NPK dressing at planting', at: 1, win: 5, mat: 'blue', rate: 300, per: 'in a ring around each hole', miss: 0.2, why: 'Half the fertiliser goes on at planting to feed early growth.' },
        { id: 'thin', name: 'Thin to one plant per hole', at: 14, win: 6, work: 0.3, miss: 0.1, why: 'Two plants in one hole compete and give small cobs.' },
        { id: 'weed', name: 'Weed and earth up the rows', at: 28, win: 10, work: 0.5, miss: 0.15, why: 'Corn must be weed-free in its first month or the yield falls.' },
        { id: 'f2', name: 'Second NPK dressing', at: 42, win: 7, mat: 'blue', rate: 300, miss: 0.2, why: 'The second half goes on at 6 weeks, before tasselling, to fill the cobs.' }
      ],
      pests: [
        { name: 'Stem and cob borer', sign: 'Sawdust-like frass and holes in the stem and cob.', fix: 'Remove and destroy bored plants; spray a registered insecticide into the whorl early.' },
        { name: 'Leaf blight', sign: 'Long grey-brown dead streaks on the leaves.', fix: 'Clear old crop residue, rotate with groundnut or sweet potato, use treated seed.' }
      ]
    },
    watermelon: {
      src: 'good', ph: [5.5, 6.8], perHa: 2000, unit: 'plants',
      soil: 'Sandy loam gives the sweetest fruit. Beds 1 m wide and 15 cm high, 5 m apart. In each metre of bed mix 500 g dolomite lime, 2 kg well-rotted chicken manure and 200 g NPK 12:12:17:2+TE. Cover with plastic mulch or straw.',
      plant: 'Transplant seedlings 8–12 days old, one every 1 m along the bed. Seedless types need a seeded variety planted alongside as pollinator.',
      water: 'Plenty of water while vines and fruit grow; cut back in the last week or two for sweeter fruit.',
      ripe: 'Ready 60–75 days after planting: the tendril nearest the fruit is dry, the ground spot has turned yellow and the fruit sounds hollow.', how: 'Cut the stalk with a knife and handle gently.',
      steps: [
        { id: 'train', name: 'Train the vines and prune side shoots', at: 12, win: 6, work: 0.4, miss: 0.1, why: 'Vines laid in one direction are easier to spray and pollinate.' },
        { id: 'pol', name: 'Hand-pollinate the female flowers', at: 29, win: 4, work: 0.5, per: 'around 10 am, when flowers are open', miss: 0.2, why: 'Flowers open for one morning only; unpollinated ones drop.' },
        { id: 'f', name: 'Side-dress NPK', at: 28, every: 14, until: 56, win: 6, mat: 'blue', rate: 400, per: '200 g a plant', miss: 0.15, why: 'Three or four dressings two weeks apart carry the vine through fruiting.' }
      ],
      pests: [
        { name: 'Downy mildew', sign: 'Yellow angular patches, then leaves brown and die within days.', fix: 'Rotate crops; protective fungicide (mancozeb or chlorothalonil) every two weeks from week 4.' },
        { name: 'Fruit fly (lalat buah)', sign: 'Sting marks and maggots in young fruit.', fix: 'Protein bait traps, wrap young fruit, remove and bury infested fruit.' },
        { name: 'Thrips', sign: 'Young shoots curled and stunted, silvery scars.', fix: 'Reflective mulch; a registered insecticide if heavy.' }
      ]
    },
    chili: {
      src: 'good', ph: [5.5, 6.8], perHa: 15000, unit: 'plants',
      soil: 'Well-drained loam. Beds 1–1.2 m wide and 15–30 cm high. One to two weeks before transplanting work in, per square metre: 100–200 g dolomite lime, 1–2 kg well-rotted chicken manure and 30 g compound NPK. Silver plastic mulch keeps down weeds and aphids. (Many Malaysian growers use fertigation in polybags instead.)',
      plant: 'Raise seedlings in a nursery (about 4–5 weeks), then transplant 60 cm apart in the row.',
      water: 'Water regularly but never waterlog — wet roots bring bacterial wilt.',
      ripe: 'First pick 2–2.5 months after transplanting, when fruits are fully red and glossy.', how: 'Pick with secateurs in the morning or evening, every 3–4 days, for 3–6 months.',
      steps: [
        { id: 'f', name: 'Feed with NPK 12:12:17:2+TE', at: 14, every: 14, win: 7, mat: 'blue', rate: 300, per: '15–30 g a plant', miss: 0.08, why: 'Chili is fed little and often, every 1–2 weeks, for as long as it bears.' },
        { id: 'stake', name: 'Stake the plants', at: 30, win: 10, work: 0.5, cost: 600, per: 'one stake a plant', miss: 0.15, why: 'A loaded plant falls over in wind and rain and the fruit rots on the ground.' }
      ],
      pests: [
        { name: 'Anthracnose (antraknos)', sign: 'Sunken dark circular spots on the fruit.', fix: 'Pick off and destroy spotted fruit, avoid overhead watering, registered fungicide.' },
        { name: 'Bacterial wilt (layu bakteria)', sign: 'Plants wilt suddenly while still green.', fix: 'No chemical cure: pull out and burn, improve drainage, rotate, use resistant varieties.' },
        { name: 'Thrips and mites (leaf curl)', sign: 'New leaves curled, small and brittle.', fix: 'Reflective mulch, remove badly curled plants, rotate insecticide groups.' }
      ]
    },
    padi: {
      src: 'good', ph: [4.5, 6.5], perHa: 130, unit: 'kg of seed',
      soil: 'Plough twice, then puddle and level the flooded field — a level field is the key to even water and weed control. Lime is rarely needed.',
      plant: 'Wet direct seeding: soak seed 24 h, drain and incubate 24–48 h, then broadcast 120–140 kg/ha onto saturated, levelled mud.',
      water: 'Saturated at sowing, 3–5 cm in the first weeks, 5 cm through tillering, 5–10 cm from panicle to grain filling. Stop water 14 days before harvest.',
      ripe: 'Ready about 110 days after sowing, when 85–90% of the grains are straw-yellow.', how: 'Cut by combine harvester on a drained field and send for drying the same day.',
      steps: [
        { id: 'f1', name: 'First fertiliser: compound', at: 17, win: 5, mat: 'padi', rate: 140, miss: 0.15, why: 'Given at 15–20 days to push tillering.' },
        { id: 'f2', name: 'Second fertiliser: urea', at: 32, win: 5, mat: 'urea', rate: 80, miss: 0.15, why: 'Nitrogen at active tillering sets the number of panicles.' },
        { id: 'f3', name: 'Third fertiliser: compound and supplement', at: 50, win: 7, mat: 'padi', rate: 200, miss: 0.15, why: 'Feeds panicle formation.' },
        { id: 'f4', name: 'Fourth fertiliser: supplement', at: 78, win: 7, mat: 'padi', rate: 50, miss: 0.1, why: 'Potassium at heading fills the grain.' },
        { id: 'drain', name: 'Drain the field', at: 96, win: 6, work: 0.2, miss: 0.15, why: 'A field drained 14 days before harvest ripens evenly and carries the combine.' }
      ],
      pests: [
        { name: 'Golden apple snail (siput gondang)', sign: 'Seedlings cut off at water level; pink egg masses on stems.', fix: 'Keep water shallow for the first two weeks, hand-pick snails and eggs, bait if more than 1 per m².' },
        { name: 'Rice blast (karah)', sign: 'Diamond-shaped grey spots on leaves; rotting panicle necks.', fix: 'Resistant variety, treated seed, do not over-apply nitrogen, registered fungicide.' },
        { name: 'Leaf roller', sign: 'Leaves folded lengthwise with white scraped streaks.', fix: 'Spray only when about 30% of leaves are damaged.' }
      ]
    },
    pineapple: {
      src: 'mid', ph: [4.5, 6.0], perHa: 43000, unit: 'plants',
      soil: 'Pineapple likes acid soil, including drained peat — do not lime it. Keep the water table about 70 cm down. Plant on raised double-row beds.',
      plant: 'Plant suckers or tissue-culture plantlets about 60 cm apart in double rows with a 1.2 m path between.',
      water: 'Drought tolerant; water weekly only in a long dry spell.',
      ripe: 'Ready 125–130 days after flower induction, when 2–3 rows of eyes at the base turn yellow.', how: 'Snap or cut the fruit with a short stalk; the plant then gives a ratoon crop.',
      steps: [
        { id: 'f', name: 'Feed with NPK 15:15:15', at: 90, every: 90, win: 14, mat: 'npk15', rate: 860, per: '20 g a plant', miss: 0.12, why: 'Fruit size follows plant size at induction, so feed the leaves first.' },
        { id: 'ind', name: 'Induce flowering with ethephon', at: 300, every: 360, win: 14, work: 0.3, cost: 500, per: 'ethephon + urea solution, 40 ml into each plant heart', miss: 0.3, why: 'Pineapple flowers unevenly on its own; hormone at 9–10 months makes the whole field fruit together.' }
      ],
      pests: [
        { name: 'Mealybug wilt', sign: 'Leaves turn red, curl and wilt from the tips; ants tending white mealybugs.', fix: 'Clean planting material, control the ants, remove wilted plants.' },
        { name: 'Heart rot', sign: 'Centre leaves pull out easily and smell foul.', fix: 'Improve drainage, plant on raised beds, remove rotten plants.' }
      ]
    },
    banana: {
      src: 'mid', ph: [5.0, 6.5], perHa: 1100, unit: 'plants',
      soil: 'Well-drained sandy clay loam on flat land. Dig holes 60 × 60 × 30 cm and mix 100 g TSP into each.',
      plant: 'Plant disease-free tissue-culture plantlets or sword suckers at 3 × 3 m.',
      water: 'About 25–40 mm a week; water every few days in a dry spell.',
      ripe: 'Flowers at 7–12 months; cut 7–11 weeks later when the fingers are plump and their ridges have rounded off.', how: 'Cut the bunch green, then cut down the old stem so the follower sucker takes over.',
      steps: [
        { id: 'f1', name: 'Feed with NPK 15:15:15', at: 30, win: 10, mat: 'npk15', rate: 275, per: '250 g a plant', miss: 0.12, why: 'Bananas are heavy feeders with shallow roots.' },
        { id: 'f2', name: 'Feed again with NPK 15:15:15', at: 90, every: 60, until: 150, win: 10, mat: 'npk15', rate: 385, per: '350 g a plant', miss: 0.12, why: 'Growth before flowering decides the bunch size.' },
        { id: 'des', name: 'Desucker — keep one follower', at: 135, every: 63, win: 14, work: 0.4, miss: 0.1, why: 'Extra suckers rob the mother plant; keep one to give the next crop.' },
        { id: 'f3', name: 'Feed with NPK 12:12:17:2+TE', at: 210, every: 60, win: 10, mat: 'blue', rate: 385, per: '350 g a plant', miss: 0.12, why: 'More potassium once bunches are forming.' }
      ],
      pests: [
        { name: 'Fusarium wilt TR4 (layu Fusarium)', sign: 'Older leaves yellow and collapse around the stem; brown streaks inside it.', fix: 'No cure: destroy the plants, do not move soil or suckers, replant clean plantlets elsewhere.' },
        { name: 'Sigatoka leaf spot', sign: 'Brown streaks that dry into grey spots on the leaves.', fix: 'Cut off and remove spotted leaves; registered fungicide if severe.' },
        { name: 'Banana weevil borer', sign: 'Tunnels in the corm; plants weak and topple.', fix: 'Clean planting material, trap with cut stem pieces.' }
      ]
    },
    papaya: {
      src: 'good', ph: [5.5, 7.0], perHa: 2000, unit: 'trees',
      soil: 'Well-drained loam — more than 8 hours of flooding kills papaya. Broadcast 3–4 t/ha of lime after the second plough and disc it in. Mix 200 g TSP into each planting hole.',
      plant: 'Raise seedlings in polybags under light shade; transplant at the 8–12 leaf stage in rows 2.7 × 1.8 m. Plant 2–3 seedlings per point.',
      water: '60–90 litres a tree each week; double that in the dry season.',
      ripe: 'First fruit 8–9 months after sowing; pick at colour-break, when a yellow streak shows on the skin.', how: 'Twist off by hand every week and pack gently — the skin bruises easily.',
      steps: [
        { id: 'f1', name: 'Feed with NPK 15:15:15', at: 30, every: 30, until: 120, win: 8, mat: 'npk15', rate: 150, per: '50–100 g a tree', miss: 0.08, why: 'Small monthly doses build the young tree.' },
        { id: 'sex', name: 'Thin to one hermaphrodite tree per point', at: 100, win: 14, work: 0.4, miss: 0.2, why: 'Only at first flowering can you tell the sexes; hermaphrodite trees bear the long, saleable fruit.' },
        { id: 'om', name: 'Apply processed chicken manure', at: 120, every: 120, win: 14, mat: 'manure', rate: 4000, per: '2 kg a tree', miss: 0.06, why: 'Organic matter keeps the soil open; never use raw manure.' },
        { id: 'f2', name: 'Feed with NPK 12:12:17:2+TE', at: 150, every: 30, win: 8, mat: 'blue', rate: 360, per: '180 g a tree', miss: 0.06, why: 'From flowering on the tree needs more potassium, every month.' }
      ],
      pests: [
        { name: 'Papaya dieback (mati rosak)', sign: 'Top leaves droop like flags, then the crown rots.', fix: 'No effective chemical: cut out and burn infected trees at once, disinfect tools.' },
        { name: 'Papaya ringspot virus', sign: 'Dark green rings on the fruit, mottled distorted leaves.', fix: 'Remove infected trees, control aphids, keep cucurbits away.' },
        { name: 'Mites', sign: 'Leaves stippled and silvery.', fix: 'Use a miticide; avoid pyrethroids, which make mites worse.' }
      ]
    },
    coconut: {
      src: 'mid', ph: [5.0, 7.0], perHa: 110, unit: 'palms',
      soil: 'Keep the water table 75–100 cm down with field drains. Dig holes 60 × 60 × 45 cm and mix 1.5 kg rock phosphate and 1.8 kg GML into each.',
      plant: 'Plant 4–6 month old nursery seedlings at the start of the rains, about 110 palms per ha.',
      water: 'Water young palms every 2–3 days in a dry spell; established palms are rainfed.',
      ripe: 'Matag flowers in under 3 years. Mature nuts turn from green to brown and slosh when shaken.', how: 'Collect every 6–8 weeks with a pole knife.',
      steps: [
        { id: 'ring', name: 'Ring-weed around each palm', at: 60, every: 60, win: 20, work: 0.3, miss: 0.05, why: 'A clean 2 m circle, six times a year, stops weeds taking the fertiliser. Never burn the grass.' },
        { id: 'f1', name: 'Feed young palms with compound fertiliser', at: 30, every: 140, until: 320, win: 20, mat: 'npk15', rate: 33, per: '0.3 kg a palm, spread under the leaves', miss: 0.1, why: 'Three small rounds in the first year.' },
        { id: 'f2', name: 'Feed with compound fertiliser', at: 450, every: 120, win: 30, mat: 'blue', rate: 110, per: '1 kg a palm, in a 2 m circle', miss: 0.08, why: 'Under-fed palms taper at the top and drop their nuts.' }
      ],
      pests: [
        { name: 'Rhinoceros beetle (kumbang badak)', sign: 'V-shaped cuts in the fronds, holes bored in the crown.', fix: 'Clear rotting logs where it breeds, hook beetles out of the crown, pheromone traps.' },
        { name: 'Nettle caterpillars', sign: 'Fronds stripped to the midrib.', fix: 'Registered insecticide when numbers are high.' },
        { name: 'Rats and squirrels', sign: 'Gnawed holes in young nuts.', fix: 'Metal bands on the trunk, traps, bait.' }
      ]
    },
    oilpalm: {
      src: 'weak', ph: [4.0, 6.0], perHa: 136, unit: 'palms',
      soil: 'Oil palm tolerates acid soil; lime is not normally used. Drain standing water. Dig planting holes and put about 250 g rock phosphate in each.',
      plant: 'Plant 10–12 month old nursery palms in a triangular pattern 9 m apart — 136 to 148 palms per ha.',
      water: 'Rainfed. Months with under 100 mm of rain cut the yield a year or two later.',
      ripe: 'First bunches about 30 months after planting. A bunch is ripe when loose fruits have dropped to the ground beneath it.', how: 'Cut with a chisel or sickle every 10–15 days, collect the loose fruit, and get it to the mill within 24 hours.',
      steps: [
        { id: 'ring', name: 'Circle-weed and prune dead fronds', at: 90, every: 90, win: 30, work: 0.3, miss: 0.05, why: 'A clean circle makes loose fruit easy to find and keeps fertiliser for the palm.' },
        { id: 'f1', name: 'Feed young palms with compound fertiliser', at: 30, every: 90, until: 840, win: 30, mat: 'blue', rate: 68, per: 'about 0.5 kg a palm', miss: 0.06, why: 'Early growth decides how soon the palm bears.' },
        { id: 'f2', name: 'Feed with compound fertiliser', at: 900, every: 90, win: 30, mat: 'blue', rate: 272, per: '2 kg a palm, 8 kg a year in 4 rounds', miss: 0.08, why: 'Fertiliser is the biggest cost on a palm holding, and under-feeding is the main reason smallholder yields are low.' }
      ],
      pests: [
        { name: 'Ganoderma basal stem rot', sign: 'Bracket fungus at the trunk base, unopened spears, yellowing fronds.', fix: 'No cure: fell and remove the palm with its roots, do not replant in the same hole untreated.' },
        { name: 'Bagworm (ulat bungkus)', sign: 'Fronds scorched brown with small hanging bags.', fix: 'Plant flowering shrubs for natural enemies; Bt spray; report outbreaks.' },
        { name: 'Rhinoceros beetle (kumbang badak)', sign: 'V-shaped cuts in young fronds, damaged spear.', fix: 'Shred old trunks at replanting, pheromone traps.' }
      ]
    },
    rubber: {
      src: 'weak', ph: [4.2, 6.0], perHa: 500, unit: 'trees',
      soil: 'Rubber grows on acid hill soils; terrace steep slopes. Put about 200 g rock phosphate in each planting hole.',
      plant: 'Plant budded polybag plants of a recommended clone at about 6 × 3 m — roughly 500 trees per ha.',
      water: 'Rainfed.',
      ripe: 'Tapping starts when the trunk is 45–50 cm round at 1 m height, after 5–6 years.', how: 'Tap a half-spiral cut before dawn every second or third day, collect cup lump, and never tap wet bark.',
      steps: [
        { id: 'f1', name: 'Feed young trees with compound fertiliser', at: 30, every: 120, until: 1900, win: 30, mat: 'npk15', rate: 75, per: 'about 150 g a tree', miss: 0.05, why: 'A well-fed tree reaches tapping girth a year sooner.' },
        { id: 'weed', name: 'Weed the rows', at: 60, every: 120, until: 1100, win: 40, work: 0.3, miss: 0.04, why: 'Lalang competes hard with young rubber and carries fire.' },
        { id: 'f2', name: 'Feed with NPK 12:12:17:2+TE', at: 2000, every: 365, win: 40, mat: 'blue', rate: 250, per: '0.5 kg a tree', miss: 0.08, why: 'Tapping takes nutrients out with the latex.' }
      ],
      pests: [
        { name: 'White root disease (penyakit akar putih)', sign: 'Crown yellows and wilts; white threads on the roots.', fix: 'Dig out and burn infected roots, treat neighbours with sulphur or fungicide drench.' },
        { name: 'Leaf fall disease (luruh daun)', sign: 'Spotted young leaves drop outside the wintering season.', fix: 'Fungicide dusting at refoliation in badly hit areas.' },
        { name: 'Tapping panel dryness', sign: 'The cut stops yielding latex.', fix: 'Rest the tree and tap less often.' }
      ]
    },
    durian: {
      src: 'mid', ph: [5.0, 6.5], perHa: 86, unit: 'trees',
      soil: 'Deep, well-drained loam; waterlogging brings stem canker. In each planting hole mix 200 g rock phosphate, 100 g dolomite lime and 5–10 kg chicken manure.',
      plant: 'Plant grafted trees 10–11 m apart (about 86 per ha) and shade them while young. Mix in other clones such as D24 for pollination — roughly 60% Musang King.',
      water: 'Water young trees every 2–3 days in a dry spell. Mature trees need a dry spell to flower.',
      ripe: 'First fruit about 5 years after planting. The fruit is ripe when it falls by itself.', how: 'Hang nets under the tree, collect every morning and sell within a day or two.',
      steps: [
        { id: 'f1', name: 'Feed young trees with NPK 15:15:15', at: 30, every: 60, until: 360, win: 20, mat: 'npk15', rate: 7, per: '80 g a tree', miss: 0.04, why: 'Small doses every two months in the first year.' },
        { id: 'f2', name: 'Feed second-year trees with NPK 15:15:15', at: 420, every: 90, until: 720, win: 30, mat: 'npk15', rate: 22, per: '250 g a tree', miss: 0.04, why: 'Second-year rate, every three months.' },
        { id: 'om', name: 'Apply chicken manure', at: 365, every: 365, win: 40, mat: 'manure', rate: 2600, per: '20–40 kg a tree each year', miss: 0.05, why: 'Durian roots feed in the top layer of soil and respond well to organic matter.' },
        { id: 'f3', name: 'Feed with NPK 12:12:17:2+TE', at: 780, every: 90, until: 1800, win: 30, mat: 'blue', rate: 65, per: '0.5 kg a tree in year 3, rising to 1 kg in year 5', miss: 0.05, why: 'More potassium as the tree approaches bearing.' },
        { id: 'f4', name: 'Feed bearing trees with NPK 12:12:17:2+TE', at: 1830, every: 180, win: 40, mat: 'blue', rate: 260, per: 'about 3 kg a tree, rising to 5 kg from year 10', miss: 0.1, why: 'Given twice a year: after harvest to rebuild the tree and again before flowering.' }
      ],
      pests: [
        { name: 'Stem canker (Phytophthora)', sign: 'Dark wet patches on the bark oozing reddish gum.', fix: 'Scrape the patch and paint with metalaxyl or fosetyl-Al, improve drainage.' },
        { name: 'Durian seed borer', sign: 'Tunnels and droppings inside the fruit.', fix: 'No registered spray: light traps, collect and destroy fallen fruit.' },
        { name: 'Stem borer beetle', sign: 'Holes and sawdust on branches, dieback above.', fix: 'Cut out and burn bored branches.' }
      ]
    }
  };
  // Livestock use the crop machinery: "planting" is fencing, sowing grass and stocking; the calendar is
  // feeding and health work; a harvest is animals sold by liveweight. All figures are for 0.1 ha and are
  // typical smallholder values. A web check (Nov 2026) found prices, Newcastle vaccination timing, and the peat, BRIS, tin-tailings
  // and 25-degree slope advice consistent with FAO, FFTC, MARDI-linked and WOAH material; stocking rates and feed amounts stay unsourced.
  Object.assign(F.CROPS, {
    chicken: {
      name: 'Ayam Kampung', en: 'free-range village chicken', model: 'flush', animal: true,
      cost: 450, days: 110, harvests: 1, yield: 160, unit: 'kg liveweight', price: 14,
      water: 5, window: 14, fertEvery: 30, pestRate: 1 / 60, market: 'local',
      note: 'About 100 chicks on 0.1 ha of fenced run, sold live at 1.5 to 1.8 kg after about four months. Feed is most of the cost, so the margin on each batch is thin.'
    },
    goat: {
      name: 'Kambing Pedaging', en: 'meat goats', model: 'continuous', animal: true,
      cost: 4500, days: 300, annual: 130, round: 60, ramp: 1, life: 6, unit: 'kg liveweight', price: 28,
      water: 5, fertEvery: 30, pestRate: 1 / 220, market: 'local',
      note: 'Three breeding does on 0.1 ha with a raised shed and cut grass. Each doe rears one or two kids a year, sold at about 30 kg. Nothing to sell for the first ten months.'
    },
    cattle: {
      name: 'Lembu Pedaging', en: 'beef cattle', model: 'flush', animal: true,
      cost: 750, days: 365, harvests: 1, yield: 90, unit: 'kg liveweight', price: 15,
      water: 5, window: 30, fertEvery: 30, pestRate: 1 / 300, market: 'local',
      note: 'Good pasture carries only about three head a hectare, so 0.1 ha fattens a third of an animal. Cattle are slow, safe money on a lot of land, and they pay poorly on a little.'
    }
  });
  Object.assign(G, {
    chicken: {
      src: 'weak', ph: [4.5, 7.5], perHa: 1000, unit: 'birds',
      soil: 'Fence the run against dogs, monitor lizards and musang, and keep it well drained: wet ground breeds disease. Build a simple roofed house for the night, with dry litter of wood shavings or rice hulls.',
      plant: 'Buy day-old chicks from a registered hatchery. For the first three weeks keep them in a brooder ring under a heat lamp, about 32 °C to begin with, easing off each week.',
      water: 'Clean water at all times, changed daily. More chicks are lost to dirty drinkers than to anything else.',
      ripe: 'Ready at 1.5 to 1.8 kg, usually 14 to 17 weeks (about four months).', how: 'Catch them at night when they are calm and sell live to a trader, a restaurant or direct at the pasar tani.',
      steps: [
        { id: 's1', name: 'Starter feed', at: 1, win: 4, cost: 2600, work: 0.2, per: 'about 1 kg a bird over three weeks, 20-22% protein crumble', miss: 0.25, why: 'Chicks that go hungry in the first weeks never catch up.' },
        { id: 'nd1', name: 'Newcastle disease vaccine, first dose', at: 7, win: 3, cost: 150, work: 0.2, per: 'eye drop, at 7 days', miss: 0.25, why: 'Newcastle disease (sampar ayam) can kill a whole flock in days. There is no cure, only the vaccine.' },
        { id: 'nd2', name: 'Newcastle disease vaccine, booster', at: 21, win: 4, cost: 150, work: 0.2, per: 'in the drinking water, at 3 weeks', miss: 0.2, why: 'One dose does not last. The booster carries the birds through to sale.' },
        { id: 's2', name: 'Grower feed', at: 22, win: 6, cost: 5750, work: 0.2, per: 'about 2.5 kg a bird, plus what they forage', miss: 0.25, why: 'Free-range birds find some of their own food, but most of the growth still comes from the bag.' },
        { id: 's3', name: 'Finisher feed', at: 64, win: 8, cost: 4400, work: 0.2, per: 'about 2 kg a bird', miss: 0.2, why: 'The last weeks put on the weight buyers pay for.' }
      ],
      pests: [
        { name: 'Newcastle disease (sampar ayam)', sign: 'Twisted necks, green droppings, gasping, sudden deaths.', fix: 'No treatment. Vaccinate on schedule, bury dead birds, keep visitors out and tell the veterinary office.' },
        { name: 'Coccidiosis (berak darah)', sign: 'Hunched chicks with ruffled feathers and bloody droppings.', fix: 'Keep the litter dry, do not crowd the house, treat through the drinking water.' },
        { name: 'Fowl pox (cacar ayam)', sign: 'Dry scabs on the comb, wattles and around the eyes.', fix: 'Control mosquitoes; vaccinate the next batch.' }
      ]
    },
    goat: {
      src: 'weak', ph: [4.5, 7.5], perHa: 30, unit: 'does',
      soil: 'Goats in the wet tropics are kept in a raised shed with a slatted floor, a metre or more off the ground, so droppings fall through and the animals stay dry. Plant Napier grass on the rest of the land to cut and carry to them.',
      plant: 'Start with healthy does and one buck from a known farm: Boer crosses for meat, or the hardy local Katjang. Quarantine new animals for two weeks before they join the herd.',
      water: 'Clean water and a mineral lick in the shed at all times.',
      ripe: 'Kids are sold at 8 to 10 months, around 30 kg.', how: 'Sell by liveweight to a trader or direct to families. Demand and prices peak before Hari Raya Aidiladha, for korban and aqiqah.',
      steps: [
        { id: 'conc', name: 'Concentrate feed', at: 7, every: 30, win: 10, cost: 360, work: 0.2, per: 'about 250 g a head a day of goat pellets or palm kernel cake', miss: 0.06, why: 'Grass alone will not rear two kids a year. A little concentrate keeps the does in condition.' },
        { id: 'worm', name: 'Check eyelids and deworm', at: 30, every: 90, win: 14, cost: 150, work: 0.3, per: 'treat the pale-eyed animals, dosed by weight', miss: 0.12, why: 'Stomach worms are the biggest killer of goats in a wet climate. Pale inner eyelids mean anaemia.' },
        { id: 'cut', name: 'Cut and carry Napier grass', at: 14, every: 45, win: 14, work: 0.5, per: 'cut at 6-8 weeks of regrowth, about 3 kg of fresh grass a head a day', miss: 0.06, why: 'Cut grass is cleaner than grazed grass: it has no worm larvae on it.' },
        { id: 'hoof', name: 'Trim hooves', at: 60, every: 120, win: 30, work: 0.3, miss: 0.04, why: 'Overgrown hooves trap mud and start foot rot.' }
      ],
      pests: [
        { name: 'Barber\'s pole worm (cacing perut)', sign: 'Pale eyelids, swelling under the jaw, thin animals with rough coats.', fix: 'Deworm by weight and rotate the drug each year. Keep them on a raised slatted floor and feed cut grass.' },
        { name: 'Foot rot (busuk kuku)', sign: 'Limping, foul smell between the claws.', fix: 'Trim the hoof, footbath in zinc sulphate, keep the floor dry.' },
        { name: 'Pneumonia', sign: 'Coughing, runny nose and fever, often after days of rain.', fix: 'Keep the shed dry and out of the wind; a vet treats with antibiotics.' }
      ]
    },
    cattle: {
      src: 'weak', ph: [4.5, 7.5], perHa: 3, unit: 'head',
      soil: 'Fence the paddock and sow an improved grass such as Brachiaria or signal grass. Split it into three or four smaller paddocks so each can rest and regrow.',
      plant: 'Buy weaned calves of about 150 kg. Kedah-Kelantan cattle and Brahman crosses stand the heat and ticks. Many Malaysian smallholders graze them under oil palm instead of on open pasture.',
      water: 'A grown animal drinks 30 to 50 litres a day. Water and shade must be in every paddock.',
      ripe: 'Ready at about 300 kg, a year on.', how: 'Sell by liveweight to a feedlot, a butcher or for korban before Hari Raya Aidiladha.',
      steps: [
        { id: 'pkc', name: 'Mineral lick and palm kernel cake', at: 7, every: 30, win: 14, cost: 160, work: 0.2, per: 'about 2 kg of palm kernel cake a head a day', miss: 0.06, why: 'Tropical grass is low in protein and minerals. Palm kernel cake is the cheap local supplement.' },
        { id: 'rot', name: 'Move to the next paddock', at: 21, every: 21, win: 10, work: 0.2, per: 'graze one paddock for a week, rest it for three', miss: 0.04, why: 'Rested grass regrows; grass grazed without a break dies out and weeds take over.' },
        { id: 'fmd', name: 'Foot-and-mouth vaccination', at: 30, every: 180, win: 30, cost: 30, work: 0.2, per: 'where the veterinary office runs a programme (the Peninsula), usually twice a year; ask them first', miss: 0.1, why: 'Foot-and-mouth disease is notifiable and stops all sales from the district. Sabah and Sarawak are free of it and do not vaccinate.' },
        { id: 'worm', name: 'Deworm and treat for ticks', at: 60, every: 120, win: 30, cost: 60, work: 0.2, miss: 0.05, why: 'Ticks carry blood parasites, and worms take the weight straight back off.' }
      ],
      pests: [
        { name: 'Foot-and-mouth disease (penyakit kuku dan mulut)', sign: 'Drooling, blisters on the mouth and feet, lameness.', fix: 'Report it to the veterinary office at once, do not move animals, and follow them on vaccination.' },
        { name: 'Tick fever', sign: 'Fever, pale gums, dark urine, ticks on the ears and belly.', fix: 'Dip or spray for ticks; a vet treats the infected animal.' },
        { name: 'Bloat', sign: 'The left flank swells tight after grazing wet young legumes.', fix: 'Call a vet at once; do not turn hungry cattle straight on to lush wet pasture.' }
      ]
    }
  });
  for (const id in G) { const g = G[id]; g.source = SRC[g.src]; F.CROPS[id].pests = g.pests; delete g.pests; F.CROPS[id].guide = g; }
})();
