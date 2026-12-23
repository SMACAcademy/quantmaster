/** Application entry point: styles, shell, routes, global event wiring. */

import './styles/variables.css';
import './styles/global.css';
import './styles/components.css';
import './styles/animations.css';
import './styles/print.css';

import { route, setNotFound, startRouter, navigate } from './app/router.js';
import { applyKeyboardHints, applyMotion, applyTheme, getSettings } from './app/state.js';
import { on, EVENTS } from './app/eventBus.js';
import { createAppShell } from './components/AppShell.js';
import { loadLanguage, t, tn } from './i18n/index.js';
import { initToasts, showToast } from './components/Toast.js';
import { initModals, showAchievementModal } from './components/Modal.js';
import { celebrate, floatXp, milestoneActive, showStreakMilestone } from './components/Celebration.js';
import { BIG_STREAK_MILESTONES, STREAK_RULES } from './app/config.js';
import { emptyState, linkButton } from './components/ui.js';
import { storageIsPersistent } from './repositories/progressRepository.js';
import { initPwa } from './pwa/pwa.js';
import { ensureMistakeContent, prefetchAllContent } from './services/contentGate.js';
import { initReminders } from './services/reminders.js';

import { DashboardView } from './views/DashboardView.js';
import { PlanView } from './views/PlanView.js';
import { TopicsView } from './views/TopicsView.js';
import { TopicDetailView } from './views/TopicDetailView.js';
import { LevelView } from './views/LevelView.js';
import { FormulaRevisionView } from './views/FormulaRevisionView.js';
import { QuickSheetView } from './views/QuickSheetView.js';
import { GlossaryView } from './views/GlossaryView.js';
import { TablesView } from './views/TablesView.js';
import { PRINT_ROUTES } from './views/PrintView.js';
import { DrillView } from './views/DrillView.js';
import { MockTestsView } from './views/MockTestsView.js';
import { MockRunView } from './views/MockRunView.js';
import { MockResultView } from './views/MockResultView.js';
import { TEACH_ROUTES } from './views/TeachView.js';
import { ExploreSimulationView, ExploreView } from './views/ExploreView.js';
import { PracticeView } from './views/PracticeView.js';
import { QuizView } from './views/QuizView.js';
import { ResultsView } from './views/ResultsView.js';
import { MistakesView } from './views/MistakesView.js';
import { ProgressView } from './views/ProgressView.js';
import { SettingsView } from './views/SettingsView.js';
import { PrivacyView } from './views/PrivacyView.js';
import { AboutView } from './views/AboutView.js';
import { DisclaimerView } from './views/DisclaimerView.js';
import { LandingView } from './views/LandingView.js';

async function boot() {
  const settings = getSettings();
  applyTheme(settings.theme);
  applyMotion(settings.motion);
  applyKeyboardHints(settings.showKeyboardHints);

  // The chosen language loads before anything is drawn, so no screen shows in two.
  await loadLanguage(settings.language);

  initToasts(document.getElementById('toast-root'));
  initModals(document.getElementById('modal-root'));

  const app = document.getElementById('app');
  const shell = createAppShell();
  app.replaceChildren(shell.element);
  app.setAttribute('aria-busy', 'false');

  registerRoutes();

  // Mistake counts appear on every screen, so load the few topics they come from
  // before the first render. Everything else loads in the background below.
  await ensureMistakeContent().catch((error) => console.warn('[quantmaster] could not load mistake topics', error));

  startRouter({
    mount: shell.content,
    onNavigate: ({ path, result }) => {
      shell.setTitle(result.title || 'QuantMaster');
      shell.setFocusMode(Boolean(result.focusMode));
      shell.setBare(Boolean(result.bare));
      shell.refresh(path);
    }
  });

  wireGlobalEvents();
  prefetchAllContent();
  initPwa();
  initReminders();

  // The skip link must not use a #fragment href: that would be read as a route.
  const skipLink = document.querySelector('[data-skip-to]');
  if (skipLink) skipLink.textContent = t('Skip to main content');
  skipLink?.addEventListener('click', (event) => {
    event.preventDefault();
    document.getElementById(event.currentTarget.dataset.skipTo)?.focus();
  });

  if (!storageIsPersistent()) {
    showToast({
      title: 'Progress will not be saved',
      body: 'Browser storage is unavailable, so this session will not persist. Private browsing often causes this.',
      variant: 'warning',
      duration: 8000
    });
  }
}

