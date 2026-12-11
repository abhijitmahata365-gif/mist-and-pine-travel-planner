// ============================================================================
// APPLICATION STATE, PLANNER ENGINE, BUDGET CALCULATOR & AI LOCAL GUIDE
// ============================================================================
let currentTab = 'explore';
let zoneFilter = 'all';
let vibeFilter = 'all';
// Pre-pin 3 iconic destinations across the tiers so user immediately sees live sync
let pinnedIds = new Set([1, 9, 11]);

// Expose helpers for Auth / Cloud Sync module
window.getPinnedIds = () => pinnedIds;
window.setPinnedIds = (idsArray) => {
  pinnedIds = new Set(idsArray);
  updatePinnedBadges();
};
window.refreshAllPlannerViews = () => {
  updatePinnedBadges();
  renderDestinations();
  generateItinerary();
  calculateBudget();
};

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 3. TAB NAVIGATION
function switchTab(tabName) {
  currentTab = tabName;

  // Toggle panels
  document.querySelectorAll('.tab-panel').forEach(panel => panel.classList.add('hidden'));
  const activePanel = document.getElementById(`panel-${tabName}`);
  if (activePanel) activePanel.classList.remove('hidden');

  // Update Desktop Nav styling
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.remove('bg-pine-700', 'text-white', 'shadow-sm');
    btn.classList.add('text-emerald-100/80');
  });
  const activeDesktopBtn = document.getElementById(`nav-${tabName}`);
  if (activeDesktopBtn) {
    activeDesktopBtn.classList.add('bg-pine-700', 'text-white', 'shadow-sm');
    activeDesktopBtn.classList.remove('text-emerald-100/80');
  }

  // Update Mobile Nav styling
  document.querySelectorAll('.m-nav-btn').forEach(btn => {
    btn.classList.remove('bg-pine-700', 'text-white');
    btn.classList.add('bg-pine-800/60', 'text-emerald-100');
  });
  const activeMobileBtn = document.getElementById(`m-nav-${tabName}`);
  if (activeMobileBtn) {
    activeMobileBtn.classList.add('bg-pine-700', 'text-white');
    activeMobileBtn.classList.remove('bg-pine-800/60', 'text-emerald-100');
  }

  if (tabName === 'itinerary') {
    generateItinerary();
  } else if (tabName === 'budget') {
    calculateBudget();
  }
  if (window.lucide) window.lucide.createIcons();
}

// 4. TOAST HELPER (Uses textContent to prevent HTML injection)
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  const bgClass = type === 'success' ? 'bg-pine-900 border-amber-400/50' : 'bg-amber-700 border-amber-300';
  toast.className = `pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl text-white text-xs font-semibold shadow-xl border ${bgClass} transition-all duration-300 translate-y-2 opacity-0`;

  const icon = document.createElement('i');
  icon.setAttribute('data-lucide', type === 'success' ? 'check-circle-2' : 'info');
  icon.className = 'w-4 h-4 text-amber-400 shrink-0';

  const textSpan = document.createElement('span');
  textSpan.textContent = String(message ?? '');

  toast.appendChild(icon);
  toast.appendChild(textSpan);
  container.appendChild(toast);
  if (window.lucide) window.lucide.createIcons();

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    toast.classList.add('translate-y-2', 'opacity-0');
    setTimeout(() => toast.remove(), 300);
  }, 2600);
}

// 5. FILTER & RENDER DESTINATIONS
function setZoneFilter(zone) {
  zoneFilter = zone;
  document.querySelectorAll('.zone-pill').forEach(btn => {
    if (btn.dataset.zone === zone) {
      btn.classList.add('bg-tea-500', 'text-white', 'shadow-sm');
      btn.classList.remove('bg-pine-50', 'text-pine-900');
    } else {
      btn.classList.remove('bg-tea-500', 'text-white', 'shadow-sm');
      btn.classList.add('bg-pine-50', 'text-pine-900');
    }
  });
  renderDestinations();
}

function setVibeFilter(vibe) {
  vibeFilter = vibe;
  document.querySelectorAll('.vibe-pill').forEach(btn => {
    if (btn.dataset.vibe === vibe) {
      btn.classList.add('bg-pine-900', 'text-white');
      btn.classList.remove('bg-pine-50', 'text-pine-800');
    } else {
      btn.classList.remove('bg-pine-900', 'text-white');
      btn.classList.add('bg-pine-50', 'text-pine-800');
    }
  });
  renderDestinations();
}

