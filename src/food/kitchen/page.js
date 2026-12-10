import { FoodGame } from './game.js';

let activeGame = null;

export function foodPage() {
  return '<section class="food-game" id="food-game" aria-label="岭南美食厨房"><div id="food-screen"></div><div id="food-live" class="food-sr-only" aria-live="polite" aria-atomic="true"></div></section>';
}

export function mountFood(root) {
  disposeFood();
  if (!root) return;
  activeGame = new FoodGame(root);
  activeGame.mount();
}

export function disposeFood() {
  if (!activeGame) return;
  activeGame.dispose();
  activeGame = null;
}
