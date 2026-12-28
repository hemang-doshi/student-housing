import type { AndroidSymbol } from 'expo-symbols';

/** SF Symbols (iOS) → Material Symbols (Android), so Android gets real icons instead of emoji fallbacks. */
export const MATERIAL: Record<string, AndroidSymbol> = {
  house: 'home', 'house.fill': 'home',
  'bubble.left.and.bubble.right': 'forum', 'bubble.left.and.bubble.right.fill': 'forum', 'bubble.left.fill': 'chat_bubble',
  heart: 'favorite_border', 'heart.fill': 'favorite',
  'person.crop.circle': 'account_circle', 'person.crop.circle.fill': 'account_circle',
  'person.2': 'group', 'person.2.fill': 'group',
  checkmark: 'check', xmark: 'close', 'checkmark.circle.fill': 'check_circle', 'checkmark.seal.fill': 'verified',
  'mappin.circle.fill': 'location_on', 'chevron.left': 'chevron_left', 'info.circle.fill': 'info',
  'paperplane.fill': 'send', 'wifi.exclamationmark': 'wifi_off', sparkles: 'auto_awesome',
};
