import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { ouvrir } from '../scripts/notifications.mjs';

const fichier = (nom: string): unknown => JSON.parse(readFileSync(`tests/donnees/${nom}`, 'utf8'));
const JETON = 'github_pat_jeton_de_test';
const API = 'https://api.github.com/**';

/** Données figées : les tests restent valables quand la tâche remplace /data. */
async function donnees(page: Page): Promise<void> {
  await page.route(/\/data\/latest\.json/, (r) => r.fulfill({ json: fichier('2026-12-11.json') }));
  await page.route(/\/data\/verification\.json/, (r) =>
    r.fulfill({ json: { schema_version: 1, verifiee_at: '2026-12-11T13:02:00Z', resultat: 'rien' } }),
  );
  await page.route(/\/data\/index\.json/, (r) => r.fulfill({ json: fichier('index.json') }));
  await page.route(/\/data\/archive\/(.+\.json)/, (r) =>
    r.fulfill({ json: fichier(r.request().url().split('/').at(-1) ?? '') }),
  );
  await page.route(/\/config\/config\.json/, (r) =>
    r.fulfill({ json: { rubriques_actives: ['epr2', 'ia', 'tech'], mots_cles_prioritaires: ['Penly'], sources_exclues: [], max_items_par_rubrique: 5, updated_at: '2026-12-11T05:00:00Z' } }),
  );
}

async function connecter(page: Page): Promise<void> {
  await page.goto('#/reglages');
  await page.getByLabel('Dépôt').fill('moi/veille');
  await page.getByLabel('Jeton GitHub').fill(JETON);
  await page.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(page.getByText('Jeton enregistré', { exact: false }).first()).toBeVisible();
}

