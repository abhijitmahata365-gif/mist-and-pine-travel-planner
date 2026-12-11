// ============================================================================
// DUAL-MODE ACCOUNT & SAVED TRIPS ENGINE (FLASK SQLITE + LOCALSTORAGE)
// ============================================================================
const USERS_STORAGE_KEY = 'mist_pine_users';
const SESSION_STORAGE_KEY = 'mist_pine_session';
let BACKEND_MODE = 'local'; // 'sqlite' | 'postgres' | 'local'
let AI_BACKEND_AVAILABLE = false; // true when /api/health is reachable (PC server or Vercel)
let AI_CONFIGURED = false;
let currentUser = null;
let currentTrips = [];
let authMode = 'login';

function isServerDatabaseMode() {
  return BACKEND_MODE === 'sqlite' || BACKEND_MODE === 'postgres';
}

function getDatabaseLabel() {
  return BACKEND_MODE === 'postgres' ? 'Neon Cloud Postgres' : 'PC SQLite DB';
}

const DEMO_SAMPLE_TRIPS = [
  {
    id: 'demo-1',
    title: 'Siliguri 15 km Local Nature Loop',
    hub: 'Siliguri Junction / Hill Cart Rd',
    days: 1,
    pinnedIds: [1, 2, 3, 4],
    createdAt: 'Sample Circuit',
    budget: {
      travelers: 2,
      days: 1,
      travelStyle: 'Family Comfort',
      transportMode: 'Private Reserved Cab',
      stayTier: '2800',
      transportTier: 'sedan',
      mealTier: '950',
      toyTrain: false,
      safari: true
    }
  },
  {
    id: 'demo-2',
    title: '3-Day Classic Darjeeling & Kurseong Tea Trail',
    hub: 'NJP Railway Station',
    days: 3,
    pinnedIds: [1, 9, 11, 12],
    createdAt: 'Sample Circuit',
    budget: {
      travelers: 4,
      days: 3,
      travelStyle: 'Family Comfort',
      transportMode: 'Private Reserved Cab',
      stayTier: '2800',
      transportTier: 'suv',
      mealTier: '950',
      toyTrain: true,
      safari: true
    }
  }
];

function getStoredUsers() {
  try {
    return JSON.parse(localStorage.getItem(USERS_STORAGE_KEY) || '{}');
  } catch (e) {
    return {};
  }
}

function saveStoredUsers(usersObj) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(usersObj));
  } catch (e) {
    console.warn('Could not write users to localStorage:', e);
  }
}

function updateBackendStatusPills() {
  const isServerDb = isServerDatabaseMode();
  const dbText = BACKEND_MODE === 'postgres'
    ? 'Connected to Neon Cloud Postgres'
    : 'Connected to PC SQLite Database';
  const pillHtml = isServerDb
    ? `<span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span><span>${dbText}</span>`
    : '<span class="w-2 h-2 rounded-full bg-amber-500"></span><span>Preview Mode (Browser Storage)</span>';
  const pillClasses = isServerDb
    ? 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200'
    : 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200';

  ['auth-backend-status', 'trips-backend-status'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.className = pillClasses;
      el.innerHTML = pillHtml;
    }
  });

  const aiBadge = document.getElementById('ai-status-badge');
  if (aiBadge) {
    if (AI_BACKEND_AVAILABLE && AI_CONFIGURED) {
      aiBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40';
      aiBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span><span>Live Gemini AI Connected</span>';
    } else if (AI_BACKEND_AVAILABLE && !AI_CONFIGURED) {
      aiBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/20 text-amber-200 border border-amber-400/40';
      aiBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-amber-400"></span><span>Setup Needed: Add GEMINI_API_KEY</span>';
    } else {
      aiBadge.className = 'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-400/40';
      aiBadge.innerHTML = '<span class="w-2 h-2 rounded-full bg-indigo-400"></span><span>Preview AI Mode</span>';
    }
  }
}