function togglePinDestination(id) {
  const dest = DESTINATIONS.find(d => d.id === id);
  if (!dest) return;

  if (pinnedIds.has(id)) {
    pinnedIds.delete(id);
    showToast(`Removed "${dest.name.split('(')[0].trim()}" from trip`, 'info');
  } else {
    pinnedIds.add(id);
    showToast(`Pinned "${dest.name.split('(')[0].trim()}" to Smart Itinerary`);
  }

  updatePinnedBadges();
  renderDestinations();
  if (currentTab === 'itinerary') {
    generateItinerary();
  }
}

function updatePinnedBadges() {
  const count = pinnedIds.size;
  document.getElementById('pinned-badge').textContent = count;
  document.getElementById('header-trip-count').textContent = count;
  updateAIContextPill();
}

function updateAIContextPill() {
  const pill = document.getElementById('ai-context-pill');
  if (!pill) return;
  const hubEl = document.getElementById('start-hub');
  const daysEl = document.getElementById('trip-duration');
  const hub = hubEl ? hubEl.value.split('(')[0].trim() : 'Siliguri Junction';
  const days = daysEl ? daysEl.value : '3';
  const count = pinnedIds.size;
  pill.innerHTML = `<i data-lucide="map-pin" class="w-3.5 h-3.5 text-tea-500"></i><span>Context: From ${escapeHtml(hub)} • ${escapeHtml(days)} Day${days === '1' ? '' : 's'} • ${count} pinned place${count === 1 ? '' : 's'}</span>`;
  if (window.lucide) window.lucide.createIcons();
}

function renderDestinations() {
  const query = document.getElementById('search-input').value.trim().toLowerCase();
  const grid = document.getElementById('destinations-grid');

  const filtered = DESTINATIONS.filter(d => {
    const matchesZone = zoneFilter === 'all' || d.zone === zoneFilter;
    const matchesVibe = vibeFilter === 'all' || d.vibe === vibeFilter;
    const matchesQuery =
      !query ||
      d.name.toLowerCase().includes(query) ||
      d.zone.toLowerCase().includes(query) ||
      d.vibe.toLowerCase().includes(query) ||
      d.highlights.some(h => h.toLowerCase().includes(query)) ||
      d.tip.toLowerCase().includes(query);
    return matchesZone && matchesVibe && matchesQuery;
  });

  document.getElementById('visible-count').textContent = filtered.length;

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="col-span-full bg-white rounded-2xl p-10 text-center border border-emerald-900/10">
        <i data-lucide="mountain-snow" class="w-10 h-10 text-pine-700/40 mx-auto mb-3"></i>
        <h3 class="font-display font-bold text-lg text-pine-900">No matching destinations found</h3>
        <p class="text-sm text-pine-700/80 mt-1">Try resetting your zone or vibe filter to explore all 14 Siliguri &amp; Darjeeling spots.</p>
        <button onclick="resetFilters()" class="mt-4 px-4 py-2 rounded-xl bg-pine-900 text-white text-xs font-semibold">Reset All Filters</button>
      </div>
    `;
    if (window.lucide) window.lucide.createIcons();
    return;
  }

  grid.innerHTML = filtered.map(dest => {
    const isPinned = pinnedIds.has(dest.id);
    const zoneBadgeColor =
      dest.zone === 'Siliguri Local'
        ? 'bg-emerald-100 text-pine-900 border-emerald-300/60'
        : dest.zone === 'Foothills & Tea Towns'
        ? 'bg-amber-100 text-amber-900 border-amber-300/60'
        : 'bg-slate-100 text-slate-800 border-slate-300/60';

    const googleMapUrl = `https://www.google.com/maps/dir/?api=1&origin=Siliguri+Junction&destination=${encodeURIComponent(dest.name + ', West Bengal')}`;

    return `
      <article class="bg-white rounded-2xl border ${isPinned ? 'border-tea-500 ring-2 ring-tea-500/20' : 'border-emerald-900/10'} shadow-sm hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group">
        <div class="p-5 space-y-3.5">
          <div class="flex items-start justify-between gap-2">
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${zoneBadgeColor}">
              <i data-lucide="navigation" class="w-3 h-3"></i>
              ${escapeHtml(dest.distanceLabel)}
            </span>
            <span class="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-pine-50 text-pine-800">
              ${escapeHtml(dest.vibe)}
            </span>
          </div>

          <div>
            <h3 class="font-display font-bold text-base sm:text-lg text-pine-900 leading-snug group-hover:text-pine-700 transition-colors">
              ${escapeHtml(dest.name)}
            </h3>
            <div class="flex flex-wrap items-center gap-3 mt-2 text-xs text-pine-700 font-medium">
              <span class="flex items-center gap-1"><i data-lucide="clock" class="w-3.5 h-3.5 text-tea-500"></i> ${escapeHtml(dest.duration)}</span>
              <span class="flex items-center gap-1"><i data-lucide="ticket" class="w-3.5 h-3.5 text-pine-600"></i> ${escapeHtml(dest.cost)}</span>
            </div>
          </div>

          <div class="flex flex-wrap gap-1.5">
            ${dest.highlights.map(h => `<span class="text-[11px] px-2 py-0.5 rounded-md bg-mist border border-emerald-900/10 text-pine-800">${escapeHtml(h)}</span>`).join('')}
          </div>

          <div class="bg-pine-50/80 rounded-xl p-3 space-y-1.5 border border-emerald-900/5">
            <div class="text-[11px] font-semibold text-pine-900 flex items-center gap-1.5">
              <i data-lucide="sun" class="w-3.5 h-3.5 text-tea-500 shrink-0"></i>
              <span>Best: ${escapeHtml(dest.bestTime)}</span>
            </div>
            <p class="text-xs text-pine-800/85 leading-relaxed">
              <strong class="text-pine-900">Local Tip:</strong> ${escapeHtml(dest.tip)}
            </p>
          </div>
        </div>

        <div class="px-5 py-3.5 bg-mist border-t border-emerald-900/10 flex items-center justify-between gap-2">
          <a href="${googleMapUrl}" target="_blank" rel="noopener noreferrer" class="text-xs font-semibold text-pine-800 hover:text-tea-600 flex items-center gap-1 transition-colors">
            <i data-lucide="map-pin" class="w-3.5 h-3.5 text-tea-500"></i>
            <span>View Route on Map</span>
          </a>

          <button
            onclick="togglePinDestination(${dest.id})"
            class="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              isPinned
                ? 'bg-tea-500 text-white shadow-sm hover:bg-tea-600'
                : 'bg-pine-900 text-white hover:bg-pine-800'
            }"
          >
            <i data-lucide="${isPinned ? 'check' : 'plus'}" class="w-3.5 h-3.5"></i>
            <span>${isPinned ? 'Added to Trip' : 'Add to My Trip'}</span>
          </button>
        </div>
      </article>
    `;
  }).join('');

  if (window.lucide) window.lucide.createIcons();
}

