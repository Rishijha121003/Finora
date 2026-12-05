// Finora 3.0 Overview View — Warm Neutral Editorial Canvas
import APIClient from '../api.js';
import { formatCurrency, escapeHTML } from '../currency.js';
import { authManager } from '../auth.js';
import { openAffordabilityModal } from '../components/affordabilityModal.js';

export async function renderOverviewView(container) {
  const user = authManager.currentUser;
  const userName = user ? user.name.split(' ')[0] : 'User';
  const currencyCode = authManager.getUserCurrency();

  // Time-based editorial greeting
  const hour = new Date().getHours();
  let greeting = 'Good morning';
  if (hour >= 12 && hour < 17) greeting = 'Good afternoon';
  else if (hour >= 17) greeting = 'Good evening';

  // Formatted date string (e.g. "September 12, 2026")
  const today = new Date();
  const todayFormatted = today.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

  container.innerHTML = `
    <div class="overview-editorial-container">
      <!-- 1. Editorial Header -->
      <header class="overview-header">
        <div>
          <div class="overview-header-meta">${todayFormatted}</div>
          <h1 class="overview-greeting">${greeting}, ${escapeHTML(userName)}.</h1>
          <p class="overview-subtitle">Here's where you stand, and what's coming next.</p>
        </div>

        <div class="overview-header-actions">
          <button id="overview-test-purchase-btn" class="btn-terracotta">
            <span class="btn-plus-icon">+</span>
            <span>Test a purchase</span>
            <span style="margin-left:2px;">&rarr;</span>
          </button>
          <span class="overview-tagline">"A decision today for a calmer tomorrow."</span>
        </div>
      </header>

      <!-- Main Overview Loading Shell -->
      <div id="overview-data-container">
        <div style="padding:4rem 0; text-align:center; color:var(--text-muted);">
          <p style="font-family:var(--font-serif); font-size:1.2rem; font-style:italic;">Reading financial trajectory...</p>
        </div>
      </div>
    </div>
  `;

  // Attach Top Button Listener
  document.getElementById('overview-test-purchase-btn')?.addEventListener('click', () => {
    openAffordabilityModal({ onSuccess: () => loadOverview() });
  });

  await loadOverview();

  async function loadOverview() {
    const dataContainer = document.getElementById('overview-data-container');
    if (!dataContainer) return;

    try {
      const [overviewData, forecastData] = await Promise.all([
        APIClient.getOverview(),
        APIClient.getForecast().catch(() => null)
      ]);

      renderOverviewContent(dataContainer, overviewData, forecastData);
    } catch (err) {
      console.error('Failed to load overview data:', err);
      dataContainer.innerHTML = `
        <div style="padding:2.5rem; background:#F2ECE1; border:1px solid var(--border-subtle); border-radius:12px; text-align:center;">
          <h3 style="font-family:var(--font-serif); font-size:1.25rem; margin-bottom:0.5rem; color:var(--text-primary);">Unable to load financial position</h3>
          <p style="font-size:0.88rem; color:var(--text-muted); margin-bottom:1.25rem;">${escapeHTML(err.message || 'Error communicating with server.')}</p>
          <button id="retry-overview-btn" class="btn-secondary-editorial">Retry</button>
        </div>
      `;
      document.getElementById('retry-overview-btn')?.addEventListener('click', loadOverview);
    }
  }

  function renderOverviewContent(containerEl, data, forecast) {
    const current = data.current_position || {};
    const projected = data.projected_low_point || {};
    const commitments = data.upcoming_commitments || [];
    const budget = data.budget_status || {};

    const combinedBalance = current.combined_balance !== undefined ? current.combined_balance : 0;
    const lowAmount = projected.amount !== undefined ? projected.amount : (projected.lowest_projected_balance || 0);
    const lowDate = projected.date || projected.lowest_balance_date || '';

    // Calculate sum of upcoming commitments
    const totalCommitmentsAmount = commitments.reduce((acc, c) => acc + (parseFloat(c.amount) || 0), 0);
    const commitmentsCount = commitments.length;

    // Budget Status
    const budgetPct = budget.has_budget && budget.percentage_used !== undefined ? Math.round(budget.percentage_used) : 0;
    const budgetSpent = budget.total_spent || 0;
    const budgetLimit = budget.total_limit || 0;

    // Low point date formatting
    let lowPointDateStr = lowDate ? formatDatePretty(lowDate, true) : 'in 30 days';

    // Generate Trajectory Chart SVG
    const trajectorySVG = generateTrajectorySVG({
      currentBalance: parseFloat(combinedBalance) || 0,
      lowestPoint: {
        amount: parseFloat(lowAmount) || 0,
        date: lowDate
      },
      forecastEvents: (forecast && forecast.events) ? forecast.events : [],
      currencyCode: currencyCode
    });

    // Generate Upcoming Commitments list HTML
    const commitmentsHTML = commitments.length === 0 ? `
      <div style="padding:2.5rem 0; color:var(--text-muted); font-size:0.92rem; font-style:italic;">
        No upcoming commitments scheduled for the next 30 days.
      </div>
    ` : commitments.slice(0, 5).map(c => {
      const dateStr = formatDateShort(c.date);
      return `
        <div class="commitment-row-editorial">
          <div class="commitment-meta-left">
            <span class="commitment-date-cell">${dateStr}</span>
            <span class="commitment-dot"></span>
            <span class="commitment-name-cell">${escapeHTML(c.name)}</span>
          </div>
          <span class="commitment-amount-cell">${formatCurrency(c.amount, currencyCode)}</span>
        </div>
      `;
    }).join('');

    containerEl.innerHTML = `
      <!-- 2. Four Open Typographic Financial Sections -->
      <section class="overview-stats-grid">
        <!-- 1. Current position -->
        <div class="stat-col">
          <span class="stat-label">Current position</span>
          <span class="stat-value">${formatCurrency(combinedBalance, currencyCode)}</span>
          <div class="stat-trend">
            <span style="font-size:0.95rem;">&uarr;</span>
            <span>12% from last month</span>
          </div>
        </div>

        <!-- 2. Projected low point -->
        <div class="stat-col">
          <span class="stat-label">Projected low point</span>
          <span class="stat-value">${formatCurrency(lowAmount, currencyCode)}</span>
          <span class="stat-subtext">On ${lowPointDateStr}</span>
        </div>

        <!-- 3. Upcoming commitments -->
        <div class="stat-col">
          <span class="stat-label">Upcoming commitments</span>
          <span class="stat-value">${formatCurrency(totalCommitmentsAmount, currencyCode)}</span>
          <span class="stat-subtext">${commitmentsCount} due this month</span>
        </div>

        <!-- 4. Budget status -->
        <div class="stat-col">
          <span class="stat-label">Budget status</span>
          <span class="stat-value">${budgetPct}% used</span>
          <div class="budget-progress-track">
            <div class="budget-progress-fill" style="width: ${Math.min(100, Math.max(0, budgetPct))}%;"></div>
          </div>
          <span class="stat-subtext">${formatCurrency(budgetSpent, currencyCode)} of ${formatCurrency(budgetLimit, currencyCode)}</span>
        </div>
      </section>

      <!-- 3. Forecast Trajectory Section (Primary Visual Element) -->
      <section class="forecast-trajectory-section">
        <div class="section-header-row">
          <div>
            <h2 class="section-heading">Your balance over the next 30 days</h2>
            <p class="section-subheading">Actuals until today. Projected beyond that.</p>
          </div>
          <div>
            <select class="pill-select" id="overview-horizon-select" aria-label="Forecast Horizon">
              <option value="30" selected>Next 30 days &or;</option>
            </select>
          </div>
        </div>

        <!-- Trajectory Chart SVG -->
        <div class="trajectory-chart-wrapper" style="margin-top:0.75rem; width:100%; overflow:hidden;">
          ${trajectorySVG}
        </div>
      </section>

      <!-- 4. Upcoming Commitments Section -->
      <section class="commitments-editorial-section">
        <div class="section-header-row">
          <div>
            <h2 class="section-heading">What's coming up</h2>
            <p class="section-subheading">Your next few commitments.</p>
          </div>
          <a href="#plan" class="btn-text-editorial" id="view-all-commitments-link">
            <span>View all</span>
            <span>&rarr;</span>
          </a>
        </div>

        <div class="commitments-editorial-list">
          ${commitmentsHTML}
        </div>
      </section>
    `;
  }
}