async function checkBackendHealth() {
  if (window.location.protocol === 'file:') {
    BACKEND_MODE = 'local';
    AI_BACKEND_AVAILABLE = false;
    AI_CONFIGURED = false;
    updateBackendStatusPills();
    return false;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 1500);
  try {
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timeoutId);
    if (res.ok) {
      const data = await res.json();
      if (data && (data.status === 'ok' || data.ok === true)) {
        AI_BACKEND_AVAILABLE = true;
        BACKEND_MODE = (data.database === 'postgres' || data.database === 'sqlite') ? data.database : 'local';
        AI_CONFIGURED = Boolean(data.ai_configured);
        updateBackendStatusPills();
        return true;
      }
    }
  } catch (e) {
    clearTimeout(timeoutId);
  }
  BACKEND_MODE = 'local';
  AI_BACKEND_AVAILABLE = false;
  AI_CONFIGURED = false;
  updateBackendStatusPills();
  return false;
}

async function fetchServerTrips() {
  try {
    const res = await fetch('/api/trips');
    if (res.ok) {
      const data = await res.json();
      currentTrips = Array.isArray(data.trips) ? data.trips : [];
      updateAuthHeaderUI(currentUser);
    }
  } catch (e) {
    console.warn('Failed to fetch trips from SQLite:', e);
  }
}

async function initLocalAuth() {
  await checkBackendHealth();

  if (isServerDatabaseMode()) {
    try {
      const res = await fetch('/api/me');
      if (res.ok) {
        const data = await res.json();
        if (data && data.user) {
          currentUser = data.user;
          await fetchServerTrips();
          updateAuthHeaderUI(currentUser);
          return;
        }
      }
    } catch (e) {
      console.warn('Could not restore server session:', e);
    }
    currentUser = null;
    currentTrips = [];
    updateAuthHeaderUI(null);
    return;
  }

  // Fallback: localStorage mode
  try {
    const sessionEmail = localStorage.getItem(SESSION_STORAGE_KEY);
    if (sessionEmail) {
      const users = getStoredUsers();
      if (users[sessionEmail]) {
        currentUser = users[sessionEmail];
        currentTrips = Array.isArray(currentUser.savedTrips) ? currentUser.savedTrips : [];
        updateAuthHeaderUI(currentUser);
      } else {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        updateAuthHeaderUI(null);
      }
    } else {
      updateAuthHeaderUI(null);
    }
  } catch (e) {
    updateAuthHeaderUI(null);
  }
}

function updateAuthHeaderUI(user) {
  const guestControls = document.getElementById('auth-guest-controls');
  const userControls = document.getElementById('auth-user-controls');
  if (user) {
    guestControls.classList.add('hidden');
    userControls.classList.remove('hidden');
    userControls.classList.add('flex');
    const name = user.name || user.email.split('@')[0];
    document.getElementById('user-display-name').textContent = name;
    document.getElementById('user-avatar-initials').textContent = name.charAt(0).toUpperCase();
    const savedCount = isServerDatabaseMode()
      ? currentTrips.length
      : (Array.isArray(user.savedTrips) ? user.savedTrips.length : 0);
    document.getElementById('saved-trips-count').textContent = savedCount;
  } else {
    guestControls.classList.remove('hidden');
    userControls.classList.add('hidden');
    userControls.classList.remove('flex');
  }
  if (window.lucide) window.lucide.createIcons();
}