function resetFilters() {
  document.getElementById('search-input').value = '';
  setZoneFilter('all');
  setVibeFilter('all');
}

// 6. SMART ROUTE & ITINERARY ENGINE
function reverseCircuitDays(planDays, days) {
  if (planDays.length <= 1) {
    return planDays.map(d => ({
      ...d,
      title: `${d.title} (Excursion from Darjeeling)`
    }));
  }

  if (days === 2) {
    return [
      {
        day: 1,
        title: "Darjeeling -> Kurseong Tea Gardens -> Mirik Lake",
        routeNote: "Darjeeling -> Ghoom -> Kurseong / Makaibari (32 km) -> Mirik Sumendu Lake (32 km)",
        distanceTotal: "~64 km scenic ridge drive",
        slots: [
          { time: "08:30 AM – 12:30 PM", spot: "Kurseong: Makaibari Tea Estate & Eagle's Crag", detail: "Descend from Darjeeling via Ghoom to Kurseong. Tour the historic organic tea factory and enjoy valley views from Eagle's Crag." },
          { time: "01:30 PM – 03:30 PM", spot: "Dow Hill Forest & Margaret's Deck", detail: "Walk the misty Dow Hill pine trails and stop for tea-tasting lunch overlooking terraced slopes." },
          { time: "04:30 PM – 06:30 PM", spot: "Mirik Sumendu Lake & Bokar Monastery", detail: "Continue west to Mirik for lakeside sunset walks across the Indreni rainbow footbridge." }
        ]
      },
      {
        day: 2,
        title: "Mirik -> Dudhia River Valley -> Siliguri / NJP / IXB",
        routeNote: "Mirik -> Dudhia Balason Valley (26 km) -> Siliguri / NJP / IXB (23 km)",
        distanceTotal: "~49 km downhill",
        slots: [
          { time: "08:30 AM – 10:30 AM", spot: "Mirik Morning Boating & Thurbo Tea Viewpoint", detail: "Quiet morning boat ride on Sumendu Lake before descending." },
          { time: "11:30 AM – 01:30 PM", spot: "Dudhia & Balason River Valley Halt", detail: "Stop by the Balason riverbed for mountain views, momos, and fresh tea." },
          { time: "02:30 PM – 04:00 PM", spot: "Arrival at Siliguri / NJP / Bagdogra (IXB)", detail: "Finish your foothills descent via Matigara tea estates." }
        ]
      }
    ];
  }

  if (days === 3) {
    return [
      {
        ...planDays[1],
        day: 1,
        title: "Tiger Hill Sunrise, DHR Toy Train Loop & Darjeeling Classics"
      },
      {
        ...planDays[2],
        day: 2,
        title: "Offbeat Lamahatta Pine Forest -> Sevoke Bridge -> Siliguri Foothills",
        slots: planDays[2].slots.map(s =>
          s.spot.includes('Drop-off')
            ? { time: "04:30 PM – 06:30 PM", spot: "Siliguri Foothills Evening & ISKCON / Sevoke Rd", detail: "Arrive in Siliguri for evening local dining or ISKCON Sandhya Aarti." }
            : s
        )
      },
      {
        ...planDays[0],
        day: 3,
        title: "Siliguri Safari & Stupa -> Kurseong Tea Stop -> Return to Darjeeling",
        slots: planDays[0].slots.map((s, idx) =>
          idx === 2
            ? { time: "04:30 PM – 07:00 PM", spot: "Return Climb via Rohini Road to Darjeeling Chowrasta", detail: "Evening return to Darjeeling Mall Road with dinner at Glenary's or Kunga Restaurant." }
            : s
        )
      }
    ];
  }

  // For 5-day and 7-day circuits: start with high-hill / Darjeeling days, then foothills & Siliguri, keeping intra-day slots chronological
  const reordered = planDays.slice(2).concat(planDays.slice(0, 2));
  return reordered.map((dayObj, idx) => ({
    ...dayObj,
    day: idx + 1,
    title: `${dayObj.title} (Darjeeling-Start Loop)`
  }));
}