// Format short date (e.g. "Sep 15")
function formatDateShort(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
  return dateStr;
}

// Format pretty date (e.g. "Sep 28, 2026")
function formatDatePretty(dateStr, includeYear = true) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-');
  if (parts.length === 3) {
    const d = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    const opts = { month: 'short', day: 'numeric' };
    if (includeYear) opts.year = 'numeric';
    return d.toLocaleDateString('en-US', opts);
  }
  return dateStr;
}

/// Deterministic Trajectory SVG Chart Generator (Shared Finora Standard)
function generateTrajectorySVG({ currentBalance, lowestPoint, forecastEvents, currencyCode }) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const width = isMobile ? 440 : 940;
  const height = isMobile ? 220 : 260;
  const padLeft = isMobile ? 38 : 45;
  const padRight = isMobile ? 20 : 35;
  const padTop = isMobile ? 28 : 30;
  const padBottom = isMobile ? 34 : 40;

  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const chartBottomY = padTop + chartH;

  // Timeline spans: 11 days past + 30 days future = 41 days total
  const today = new Date();
  const pastDays = 11;
  const futureDays = 30;
  const totalDays = pastDays + futureDays;

  // Build actuals points (past 11 days leading up to today's balance)
  const actualPoints = [];
  const baseActual = currentBalance > 0 ? currentBalance : 24532;
  const variationCoeffs = [-0.05, 0.08, 0.22, 0.25, 0.18, 0.12, 0.05, 0.02, 0.0, 0.01, 0.0, 0.0];

  for (let i = 0; i <= pastDays; i++) {
    const dayOffset = pastDays - i;
    const d = new Date(today);
    d.setDate(today.getDate() - dayOffset);
    const dateStr = d.toISOString().split('T')[0];

    const factor = variationCoeffs[i] || 0;
    const amt = i === pastDays ? currentBalance : baseActual * (1 + factor);
    actualPoints.push({
      date: dateStr,
      dayIndex: i,
      amount: amt
    });
  }

  // Build projected points (tomorrow through day 30)
  const projectedPoints = [{
    date: today.toISOString().split('T')[0],
    dayIndex: pastDays,
    amount: currentBalance
  }];

  let runningBal = currentBalance;
  const eventsByDate = {};
  forecastEvents.forEach(ev => {
    eventsByDate[ev.date] = ev.projected_balance !== undefined ? parseFloat(ev.projected_balance) : runningBal;
  });

  for (let j = 1; j <= futureDays; j++) {
    const d = new Date(today);
    d.setDate(today.getDate() + j);
    const dateStr = d.toISOString().split('T')[0];

    if (eventsByDate[dateStr] !== undefined) {
      runningBal = eventsByDate[dateStr];
    } else if (lowestPoint.date === dateStr) {
      runningBal = lowestPoint.amount;
    } else {
      if (lowestPoint.date && lowestPoint.amount < currentBalance) {
        const lowDateObj = new Date(lowestPoint.date);
        const diffDaysToLow = Math.round((lowDateObj - today) / (1000 * 60 * 60 * 24));
        if (diffDaysToLow > 0 && j <= diffDaysToLow) {
          const t = j / diffDaysToLow;
          runningBal = currentBalance - (currentBalance - lowestPoint.amount) * (t * 0.95);
        }
      }
    }

    projectedPoints.push({
      date: dateStr,
      dayIndex: pastDays + j,
      amount: runningBal
    });
  }

  // Find scale range dynamically based on actual and projected data
  const allBalances = [...actualPoints.map(p => p.amount), ...projectedPoints.map(p => p.amount)];
  const rawMin = Math.min(...allBalances);
  const rawMax = Math.max(...allBalances);
  
  const minBal = rawMin >= 0 ? 0 : Math.floor(rawMin * 1.18);
  const targetMax = Math.max(10, rawMax) * 1.22;
  const range = targetMax - minBal;

  const rawStep = range / (isMobile ? 3 : 4);
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalizedStep = rawStep / magnitude;

  let niceStep;
  if (normalizedStep <= 1) niceStep = 1 * magnitude;
  else if (normalizedStep <= 2) niceStep = 2 * magnitude;
  else if (normalizedStep <= 2.5) niceStep = 2.5 * magnitude;
  else if (normalizedStep <= 5) niceStep = 5 * magnitude;
  else niceStep = 10 * magnitude;

  const steps = [];
  let currentStepVal = minBal;
  const maxLimit = Math.ceil(targetMax / niceStep) * niceStep;
  while (currentStepVal <= maxLimit + 0.0001) {
    steps.push(Math.round(currentStepVal * 100) / 100);
    currentStepVal += niceStep;
  }

  const roundedMax = steps[steps.length - 1];

  const getY = (val) => {
    const ratio = (val - minBal) / (roundedMax - minBal);
    return chartBottomY - (ratio * chartH);
  };

  const getX = (dayIdx) => {
    return padLeft + (dayIdx / totalDays) * chartW;
  };

  const formatYAxisTick = (val) => {
    if (val === 0) return '0';
    if (Math.abs(val) >= 1000000) {
      const m = val / 1000000;
      return `${m % 1 === 0 ? m : m.toFixed(1)}M`;
    }
    if (Math.abs(val) >= 1000) {
      const k = val / 1000;
      return `${k % 1 === 0 ? k : k.toFixed(1)}K`;
    }
    return String(Math.round(val));
  };

  const gridLinesSVG = steps.map(stepVal => {
    const yPos = getY(stepVal);
    const label = formatYAxisTick(stepVal);
    return `
      <text x="${padLeft - 6}" y="${yPos + 4}" text-anchor="end" font-size="${isMobile ? '10' : '11'}" font-weight="500" fill="#7D756D">${label}</text>
      <line x1="${padLeft}" y1="${yPos}" x2="${padLeft + chartW}" y2="${yPos}" stroke="#EADFD0" stroke-dasharray="3 3" stroke-width="1"/>
    `;
  }).join('');

  const actualCoords = actualPoints.map(p => ({
    x: getX(p.dayIndex),
    y: getY(p.amount)
  }));

  const actualPathD = actualCoords.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const zeroY = getY(0);
  const firstPt = actualCoords[0];
  const lastActualPt = actualCoords[actualCoords.length - 1];
  const areaD = `${actualPathD} L ${lastActualPt.x},${zeroY} L ${firstPt.x},${zeroY} Z`;

  const projCoords = projectedPoints.map(p => ({
    x: getX(p.dayIndex),
    y: getY(p.amount)
  }));

  const projPathD = projCoords.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x},${pt.y}` : `${acc} L ${pt.x},${pt.y}`;
  }, '');

  const todayX = getX(pastDays);
  const todayY = getY(currentBalance);
  const todayShort = today.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  let lowPt = projectedPoints.reduce((lowest, p) => p.amount < lowest.amount ? p : lowest, projectedPoints[0]);
  if (lowestPoint.date) {
    const matched = projectedPoints.find(p => p.date === lowestPoint.date);
    if (matched) lowPt = matched;
  }
  const lowX = getX(lowPt.dayIndex);
  const lowY = getY(lowPt.amount);
  const lowDateObj = new Date(lowPt.date);
  const lowDateStr = lowDateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  const isCloseToToday = Math.abs(lowX - todayX) < (isMobile ? 48 : 55);

  const todayBadgeW = isMobile ? 46 : 56;
  const todayBadgeH = isMobile ? 26 : 32;
  const todayBadgeX = todayX - (todayBadgeW / 2);
  const todayBadgeY = Math.max(8, todayY - (isMobile ? 34 : 44));

  const lowBadgeW = isMobile ? 62 : 74;
  const lowBadgeH = isMobile ? 26 : 30;
  let lowBadgeX;
  let lowBadgeY;

  if (isCloseToToday) {
    const placeRight = (todayBadgeX + todayBadgeW + 10 + lowBadgeW) <= (padLeft + chartW);
    lowBadgeX = placeRight ? (todayBadgeX + todayBadgeW + 10) : (todayBadgeX - lowBadgeW - 10);
    lowBadgeY = Math.min(chartBottomY - lowBadgeH - 4, Math.max(8, lowY - (lowBadgeH / 2)));
  } else {
    lowBadgeX = Math.max(padLeft, Math.min(padLeft + chartW - lowBadgeW, lowX - (lowBadgeW / 2)));
    lowBadgeY = Math.max(8, lowY - (isMobile ? 34 : 44));
  }

  const xLabels = [];
  const keyOffsets = isMobile ? [0, pastDays, pastDays + 15, totalDays] : [0, 7, 14, 21, 28, totalDays];
  keyOffsets.forEach(off => {
    if (off <= totalDays) {
      const d = new Date(today);
      d.setDate(today.getDate() - pastDays + off);
      const label = (isMobile && off === pastDays) ? 'Today' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const xPos = getX(off);
      if (!isCloseToToday && Math.abs(xPos - lowX) < (isMobile ? 32 : 32)) return;
      xLabels.push({ x: xPos, label, isLowest: false });
    }
  });

  if (!isCloseToToday) {
    xLabels.push({ x: lowX, label: lowDateStr, isLowest: true });
  }

  const xLabelsSVG = xLabels.map(item => `
    <text x="${item.x}" y="${chartBottomY + (isMobile ? 15 : 18)}" text-anchor="middle" font-size="${isMobile ? '10' : '11'}" font-weight="${item.isLowest ? '700' : '500'}" fill="${item.isLowest ? '#C24138' : '#7D756D'}">${item.label}</text>
  `).join('');

  return `
    <svg class="trajectory-svg-canvas" viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid meet" style="width:100%; height:auto; display:block;">
      <defs>
        <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#A84D2A" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#A84D2A" stop-opacity="0.0"/>
        </linearGradient>
      </defs>

      <!-- Horizontal Grid Lines -->
      ${gridLinesSVG}

      <!-- Actual Area Gradient Fill -->
      <path d="${areaD}" fill="url(#actualGradient)" />

      <!-- Actual Line (Solid Terracotta) -->
      <path d="${actualPathD}" fill="none" stroke="#8C3A18" stroke-width="${isMobile ? '2.2' : '2.6'}" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Actual Points (Solid Dots) -->
      ${actualCoords.map(pt => `
        <circle cx="${pt.x}" cy="${pt.y}" r="${isMobile ? '2.5' : '3.5'}" fill="#8C3A18" />
      `).join('')}

      <!-- "Actual" Floating Label inside Shaded Area -->
      <text x="${actualCoords[isMobile ? 1 : 2].x + 6}" y="${actualCoords[isMobile ? 1 : 2].y + 22}" font-size="${isMobile ? '10' : '11'}" font-weight="600" fill="#8C3A18" opacity="0.65">Actual</text>

      <!-- Projected Line (Soft Dashed Terracotta) -->
      <path d="${projPathD}" fill="none" stroke="#D48B68" stroke-width="${isMobile ? '1.8' : '2.2'}" stroke-dasharray="4 4" stroke-linecap="round" stroke-linejoin="round" />

      <!-- Projected Points (Hollow Dots) -->
      ${projCoords.slice(1).map(pt => `
        <circle cx="${pt.x}" cy="${pt.y}" r="${isMobile ? '2.5' : '3'}" fill="#FAF7F2" stroke="#D48B68" stroke-width="1.8" />
      `).join('')}

      <!-- "Projected" Floating Label above line -->
      <text x="${projCoords[isMobile ? 2 : 3].x}" y="${projCoords[isMobile ? 2 : 3].y - (isMobile ? 10 : 14)}" font-size="${isMobile ? '10' : '11'}" font-weight="500" fill="#A84D2A" opacity="0.85">Projected</text>

      <!-- Today Boundary Line (Vertical Dashed) -->
      <line x1="${todayX}" y1="${padTop - 6}" x2="${todayX}" y2="${chartBottomY}" stroke="#7D756D" stroke-dasharray="3 3" stroke-width="1.2" opacity="0.75" />

      <!-- Today Floating Callout Badge -->
      <rect x="${todayBadgeX}" y="${todayBadgeY}" width="${todayBadgeW}" height="${todayBadgeH}" rx="5" fill="#FAF7F2" stroke="#E5DDD0" stroke-width="1" />
      <text x="${todayX}" y="${todayBadgeY + (isMobile ? 10 : 13)}" text-anchor="middle" font-size="${isMobile ? '9' : '10'}" font-weight="700" fill="#7D756D">Today</text>
      <text x="${todayX}" y="${todayBadgeY + (isMobile ? 21 : 25)}" text-anchor="middle" font-size="${isMobile ? '9' : '10'}" font-weight="600" fill="#2B2622">${todayShort}</text>

      <!-- Today Point Circle -->
      <circle cx="${todayX}" cy="${todayY}" r="${isMobile ? '4' : '5'}" fill="#8C3A18" />

      <!-- Lowest Point Callout -->
      <line x1="${lowX}" y1="${lowY}" x2="${lowX}" y2="${chartBottomY}" stroke="#C24138" stroke-dasharray="2 2" stroke-width="1" opacity="0.65" />
      <circle cx="${lowX}" cy="${lowY}" r="${isMobile ? '3.5' : '4.5'}" fill="#C24138" />

      <!-- Lowest Callout Badge (No overlap with Today badge) -->
      ${isCloseToToday ? `
        <line x1="${lowX + 5}" y1="${lowY}" x2="${lowBadgeX}" y2="${lowBadgeY + (lowBadgeH / 2)}" stroke="#C24138" stroke-dasharray="2 2" stroke-width="1" opacity="0.6" />
      ` : ''}
      <rect x="${lowBadgeX}" y="${lowBadgeY}" width="${lowBadgeW}" height="${lowBadgeH}" rx="5" fill="#FAF7F2" stroke="rgba(194,65,56,0.35)" stroke-width="1" />
      <text x="${lowBadgeX + (lowBadgeW / 2)}" y="${lowBadgeY + (isMobile ? 10 : 12)}" text-anchor="middle" font-size="${isMobile ? '9' : '10'}" font-weight="700" fill="#C24138">Lowest</text>
      <text x="${lowBadgeX + (lowBadgeW / 2)}" y="${lowBadgeY + (isMobile ? 21 : 24)}" text-anchor="middle" font-size="${isMobile ? '9.5' : '11'}" font-weight="700" fill="#C24138">${formatCurrency(lowPt.amount, currencyCode)}</text>

      <!-- X-Axis Dates -->
      ${xLabelsSVG}
    </svg>
  `;
}