test.describe('avec données', () => {
  test.beforeEach(async ({ page }) => {
    const erreurs: string[] = [];
    page.on('pageerror', (e) => erreurs.push(e.message));
    page.on('console', (m) => {
      if (/Content Security Policy/.test(m.text())) erreurs.push(m.text());
    });

    await donnees(page);
    await page.addInitScript(() => localStorage.setItem('installation-proposee', 'oui'));
    (page as Page & { erreurs?: string[] }).erreurs = erreurs;
  });
  test.afterEach(({ page }) => {
    expect((page as Page & { erreurs?: string[] }).erreurs).toEqual([]);
  });

  test('chaque écran : lisible, accessible, sans débordement', async ({ page }, info) => {
    const ecrans: [string, string][] = [
      ['aujourdhui', 'Vendredi 11 décembre'],
      ['archives', 'Archives'],
      ['archives/2026-12-10', 'Jeudi 10 décembre'],
      ['favoris', 'Favoris'],
      ['reglages', 'Réglages'],
    ];
    for (const [route, titre] of ecrans) {
      await page.goto(`#/${route}`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(titre);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(800);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
      const petites = await page.evaluate(() =>
        [...document.querySelectorAll('a, button')]
          .map((e) => ({ t: e.textContent, h: Math.round(e.getBoundingClientRect().height * 100) / 100 }))
          .filter((e) => e.h < 44),
      );
      expect(petites, `cibles trop petites sur ${route}`).toEqual([]);
      const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(axe.violations.map((v) => [v.id, v.nodes.map((n) => n.target.join(' '))])).toEqual([]);
      const { erreurs = [] } = page as Page & { erreurs?: string[] };
      expect(erreurs).toEqual([]);
      const nom = `${info.project.name}-${route.replace('/', '-')}${process.env.MOTEUR ? '-webkit' : ''}`;
      await page.screenshot({ path: `captures/${nom}.png`, fullPage: route === 'reglages' });
      // Sous WebKit, la capture elle-même injecte un style que la politique de sécurité refuse.
      erreurs.length = 0;
    }
  });

  test('recherche sans accents, puis retour à la liste', async ({ page }) => {
    await page.goto('#/archives');
    await expect(page.getByText('3 veilles lisibles hors ligne')).toBeVisible();
    await page.getByRole('searchbox').fill('SURETE dossier');
    await expect(page.getByText('1 résultat')).toBeVisible();
    await expect(page.locator('mark').first()).toHaveText('dossier');
    await page.getByRole('searchbox').fill('zzz');
    await expect(page.getByText('Aucune actu pour « zzz »')).toBeVisible();
    await page.getByRole('searchbox').fill('matter');
    await page.locator('.resultat').click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Jeudi 10 décembre');
    await expect(page.getByText('Rien de majeur ce jour-là.')).toBeVisible();
    await page.locator('.retour').click();
    await expect(page.getByRole('searchbox')).toHaveValue('matter');
  });

  test('un fait, plusieurs sources : liens sûrs, sans doublon', async ({ page }, info) => {
    await page.goto('');
    const carte = page.locator('.carte').first();
    await expect(carte.locator('.aussi')).toContainText('Aussi chez');
    await expect(carte.locator('.aussi a')).toHaveCount(2);
    await expect(carte.getByRole('link', { name: /Les Echos/ })).toHaveAttribute('href', 'https://www.lesechos.fr/#exemple-1');
    await expect(carte.getByRole('link', { name: /L’Usine Nouvelle|L'Usine Nouvelle/ })).toHaveAttribute('target', '_blank');
    await expect(page.locator('.carte').nth(1).locator('.aussi')).toHaveCount(0);
    await carte.locator('.aussi').scrollIntoViewIfNeeded();
    const { erreurs = [] } = page as Page & { erreurs?: string[] };
    expect(erreurs).toEqual([]);
    await carte.screenshot({ path: `captures/${info.project.name}-aussi.png` });
    // Sous WebKit, la capture elle-même injecte un style que la politique de sécurité refuse.
    erreurs.length = 0;
    await page.goto('#/archives');
    await page.getByRole('searchbox').fill('usine nouvelle');
    await expect(page.getByText('1 résultat')).toBeVisible();
  });

  test('sommaire : mène à la rubrique et suit la lecture', async ({ page }) => {
    await page.goto('');
    const sommaire = page.getByRole('navigation', { name: 'Rubriques' });
    const boutons = sommaire.getByRole('button');
    await expect(boutons.first()).toHaveAttribute('aria-current', 'true');
    await boutons.nth(1).click();
    await expect(boutons.nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('#rubrique-1')).toBeFocused();
    await expect(page.locator('#rubrique-1')).toBeInViewport();
    await expect(sommaire).toBeInViewport();
    // Le titre de la rubrique ne passe pas sous la bande.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const bas = document.querySelector('.sommaire')?.getBoundingClientRect().bottom ?? 0;
          return (document.querySelector('#rubrique-1')?.getBoundingClientRect().top ?? 0) >= bas;
        }),
      )
      .toBe(true);
  });

  test('une date inconnue ne casse rien', async ({ page }) => {
    await page.route(/archive\/2020/, (r) => r.fulfill({ status: 404 }));
    await page.goto('#/archives/2020-01-01');
    await expect(page.getByText('Cette veille n’est pas disponible')).toBeVisible();
    await page.goto('#/archives/<img src=x>');
    await expect(page.getByText('Cette veille n’est pas disponible')).toBeVisible();
  });

  test('favoris : ajout, persistance, retrait annulable', async ({ page }) => {
    await page.goto('');
    await page.locator('.action--favori').nth(1).click();
    await page.locator('.action--favori').nth(0).click();
    await page.goto('#/favoris');
    await page.reload();
    await expect(page.locator('.carte__titre')).toHaveCount(2);
    await expect(page.locator('.carte__titre').first()).toContainText('Penly');
    await page.locator('.action--favori').first().click();
    await expect(page.locator('.carte__titre')).toHaveCount(1);
    await page.getByRole('button', { name: 'Annuler' }).click();
    await expect(page.locator('.carte__titre').first()).toContainText('Penly');
    await page.reload();
    await expect(page.locator('.carte__titre')).toHaveCount(2);
  });

  test('thème et taille du texte, retenus au rechargement', async ({ page }) => {
    await page.goto('#/reglages');
    await page.getByRole('radio', { name: 'Sombre' }).check({ force: true });
    await page.getByRole('radio', { name: 'Grande' }).check({ force: true });
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'sombre');
    await expect(page.locator('html')).toHaveAttribute('data-taille', 'grande');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(21, 39, 34)');
    await page.getByRole('radio', { name: 'Clair' }).check({ force: true });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(251, 249, 244)');
  });


  test('synchronisation : écrit config.json avec le bon sha, sans perdre les champs inconnus', async ({ page }) => {
    const existant = { schema_version: 1, champ_de_la_tache: 'à garder', max_items_par_rubrique: 5 };
    let lectures = 0;
    const envois: { sha?: string; content: string }[] = [];
    await page.route(API, async (r) => {
      expect(r.request().url()).toBe('https://api.github.com/repos/moi/veille/contents/config/config.json');
      if (r.request().method() === 'OPTIONS') return r.continue();
      expect(await r.request().headerValue('authorization')).toBe(`Bearer ${JETON}`);
      if (r.request().method() === 'GET') {
        lectures++;
        const content = Buffer.from(JSON.stringify(existant)).toString('base64');
        return r.fulfill({ json: { sha: `sha${lectures}`, content } });
      }
      envois.push(r.request().postDataJSON() as { sha?: string; content: string });
      // Le premier envoi tombe sur un conflit : l'app doit relire puis réessayer.
      return envois.length === 1 ? r.fulfill({ status: 409, json: {} }) : r.fulfill({ json: {} });
    });
    await connecter(page);
    await page.getByRole('switch', { name: 'Tech' }).click();
    await page.getByRole('button', { name: 'Plus d’actus' }).click();
    await page.getByLabel('Mots-clés prioritaires').fill('Réacteur');
    await page.getByRole('button', { name: 'Ajouter' }).first().click();
    await page.getByLabel('Sources exclues').fill('pas un site');
    await page.getByRole('button', { name: 'Ajouter' }).nth(1).click();
    await expect(page.getByText('Écris un nom de site')).toBeVisible();
    await page.getByLabel('Sources exclues').fill('https://www.Exemple.com/page');
    await page.getByRole('button', { name: 'Ajouter' }).nth(1).click();
    await expect(page.getByText('Des changements n’ont pas encore été envoyés.')).toBeVisible();
    await page.getByRole('button', { name: 'Synchroniser avec la veille' }).click();
    await expect(page.getByText('À jour. Appliqué à la prochaine veille.')).toBeVisible();
    expect(envois.map((e) => e.sha)).toEqual(['sha1', 'sha2']);
    const ecrit = JSON.parse(Buffer.from(envois[1]?.content ?? '', 'base64').toString('utf8')) as Record<string, unknown>;
    expect(ecrit).toMatchObject({
      schema_version: 1,
      champ_de_la_tache: 'à garder',
      rubriques_actives: ['epr2', 'ia'],
      mots_cles_prioritaires: ['Penly', 'Réacteur'],
      sources_exclues: ['exemple.com'],
      max_items_par_rubrique: 6,
    });
    expect(Number.isNaN(Date.parse(String(ecrit.updated_at)))).toBe(false);
  });

  test('réglages : ceux d’un autre appareil arrivent au retour dans l’app, Mistral compris dans IA', async ({ page }) => {
    await page.goto('#/reglages');
    await expect(page.getByRole('switch', { name: 'Airbus' })).toHaveAttribute('aria-checked', 'false');
    await page.route(/\/config\/config\.json/, (r) =>
      r.fulfill({ json: { rubriques_actives: ['epr2', 'mistral', 'airbus'], max_items_par_rubrique: 7, updated_at: '2026-12-12T05:00:00Z' } }),
    );
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await expect(page.getByRole('switch', { name: 'Airbus' })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('switch', { name: 'IA', exact: true })).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByRole('switch', { name: 'Tech' })).toHaveAttribute('aria-checked', 'false');
    await expect(page.getByRole('switch', { name: 'Mistral' })).toHaveCount(0);
  });

  test('jeton : refus d’un jeton classique, erreur claire, jamais affiché, oubli', async ({ page }) => {
    await page.route(API, (r) =>
      r.request().method() === 'PUT' ? r.fulfill({ status: 403, json: {} }) : r.fulfill({ status: 404, json: {} }),
    );
    await page.goto('#/reglages');
    await expect(page.getByRole('button', { name: 'Synchroniser avec la veille' })).toBeDisabled();
    await page.getByLabel('Dépôt').fill('moi/veille');
    await page.getByLabel('Jeton GitHub').fill('ghp_jeton_classique');
    await page.getByRole('button', { name: 'Enregistrer' }).click();
    await expect(page.getByText('Il faut un jeton « fine-grained »')).toBeVisible();
    await connecter(page);
    expect(await page.content()).not.toContain(JETON);
    await page.getByRole('button', { name: 'Synchroniser avec la veille' }).click();
    await expect(page.getByText('Ce jeton ne peut pas écrire ici')).toBeVisible();
    await page.getByRole('button', { name: 'Oublier le jeton' }).click();
    await expect(page.getByLabel('Jeton GitHub')).toBeVisible();
    const restes = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((ok) => {
        const r = indexedDB.open('veille');
        r.onsuccess = () => ok(r.result);
      });
      return new Promise((ok) => {
        const r = db.transaction('reglages').objectStore('reglages').get('jeton');
        r.onsuccess = () => ok(r.result ?? null);
      });
    });
    expect(restes).toBeNull();
  });
});