function openAuthModal(mode = 'login') {
  switchAuthMode(mode);
  updateBackendStatusPills();
  document.getElementById('auth-error-box').classList.add('hidden');
  document.getElementById('auth-success-box').classList.add('hidden');
  const modal = document.getElementById('auth-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  if (window.lucide) window.lucide.createIcons();
}

function closeAuthModal() {
  const modal = document.getElementById('auth-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.getElementById('auth-error-box').classList.add('hidden');
  document.getElementById('auth-success-box').classList.add('hidden');
}

function switchAuthMode(mode) {
  authMode = mode;
  const isSignup = mode === 'signup';
  document.getElementById('auth-error-box').classList.add('hidden');
  document.getElementById('auth-success-box').classList.add('hidden');

  document.getElementById('tab-login-btn').className = isSignup
    ? 'py-2 rounded-lg text-xs font-bold text-pine-700 hover:text-pine-900 transition-all'
    : 'py-2 rounded-lg text-xs font-bold bg-white text-pine-900 shadow-sm transition-all';

  document.getElementById('tab-signup-btn').className = isSignup
    ? 'py-2 rounded-lg text-xs font-bold bg-white text-pine-900 shadow-sm transition-all'
    : 'py-2 rounded-lg text-xs font-bold text-pine-700 hover:text-pine-900 transition-all';

  document.getElementById('auth-modal-title').textContent = isSignup ? 'Create Your Account' : 'Welcome Back';
  document.getElementById('auth-modal-subtitle').textContent = isSignup
    ? 'Join Mist & Pine to save custom Siliguri & Darjeeling itineraries'
    : 'Sign in to access your saved Siliguri & Darjeeling trips';

  document.getElementById('auth-name-group').classList.toggle('hidden', !isSignup);
  document.getElementById('auth-confirm-group').classList.toggle('hidden', !isSignup);
  document.getElementById('auth-name').required = isSignup;
  document.getElementById('auth-confirm-password').required = isSignup;
  document.getElementById('auth-submit-text').textContent = isSignup ? 'Create Account' : 'Log In to My Account';
}

function togglePasswordVisibility(inputId, btn) {
  const input = document.getElementById(inputId);
  const isPassword = input.type === 'password';
  input.type = isPassword ? 'text' : 'password';
  btn.innerHTML = `<i data-lucide="${isPassword ? 'eye-off' : 'eye'}" class="w-4 h-4"></i>`;
  if (window.lucide) window.lucide.createIcons();
}

function showAuthError(msg) {
  document.getElementById('auth-success-box').classList.add('hidden');
  const box = document.getElementById('auth-error-box');
  document.getElementById('auth-error-text').textContent = msg;
  box.classList.remove('hidden');
}

function showAuthSuccess(msg) {
  document.getElementById('auth-error-box').classList.add('hidden');
  const box = document.getElementById('auth-success-box');
  document.getElementById('auth-success-text').textContent = msg;
  box.classList.remove('hidden');
}

async function handleAuthSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('auth-email').value.trim().toLowerCase();
  const password = document.getElementById('auth-password').value;

  if (!email || !email.includes('@')) {
    showAuthError('Please enter a valid email address.');
    return;
  }
  if (password.length < 4) {
    showAuthError('Password must be at least 4 characters long.');
    return;
  }

  if (authMode === 'signup') {
    const fullName = document.getElementById('auth-name').value.trim();
    const confirmPassword = document.getElementById('auth-confirm-password').value;

    if (!fullName) {
      showAuthError('Please enter your full name.');
      return;
    }
    if (password !== confirmPassword) {
      showAuthError('Passwords do not match. Please re-enter.');
      return;
    }

    if (isServerDatabaseMode()) {
      try {
        const res = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: fullName, email, password })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthError(data.error || 'Registration failed. Please try again.');
          return;
        }
        currentUser = data.user;
        currentTrips = [];
        showAuthSuccess(`Welcome aboard, ${currentUser.name}! Saved to ${getDatabaseLabel()}.`);
        updateAuthHeaderUI(currentUser);
        document.getElementById('auth-form').reset();
        setTimeout(() => {
          closeAuthModal();
          if (typeof showToast === 'function') showToast(`Account created! Signed in as ${currentUser.name}`);
        }, 650);
      } catch (err) {
        showAuthError('Could not reach the PC server. Make sure server.py is running.');
      }
      return;
    }

    // localStorage fallback mode
    const users = getStoredUsers();
    if (users[email]) {
      showAuthError('An account with this email already exists. Switch to Log In.');
      return;
    }

    const newUser = {
      name: fullName,
      email: email,
      password: password,
      savedTrips: []
    };
    users[email] = newUser;
    saveStoredUsers(users);
    localStorage.setItem(SESSION_STORAGE_KEY, email);
    currentUser = newUser;
    currentTrips = [];

    showAuthSuccess(`Welcome aboard, ${fullName}! Your account is ready.`);
    updateAuthHeaderUI(newUser);
    document.getElementById('auth-form').reset();

    setTimeout(() => {
      closeAuthModal();
      if (typeof showToast === 'function') {
        showToast(`Account created! Signed in as ${fullName}`);
      }
    }, 650);
  } else {
    if (isServerDatabaseMode()) {
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthError(data.error || 'Invalid email or password.');
          return;
        }
        currentUser = data.user;
        await fetchServerTrips();
        updateAuthHeaderUI(currentUser);
        document.getElementById('auth-form').reset();
        closeAuthModal();
        if (typeof showToast === 'function') showToast(`Welcome back, ${currentUser.name}!`);
      } catch (err) {
        showAuthError('Could not reach the PC server. Make sure server.py is running.');
      }
      return;
    }

    // localStorage fallback mode
    const users = getStoredUsers();
    const existingUser = users[email];
    if (!existingUser) {
      showAuthError('No account found with this email. Click "Create Account" above to sign up!');
      return;
    }
    if (existingUser.password !== password) {
      showAuthError('Incorrect password. Please try again.');
      return;
    }

    localStorage.setItem(SESSION_STORAGE_KEY, email);
    currentUser = existingUser;
    currentTrips = Array.isArray(existingUser.savedTrips) ? existingUser.savedTrips : [];
    updateAuthHeaderUI(existingUser);
    document.getElementById('auth-form').reset();
    closeAuthModal();
    if (typeof showToast === 'function') {
      showToast(`Welcome back, ${existingUser.name}!`);
    }
  }
}

