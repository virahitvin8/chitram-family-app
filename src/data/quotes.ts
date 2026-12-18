export interface QuoteEntry {
  text: string;
  textTe?: string;
  author: string;
}

export const FAMILY_QUOTES: QuoteEntry[] = [
  {
    text: 'Anaganaga raagam athisayilluchunundu — with continuous practice, even the hardest skill becomes effortless.',
    textTe: 'అనగనగ రాగ మతిశయిల్లుచునుండు — సాధనమున పనులు సమకూరు ధరలోన.',
    author: 'Vemana Satakam',
  },
  {
    text: 'Uppu kappurambu nokka polika nundu — true character is revealed by actions, not appearances.',
    textTe: 'ఉప్పు కప్పురంబు నొక్క పోలికనుండు, చూడ చూడ రుచులు జాడ వేరు.',
    author: 'Vemana Satakam',
  },
  {
    text: 'Learn from yesterday, live for today, hope for tomorrow. The important thing is not to stop questioning.',
    author: 'Albert Einstein',
  },
  {
    text: 'Education is the most powerful weapon which you can use to change the world.',
    author: 'Nelson Mandela',
  },
  {
    text: 'A family that learns, laughs, and watches together stays connected across any distance.',
    textTe: 'కలిసి నేర్చుకునే, కలిసి నవ్వుకునే కుటుంబం ఎప్పటికీ ఒక్కటిగా ఉంటుంది.',
    author: 'FamilyPlayer',
  },
  {
    text: 'Small daily improvements over time lead to stunning results.',
    author: 'Robin Sharma',
  },
  {
    text: 'Tell me and I forget. Teach me and I remember. Involve me and I learn.',
    author: 'Benjamin Franklin',
  },
  {
    text: 'Curiosity is the wick in the candle of learning.',
    author: 'William Arthur Ward',
  },
  {
    text: 'Kindness is a language which the deaf can hear and the blind can see.',
    author: 'Mark Twain',
  },
  {
    text: 'The best time to plant a tree was 20 years ago. The second best time is today.',
    author: 'Proverb',
  },
  {
    text: 'Knowledge is power; sharing knowledge with family multiplies it.',
    author: 'FamilyPlayer',
  },
  {
    text: 'Health is the greatest gift, contentment the greatest wealth, faithfulness the best relationship.',
    author: 'Gautama Buddha',
  },
];

export function getQuoteOfTheDay(): QuoteEntry {
  const dayIndex = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
  return FAMILY_QUOTES[dayIndex % FAMILY_QUOTES.length];
}