test('ancienne rubrique Mistral AI : rangée à la suite de l’IA', async ({ page }) => {
  await page.route(/\/data\/latest\.json/, (r) =>
    r.fulfill({
      json: {
        rubriques: [
          { id: 'ia', nom: 'IA', items: [{ titre: 'Deux', importance: 2 }, { titre: 'Un', importance: 1 }] },
          { id: 'tech', nom: 'Tech', items: [{ titre: 'Montre' }] },
          { id: 'mistral', nom: 'Mistral AI', items: [{ titre: 'Trois', importance: 1 }] },
        ],
      },
    }),
  );
  await page.goto('');
  await expect(page.locator('.carte__titre')).toHaveText(['Un', 'Deux', 'Trois', 'Montre']);
  await expect(page.locator('.sommaire button')).toHaveText(['IA', 'Tech']);
});

test('veille illisible ou incomplète : l’app reste debout', async ({ page }) => {
  await page.route(/\/data\/latest\.json/, (r) =>
    r.fulfill({
      json: {
        schema_version: 99,
        rubriques: [null, { id: 'epr2' }, { id: 'sante', nom: 'Santé', items: [{ titre: 'Seul' }, { titre: 'Piège', source_nom: 'X', source_url: 'javascript:alert(1)' }] }],
      },
    }),
  );
  await page.goto('');
  await expect(page.getByText('Rien de majeur aujourd’hui.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Seul' })).toBeVisible();
  await expect(page.locator('main a')).toHaveCount(0);
});

