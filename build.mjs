// Baut dist/index.html: eine einzige Datei, die offline funktioniert (Schriften, Symbole, Bibliotheken eingebettet).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const NM = process.env.NM || path.resolve('node_modules');
const src = f => fs.readFileSync(path.join('src', f), 'utf8');
const tplJs = src('templates.js');

// Symbole sammeln: aus den Vorlagen + feste Auswahl für den Symbol-Picker
const ctx = {}; vm.runInNewContext(tplJs + ';this.CATS=CATS', ctx);
const names = new Set(['label', 'apps', 'star', 'person']);
for (const c of ctx.CATS) {
  names.add(c.ic);
  for (const s of c.styles) s.icon && names.add(s.icon);
  for (const it of c.items) { if (Array.isArray(it) && it[2]) names.add(it[2]); if (it && it.icon) names.add(it.icon); }
}
const extra = `home kitchen restaurant local_cafe bakery_dining egg set_meal lunch_dining rice_bowl grain eco spa local_florist park yard potted_plant water_drop ac_unit local_fire_department icecream cake liquor wine_bar local_bar nutrition cookie soup_kitchen local_pizza local_drink outdoor_grill inventory_2 archive cable power bolt lightbulb cleaning_services soap local_laundry_service checkroom chair bed bathtub shower build handyman hardware plumbing key battery_full usb router tv print headphones mobile photo_camera sports_esports toys extension menu_book school edit palette brush music_note science calculate public sports_soccer backpack child_care pets favorite celebration redeem local_shipping mail call location_on qr_code_2 wifi warning priority_high arrow_upward recycling delete medication medical_services healing description folder receipt_long savings directions_car work euro sell event schedule calendar_month check_box check_circle sunny cloud bedtime forest grass shopping_basket shopping_cart umbrella thermostat flight luggage hiking pedal_bike fitness_center pool mood face lock visibility block notifications garage cottage stairs`.split(/\s+/);
extra.forEach(n => names.add(n));
const EMO = {
  'Tiere': 'cat-face dog-face rabbit-face bear panda koala fox tiger-face lion mouse-face hamster pig-face cow-face monkey-face frog unicorn horse-face owl penguin baby-chick hatching-chick front-facing-baby-chick bird duck chicken honeybee butterfly lady-beetle snail turtle tropical-fish fish blowfish dolphin spouting-whale octopus crab hedgehog sloth otter chipmunk deer elephant giraffe hippopotamus sauropod t-rex teddy-bear paw-prints bone seal polar-bear',
  'Obst & Gemüse': 'red-apple green-apple pear tangerine lemon banana watermelon grapes strawberry blueberries melon cherries peach mango pineapple coconut kiwi-fruit tomato avocado eggplant potato carrot ear-of-corn hot-pepper bell-pepper cucumber leafy-green broccoli garlic onion mushroom brown-mushroom',
  'Essen & Süßes': 'bread croissant baguette-bread pancakes cheese-wedge egg bacon pizza taco sushi cooked-rice steaming-bowl cookie cupcake shortcake birthday-cake doughnut candy lollipop chocolate-bar popcorn ice-cream soft-ice-cream honey-pot glass-of-milk hot-beverage teacup-without-handle bubble-tea baby-bottle salt jar',
  'Natur & Wetter': 'sunflower tulip rose hibiscus cherry-blossom blossom seedling herb four-leaf-clover cactus evergreen-tree potted-plant sun sun-with-face rainbow cloud snowflake ice snowman crescent-moon star glowing-star sparkles',
  'Herzen & Feste': 'red-heart two-hearts sparkling-heart heart-with-ribbon wrapped-gift balloon party-popper christmas-tree jack-o-lantern ghost crown ribbon candle rocket musical-notes house kite smiling-face-with-heart-eyes star-struck partying-face',
};
const icons = {}, missing = [], groups = [];
const fe = JSON.parse(fs.readFileSync(path.join(NM, '@iconify-json/fluent-emoji-high-contrast/icons.json'), 'utf8'));
for (const [g, list] of Object.entries(EMO)) {
  const l = list.split(' ');
  for (const n of l) { const ic = fe.icons[n]; if (!ic) { missing.push(n); continue; }
    icons[n] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ic.width || fe.width} ${ic.height || fe.height}" fill="currentColor">${ic.body}</svg>`; }
  groups.push([g, l]);
}
// Emoji-Namen, die in Vorlagen vorkommen, nicht als Material-Symbol suchen
for (const n of Object.keys(icons)) names.delete(n);
const mat = [];
for (const n of names) {
  const dir = path.join(NM, '@material-symbols/svg-500/rounded');
  const f = [`${n}-fill.svg`, `${n}.svg`].map(x => path.join(dir, x)).find(fs.existsSync);
  if (!f) { missing.push(n); continue; }
  const d = [...fs.readFileSync(f, 'utf8').matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join(' ');
  icons[n] = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" fill="currentColor"><path d="${d}"/></svg>`; mat.push(n);
}
groups.push(['Haushalt & Büro', mat]);
if (missing.length) { console.error('Fehlende Symbole:', missing.join(', ')); process.exit(1); }

// Schriften als data:-URIs
// Variable Schriften (stufenlose Dicke) und einige feste
const VAR = [['Archivo','archivo',100,900],['Inter','inter',100,900],['Montserrat','montserrat',100,900],['Lexend','lexend',100,900],
  ['Oswald','oswald',200,700],['Roboto Condensed','roboto-condensed',100,900],['Fredoka','fredoka',300,700],['Nunito','nunito',200,1000],
  ['Quicksand','quicksand',300,700],['Comfortaa','comfortaa',300,700],['Baloo 2','baloo-2',400,800],['Caveat','caveat',400,700],
  ['Dancing Script','dancing-script',400,700],['Roboto Slab','roboto-slab',100,900],['Playfair Display','playfair-display',400,900]];
const STAT = [['Space Mono','space-mono',[400,700]],['Bebas Neue','bebas-neue',[400]],['Pacifico','pacifico',[400]],['Permanent Marker','permanent-marker',[400]],
  ['Lobster','lobster',[400]],['Patrick Hand','patrick-hand',[400]],['Abril Fatface','abril-fatface',[400]]];
let css = '';
const face = (fam, w, file) => `@font-face{font-family:"${fam}";font-weight:${w};font-style:normal;font-display:block;src:url(data:font/woff2;base64,${fs.readFileSync(file).toString('base64')}) format("woff2")}\n`;
for (const [fam, pkg, a, b] of VAR) css += face(fam, `${a} ${b}`, path.join(NM, `@fontsource-variable/${pkg}/files/${pkg}-latin-wght-normal.woff2`));
for (const [fam, pkg, ws] of STAT) for (const w of ws) css += face(fam, w, path.join(NM, `@fontsource/${pkg}/files/${pkg}-latin-${w}-normal.woff2`));

const safe = s => s.replace(/<\/script/gi, '<\\/script');
let html = src('index.src.html')
  .replace('/*FONTS*/', () => css)
  .replace('/*NIIMBLUE*/', () => safe(fs.readFileSync(path.join(NM, '@mmote/niimbluelib/dist/umd/niimbluelib.min.js'), 'utf8')))
  .replace('/*QRCODE*/', () => safe(fs.readFileSync(path.join(NM, 'qrcode-generator/qrcode.js'), 'utf8')) + ';qrcode.stringToBytes=qrcode.stringToBytesFuncs["UTF-8"];')
  .replace('/*ICONS*/', () => 'window.NB_ICONS=' + JSON.stringify(icons) + ';window.NB_IGROUPS=' + JSON.stringify(groups) + ';')
  .replace('/*TEMPLATES*/', () => safe(tplJs))
  .replace('/*APP*/', () => safe(src('app.js')));
fs.mkdirSync('dist', {recursive: true});
fs.writeFileSync('dist/index.html', html);
console.log(`dist/index.html: ${(html.length / 1024).toFixed(0)} KB, ${Object.keys(icons).length} Symbole`);