function generateItinerary() {
  const hub = document.getElementById('start-hub').value;
  const days = parseInt(document.getElementById('trip-duration').value, 10);
  const style = document.getElementById('travel-style').value;
  const transport = document.getElementById('transport-mode').value;
  updateAIContextPill();

  // Render Pinned Chips
  const pinnedChips = document.getElementById('pinned-chips');
  const pinnedList = DESTINATIONS.filter(d => pinnedIds.has(d.id));
  if (pinnedList.length === 0) {
    pinnedChips.innerHTML = '<span class="text-xs text-pine-700/60 italic">None pinned yet — showing recommended circuit</span>';
  } else {
    pinnedChips.innerHTML = pinnedList.map(d => `
      <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-tea-100 text-amber-900 border border-amber-300/60 text-xs font-semibold">
        ${escapeHtml(d.name.split('(')[0].trim())}
        <button onclick="togglePinDestination(${d.id})" class="hover:text-red-600 ml-0.5" title="Remove">&times;</button>
      </span>
    `).join('');
  }

  // Determine active SVG nodes based on duration + pinned items
  const activeNodeKeys = new Set(['Siliguri']);
  if (days === 1) {
    activeNodeKeys.add('Sukna / Safari');
  } else if (days === 2) {
    activeNodeKeys.add('Sukna / Safari');
    activeNodeKeys.add('Mirik');
    activeNodeKeys.add('Kurseong');
  } else {
    activeNodeKeys.add('Sukna / Safari');
    activeNodeKeys.add('Kurseong');
    activeNodeKeys.add('Ghoom');
    activeNodeKeys.add('Darjeeling');
    activeNodeKeys.add('Lamahatta');
    if (days >= 5) {
      activeNodeKeys.add('Mirik');
      activeNodeKeys.add('Sevoke / Gajoldoba');
    }
  }
  pinnedList.forEach(d => activeNodeKeys.add(d.mapNode));

  // Render SVG Nodes
  const svgNodesGroup = document.getElementById('svg-nodes');
  svgNodesGroup.innerHTML = SVG_NODES.map(node => {
    const isActive = activeNodeKeys.has(node.key);
    const fill = isActive ? '#d97706' : '#2d6a4f';
    const stroke = isActive ? '#fde68a' : '#6ee7b7';
    const radius = isActive ? 8 : 5.5;
    return `
      <g class="cursor-pointer">
        ${isActive ? `<circle cx="${node.x}" cy="${node.y}" r="14" fill="#d97706" opacity="0.25" />` : ''}
        <circle cx="${node.x}" cy="${node.y}" r="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="2" />
        <rect x="${node.x - 46}" y="${node.y - 26}" width="92" height="16" rx="4" fill="#081915" opacity="0.82" />
        <text x="${node.x}" y="${node.y - 15}" text-anchor="middle" fill="${isActive ? '#fcd34d' : '#d1fae5'}" font-size="9.5" font-weight="700">${escapeHtml(node.name)}</text>
      </g>
    `;
  }).join('');

  // Get Plan Days
  let planDays = JSON.parse(JSON.stringify(CIRCUIT_TEMPLATES[days] || CIRCUIT_TEMPLATES[3]));
  if (hub.includes('Darjeeling')) {
    planDays = reverseCircuitDays(planDays, days);
  }

  // Transport advisory banner
  const transportAdvice =
    transport === 'Shared Sumo / Jeep'
      ? 'Board shared Syndicate Tata Sumos/Boleros from Siliguri Junction or SNT Bus Terminus (₹250–₹350/seat to Kurseong/Mirik/Darjeeling).'
      : transport === 'Bike / Scooter Rental'
      ? 'Rentals available near Pradhan Nagar / Siliguri Junction (~₹800–₹1,200/day). Carry valid DL, helmet, and rain gear; avoid night hill riding.'
      : 'Reserved cabs from NJP/IXB/Siliguri follow WB Govt prepaid/union slabs; request the Rohini Toll Road route for a smoother climb.';

  const templateBlob = JSON.stringify(planDays).toLowerCase();
  const extraPinned = pinnedList.filter(d => !templateBlob.includes(d.name.split('(')[0].trim().toLowerCase().slice(0, 8)));

  const outputEl = document.getElementById('itinerary-output');
  outputEl.innerHTML = `
    <div class="bg-tea-50 border border-tea-500/30 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
      <div class="text-xs text-pine-900 space-y-1">
        <div class="font-bold flex items-center gap-1.5 text-tea-600">
          <i data-lucide="compass" class="w-4 h-4"></i>
          <span>Start Hub: ${escapeHtml(hub)} &bull; Style: ${escapeHtml(style)} &bull; Mode: ${escapeHtml(transport)}</span>
        </div>
        <p class="text-pine-800">${escapeHtml(transportAdvice)}</p>
      </div>
      ${
        extraPinned.length > 0
          ? `<div class="bg-white px-3 py-2 rounded-xl border border-amber-300 text-xs text-pine-900 shrink-0">
              <span class="font-bold text-tea-600">Custom Pinned Additions:</span>
              ${escapeHtml(extraPinned.map(e => e.name.split('(')[0].trim()).join(', '))}
            </div>`
          : ''
      }
    </div>

    ${planDays.map(dayObj => `
      <div class="bg-white rounded-2xl border border-emerald-900/10 shadow-sm overflow-hidden">
        <div class="bg-pine-900 text-white px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div class="flex items-center gap-3">
            <span class="px-3 py-1 rounded-lg bg-tea-500 text-white font-display font-extrabold text-xs uppercase tracking-wider shrink-0">Day ${escapeHtml(dayObj.day)}</span>
            <h3 class="font-display font-bold text-sm sm:text-base">${escapeHtml(dayObj.title)}</h3>
          </div>
          <span class="text-xs text-emerald-200 font-medium shrink-0">${escapeHtml(dayObj.distanceTotal)}</span>
        </div>

        <div class="px-5 py-2.5 bg-pine-50 border-b border-emerald-900/10 text-xs font-medium text-pine-800 flex items-center gap-2">
          <i data-lucide="signpost" class="w-3.5 h-3.5 text-tea-500 shrink-0"></i>
          <span><strong>Highway Sequence:</strong> ${escapeHtml(dayObj.routeNote)}</span>
        </div>

        <div class="p-5 divide-y divide-emerald-900/10">
          ${dayObj.slots.map(slot => `
            <div class="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-5">
              <div class="sm:w-44 shrink-0">
                <span class="inline-block px-2.5 py-1 rounded-md bg-pine-100 text-pine-900 text-xs font-bold">
                  ${escapeHtml(slot.time)}
                </span>
              </div>
              <div class="flex-1">
                <h4 class="font-bold text-sm text-pine-900">${escapeHtml(slot.spot)}</h4>
                <p class="text-xs sm:text-sm text-pine-700/85 mt-1 leading-relaxed">${escapeHtml(slot.detail)}</p>
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('')}
  `;

  if (window.lucide) window.lucide.createIcons();
}

function openGoogleMapsRoute() {
  const hub = document.getElementById('start-hub').value;
  const pinnedList = DESTINATIONS.filter(d => pinnedIds.has(d.id));
  const waypoints = pinnedList.length > 0
    ? pinnedList.map(d => encodeURIComponent(d.name + ', West Bengal')).join('|')
    : 'Bengal+Safari+Siliguri|Kurseong|Darjeeling+Mall+Road';

  const url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(hub)}&destination=${encodeURIComponent(hub)}&waypoints=${waypoints}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

async function copyItineraryText() {
  const hub = document.getElementById('start-hub').value;
  const days = document.getElementById('trip-duration').value;
  const pinnedNames = DESTINATIONS.filter(d => pinnedIds.has(d.id)).map(d => d.name).join(', ');
  const outputText = document.getElementById('itinerary-output').innerText;

  const summary = `MIST & PINE — SILIGURI & DARJEELING SMART ITINERARY\nStart Hub: ${hub} | Duration: ${days} Day(s)\nPinned Spots: ${pinnedNames || 'Standard Circuit'}\n\n${outputText}`;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(summary);
      showToast('Full itinerary copied to clipboard!');
      return;
    } catch (e) {
      // Fall through to execCommand fallback
    }
  }

  const tempArea = document.createElement('textarea');
  tempArea.value = summary;
  tempArea.style.position = 'fixed';
  tempArea.style.opacity = '0';
  document.body.appendChild(tempArea);
  tempArea.select();
  try {
    document.execCommand('copy');
    showToast('Full itinerary copied to clipboard!');
  } catch (err) {
    showToast('Could not copy automatically. Please select text manually.', 'info');
  }
  document.body.removeChild(tempArea);
}