test.describe('hors ligne', () => {
  test.use({ serviceWorkers: 'allow' });
  test('tout se relit sans réseau', async ({ page, context }) => {
    await page.goto('');
    await page.locator('.carte').first().waitFor();
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.goto('#/archives');
    await expect(page.getByText(/lisibles? hors ligne/)).toBeVisible();
    await page.waitForTimeout(1500);
    await context.setOffline(true);
    await page.goto('#/aujourdhui');
    await page.reload();
    await expect(page.locator('.carte').first()).toBeVisible();
    await expect(page.getByText(/Hors ligne, chargée/)).toBeVisible();
    await page.goto('#/archives');
    await page.locator('.jour').last().click();
    await expect(page.locator('.carte').first()).toBeVisible();
    expect(await page.evaluate(() => document.fonts.check('16px Cormorant Garamond'))).toBe(true);
  });
});

test('bannière d’installation : une seule fois', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('iphone'));
  await page.goto('');
  await expect(page.getByText('Pour l’installer')).toBeVisible({ timeout: 6000 });
  await page.screenshot({ path: `captures/${info.project.name}-banniere.png` });
  await page.reload();
  await page.waitForTimeout(3500);
  await expect(page.getByText('Pour l’installer')).toHaveCount(0);
});

test('plusieurs éditions par jour : la journée passée est complétée', async ({ page }) => {
  await donnees(page);
  const hier = fichier('2026-12-10.json') as Record<string, unknown>;
  await page.route(/\/data\/latest\.json/, (r) => r.fulfill({ json: { ...hier, a_retenir: 'Édition du matin' } }));
  await page.route(/\/data\/index\.json/, (r) => r.fulfill({ json: ['2026-12-10', '2026-12-09'] }));
  await page.goto('#/archives');
  await expect(page.getByText('Édition du matin')).toBeVisible();
  await page.waitForTimeout(800);

  await page.route(/\/data\/latest\.json/, (r) => r.fulfill({ json: fichier('2026-12-11.json') }));
  await page.route(/\/data\/index\.json/, (r) => r.fulfill({ json: fichier('index.json') }));
  await page.route(/\/data\/archive\/2026-12-10\.json/, (r) => r.fulfill({ json: { ...hier, a_retenir: 'Édition du soir' } }));
  await page.reload();
  await expect(page.getByText('Édition du soir')).toBeVisible();
  await expect(page.getByText('Édition du matin')).toHaveCount(0);
});

