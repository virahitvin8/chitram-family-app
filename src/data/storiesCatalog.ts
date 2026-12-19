export type StoryCategory =
  | 'Telugu'
  | 'English'
  | 'Hindi'
  | 'Indian'
  | 'Science'
  | 'Historical'
  | 'Kids'
  | 'Devotional'
  | 'Ramayanam'
  | 'Mahabharatam'
  | 'Bhagavad Gita'
  | 'Moral Stories';

export const STORY_CATEGORY_SECTIONS: Array<'All' | StoryCategory> = [
  'All',
  'Telugu',
  'English',
  'Hindi',
  'Indian',
  'Science',
  'Historical',
  'Kids',
  'Devotional',
  'Ramayanam',
  'Mahabharatam',
  'Bhagavad Gita',
  'Moral Stories',
];

export interface StoryEntry {
  id: string;
  category: StoryCategory;
  title: string;
  subtitle: string;
  readingTime: string;
  sloka?: string;
  language?: 'en' | 'te' | 'hi';
  content: string[];
  moral: string;
}

export const STORIES_CATALOG: StoryEntry[] = [
  {
    id: 'telugu-potana-prahlada',
    category: 'Telugu',
    language: 'te',
    title: 'భక్త ప్రహ్లాదుడు & పోతన భాగవతం',
    subtitle: 'తెలుగు క్లాసిక్ పద్యాల సరళ కథ',
    readingTime: '3 min read',
    sloka: 'ఇందు గల డందు లేడని సందేహము వలదు చక్రి సర్వోపగతుండు…',
    content: [
      'బమ్మెర పోతన రచించిన ఆంధ్ర మహాభాగవతంలో ప్రహ్లాద చరిత్ర అత్యంత ప్రసిద్ధమైనది. ఎక్కడ వెతికినా భగవంతుడు ఉన్నాడనే నమ్మకం, భయం లేని సత్యనిష్ఠ ఇందులో కనిపిస్తాయి.',
      'హిరణ్యకశిపుడు "నీ దేవుడు ఈ స్తంభంలో ఉన్నాడా?" అని అడిగినప్పుడు, ప్రహ్లాదుడు వినయంతో "అణువు అణువునా ఆయన వ్యాపించి ఉన్నాడు తండ్రీ" అని సమాధానం చెబుతాడు.',
      'కుటుంబంలోని పెద్దలు, పిల్లలు కలిసి చదువుకుంటే భయంలేని మనసు, సత్యం పట్ల నిలబడే ధైర్యం అలవడతాయి.',
    ],
    moral: 'సత్యం మరియు దయ ఎక్కడుంటే అక్కడే నిజమైన శక్తి ఉంటుంది.',
  },
  {
    id: 'hindi-panchatantra-unity',
    category: 'Hindi',
    language: 'hi',
    title: 'कबूतरों की एकता (पंचतंत्र)',
    subtitle: 'सरल हिन्दी कथा — साथ मिलकर हर संकट से जीत',
    readingTime: '3 min read',
    sloka: 'संघे शक्ति कलौ युगे — संगठन में ही शक्ति है।',
    content: [
      'एक घने बरगद के पेड़ पर चित्रग्रीव नाम का समझदार कबूतर अपने झुंड के साथ रहता था। एक दिन एक शिकारी ने धरती पर दाने बिखेरकर जाल बिछा दिया।',
      'जाल में फँसने पर कबूतर घबरा गए, लेकिन चित्रग्रीव ने कहा: "एक साथ पंख फड़फड़ाकर पूरा जाल लेकर उड़ चलो।" सभी ने एक समय पर ज़ोर लगाया और जाल समेत आकाश में उड़ गए।',
      'वे अपने मित्र चूहे हिरण्यक के पास पहुँचे, जिसने अपने तेज़ दाँतों से जाल काटकर सबको आज़ाद कर दिया। आपसी तालमेल से असंभव संकट भी टल जाता है।',
    ],
    moral: 'परिवार और मित्रों की एकता किसी भी बड़ी मुसीबत को हरा सकती है।',
  },
  {
    id: 'english-banyan-roots',
    category: 'English',
    language: 'en',
    title: 'The Banyan Grove & Living Signals',
    subtitle: 'Family resilience parable for blackouts and quiet nights',
    readingTime: '3 min read',
    content: [
      'A centuries-old banyan tree stood above three villages along the Godavari plains. When summer gales snapped telegraph wires, messengers still met beneath its prop roots because each aerial root anchored a separate patch of earth.',
      'A young radio apprentice noticed that the village elders never depended on a single tall tower: they passed lanterns, chalk slates, and short-wave calls from porch to porch.',
      'Just like prop roots feeding one canopy, keeping offline notes, family checkpoints, and calm voices ready turns every member into a living relay when networks go dark.',
    ],
    moral: 'Decentralized habits keep a family connected even when central lines go silent.',
  },
  {
    id: 'indian-takshashila-nalanda',
    category: 'Indian',
    language: 'en',
    title: 'Nalanda & Takshashila: India’s Open Libraries',
    subtitle: 'How ancient Indian scholarship preserved astronomy, medicine & debate',
    readingTime: '4 min read',
    content: [
      'Long before modern universities, centers like Takshashila and Nalanda welcomed students from across Asia to study logic, linguistics, Ayurveda, metallurgy, and planetary arithmetic.',
      'Scholars like Panini, Charaka, Aryabhata, and Bhaskaracharya wrote compact sutras designed for effortless memorization alongside commentary.',
      'Crucially, debates were won by evidence and reasoning—teaching families across generations to question curiously and share knowledge freely.',
    ],
    moral: 'Curiosity, disciplined observation, and open sharing sustain wisdom across centuries.',
  },
  {
    id: 'science-isro-chandrayaan',
    category: 'Science',
    language: 'en',
    title: 'ISRO Vikram Sarabhai to Chandrayaan-3',
    subtitle: 'How frugal Indian rocket engineering reached the lunar south pole',
    readingTime: '4 min read',
    content: [
      'In 1963 at Thumba near Thiruvananthapuram, early rocket stages were transported by bicycle to an equatorial launch pad because India sits right under the Earth’s geomagnetic equator.',
      'Dr. Vikram Sarabhai and Prof. Satish Dhawan prioritized practical satellites for weather warnings, village education TV, and remote sensing before deep-space exploration.',
      'Six decades later, Chandrayaan-3’s Vikram lander executed precision autonomous hazard-avoidance near the Moon’s south pole—proving incremental testing beats brute budget.',
    ],
    moral: 'Frugal iteration, clear math, and calm recovery after failure put India on the Moon.',
  },
  {
    id: 'science-raman-effect',
    category: 'Science',
    language: 'en',
    title: 'Why the Sea Is Blue: C.V. Raman’s Discovery',
    subtitle: 'Simple curiosity aboard a Mediterranean ship won the 1930 Nobel Prize',
    readingTime: '3 min read',
    content: [
      'Sailing home from Europe in 1921, Sir C.V. Raman looked at the deep sapphire ocean and doubted Lord Rayleigh’s explanation that seawater merely reflected the sky.',
      'Using simple prisms and sunlight experiments back at IACS Kolkata—costing barely a few hundred rupees—Raman proved in 1928 that light scatters and shifts wavelength when interacting with vibrating molecules.',
      'Today, Raman spectroscopy powers clean medicine verification, planetary rovers, and materials science around the globe.',
    ],
    moral: 'Observing everyday nature closely can uncover universal laws of physics.',
  },
  {
    id: 'historical-kakatiya-ramappa',
    category: 'Historical',
    language: 'en',
    title: 'Kakatiya Tanks, Rudrama Devi & Floating Bricks',
    subtitle: 'Telugu engineering heritage from Warangal & Ramappa Temple (1213 CE)',
    readingTime: '4 min read',
    content: [
      'The Kakatiya dynasty built interconnected chain-tanks (Golusu Kattu Cheruvulu) across Telangana so overflow from hill tanks naturally replenished downstream village reservoirs during monsoon peaks.',
      'Rani Rudrama Devi defended the kingdom with diplomatic alliances and civic waterworks while Italian traveler Marco Polo praised Kakatiya governance and diamond trade.',
      'At Ramappa Temple, artisans fired porous clay bricks light enough to float on water and carved sandbox foundations designed to absorb seismic tremors for over eight centuries.',
    ],
    moral: 'Clever civil engineering respects water cycles, local materials, and future generations.',
  },
  {
    id: 'historical-chola-maritime',
    category: 'Historical',
    language: 'en',
    title: 'Rajendra Chola’s Kalanai & Coromandel Voyages',
    subtitle: 'Ancient river barrages and monsoon-wind navigation across the Indian Ocean',
    readingTime: '4 min read',
    content: [
      'Karikala Chola’s Grand Anicut (Kallanai) on the Kaveri used interlocking unhewn stones sunk into shifting riverbeds, distributing irrigation safely for nearly two millennia.',
      'Later, Chola navigators mapped seasonal monsoon winds across the Bay of Bengal, connecting Nagapattinam ports with Sri Vijaya, Cambodia, and Song-era trade ports.',
      'Brass sun-compasses, star-altitude knots (kamal boards), and oral tide almanacs guided open-water crossings without electronics.',
    ],
    moral: 'Reading wind, water, and star geometry connected India’s coasts peacefully.',
  },
  {
    id: 'kids-tenali-brinjal',
    category: 'Kids',
    language: 'en',
    title: 'Tenali Ramakrishna’s Starry Counting Trick',
    subtitle: 'Laughter, wit, and lateral thinking at Vijayanagara Court',
    readingTime: '3 min read',
    content: [
      'When a boasting visitor challenged Emperor Krishnadevaraya’s court to count all the stars in the night sky and every blade of grass in Hampi by dawn, the ministers fell silent.',
      'Tenali Ramakrishna walked in carrying a fluffy black sheep with a brass bell around its neck. "Your Majesty, there are as many stars in heaven as hairs on this sheep!" he declared cheerfully.',
      '"Whenever you doubt my count, have our guest verify it strand by strand right here beside our count of rice grains!" The court burst into applause at turning an unfair riddle back with humor.',
    ],
    moral: 'Quick wit and cheerful calm can untangle impossible questions.',
  },
  {
    id: 'devotional-annamacharya-tyagaraja',
    category: 'Devotional',
    language: 'te',
    title: 'అన్నమయ్య & త్యాగరాజ నాద భక్తి',
    subtitle: 'తెలుగు సంకీర్తన, తంబురా శ్రుతి & కుటుంబ సామూహిక గానం',
    readingTime: '3 min read',
    sloka: 'బ్రహ్మమొక్కటే పరబ్రహ్మమొక్కటే… నిందాస్తుతులు లేని నీతియొక్కటే!',
    content: [
      'పదకవితా పితామహుడు తాళ్లపాక అన్నమాచార్యులు 32,000కు పైగా సంకీర్తనలను రాగిరేకులపై భద్రపరిచారు. "అందరిలోనూ ఒకే దైవత్వం ఉంది" అనే సమానత్వ భావన ప్రతి కీర్తనలో వినిపిస్తుంది.',
      'సద్గురు త్యాగరాజ స్వామి కావేరీ తీరంలో పంచరత్న కృతులతో సంగీత భక్తిని ఆవిష్కరించారు. సాయంత్రం ఇంట్లో అందరూ కలిసి ఒక్క పద్యం లేదా కీర్తన పాడుకుంటే మనసుకు ప్రశాంతత లభిస్తుంది.',
    ],
    moral: 'మంచి మాట, సమానత్వం మరియు సంగీతం కుటుంబాన్ని ప్రేమతో కలుపుతాయి.',
  },
  {
    id: 'devotional-adi-shankara-unity',
    category: 'Devotional',
    language: 'en',
    title: 'Adi Shankaracharya & the Four Corners of India',
    subtitle: 'From Kalady to Sringeri, Puri, Dwarka & Badrinath on foot',
    readingTime: '4 min read',
    sloka: 'मनो बुद्ध्यहङ्कार चित्तानि नाहम्… चिदानन्दरूपः शिवोऽहम् शिवोऽहम्॥',
    content: [
      'Walking across the Indian subcontinent in the 8th century, young Adi Shankaracharya debated philosophical schools with humility and composed lucid hymns like Bhaja Govindam so ordinary households could grasp timeless ethics.',
      'He established four spiritual seats at Sringeri (South), Puri (East), Dwarka (West), and Jyotirmath near Badrinath (North)—weaving cultural kinship across languages and mountains.',
      'Bhaja Govindam reminds families: kindness toward guests, steady learning, and sharing bread bring enduring peace.',
    ],
    moral: 'Knowledge blossoms when paired with humility, service, and unity across regions.',
  },
  {
    id: 'moral-satyameva-jayate',
    category: 'Moral Stories',
    language: 'en',
    title: 'Three Filters Before You Speak',
    subtitle: 'Everyday family communication rule for calm homes',
    readingTime: '2 min read',
    content: [
      'Before sharing urgent news or repeating a rumor in a family chat, pause for three checks: Is it verified true? Is it kindly phrased? Is it genuinely useful right now?',
      'Passing every message—especially during stressed outages or storms—through Truth, Kindness, and Usefulness stops panic before it spreads.',
    ],
    moral: 'Wait three seconds, check the facts, and speak only what helps.',
  },

  {
    id: 'ramayana-bow',
    category: 'Ramayanam',
    title: 'The Celestial Bow of Shiva',
    subtitle: 'Bala Kanda • How Rama won Sita’s hand with humility',
    readingTime: '3 min read',
    content: [
      'King Janaka of Mithila possessed a mighty bow that once belonged to Lord Shiva. It was so heavy that hundreds of strong men were needed just to roll its carriage into the hall.',
      'Kings and princes from distant lands arrived for Princess Sita’s Swayamvar, hoping to lift and string the bow. One by one, they strained with all their might, yet the bow did not even budge.',
      'Then Sage Vishwamitra nodded gently to young Prince Rama. Rama walked forward calmly, bowed with deep respect to the sacred bow, and lifted it effortlessly with one hand. As he drew the bowstring, it snapped with a sound like thunder.',
      'Amid showers of flowers and joyful cheers, Sita placed the garland around Rama’s neck, beginning a bond rooted in truth, respect, and dharma.',
    ],
    moral: 'True strength is quiet, humble, and guided by respect.',
  },
  {
    id: 'ramayana-dharma',
    category: 'Ramayanam',
    title: 'The Promise of Dharma',
    subtitle: 'Ayodhya Kanda • Keeping one’s word above all else',
    readingTime: '3 min read',
    content: [
      'On the morning Ayodhya prepared to crown Rama as king, Queen Kaikeyi reminded King Dasharatha of two old boons he had promised her: Bharata must be crowned, and Rama must live in the forest for fourteen years.',
      'Dasharatha was heartbroken, but Rama smiled peacefully. He comforted his father, saying that a king’s word is sacred and must never be broken.',
      'Sita and Lakshmana refused to stay behind in palace comfort. Together, the three walked into the forest with serene courage. Later, Bharata placed Rama’s wooden sandals on the throne, ruling only as a caretaker until his brother’s return.',
    ],
    moral: 'Honoring our promises and standing by family in hard times defines true nobility.',
  },
  {
    id: 'ramayana-hanuman',
    category: 'Ramayanam',
    title: 'Hanuman’s Leap Across the Ocean',
    subtitle: 'Sundara Kanda • Faith and fearless service',
    readingTime: '3 min read',
    content: [
      'Standing at the southern shore of the vast ocean, the vanaras wondered who could cross a hundred yojanas to reach Lanka and find Mother Sita.',
      'Jambavan reminded Hanuman of his forgotten strength. Remembering his purpose, Hanuman grew mighty, bowed to Rama, and leaped from Mahendra mountain across the roaring waves.',
      'Along the way, he respectfully greeted Mount Mainaka, outwitted Surasa with quick thinking, and overcame Simhika. Reaching Ashoka Vatika, he delivered Rama’s ring to Sita, filling her heart with hope.',
    ],
    moral: 'When we act with devotion and self-belief, no ocean is too wide to cross.',
  },
  {
    id: 'mahabharata-bird',
    category: 'Mahabharatam',
    title: 'The Bird’s Eye Test',
    subtitle: 'Guru Dronacharya’s lesson in single-minded focus',
    readingTime: '2 min read',
    content: [
      'Guru Dronacharya placed a wooden bird high on a distant tree branch and called his royal students for an archery test.',
      'He asked the first prince, “What do you see?” The prince replied, “I see the tree, the sky, my brothers, and the bird.” Dronacharya gently asked him to step aside.',
      'One by one, the princes described the leaves, branches, and wind. Finally, Arjuna stepped up and drew his bow. When asked what he saw, Arjuna answered, “I see only the eye of the bird, Guruji—nothing else.”',
      'Dronacharya smiled and told him to release the arrow. It struck the exact center of the target.',
    ],
    moral: 'Extraordinary results come from calm, single-pointed focus.',
  },
  {
    id: 'mahabharata-yaksha',
    category: 'Mahabharatam',
    title: 'Yaksha Prashna: The Wisest Answers',
    subtitle: 'Yudhishthira’s patience and wisdom at the enchanted lake',
    readingTime: '3 min read',
    content: [
      'Exhausted and thirsty in the forest, the Pandava brothers searched for water. One by one, Bhima, Arjuna, Nakula, and Sahadeva reached a crystal-clear lake, ignored the warning voice of a Yaksha, and collapsed.',
      'When Yudhishthira arrived and saw his brothers, he paused and respectfully agreed to answer the Yaksha’s riddles before drinking.',
      '“What is faster than the wind?” asked the Yaksha. “The mind,” replied Yudhishthira. “What is the greatest wonder in the world?” “Every day people see others depart, yet live as if they will stay forever.”',
      'Delighted by his humility and wisdom, the Yaksha revealed himself as Dharma and restored all four brothers to life.',
    ],
    moral: 'Patience, humility, and thoughtful listening save us when strength alone cannot.',
  },
  {
    id: 'gita-karma',
    category: 'Bhagavad Gita',
    title: 'Focus on Effort, Not Worry',
    subtitle: 'Bhagavad Gita • Chapter 2, Verse 47',
    readingTime: '2 min read',
    sloka: 'Karmanye vadhikaraste ma phaleshu kadachana |\nMa karma-phala-hetur bhur ma te sango ’stv akarmani ||',
    content: [
      'Meaning: You have a right to perform your prescribed duties sincerely, but you are not entitled to anxious attachment over the fruits of your actions. Never let the desire for reward be your only motive, nor ever fall into laziness.',
      'When students study for exams, or parents work hard for their family, worrying endlessly about outcomes steals our peace and energy. Giving our 100% best effort with a calm heart is the secret to both joy and excellence.',
    ],
    moral: 'Do your best work wholeheartedly, and let go of unnecessary worry.',
  },
  {
    id: 'gita-dharma',
    category: 'Bhagavad Gita',
    title: 'Goodness Always Rises Again',
    subtitle: 'Bhagavad Gita • Chapter 4, Verse 7',
    readingTime: '2 min read',
    sloka: 'Yada yada hi dharmasya glanir bhavati bharata |\nAbhyutthanam adharmasya tadatmanam srijamy aham ||',
    content: [
      'Meaning: Whenever righteousness declines and unrighteousness rises, the Divine manifests to protect the good and restore balance.',
      'Even in difficult times, kindness, honesty, and truth never truly disappear. Every small good deed we do at home or in our community helps tip the balance toward light.',
    ],
    moral: 'Never lose hope—standing up for what is right always brings light back.',
  },
  {
    id: 'gita-self',
    category: 'Bhagavad Gita',
    title: 'Be Your Own Best Friend',
    subtitle: 'Bhagavad Gita • Chapter 6, Verse 5',
    readingTime: '2 min read',
    sloka: 'Uddhared atmanatmanam natmanam avasadayet |\nAtmaiva hy atmano bandhur atmaiva ripur atmanah ||',
    content: [
      'Meaning: Uplift yourself by your own efforts; never degrade or discourage yourself. Indeed, your own mind is your best friend when disciplined, and your greatest obstacle when uncontrolled.',
      'Positive habits—waking up cheerfully, speaking kindly, and practicing a skill daily—turn our mind into a lifelong ally.',
    ],
    moral: 'Encourage yourself every day; a calm, disciplined mind is your greatest friend.',
  },
  {
    id: 'moral-rabbit-lion',
    category: 'Moral Stories',
    title: 'The Clever Rabbit and the Lion',
    subtitle: 'Panchatantra • Wisdom is stronger than brute force',
    readingTime: '3 min read',
    content: [
      'Once, a proud lion terrorized the animals of a lush forest. To save everyone, the animals agreed to send one creature each day for his meal.',
      'When it was a tiny rabbit’s turn, he walked slowly and arrived late. The furious lion roared, “Why are you late?” The rabbit bowed and said, “O King, another fierce lion stopped me on the way, claiming he rules this forest!”',
      'Enraged, the lion demanded to see his rival. The clever rabbit led him to a deep stone well and pointed inside. Seeing his own reflection in the water, the lion roared and leaped in—never to trouble the forest again.',
    ],
    moral: 'Calm intelligence and quick wit can overcome even the biggest bully.',
  },
  {
    id: 'moral-tenali-mangoes',
    category: 'Moral Stories',
    title: 'Tenali Rama & the Golden Mangoes',
    subtitle: 'Tenali Rama • Humor that teaches fairness',
    readingTime: '3 min read',
    content: [
      'King Krishnadevaraya’s mother wished to donate mangoes to learned scholars before passing away, but passed before fulfilling her wish. Greedy courtiers told the king that only donating solid gold mangoes would give her peace.',
      'Seeing the courtiers’ greed, Tenali Rama invited them to his home for a ceremony in his own mother’s memory. When they arrived, he brought out red-hot iron rods!',
      '“My mother had knee pain before she passed,” Tenali explained innocently. “So burning you with hot iron will surely cure her!” The courtiers gasped and confessed their trick, and the king laughed heartily at Tenali’s sharp wit.',
    ],
    moral: 'Honesty and common sense always defeat greed and superstition.',
  },
];