// 7. DYNAMIC BUDGET ESTIMATOR (INR ₹)
function formatINR(num) {
  return '₹' + Math.round(num).toLocaleString('en-IN');
}

function calculateBudget() {
  const travelers = parseInt(document.getElementById('budget-travelers').value, 10);
  const days = parseInt(document.getElementById('budget-days').value, 10);
  const stayRate = parseInt(document.querySelector('input[name="stay-tier"]:checked').value, 10);
  const transportMode = document.querySelector('input[name="transport-tier"]:checked').value;
  const mealRate = parseInt(document.getElementById('meal-tier').value, 10);
  const hasToyTrain = document.getElementById('addon-toytrain').checked;
  const hasSafari = document.getElementById('addon-safari').checked;

  document.getElementById('label-travelers').textContent = `${travelers} ${travelers === 1 ? 'Guest' : 'Guests'}`;
  document.getElementById('label-days').textContent = `${days} ${days === 1 ? 'Day' : 'Days'}`;

  const nights = Math.max(0, days - 1);
  const rooms = Math.ceil(travelers / 2);
  const stayCost = nights * rooms * stayRate;

  let transportCost = 0;
  if (transportMode === 'shared') {
    transportCost = travelers * days * 450;
  } else if (transportMode === 'sedan') {
    const cabs = Math.ceil(travelers / 4);
    transportCost = cabs * days * 3200;
  } else {
    const suvs = Math.ceil(travelers / 7);
    transportCost = suvs * days * 4800;
  }

  const foodCost = travelers * days * mealRate;
  const baseEntry = travelers * days * 120;
  const toyTrainCost = hasToyTrain ? travelers * 1500 : 0;
  const safariCost = hasSafari ? travelers * 450 : 0;
  const activitiesCost = baseEntry + toyTrainCost + safariCost;

  const total = stayCost + transportCost + foodCost + activitiesCost;
  const perPerson = total / travelers;
  const dailyAvg = total / days;

  document.getElementById('total-cost').textContent = formatINR(total);
  document.getElementById('per-person-cost').textContent = formatINR(perPerson);
  document.getElementById('daily-avg-cost').textContent = formatINR(dailyAvg);

  document.getElementById('val-stay').textContent = formatINR(stayCost);
  document.getElementById('val-transport').textContent = formatINR(transportCost);
  document.getElementById('val-food').textContent = formatINR(foodCost);
  document.getElementById('val-activities').textContent = formatINR(activitiesCost);

  // Update SVG Donut Chart (Circumference = 2 * PI * 40 ≈ 251.32)
  const C = 251.32;
  const safeTotal = Math.max(1, total);
  const stayLen = (stayCost / safeTotal) * C;
  const transLen = (transportCost / safeTotal) * C;
  const foodLen = (foodCost / safeTotal) * C;
  const actLen = (activitiesCost / safeTotal) * C;

  const elStay = document.getElementById('donut-stay');
  const elTrans = document.getElementById('donut-transport');
  const elFood = document.getElementById('donut-food');
  const elAct = document.getElementById('donut-activities');

  elStay.setAttribute('stroke-dasharray', `${stayLen} ${C}`);
  elStay.setAttribute('stroke-dashoffset', '0');

  elTrans.setAttribute('stroke-dasharray', `${transLen} ${C}`);
  elTrans.setAttribute('stroke-dashoffset', `${-stayLen}`);

  elFood.setAttribute('stroke-dasharray', `${foodLen} ${C}`);
  elFood.setAttribute('stroke-dashoffset', `${-(stayLen + transLen)}`);

  elAct.setAttribute('stroke-dasharray', `${actLen} ${C}`);
  elAct.setAttribute('stroke-dashoffset', `${-(stayLen + transLen + foodLen)}`);

  const tipEl = document.getElementById('budget-tip-text');
  if (tipEl) {
    if (days === 1) {
      tipEl.textContent = 'Tip: For a 1-day Siliguri 10–15 km local loop (Bengal Safari, Salugara, Sukna, ISKCON), hiring a local auto/cab for 6–7 hrs costs ~₹1,400–₹1,800 total.';
    } else if (transportMode === 'shared') {
      tipEl.textContent = 'Tip: Shared Syndicate Jeeps from Siliguri Junction to Darjeeling or Mirik run from 6:00 AM to 4:00 PM at ~₹250–₹300 per seat.';
    } else {
      tipEl.textContent = 'Tip: Booking a shared Syndicate Jeep from Siliguri Junction to Darjeeling costs ~₹250–₹300/seat vs. ₹3,200+ for a reserved cab.';
    }
  }
}