async function seedSqliteDemoTrips() {
  for (const sample of DEMO_SAMPLE_TRIPS) {
    try {
      await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sample)
      });
    } catch (e) {
      console.warn('Could not seed sample trip:', e);
    }
  }
}

async function handleDemoLogin() {
  const demoEmail = 'traveler@mistandpine.in';

  if (isServerDatabaseMode()) {
    try {
      let isNewDemoUser = false;
      let res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: demoEmail, password: 'demo' })
      });
      if (!res.ok) {
        res = await fetch('/api/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: 'Himalayan Explorer', email: demoEmail, password: 'demo' })
        });
        isNewDemoUser = res.ok;
      }
      const data = await res.json();
      if (res.ok && data.user) {
        currentUser = data.user;
        if (isNewDemoUser) {
          await seedSqliteDemoTrips();
        }
        await fetchServerTrips();
        updateAuthHeaderUI(currentUser);
        closeAuthModal();
        if (typeof showToast === 'function') {
          showToast(`Signed in with Demo Account (${getDatabaseLabel()})! Click "Saved Trips" to load sample circuits.`);
        }
      } else {
        showAuthError(data.error || 'Could not sign in with demo account.');
      }
    } catch (e) {
      showAuthError('Could not connect to server for demo login.');
    }
    return;
  }

  const users = getStoredUsers();
  if (!users[demoEmail]) {
    users[demoEmail] = {
      name: 'Himalayan Explorer',
      email: demoEmail,
      password: 'demo',
      savedTrips: JSON.parse(JSON.stringify(DEMO_SAMPLE_TRIPS))
    };
    saveStoredUsers(users);
  }
  localStorage.setItem(SESSION_STORAGE_KEY, demoEmail);
  currentUser = users[demoEmail];
  currentTrips = currentUser.savedTrips;
  updateAuthHeaderUI(currentUser);
  closeAuthModal();
  if (typeof showToast === 'function') {
    showToast('Signed in with Demo Account! Click "Saved Trips" to load sample circuits.');
  }
}

