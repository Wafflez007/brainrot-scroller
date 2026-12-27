const WARMUP_MEMES = [
  { topText: 'POV: YOU OPENED ONE TAB', bottomText: 'AND IT IS NOW 4:17 AM', format: 'POV' },
  { topText: 'NOBODY:', bottomText: 'MY LAST TWO BRAIN CELLS AT 3AM', format: 'NOBODY' },
  { topText: 'ME: I WILL BE PRODUCTIVE TODAY', bottomText: 'ALSO ME: STARING AT PIXELS FOR 6 HOURS', format: 'CLASSIC' },
  { topText: 'WHEN THE CODE WORKS', bottomText: 'AND YOU HAVE ZERO IDEA WHY', format: 'WHEN' },
  { topText: 'BRO REALLY SAID', bottomText: 'JUST ONE MORE SCROLL BEFORE SLEEP', format: 'BRO' },
  { topText: 'SYSTEM ALERT:', bottomText: 'ATTENTION SPAN DROPPED BELOW 3 SECONDS', format: 'ALERT' },
  { topText: 'POV: YOU DELETED SYSTEM32', bottomText: 'TO MAKE MORE ROOM FOR MEMES', format: 'POV' },
  { topText: 'ME AT 3AM WONDERING', bottomText: 'IF FISH KNOW THEY ARE WET', format: '3AM' },
  { topText: 'NOBODY:', bottomText: 'THE MICROWAVE AT 2AM: MMMMMMMM', format: 'NOBODY' },
  { topText: 'WHEN YOU FORGET YOUR PHONE', bottomText: 'AND HAVE TO PERCEIVE REALITY RAW', format: 'WHEN' },
  { topText: 'ERROR 404:', bottomText: 'SEROTONIN NOT FOUND IN THIS SECTOR', format: 'ALERT' },
  { topText: 'BRO REALLY LOOKED AT THIS', bottomText: 'AND SAID LITERALLY ME FR', format: 'BRO' },
  { topText: 'NO THOUGHTS', bottomText: 'JUST 144P TELEVISION STATIC', format: 'CLASSIC' },
  { topText: 'POV: YOUR WIFI DROPS', bottomText: 'AND YOU SEE YOUR OWN REFLECTION', format: 'POV' },
  { topText: 'ME EXPLAINING MY HACKATHON', bottomText: 'ON 2 HOURS OF SLEEP AND ICED COFFEE', format: 'CLASSIC' },
  { topText: 'WHEN THE GROUP CHAT', bottomText: 'LEAKS INTO REAL LIFE', format: 'WHEN' },
  { topText: 'PLEASE DO NOT PERCEIVE ME', bottomText: 'I AM BUFFERING AT 12 KBPS', format: 'ALERT' },
  { topText: 'NOBODY:', bottomText: 'MY BRAIN REPLAYING A 2016 EMBARRASSMENT', format: 'NOBODY' },
  { topText: 'ME AT 3AM:', bottomText: 'IS CEREAL TECHNICALLY A COLD SOUP', format: '3AM' },
  { topText: 'REALITY.EXE STOPPED WORKING', bottomText: 'SEND CRASH REPORT TO THE VOID', format: 'ALERT' },
  { topText: 'BRO REALLY DEPLOYED TO PROD', bottomText: 'ON A FRIDAY AT 4:59 PM', format: 'BRO' },
  { topText: 'WHEN YOU CLOSE THE APP', bottomText: 'AND IMMEDIATELY REOPEN THE SAME APP', format: 'WHEN' },
  { topText: 'AVERAGE TUESDAY', bottomText: 'IN THE ALGORITHM MINES', format: 'CLASSIC' },
  { topText: 'POV: THE ALGORITHM KNOWS', bottomText: 'WHAT YOU ARE THINKING BEFORE YOU DO', format: 'POV' },
];

const HIGH_ROT_MEMES = [
  { topText: 'WARNING: CORTEX OVERCLOCKED', bottomText: 'BRAIN SMOOTHNESS REACHING 99.9%', format: 'ALERT' },
  { topText: 'ME AFTER 45 MINUTES OF', bottomText: 'PURE UNFILTERED PIXEL SLUDGE', format: '3AM' },
  { topText: 'THE VOICES IN THE GPU', bottomText: 'ARE GENERATING PEAK FICTION', format: 'ALERT' },
  { topText: 'BRO REALLY ENTERED THE ROT', bottomText: 'AND EXPECTED TO LEAVE NORMAL', format: 'BRO' },
  { topText: 'POV: YOUR LAST NEURON', bottomText: 'JUST FILED FOR EARLY RETIREMENT', format: 'POV' },
  { topText: 'LOBOTOMY PROTOCOL ACTIVE', bottomText: 'DO NOT RESIST THE SCROLL', format: 'ALERT' },
  { topText: 'WHEN THE JPEG COMPRESSION', bottomText: 'HITS HARDER THAN REALITY', format: 'WHEN' },
  { topText: 'NOBODY:', bottomText: 'ABSOLUTE CINEMA AT 240P', format: 'NOBODY' },
];

let deck = [];
let lastPickedKey = null;

function shuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function refillDeck(rotLevel) {
  const source = rotLevel >= 55 ? [...WARMUP_MEMES, ...HIGH_ROT_MEMES, ...HIGH_ROT_MEMES] : WARMUP_MEMES;
  deck = shuffle(source);
  if (deck.length > 1 && `${deck[0].topText}|${deck[0].bottomText}` === lastPickedKey) {
    const swapIdx = Math.floor(Math.random() * (deck.length - 1)) + 1;
    [deck[0], deck[swapIdx]] = [deck[swapIdx], deck[0]];
  }
}

export function generateWarmupCaption(rotLevel = 0) {
  if (deck.length === 0) {
    refillDeck(rotLevel);
  }
  const next = deck.shift();
  lastPickedKey = `${next.topText}|${next.bottomText}`;
  return {
    topText: next.topText,
    bottomText: next.bottomText,
    format: next.format,
    description: 'Instant procedural rot synthesis',
    source: 'warmup',
  };
}
