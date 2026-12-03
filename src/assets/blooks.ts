import { assetUrl } from '../utils/assetUrl';

export type BlookRarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare'
  | 'Epic'
  | 'Legendary'
  | 'Chroma';

export interface BlookAsset {
  id: string;
  name: string;
  pack: string;
  rarity: BlookRarity;
  rarityColor: string;
  imagePath: string;
}

export const RARITY_COLORS: Record<BlookRarity, string> = {
  Common: '#9ca3af',
  Uncommon: '#4bc22e',
  Rare: '#0a14fa',
  Epic: '#be0000',
  Legendary: '#ff910f',
  Chroma: '#00ccff',
};

const RAW_BLOOKS: Array<{
  id: string;
  name: string;
  pack: string;
  rarity: BlookRarity;
}> = [
  { id: 'chick', name: 'Chick', pack: 'Starter / Farm', rarity: 'Common' },
  { id: 'dog', name: 'Dog', pack: 'Pet Pack', rarity: 'Common' },
  { id: 'cat', name: 'Cat', pack: 'Pet Pack', rarity: 'Common' },
  { id: 'frog', name: 'Frog', pack: 'Wonderland / Pond', rarity: 'Common' },
  { id: 'duck', name: 'Duck', pack: 'Farm Pack', rarity: 'Common' },
  { id: 'cow', name: 'Cow', pack: 'Farm Pack', rarity: 'Common' },
  { id: 'pig', name: 'Pig', pack: 'Farm Pack', rarity: 'Common' },
  { id: 'rabbit', name: 'Rabbit', pack: 'Forest Pack', rarity: 'Common' },
  { id: 'bee', name: 'Bee', pack: 'Bug Pack', rarity: 'Uncommon' },
  { id: 'owl', name: 'Owl', pack: 'Forest Pack', rarity: 'Uncommon' },
  { id: 'fox', name: 'Fox', pack: 'Forest Pack', rarity: 'Uncommon' },
  { id: 'panda', name: 'Panda', pack: 'Safari Pack', rarity: 'Uncommon' },
  { id: 'raccoon', name: 'Raccoon', pack: 'Forest Pack', rarity: 'Uncommon' },
  { id: 'koala', name: 'Koala', pack: 'Outback Pack', rarity: 'Uncommon' },
  { id: 'sloth', name: 'Sloth', pack: 'Jungle Pack', rarity: 'Uncommon' },
  { id: 'penguin', name: 'Penguin', pack: 'Blizzard Pack', rarity: 'Uncommon' },
  { id: 'turtle', name: 'Turtle', pack: 'Aquatic Pack', rarity: 'Uncommon' },
  { id: 'dolphin', name: 'Dolphin', pack: 'Aquatic Pack', rarity: 'Rare' },
  { id: 'lion', name: 'Lion', pack: 'Safari Pack', rarity: 'Rare' },
  { id: 'tiger', name: 'Tiger', pack: 'Safari Pack', rarity: 'Rare' },
  { id: 'elf', name: 'Elf', pack: 'Medieval Pack', rarity: 'Rare' },
  { id: 'wizard', name: 'Wizard', pack: 'Medieval Pack', rarity: 'Rare' },
  { id: 'unicorn', name: 'Unicorn', pack: 'Medieval Pack', rarity: 'Epic' },
  { id: 'dragon', name: 'Dragon', pack: 'Medieval Pack', rarity: 'Epic' },
  { id: 'ghost', name: 'Ghost', pack: 'Spooky Pack', rarity: 'Epic' },
  { id: 'queen', name: 'Queen', pack: 'Medieval Pack', rarity: 'Epic' },
  { id: 'king', name: 'King', pack: 'Medieval Pack', rarity: 'Legendary' },
  { id: 'kingofhearts', name: 'King of Hearts', pack: 'Wonderland Pack', rarity: 'Legendary' },
  { id: 'astronaut', name: 'Astronaut', pack: 'Space Pack', rarity: 'Legendary' },
  { id: 'alien', name: 'Alien', pack: 'Space Pack', rarity: 'Rare' },
  { id: 'megabot', name: 'Mega Bot', pack: 'Bot Pack', rarity: 'Legendary' },
  { id: 'babyshark', name: 'Baby Shark', pack: 'Aquatic Pack', rarity: 'Epic' },
  { id: 'megalodon', name: 'Megalodon', pack: 'Aquatic Pack', rarity: 'Legendary' },
  { id: 'santaclaus', name: 'Santa Claus', pack: 'Blizzard Pack', rarity: 'Legendary' },
  { id: 'rainbowastronaut', name: 'Rainbow Astronaut', pack: 'Space Pack', rarity: 'Chroma' },
];

export const BLOOKS: BlookAsset[] = RAW_BLOOKS.map((b) => ({
  ...b,
  rarityColor: RARITY_COLORS[b.rarity],
  imagePath: assetUrl(`assets/blooks/${b.id}.svg`),
}));

const BLOOK_MAP = new Map(BLOOKS.map((b) => [b.id, b]));

export function getBlookById(id: string): BlookAsset {
  return BLOOK_MAP.get(id) ?? BLOOKS[0];
}