function registerRoutes() {
  // The home address is the 3D landing tour, for everyone; the dashboard has its own address.
  route('/', LandingView);
  route('/welcome', LandingView); // kept so earlier links still work
  route('/dashboard', DashboardView);
  route('/plan', PlanView);
  route('/topics', TopicsView);
  route('/topics/:topicId', TopicDetailView);
  route('/topics/:topicId/levels/:levelId', LevelView);
  route('/revise', FormulaRevisionView);
  route('/revise/:topicId', FormulaRevisionView);
  route('/sheet', QuickSheetView);
  route('/sheet/:topicId', QuickSheetView);
  route('/tables', TablesView);
  route('/glossary', GlossaryView);
  for (const [path, view] of PRINT_ROUTES) route(path, view);
  route('/drill/:tableId', DrillView);
  route('/mock', MockTestsView);
  route('/mock/run', MockRunView);
  route('/mock/result', MockResultView);
  for (const [path, view] of TEACH_ROUTES) route(path, view);
  route('/explore', ExploreView);
  route('/explore/:simulationId', ExploreSimulationView);
  route('/practice', PracticeView);
  route('/quiz', QuizView);
  route('/results', ResultsView);
  route('/mistakes', MistakesView);
  route('/progress', ProgressView);
  route('/settings', SettingsView);
  route('/privacy', PrivacyView);
  route('/about', AboutView);
  route('/disclaimer', DisclaimerView);

  setNotFound(() => ({
    title: 'Not found',
    element: emptyState({
      title: 'That page does not exist',
      body: 'The link may be out of date.',
      iconName: 'compass',
      action: linkButton('Back to dashboard', '/dashboard', { variant: 'primary' })
    })
  }));
}

function wireGlobalEvents() {
  const achievementQueue = [];
  let showingAchievement = false;

  const drainAchievements = () => {
    // A full-screen streak celebration goes first; achievements follow when it closes.
    if (showingAchievement || milestoneActive() || !achievementQueue.length) return;
    showingAchievement = true;
    const achievement = achievementQueue.shift();
    const modal = showAchievementModal(achievement);
    const observer = new MutationObserver(() => {
      if (!document.getElementById('modal-root').contains(modal.element)) {
        observer.disconnect();
        showingAchievement = false;
        drainAchievements();
      }
    });
    observer.observe(document.getElementById('modal-root'), { childList: true, subtree: true });
  };

  on(EVENTS.achievementUnlocked, (achievement) => {
    achievementQueue.push(achievement);
    // Let any in-flight view render before interrupting with a modal.
    setTimeout(drainAchievements, 450);
  });

  on(EVENTS.levelCompleted, ({ level }) => {
    showToast({
      title: 'Level complete',
      body: level.title,
      variant: 'success'
    });
  });

  on(EVENTS.rankUp, ({ rank }) => {
    celebrate({ intensity: 'high' });
    showToast({
      title: t('New rank: {name}', { name: t(rank.name) }),
      body: 'Ranks are motivational labels, not proficiency claims — but well earned.',
      variant: 'achievement',
      duration: 5200
    });
  });

  on(EVENTS.streakExtended, ({ current, usedFreezes, earnedFreeze, freezes, repaired, milestone }) => {
    const notes = [];
    if (usedFreezes) {
      notes.push(tn(usedFreezes, 'A streak freeze covered the day you missed.', '{n} streak freezes covered the days you missed.'));
    }
    if (earnedFreeze) notes.push(t('You earned a streak freeze ({n} of {max}).', { n: freezes, max: STREAK_RULES.maxFreezes }));

    if (BIG_STREAK_MILESTONES.includes(milestone)) {
      showStreakMilestone(milestone, { onDone: drainAchievements });
      if (notes.length) showToast({ title: t('{n}-day streak', { n: current }), body: notes.join(' '), variant: 'success' });
      return;
    }
    if (milestone || repaired) celebrate({ intensity: 'medium' });
    showToast({
      title: repaired ? t('Streak repaired: {n} days', { n: current }) : t('{n}-day streak', { n: current }),
      body:
        notes.join(' ') ||
        (repaired
          ? 'Your old streak is back, with the days since you returned added on.'
          : current === 1
            ? 'Day one. Come back tomorrow to build it.'
            : 'Today is counted.'),
      variant: milestone || repaired ? 'achievement' : 'success'
    });
  });

  on(EVENTS.xpAwarded, ({ amount, reason }) => {
    if (amount >= 25) {
      const anchor = document.querySelector('.stat-pill--xp');
      floatXp(amount, anchor);
    }
  });

  // Global shortcut: "/" focuses search where one exists.
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && !event.target.matches('input, textarea, select')) {
      const search = document.querySelector('.search-input input');
      if (search) {
        event.preventDefault();
        search.focus();
      }
    }
  });

  window.addEventListener('error', (event) => {
    console.error('[quantmaster] uncaught error', event.error);
  });
}

boot();
