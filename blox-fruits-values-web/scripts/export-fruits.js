const fs = require('node:fs');
const path = require('node:path');

const botFruitsPath = path.join(__dirname, '..', '..', 'blox-fruits-bot', 'src', 'data', 'fruits.js');
const { FRUITS } = require(botFruitsPath);

const FRUITS_ASSETS_DIR = path.join(__dirname, '..', 'public', 'assets', 'fruits');

const enriched = FRUITS.map((fruit) => {
  // Use the local physical fruit PNG for Physical fruits and their Perm/West/East counterparts
  let baseId = fruit.id.startsWith('perm_') ? fruit.id.replace(/^perm_/, '') : fruit.id;
  if (baseId.startsWith('dragon_')) baseId = 'dragon';
  const localPng = path.join(FRUITS_ASSETS_DIR, `${baseId}.png`);
  const iconUrl = fs.existsSync(localPng) ? `assets/fruits/${baseId}.png` : null;

  return {
    ...fruit,
    iconUrl,
  };
});

const outDir = path.join(__dirname, '..', 'public', 'data');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'fruits.json'), JSON.stringify(enriched, null, 2), 'utf8');
const withIcons = enriched.filter((f) => f.iconUrl).length;
console.log(`Exported ${enriched.length} fruits (${withIcons} with real local fruit icons!) to public/data/fruits.json`);
