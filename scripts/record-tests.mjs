// Enregistre 10 vidéos de démonstration (1 par test) en mode headed.
// Usage : node scripts/record-tests.mjs
// Prérequis : le dev server tourne sur http://localhost:5173
//             (npm run dev dans un autre terminal)

import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const VIDEOS_DIR = path.join(ROOT, 'videos');
const TMP_DIR = path.join(VIDEOS_DIR, 'tmp');
const BASE = 'http://localhost:5173';
const SLOW_MO = 550; // ms entre les actions pour la lisibilité

fs.mkdirSync(TMP_DIR, { recursive: true });

// -----------------------------------------------------------------------------
// Runner : ouvre un contexte avec recordVideo, exécute fn, sauvegarde la vidéo.
// -----------------------------------------------------------------------------
async function runTest(browser, id, slug, fn) {
  const label = `Test ${id.toString().padStart(2, '0')} — ${slug}`;
  console.log(`\n▶ ${label}`);

  const context = await browser.newContext({
    recordVideo: { dir: TMP_DIR, size: { width: 1280, height: 900 } },
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();
  const video = page.video();

  try {
    await fn(page);
    await page.waitForTimeout(1200); // pause finale pour voir le résultat
  } catch (err) {
    console.error(`  ✗ ${err.message}`);
    await page.waitForTimeout(800);
  } finally {
    await context.close(); // déclenche la sauvegarde de la vidéo
    const dest = path.join(VIDEOS_DIR, `test-${id.toString().padStart(2, '0')}-${slug}.webm`);
    await video.saveAs(dest);
    console.log(`  ✓ Vidéo : videos/test-${id.toString().padStart(2, '0')}-${slug}.webm`);
  }
}

// -----------------------------------------------------------------------------
// Helpers réutilisés par plusieurs tests
// -----------------------------------------------------------------------------
async function resetApp(page) {
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(400);
}

async function createGroup(page, groupName, names) {
  await resetApp(page);
  await page.getByTestId('group-name-input').fill(groupName);
  for (let i = 0; i < names.length; i++) {
    if (i >= 2) await page.getByTestId('add-participant-field').click();
    await page.getByTestId(`participant-input-${i}`).fill(names[i]);
  }
  await page.getByTestId('create-group-submit').click();
  await page.waitForTimeout(400);
}

async function addExpense(page, { label, amount, payer, mode = 'equal' }) {
  await page.getByTestId('expense-label-input').fill(label);
  await page.getByTestId('expense-amount-input').fill(amount);
  if (payer) await page.getByTestId('expense-payer-select').selectOption({ label: payer });
  await page.getByTestId('expense-mode-select').selectOption(mode);
}


// -----------------------------------------------------------------------------
// LES 10 TESTS
// -----------------------------------------------------------------------------

const TESTS = [

  // --------------------------------------------------------------------------
  [1, 'creation-groupe-valide', async (page) => {
    // Happy path : créer un groupe avec 3 participants.
    await resetApp(page);
    await page.getByTestId('group-name-input').fill('Voyage');
    await page.getByTestId('participant-input-0').fill('Sam');
    await page.getByTestId('participant-input-1').fill('Luc');
    await page.getByTestId('add-participant-field').click();
    await page.getByTestId('participant-input-2').fill('Martine');
    await page.getByTestId('create-group-submit').click();
    // Vérification visuelle : les 3 chips apparaissent
    await page.waitForSelector('[data-testid="participants-list"]');
  }],

  // --------------------------------------------------------------------------
  [2, 'creation-groupe-solo', async (page) => {
    // Créer un groupe avec 1 seul participant → accepté (groupe "solo").
    await resetApp(page);
    await page.getByTestId('group-name-input').fill('Solo');
    await page.getByTestId('participant-input-0').fill('Alice');
    // Laisser le 2e champ vide
    await page.getByTestId('create-group-submit').click();
    // Le panneau participants doit apparaître, sans erreur.
    await page.waitForSelector('[data-testid="participants-list"]');
    await page.waitForTimeout(1500); // laisser le temps de voir le résultat
  }],

  // --------------------------------------------------------------------------
  [3, 'partage-egal-divisible', async (page) => {
    // 30 € / 3 = 10 € pile chacun. Soldes : payeur +20, autres -10 chacun.
    await createGroup(page, 'Voyage', ['Sam', 'Luc', 'Martine']);
    await addExpense(page, { label: 'Resto', amount: '30', payer: 'Sam', mode: 'equal' });
    await page.getByTestId('add-expense-submit').click();
    await page.waitForTimeout(600);
    // Faire défiler jusqu'aux soldes
    await page.getByTestId('balances').scrollIntoViewIfNeeded();
  }],

  // --------------------------------------------------------------------------
  [4, 'reste-un-centime-100-divise-par-3', async (page) => {
    // INVARIANT : 100 € ÷ 3 = 33,33... → 1 centime distribué à Luc (ordre alpha).
    // Attendu : Luc 33,34 € ; Martine 33,33 € ; Sam 33,33 €. Somme = 100 €.
    await createGroup(page, 'Voyage', ['Sam', 'Luc', 'Martine']);
    await addExpense(page, { label: 'Avion', amount: '100', payer: 'Sam', mode: 'equal' });
    await page.getByTestId('add-expense-submit').click();
    await page.waitForTimeout(600);
    await page.getByTestId('balances').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000); // pause pour lire les valeurs
  }],

  // --------------------------------------------------------------------------
  [5, 'mode-pondere-2-1-1', async (page) => {
    // 90 € avec poids Sam×2, Luc×1, Martine×1.
    // Attendu : Sam 45 €, Luc 22,50 €, Martine 22,50 €.
    await createGroup(page, 'Voyage', ['Sam', 'Luc', 'Martine']);
    await addExpense(page, { label: 'Logement', amount: '90', payer: 'Sam', mode: 'weighted' });
    // Saisir les poids via les inputs (order = ordre du groupe = Sam, Luc, Martine)
    const weightInputs = page.locator('[data-testid^="expense-weight-"]');
    await weightInputs.nth(0).fill('2'); // Sam
    await weightInputs.nth(1).fill('1'); // Luc
    await weightInputs.nth(2).fill('1'); // Martine
    await page.getByTestId('add-expense-submit').click();
    await page.waitForTimeout(600);
    await page.getByTestId('balances').scrollIntoViewIfNeeded();
  }],

  // --------------------------------------------------------------------------
  [6, 'mode-exact-valide', async (page) => {
    // 100 € / mode exact : Sam 50, Luc 30, Martine 20. Somme = 100 ✓
    await createGroup(page, 'Voyage', ['Sam', 'Luc', 'Martine']);
    await addExpense(page, { label: 'Courses', amount: '100', payer: 'Sam', mode: 'exact' });
    const exactInputs = page.locator('[data-testid^="expense-exact-"]');
    await exactInputs.nth(0).fill('50'); // Sam
    await exactInputs.nth(1).fill('30'); // Luc
    await exactInputs.nth(2).fill('20'); // Martine
    await page.getByTestId('add-expense-submit').click();
    await page.waitForTimeout(600);
    await page.getByTestId('balances').scrollIntoViewIfNeeded();
  }],

  // --------------------------------------------------------------------------
  [7, 'mode-exact-invalide-somme-differente', async (page) => {
    // 100 € / mode exact : Sam 50, Luc 30, Martine 10. Somme = 90 ≠ 100 → erreur.
    await createGroup(page, 'Voyage', ['Sam', 'Luc', 'Martine']);
    await addExpense(page, { label: 'Courses', amount: '100', payer: 'Sam', mode: 'exact' });
    const exactInputs = page.locator('[data-testid^="expense-exact-"]');
    await exactInputs.nth(0).fill('50'); // Sam
    await exactInputs.nth(1).fill('30'); // Luc
    await exactInputs.nth(2).fill('10'); // Martine → total = 90 ≠ 100
    await page.getByTestId('add-expense-submit').click();
    // Erreur attendue
    await page.waitForSelector('[data-testid="expense-errors"]');
    await page.waitForTimeout(2000); // laisser lire l'erreur
  }],

  // --------------------------------------------------------------------------
  [8, 'exclure-un-participant', async (page) => {
    // 60 € partagé uniquement entre Sam et Luc (Martine exclue).
    // Martine aura solde 0 sur cette dépense ; les 2 autres se partagent 60 €.
    await createGroup(page, 'Voyage', ['Sam', 'Luc', 'Martine']);
    await addExpense(page, { label: 'Taxi', amount: '60', payer: 'Sam', mode: 'equal' });
    // Décocher Martine
    const checkElems = page.locator('label.check');
    const count = await checkElems.count();
    for (let i = 0; i < count; i++) {
      const text = (await checkElems.nth(i).innerText()).trim().split('\n')[0].trim();
      if (text === 'Martine') {
        await checkElems.nth(i).locator('input[type="checkbox"]').click();
        break;
      }
    }
    await page.getByTestId('add-expense-submit').click();
    await page.waitForTimeout(600);
    await page.getByTestId('balances').scrollIntoViewIfNeeded();
  }],

  // --------------------------------------------------------------------------
  [9, 'bouton-regler-desactive-sans-depense', async (page) => {
    // Vérifier l'activation conditionnelle du bouton.
    await createGroup(page, 'Voyage', ['Sam', 'Luc', 'Martine']);
    // Faire défiler jusqu'au bouton
    await page.getByTestId('settlements').scrollIntoViewIfNeeded();
    await page.waitForTimeout(800); // montrer le bouton désactivé
    // Ajouter une dépense
    await page.getByTestId('expense-form').scrollIntoViewIfNeeded();
    await addExpense(page, { label: 'Hôtel', amount: '120', payer: 'Sam', mode: 'equal' });
    await page.getByTestId('add-expense-submit').click();
    await page.waitForTimeout(500);
    // Revenir sur le bouton désormais actif
    await page.getByTestId('settlements').scrollIntoViewIfNeeded();
    await page.waitForTimeout(700);
    // Cliquer
    await page.getByTestId('settle-button').click();
    await page.waitForTimeout(800);
  }],

  // --------------------------------------------------------------------------
  [10, 'suppression-depense-recalcul-direct', async (page) => {
    // Ajouter 2 dépenses → noter soldes → supprimer la 2ᵉ → soldes recalculés.
    await createGroup(page, 'Voyage', ['Sam', 'Luc', 'Martine']);
    await addExpense(page, { label: 'Courses', amount: '60', payer: 'Sam', mode: 'equal' });
    await page.getByTestId('add-expense-submit').click();
    await page.waitForTimeout(400);
    await addExpense(page, { label: 'Taxi', amount: '30', payer: 'Luc', mode: 'equal' });
    await page.getByTestId('add-expense-submit').click();
    await page.waitForTimeout(400);
    // Voir les soldes avec 2 dépenses
    await page.getByTestId('balances').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    // Supprimer la 2ᵉ dépense (Taxi)
    await page.getByTestId('expense-list').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    const removeButtons = page.locator('[data-testid^="remove-expense-"]');
    await removeButtons.last().click();
    await page.waitForTimeout(500);
    // Voir les soldes recalculés (1 seule dépense)
    await page.getByTestId('balances').scrollIntoViewIfNeeded();
    await page.waitForTimeout(1000);
  }],

];

// -----------------------------------------------------------------------------
// Main
// -----------------------------------------------------------------------------
(async () => {
  console.log('FairShare — enregistrement de 10 vidéos de test\n');
  console.log(`Dossier de sortie : ${VIDEOS_DIR}`);

  const browser = await chromium.launch({ headless: false, slowMo: SLOW_MO });

  for (const [id, slug, fn] of TESTS) {
    await runTest(browser, id, slug, fn);
  }

  await browser.close();
  console.log('\n✅ Terminé — 10 vidéos dans le dossier videos/');
})();