test.describe('notifications', () => {
  const ADRESSE = 'https://push.exemple/abc';

  /** Faux service de push : le vrai demande un service worker, bloqué dans ces tests. */
  async function simuler(page: Page, reponse: NotificationPermission): Promise<void> {
    await donnees(page);
    await page.route(/\/veille\/config\/appareils\.json/, (r) => r.fulfill({ status: 404 }));
    await page.addInitScript(
      ({ reponse, adresse }) => {
        localStorage.setItem('installation-proposee', 'oui');
        const abonnement = {
          endpoint: adresse,
          toJSON: () => ({ endpoint: adresse, keys: { p256dh: 'p', auth: 'a' } }),
          unsubscribe: () => {
            sessionStorage.removeItem('abonne');
            return Promise.resolve(true);
          },
        };
        const sw = {
          pushManager: {
            getSubscription: () => Promise.resolve(sessionStorage.getItem('abonne') ? abonnement : null),
            subscribe: () => {
              sessionStorage.setItem('abonne', 'oui');
              return Promise.resolve(abonnement);
            },
          },
        };
        Object.defineProperty(navigator, 'serviceWorker', {
          value: { ready: Promise.resolve(sw), getRegistration: () => Promise.resolve(sw), register: () => Promise.reject(new Error('test')), addEventListener: () => undefined },
        });
        Object.defineProperty(window, 'PushManager', { value: {}, configurable: true });
        Object.defineProperty(window, 'Notification', {
          value: { permission: 'default', requestPermission: () => Promise.resolve(reponse) },
          configurable: true,
        });
        Object.defineProperty(navigator, 'clipboard', {
          value: {
            writeText: (t: string) => {
              sessionStorage.setItem('copie', t);
              return Promise.resolve();
            },
          },
        });
      },
      { reponse, adresse: ADRESSE },
    );
    await page.goto('#/reglages');
  }
  const bascule = (page: Page) => page.getByRole('switch', { name: 'Me prévenir' });
  const { privee } = JSON.parse(process.env.CLES_DE_TEST ?? '{}') as { privee: string };

  test('sans jeton : un code chiffré à copier, puis désactivation', async ({ page }, info) => {
    await simuler(page, 'granted');
    await expect(bascule(page)).toBeEnabled();
    await bascule(page).click();
    await expect(bascule(page)).toHaveAttribute('aria-checked', 'true');
    await page.getByRole('button', { name: 'Copier le code' }).click();
    const copie = (await page.evaluate(() => sessionStorage.getItem('copie'))) ?? '';
    expect(copie).not.toContain('push.exemple');
    const code = copie.split(':').at(-1) ?? '';
    expect(JSON.parse(await ouvrir(code, privee))).toEqual({ endpoint: ADRESSE, keys: { p256dh: 'p', auth: 'a' } });
    await page.locator('#s-notifications').scrollIntoViewIfNeeded();
    await page.waitForTimeout(400);
    const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(axe.violations.map((v) => v.id)).toEqual([]);
    await page.screenshot({ path: `captures/${info.project.name}-notifications.png` });

    await page.reload();
    await expect(bascule(page)).toHaveAttribute('aria-checked', 'true');
    await bascule(page).click();
    await expect(bascule(page)).toHaveAttribute('aria-checked', 'false');
    await page.reload();
    await expect(bascule(page)).toHaveAttribute('aria-checked', 'false');
  });

  test('avec jeton : l’appareil s’inscrit seul, sans effacer les autres', async ({ page }) => {
    let ecrit: { appareils?: Record<string, string> } = {};
    await page.route(API, (r) => {
      expect(r.request().url()).toBe('https://api.github.com/repos/moi/veille/contents/config/appareils.json');
      if (r.request().method() === 'OPTIONS') return r.continue();
      if (r.request().method() === 'GET') {
        const content = Buffer.from(JSON.stringify({ schema_version: 1, appareils: { autre: 'x' } })).toString('base64');
        return r.fulfill({ json: { sha: 's', content } });
      }
      const envoi = r.request().postDataJSON() as { content: string };
      ecrit = JSON.parse(Buffer.from(envoi.content, 'base64').toString('utf8')) as typeof ecrit;
      return r.fulfill({ json: {} });
    });
    await simuler(page, 'granted');
    await connecter(page);
    await bascule(page).click();
    await expect(bascule(page)).toHaveAttribute('aria-checked', 'true');
    await expect.poll(() => Object.keys(ecrit.appareils ?? {}).length).toBe(2);
    expect(ecrit.appareils?.autre).toBe('x');
    await expect(page.getByText('Dernière étape')).toBeHidden();
  });

  test('refus : l’app l’explique', async ({ page }) => {
    await simuler(page, 'denied');
    await bascule(page).click();
    await expect(page.getByText('Les notifications de Veille sont bloquées')).toBeVisible();
  });
});

test('date et heure de mise à jour, et revue sans nouveauté', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-11T19:30:00Z'));
  await donnees(page);
  await page.addInitScript(() => localStorage.setItem('installation-proposee', 'oui'));
  await page.goto('#/aujourdhui');
  await expect(page.getByText('Mise à jour aujourd’hui à 07:00')).toBeVisible();
  await expect(page.getByText('Revue aujourd’hui à 14:02 : rien de neuf')).toBeVisible();
  await expect(page.getByRole('button', { name: /Chargée à l’instant · Actualiser/ })).toBeVisible();

  // Sans revue notée, rien à signaler.
  await page.route(/\/data\/verification\.json/, (r) => r.fulfill({ status: 404 }));
  await page.reload();
  await expect(page.getByText('Mise à jour aujourd’hui à 07:00')).toBeVisible();
  await expect(page.getByText(/rien de neuf/)).toBeHidden();

  await page.clock.setFixedTime(new Date('2026-12-13T09:00:00Z'));
  await page.reload();
  await expect(page.getByText('Mise à jour le vendredi 11 décembre à 07:00')).toBeVisible();
});