async function handleSignOut() {
  if (isServerDatabaseMode()) {
    try {
      await fetch('/api/logout', { method: 'POST' });
    } catch (e) {
      console.warn('Logout request failed:', e);
    }
  } else {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  }
  currentUser = null;
  currentTrips = [];
  updateAuthHeaderUI(null);
  if (typeof showToast === 'function') {
    showToast('Signed out safely.', 'info');
  }
}

function buildCurrentTripPayload(customName) {
  const days = parseInt(document.getElementById('trip-duration').value, 10) || 3;
  const hub = document.getElementById('start-hub').value;
  const shortHub = hub.split('(')[0].trim();

  const stayChecked = document.querySelector('input[name="stay-tier"]:checked');
  const transportChecked = document.querySelector('input[name="transport-tier"]:checked');

  return {
    title: customName || `${days}-Day Circuit from ${shortHub}`,
    hub: hub,
    days: days,
    pinnedIds: Array.from(pinnedIds),
    budget: {
      travelers: parseInt(document.getElementById('budget-travelers').value, 10) || 2,
      days: parseInt(document.getElementById('budget-days').value, 10) || days,
      travelStyle: document.getElementById('travel-style').value,
      transportMode: document.getElementById('transport-mode').value,
      stayTier: stayChecked ? stayChecked.value : '2800',
      transportTier: transportChecked ? transportChecked.value : 'sedan',
      mealTier: document.getElementById('meal-tier').value || '950',
      toyTrain: document.getElementById('addon-toytrain').checked,
      safari: document.getElementById('addon-safari').checked
    }
  };
}

async function saveTripToAccount(customName = '') {
  if (!currentUser) {
    openAuthModal('signup');
    if (typeof showToast === 'function') {
      showToast('Create a free account or log in to save your trip!', 'info');
    }
    return;
  }

  const payload = buildCurrentTripPayload(customName);

  if (isServerDatabaseMode()) {
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (res.ok && data.trip) {
        currentTrips.unshift(data.trip);
        updateAuthHeaderUI(currentUser);
        if (typeof showToast === 'function') showToast(`Saved "${data.trip.title || payload.title}" to ${getDatabaseLabel()}!`);
      } else {
        if (typeof showToast === 'function') showToast(data.error || 'Could not save trip.', 'info');
      }
    } catch (e) {
      if (typeof showToast === 'function') showToast('Server unreachable while saving trip.', 'info');
    }
    return;
  }

  // localStorage fallback
  const users = getStoredUsers();
  const userRecord = users[currentUser.email] || currentUser;
  if (!Array.isArray(userRecord.savedTrips)) {
    userRecord.savedTrips = [];
  }

  const snapshot = {
    id: 'trip-' + Date.now(),
    createdAt: new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }),
    ...payload
  };
  userRecord.savedTrips.unshift(snapshot);
  users[currentUser.email] = userRecord;
  saveStoredUsers(users);
  currentUser = userRecord;
  currentTrips = userRecord.savedTrips;
  updateAuthHeaderUI(currentUser);

  if (typeof showToast === 'function') {
    showToast(`Saved "${snapshot.title}" to your account!`);
  }
}

async function handleNamedTripSave(e) {
  e.preventDefault();
  const input = document.getElementById('new-trip-name-input');
  const title = input.value.trim();
  await saveTripToAccount(title);
  input.value = '';
  renderSavedTripsList();
}

