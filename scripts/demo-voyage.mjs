// Pilote un navigateur VISIBLE (headed) pour rejouer le scénario "Voyage".
// Lancé à la main : node scripts/demo-voyage.mjs
import { chromium } from '@playwright/test';

const BASE = 'http://localhost:5173';

const run = async () => {
  const browser = await chromium.launch({ headless: false, slowMo: 450 });
  const page = await browser.newPage({ viewport: { width: 1100, height: 900 } });

  // Repartir propre (le store persiste dans localStorage).
  await page.goto(BASE);
  await page.evaluate(() => localStorage.clear());
  await page.reload();

  // 1) Créer le groupe avec 3 participants : Sam, Luc, Martine.
  await page.getByTestId('group-name-input').fill('Voyage');
  await page.getByTestId('participant-input-0').fill('Sam');
  await page.getByTestId('participant-input-1').fill('Luc');
  await page.getByTestId('add-participant-field').click();
  await page.getByTestId('participant-input-2').fill('Martine');
  await page.getByTestId('create-group-submit').click();

  // 2) Ajouter les 3 dépenses, toutes payées par Sam (payeur par défaut = 1er = Sam),
  //    partage égal entre les 3.
  const addExpense = async (label, amount) => {
    await page.getByTestId('expense-label-input').fill(label);
    await page.getByTestId('expense-amount-input').fill(amount);
    await page.getByTestId('expense-payer-select').selectOption({ label: 'Sam' });
    await page.getByTestId('add-expense-submit').click();
  };
  await addExpense('Courses', '200');
  await addExpense('Logement', '400');
  await addExpense('Avion', '500');

  // 3) Régler les comptes.
  await page.getByTestId('settle-button').click();

  console.log('Scénario chargé. Le navigateur reste ouvert — Ctrl+C ici pour fermer.');
  // Garde la fenêtre ouverte pour observation (30 min max).
  await page.waitForTimeout(30 * 60 * 1000);
  await browser.close();
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
