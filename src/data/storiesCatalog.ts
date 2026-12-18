export type StoryCategory = 'Ramayanam' | 'Mahabharatam' | 'Bhagavad Gita' | 'Moral Stories';

export interface StoryEntry {
  id: string;
  category: StoryCategory;
  title: string;
  subtitle: string;
  readingTime: string;
  sloka?: string;
  content: string[];
  moral: string;
}

export const STORIES_CATALOG: StoryEntry[] = [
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