async function openSavedTripsModal() {
  if (!currentUser) {
    openAuthModal('login');
    return;
  }
  updateBackendStatusPills();
  if (isServerDatabaseMode()) {
    await fetchServerTrips();
  }
  renderSavedTripsList();
  const modal = document.getElementById('saved-trips-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  if (window.lucide) window.lucide.createIcons();
}

function closeSavedTripsModal() {
  const modal = document.getElementById('saved-trips-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function renderSavedTripsList() {
  const listEl = document.getElementById('saved-trips-list');
  const trips = isServerDatabaseMode()
    ? currentTrips
    : ((currentUser && Array.isArray(currentUser.savedTrips)) ? currentUser.savedTrips : []);

  if (trips.length === 0) {
    listEl.innerHTML = `
      <div class="text-center py-8 bg-white rounded-xl border border-emerald-900/10 px-4">
        <i data-lucide="map-pin" class="w-8 h-8 text-pine-700/40 mx-auto mb-2"></i>
        <p class="text-sm font-bold text-pine-900">No saved trips yet</p>
        <p class="text-xs text-pine-700/75 mt-1">Enter a name above and click "Save Current" to bookmark your pinned spots &amp; route.</p>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  listEl.innerHTML = trips.map(trip => {
    const destIds = Array.isArray(trip.pinnedIds) ? trip.pinnedIds : (trip.destinations || []);
    const tripName = trip.title || trip.trip_name || 'Saved Circuit';
    const durationDays = trip.days || trip.duration_days || 3;
    const startHub = trip.hub || trip.start_hub || 'Siliguri Junction / Hill Cart Rd';
    const createdAt = trip.createdAt || trip.created_at || 'Saved';

    const spotNames = destIds
      .map(id => DESTINATIONS.find(d => d.id === id))
      .filter(Boolean)
      .map(d => d.name.split('(')[0].trim());

    return `
      <div class="bg-white rounded-xl p-4 border border-emerald-900/10 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-1">
          <div class="flex items-center gap-2">
            <h4 class="font-bold text-sm text-pine-900">${escapeHtml(tripName)}</h4>
            <span class="text-[10px] px-2 py-0.5 rounded-full bg-pine-100 text-pine-800 font-semibold">${escapeHtml(durationDays)} Day(s)</span>
          </div>
          <p class="text-[11px] text-pine-700/80">
            <strong>Hub:</strong> ${escapeHtml(startHub)} &bull; <strong>Saved:</strong> ${escapeHtml(createdAt)}
          </p>
          <p class="text-[11px] text-tea-600 font-medium">
            ${spotNames.length > 0 ? 'Pinned: ' + escapeHtml(spotNames.join(', ')) : 'Standard recommended route'}
          </p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button onclick="loadSavedTripById('${escapeHtml(trip.id)}')" class="px-3 py-1.5 rounded-lg bg-pine-900 hover:bg-pine-800 text-white text-xs font-semibold transition-all">
            Load Plan
          </button>
          <button onclick="deleteSavedTripById('${escapeHtml(trip.id)}')" title="Delete saved trip" class="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 transition-all">
            <i data-lucide="trash-2" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    `;
  }).join('');

  if (window.lucide) window.lucide.createIcons();
}

function setSelectValueSafely(selectEl, targetValue, fallbackNumericMatch = false) {
  if (!selectEl || targetValue === undefined || targetValue === null) return;
  const options = Array.from(selectEl.options);
  const exact = options.find(o => o.value === String(targetValue));
  if (exact) {
    selectEl.value = exact.value;
    return;
  }
  if (fallbackNumericMatch) {
    const num = parseInt(targetValue, 10);
    if (!Number.isNaN(num)) {
      let best = options[0];
      let bestDiff = Infinity;
      for (const opt of options) {
        const diff = Math.abs(parseInt(opt.value, 10) - num);
        if (diff < bestDiff) {
          bestDiff = diff;
          best = opt;
        }
      }
      if (best) selectEl.value = best.value;
    }
  }
}

function loadSavedTripById(tripId) {
  const trips = isServerDatabaseMode()
    ? currentTrips
    : ((currentUser && Array.isArray(currentUser.savedTrips)) ? currentUser.savedTrips : []);
  const trip = trips.find(t => String(t.id) === String(tripId));
  if (!trip) return;

  const destIds = Array.isArray(trip.pinnedIds) ? trip.pinnedIds : (trip.destinations || []);
  const startHub = trip.hub || trip.start_hub || 'Siliguri Junction / Hill Cart Rd';
  const durationDays = parseInt(trip.days || trip.duration_days || 3, 10) || 3;
  const budget = (trip.budget && typeof trip.budget === 'object') ? trip.budget : {};

  pinnedIds = new Set(destIds);

  setSelectValueSafely(document.getElementById('start-hub'), startHub);
  setSelectValueSafely(document.getElementById('trip-duration'), durationDays, true);

  if (budget.travelStyle) {
    setSelectValueSafely(document.getElementById('travel-style'), budget.travelStyle);
  }
  if (budget.transportMode) {
    setSelectValueSafely(document.getElementById('transport-mode'), budget.transportMode);
  }

  const budgetDaysEl = document.getElementById('budget-days');
  const budgetDaysVal = Math.max(1, Math.min(10, parseInt(budget.days || durationDays, 10) || 3));
  budgetDaysEl.value = String(budgetDaysVal);

  if (budget.travelers) {
    const travVal = Math.max(1, Math.min(10, parseInt(budget.travelers, 10) || 2));
    document.getElementById('budget-travelers').value = String(travVal);
  }
  if (budget.stayTier) {
    const stayRadio = document.querySelector(`input[name="stay-tier"][value="${CSS.escape(String(budget.stayTier))}"]`);
    if (stayRadio) stayRadio.checked = true;
  }
  if (budget.transportTier) {
    const transRadio = document.querySelector(`input[name="transport-tier"][value="${CSS.escape(String(budget.transportTier))}"]`);
    if (transRadio) transRadio.checked = true;
  }
  if (budget.mealTier) {
    setSelectValueSafely(document.getElementById('meal-tier'), budget.mealTier);
  }
  if (typeof budget.toyTrain === 'boolean') {
    document.getElementById('addon-toytrain').checked = budget.toyTrain;
  }
  if (typeof budget.safari === 'boolean') {
    document.getElementById('addon-safari').checked = budget.safari;
  }

  updatePinnedBadges();
  renderDestinations();
  generateItinerary();
  calculateBudget();
  closeSavedTripsModal();
  switchTab('itinerary');

  if (typeof showToast === 'function') {
    showToast(`Loaded "${trip.title || trip.trip_name}"!`);
  }
}

async function deleteSavedTripById(tripId) {
  if (!currentUser) return;

  if (isServerDatabaseMode()) {
    try {
      const res = await fetch(`/api/trips/${encodeURIComponent(tripId)}`, { method: 'DELETE' });
      if (res.ok) {
        currentTrips = currentTrips.filter(t => String(t.id) !== String(tripId));
        updateAuthHeaderUI(currentUser);
        renderSavedTripsList();
        if (typeof showToast === 'function') showToast(`Saved trip deleted from ${getDatabaseLabel()}.`, 'info');
      } else {
        if (typeof showToast === 'function') showToast('Could not delete trip.', 'info');
      }
    } catch (e) {
      if (typeof showToast === 'function') showToast('Could not delete trip from server.', 'info');
    }
    return;
  }

  const users = getStoredUsers();
  const userRecord = users[currentUser.email] || currentUser;
  userRecord.savedTrips = (userRecord.savedTrips || []).filter(t => String(t.id) !== String(tripId));
  users[currentUser.email] = userRecord;
  saveStoredUsers(users);
  currentUser = userRecord;
  currentTrips = userRecord.savedTrips;
  updateAuthHeaderUI(currentUser);
  renderSavedTripsList();
  if (typeof showToast === 'function') {
    showToast('Saved trip deleted.', 'info');
  }
}