// 8. EMBEDDED AI LOCAL GUIDE (PC SERVER /api/ai-guide + PREVIEW GEMINI)
const chatHistory = [];

function appendMessage(role, text, isError = false) {
  const container = document.getElementById('chat-messages');
  const wrapper = document.createElement('div');

  if (role === 'user') {
    wrapper.className = 'flex items-start justify-end gap-3';
    wrapper.innerHTML = `
      <div class="bg-pine-900 text-white rounded-2xl rounded-tr-none px-4 py-3 shadow-sm text-sm max-w-2xl leading-relaxed">
        ${escapeHtml(text)}
      </div>
      <div class="w-8 h-8 rounded-lg bg-tea-500 text-white flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
        You
      </div>
    `;
  } else if (isError) {
    wrapper.className = 'flex items-start gap-3 max-w-3xl';
    wrapper.innerHTML = `
      <div class="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
        !
      </div>
      <div class="bg-amber-50 rounded-2xl rounded-tl-none p-4 shadow-sm border border-amber-300 text-sm text-amber-950 leading-relaxed space-y-2">
        ${formatMarkdownBasic(text)}
      </div>
    `;
  } else {
    wrapper.className = 'flex items-start gap-3 max-w-3xl';
    wrapper.innerHTML = `
      <div class="w-8 h-8 rounded-lg bg-pine-900 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">
        AI
      </div>
      <div class="bg-white rounded-2xl rounded-tl-none p-4 shadow-sm border border-emerald-900/10 text-sm text-pine-900 leading-relaxed space-y-2">
        ${formatMarkdownBasic(text)}
      </div>
    `;
  }

  container.appendChild(wrapper);
  container.scrollTop = container.scrollHeight;
}

