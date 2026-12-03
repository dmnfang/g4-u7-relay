/* items.js: Grade 4 Unit 7 fruit and vegetables. Images live in assets/images, named by id
   (webp wins over png). Any item without a file falls back to its emoji. */
export const ITEMS = [
  { id: 'onions', name: 'onions', emoji: '🧅', ext: 'webp' },
  { id: 'mushrooms', name: 'mushrooms', emoji: '🍄', ext: 'webp' },
  { id: 'green-peppers', name: 'green peppers', emoji: '🫑', ext: 'webp' },
  { id: 'melons', name: 'melons', emoji: '🍈', ext: 'webp' },
  { id: 'peaches', name: 'peaches', emoji: '🍑', ext: 'webp' },
  { id: 'bananas', name: 'bananas', emoji: '🍌', ext: 'webp' },
  { id: 'tomatoes', name: 'tomatoes', emoji: '🍅', ext: 'webp' },
  { id: 'cabbages', name: 'cabbages', emoji: '🥬', ext: 'webp' },
  { id: 'corn', name: 'corn', emoji: '🌽', ext: 'webp' },
  { id: 'apples', name: 'apples', emoji: '🍎', ext: 'webp' },
  { id: 'pineapples', name: 'pineapples', emoji: '🍍', ext: 'webp' },
  { id: 'cherries', name: 'cherries', emoji: '🍒', ext: 'webp' },
  { id: 'carrots', name: 'carrots', emoji: '🥕', ext: 'webp' },
  { id: 'cucumbers', name: 'cucumbers', emoji: '🥒', ext: 'webp' },
  { id: 'potatoes', name: 'potatoes', emoji: '🥔', ext: 'webp' },
  { id: 'strawberries', name: 'strawberries', emoji: '🍓', ext: 'webp' },
  { id: 'oranges', name: 'oranges', emoji: '🍊', ext: 'webp' },
  { id: 'kiwi-fruits', name: 'kiwi fruits', emoji: '🥝', ext: 'png' },
];
export const MIN_QTY = 2;
export const MAX_QTY = 9;
export const itemHTML = item => `<img src="./assets/images/${item.id}.${item.ext}" alt="${item.name}" draggable="false" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'emoji',textContent:'${item.emoji}'}))">`;
/* Decode every picture up front so none pop in during play. */
export const preload = () => ITEMS.forEach(i => { const im = new Image(); im.src = `./assets/images/${i.id}.${i.ext}`; });