function formatMarkdownBasic(text) {
  let safe = escapeHtml(text);
  safe = safe.replace(/`([^`]+)`/g, '<code class="px-1.5 py-0.5 rounded bg-pine-100 text-pine-900 font-mono text-xs">$1</code>');
  safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-pine-950">$1</strong>');
  safe = safe.replace(/^\s*[-*]\s+(.*)$/gm, '<li class="ml-4 list-disc">$1</li>');
  safe = safe.replace(/\n\n/g, '</p><p class="mt-2">').replace(/\n/g, '<br/>');
  return `<p>${safe}</p>`;
}

function sendQuickPrompt(promptText) {
  document.getElementById('ai-input').value = promptText;
  handleChatSubmit(new Event('submit'));
}

function resetChat() {
  chatHistory.length = 0;
  const container = document.getElementById('chat-messages');
  container.innerHTML = `
    <div class="flex items-start gap-3 max-w-3xl">
      <div class="w-8 h-8 rounded-lg bg-pine-900 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">AI</div>
      <div class="bg-white rounded-2xl rounded-tl-none p-4 shadow-sm border border-emerald-900/10 text-sm text-pine-900 leading-relaxed">
        Chat cleared! Ask me anything about Siliguri 10–15 km spots, Darjeeling routes, cab fares, or offbeat hill villages.
      </div>
    </div>
  `;
}

async function fetchGeminiWithRetry(payload, maxRetries = 3) {
  const apiKey = '';
  if (!apiKey) {
    throw new Error('Preview mode has no client API key configured.');
  }

  const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-flash-preview:generateContent?key=${apiKey}`;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const nonRetryable = [400, 401, 403, 404].includes(response.status);
        const err = new Error(`HTTP ${response.status}`);
        if (nonRetryable) err.noRetry = true;
        throw err;
      }

      return await response.json();
    } catch (err) {
      if (err.noRetry || attempt === maxRetries) throw err;
      const delayMs = Math.pow(2, attempt) * 1000;
      await new Promise(resolve => setTimeout(resolve, delayMs));
    }
  }
}

async function handleChatSubmit(e) {
  e.preventDefault();
  const inputEl = document.getElementById('ai-input');
  const sendBtn = document.getElementById('ai-send-btn');
  const userText = inputEl.value.trim();
  if (!userText) return;

  inputEl.value = '';
  appendMessage('user', userText);

  const hub = document.getElementById('start-hub').value;
  const days = parseInt(document.getElementById('trip-duration').value, 10) || 3;
  const pinnedPlaces = DESTINATIONS.filter(d => pinnedIds.has(d.id)).map(d => d.name);

  const recentHistory = chatHistory.slice(-6).map(m => ({
    role: m.role === 'model' ? 'assistant' : 'user',
    text: m.parts[0].text
  }));

  chatHistory.push({ role: 'user', parts: [{ text: userText }] });

  const container = document.getElementById('chat-messages');
  const loadingId = 'ai-loading-' + Date.now();
  const loadingDiv = document.createElement('div');
  loadingDiv.id = loadingId;
  loadingDiv.className = 'flex items-start gap-3 max-w-3xl';
  loadingDiv.innerHTML = `
    <div class="w-8 h-8 rounded-lg bg-pine-900 text-amber-400 flex items-center justify-center shrink-0 mt-0.5 font-bold text-xs">AI</div>
    <div class="bg-white rounded-2xl rounded-tl-none px-4 py-3 shadow-sm border border-emerald-900/10 text-xs text-pine-700 flex items-center gap-2">
      <span class="w-2 h-2 rounded-full bg-tea-500 animate-bounce"></span>
      <span class="w-2 h-2 rounded-full bg-tea-500 animate-bounce" style="animation-delay: 0.15s"></span>
      <span class="w-2 h-2 rounded-full bg-tea-500 animate-bounce" style="animation-delay: 0.3s"></span>
      <span class="ml-1 font-medium">Checking local hill routes &amp; timings...</span>
    </div>
  `;
  container.appendChild(loadingDiv);
  container.scrollTop = container.scrollHeight;
  sendBtn.disabled = true;

  try {
    if (BACKEND_MODE === 'sqlite') {
      const res = await fetch('/api/ai-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          history: recentHistory,
          context: { hub, days, pinnedPlaces }
        })
      });
      const data = await res.json();
      document.getElementById(loadingId)?.remove();

      if (!res.ok) {
        chatHistory.pop();
        appendMessage('model', data.error || 'AI Guide setup error. Please check GEMINI_API_KEY in your .env file.', true);
      } else {
        const replyText = data.reply || 'No response returned from Gemini AI.';
        chatHistory.push({ role: 'model', parts: [{ text: replyText }] });
        appendMessage('model', replyText);
      }
      return;
    }

    const systemInstruction = `You are 'Mist & Pine Smart Hill Guide', an expert local travel planner for Siliguri, New Jalpaiguri (NJP), Bagdogra (IXB), Darjeeling, Kurseong, Mirik, Kalimpong, and offbeat North Bengal villages.
Current user trip context: Starting hub = ${hub}, Duration = ${days} day(s), Pinned places = ${pinnedPlaces.length ? pinnedPlaces.join(', ') : 'None yet'}.
Provide accurate, practical local logistics, realistic INR (₹) fares, and concise bullet points.`;

    const payload = {
      contents: chatHistory,
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      }
    };

    const result = await fetchGeminiWithRetry(payload);
    const replyText = result?.candidates?.[0]?.content?.parts?.[0]?.text;
    document.getElementById(loadingId)?.remove();

    if (!replyText) {
      chatHistory.pop();
      appendMessage('model', '**AI Setup Required:** Could not reach live Gemini AI in preview mode. To use real AI on your PC, run `python server.py` with your `GEMINI_API_KEY` set in a `.env` file.', true);
    } else {
      chatHistory.push({ role: 'model', parts: [{ text: replyText }] });
      appendMessage('model', replyText);
    }
  } catch (error) {
    document.getElementById(loadingId)?.remove();
    chatHistory.pop();
    appendMessage(
      'model',
      '**AI Connection Unavailable:** To get live, accurate Gemini AI answers on your own computer or domain, run `python server.py` and add your free `GEMINI_API_KEY` to a `.env` file in the same folder.',
      true
    );
  } finally {
    sendBtn.disabled = false;
  }
}

// 9. INITIALIZE ON LOAD & MODAL DISMISS HANDLERS
window.addEventListener('DOMContentLoaded', () => {
  initLocalAuth();
  updatePinnedBadges();
  renderDestinations();
  generateItinerary();
  calculateBudget();
  if (window.lucide) window.lucide.createIcons();

  const authModal = document.getElementById('auth-modal');
  const tripsModal = document.getElementById('saved-trips-modal');
  if (authModal) {
    authModal.addEventListener('click', (e) => {
      if (e.target === authModal) closeAuthModal();
    });
  }
  if (tripsModal) {
    tripsModal.addEventListener('click', (e) => {
      if (e.target === tripsModal) closeSavedTripsModal();
    });
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAuthModal();
      closeSavedTripsModal();
    }
  });
});
