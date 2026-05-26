/**
 * PulseFlow B2B SaaS Customer Engagement Dashboard - Core Logic
 */

// Define global app state
const AppState = {
  customers: [],
  filteredCustomers: [],
  selectedCustomerId: null,
  charts: {},
  filters: {
    segment: 'all',
    cohort: 'all',
    timeframe: 30 // Days
  }
};

// ==========================================
// 1. MOCK DATA GENERATION ENGINE
// ==========================================

const COMPANY_NAMES = [
  { name: 'SaaSify', domain: 'saasify.io', segment: 'Mid-Market', cohort: 'Q1-2026' },
  { name: 'FinTech Flow', domain: 'finflow.co', segment: 'Enterprise', cohort: 'Q1-2026' },
  { name: 'Acme Corp', domain: 'acme.com', segment: 'Enterprise', cohort: 'Q2-2026' },
  { name: 'Globex Corp', domain: 'globex.net', segment: 'Enterprise', cohort: 'Q3-2025' },
  { name: 'Vertex Solutions', domain: 'vertex.tech', segment: 'Mid-Market', cohort: 'Q4-2025' },
  { name: 'HexaGen AI', domain: 'hexagen.ai', segment: 'Mid-Market', cohort: 'Q2-2026' },
  { name: 'OctaCorp', domain: 'octacorp.org', segment: 'SMB', cohort: 'Q1-2026' },
  { name: 'AeroSpace Design', domain: 'aerospace.com', segment: 'Enterprise', cohort: 'Q4-2025' },
  { name: 'Optima Logistics', domain: 'optimalog.com', segment: 'Mid-Market', cohort: 'Q3-2025' },
  { name: 'Innovate LLC', domain: 'innovate.co', segment: 'SMB', cohort: 'Q2-2026' },
  { name: 'Quantum Dynamics', domain: 'quantum.io', segment: 'Enterprise', cohort: 'Q1-2026' },
  { name: 'CyberSync', domain: 'cybersync.tech', segment: 'SMB', cohort: 'Q3-2025' },
  { name: 'Omni Retail', domain: 'omniretail.com', segment: 'Enterprise', cohort: 'Q2-2026' },
  { name: 'CloudScale', domain: 'cloudscale.net', segment: 'Mid-Market', cohort: 'Q4-2025' },
  { name: 'Nova Health', domain: 'novahealth.org', segment: 'Mid-Market', cohort: 'Q1-2026' },
  { name: 'LogiQuest', domain: 'logiquest.io', segment: 'SMB', cohort: 'Q2-2026' },
  { name: 'Apex Ventures', domain: 'apex.vc', segment: 'Mid-Market', cohort: 'Q3-2025' },
  { name: 'Zeta Analytics', domain: 'zeta.ai', segment: 'SMB', cohort: 'Q4-2025' },
  { name: 'Helix Biotech', domain: 'helixbio.co', segment: 'Enterprise', cohort: 'Q1-2026' },
  { name: 'Prism Media', domain: 'prism.media', segment: 'Mid-Market', cohort: 'Q2-2026' },
  { name: 'Matrix Learning', domain: 'matrixedu.com', segment: 'SMB', cohort: 'Q1-2026' },
  { name: 'Vortex Builders', domain: 'vortexbuild.io', segment: 'Mid-Market', cohort: 'Q3-2025' },
  { name: 'Sentinel Cyber', domain: 'sentinel.net', segment: 'Enterprise', cohort: 'Q4-2025' },
  { name: 'Altus Software', domain: 'altus.io', segment: 'SMB', cohort: 'Q2-2026' },
  { name: 'Beacon Systems', domain: 'beacon.co', segment: 'Mid-Market', cohort: 'Q1-2026' },
  { name: 'Core Energy', domain: 'corepower.com', segment: 'Enterprise', cohort: 'Q2-2026' },
  { name: 'Pinnacle HR', domain: 'pinnaclehr.com', segment: 'SMB', cohort: 'Q4-2025' },
  { name: 'Aura Agency', domain: 'auradesign.co', segment: 'SMB', cohort: 'Q3-2025' },
  { name: 'Pulse Delivery', domain: 'pulsedelivery.io', segment: 'Mid-Market', cohort: 'Q4-2025' },
  { name: 'Flux Digital', domain: 'fluxdigi.net', segment: 'SMB', cohort: 'Q1-2026' }
];

// Helper to generate 90-day time-series log for a customer
function generateTimeSeriesHistory(segment, baseDauMau) {
  const history = [];
  const today = new Date();
  
  // Set baseline active rate based on segment & stickiness factor
  let activeProbability = baseDauMau;
  let baseDuration = 25; // mins
  
  if (segment === 'Enterprise') {
    activeProbability += 0.15;
    baseDuration = 40;
  } else if (segment === 'SMB') {
    activeProbability -= 0.1;
    baseDuration = 12;
  }
  
  // Clamping probability
  activeProbability = Math.max(0.1, Math.min(0.9, activeProbability));
  
  for (let i = 89; i >= 0; i--) {
    const logDate = new Date();
    logDate.setDate(today.getDate() - i);
    
    // Add weekends/seasonality factors to make lines realistic
    const dayOfWeek = logDate.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const modifier = isWeekend ? 0.35 : 1.0; // drops on weekends
    
    const active = Math.random() < (activeProbability * modifier);
    const duration = active ? Math.round(baseDuration * (0.7 + Math.random() * 0.6)) : 0;
    
    history.push({
      dateStr: logDate.toISOString().split('T')[0],
      active: active,
      sessionDuration: duration
    });
  }
  
  return history;
}

// Generate the initial customer database
function initCustomerDatabase() {
  const today = new Date();
  
  AppState.customers = COMPANY_NAMES.map((company, index) => {
    // Generate baseline stickiness (DAU/MAU)
    let stickinessBase = 0.3 + (Math.random() * 0.35); // 30% - 65%
    if (company.segment === 'Enterprise') stickinessBase += 0.1;
    if (company.segment === 'SMB') stickinessBase -= 0.08;
    stickinessBase = Math.round(stickinessBase * 100) / 100;
    
    // Time series
    const history = generateTimeSeriesHistory(company.segment, stickinessBase);
    
    // Feature adoption rates
    let adoptMod = company.segment === 'Enterprise' ? 1.2 : (company.segment === 'SMB' ? 0.7 : 1.0);
    const featureAdoption = {
      FlowBuilder: Math.round(Math.min(100, (45 + Math.random() * 45) * adoptMod)),
      AICopilot: Math.round(Math.min(100, (20 + Math.random() * 60) * adoptMod)),
      IntegrationsHub: Math.round(Math.min(100, (30 + Math.random() * 55) * adoptMod)),
      AnalyticsPortal: Math.round(Math.min(100, (15 + Math.random() * 70) * adoptMod))
    };
    
    // Milestones setup
    const isEnterprise = company.segment === 'Enterprise';
    const isSMB = company.segment === 'SMB';
    
    const milestones = {
      accountSetup: { completed: true, date: '2026-01-15' },
      firstIntegration: { completed: Math.random() > 0.1, date: '2026-01-22' },
      firstFlow: { completed: Math.random() > 0.2, date: '2026-02-02' },
      teamInvited: { completed: isEnterprise ? true : (isSMB ? Math.random() > 0.7 : Math.random() > 0.4), date: '2026-02-15' },
      productionLive: { completed: isEnterprise ? Math.random() > 0.3 : (isSMB ? Math.random() > 0.8 : Math.random() > 0.5), date: '2026-03-01' }
    };
    
    // Calculate activation metrics
    const completedList = Object.values(milestones).filter(m => m.completed);
    const activationRate = Math.round((completedList.length / 5) * 100);
    
    // Time to value (days from setup to firstFlow)
    const ttv = milestones.firstFlow.completed ? Math.round(5 + Math.random() * 12) : null;
    
    // Communication variables
    const emailOpenRate = Math.round(25 + Math.random() * 60);
    const inAppCTR = Math.round(5 + Math.random() * 40);
    
    // Tickets
    const openTickets = Math.floor(Math.random() * 3);
    const resolvedTickets = Math.floor(5 + Math.random() * 15);
    
    const customer = {
      id: `cust-${index + 1}`,
      name: company.name,
      domain: company.domain,
      segment: company.segment,
      cohort: company.cohort,
      history: history,
      featureAdoption: featureAdoption,
      milestones: milestones,
      activationRate: activationRate,
      timeToValue: ttv,
      emailOpenRate: emailOpenRate,
      inAppCTR: inAppCTR,
      openTickets: openTickets,
      resolvedTickets: resolvedTickets,
      loginFrequency: Math.round(isEnterprise ? 18 + Math.random() * 25 : (isSMB ? 3 + Math.random() * 10 : 8 + Math.random() * 14))
    };
    
    // Set initial dynamic health
    customer.healthScore = calculateHealthScore(customer);
    return customer;
  });
}

// Formula for dynamic customer health score
function calculateHealthScore(customer) {
  // 1. Stickiness (DAU/MAU) factor (0.3 weight)
  const last30 = customer.history.slice(-30);
  const activeCount = last30.filter(h => h.active).length;
  const stickiness = activeCount / 30; // 0.0 to 1.0
  const stickinessScore = stickiness * 100;
  
  // 2. Feature Adoption average (0.25 weight)
  const adoptionAvg = (
    customer.featureAdoption.FlowBuilder +
    customer.featureAdoption.AICopilot +
    customer.featureAdoption.IntegrationsHub +
    customer.featureAdoption.AnalyticsPortal
  ) / 4;
  
  // 3. Activation rate (0.2 weight)
  const activationScore = customer.activationRate;
  
  // 4. Ticket penalties (negative weight)
  const ticketPenalty = customer.openTickets * 12; // -12 pts per open ticket
  
  // 5. Login frequency and Communications positive cues
  const loginScore = Math.min(100, customer.loginFrequency * 4);
  const commsScore = (customer.emailOpenRate + customer.inAppCTR * 2) / 3;
  
  // Assemble weighted components
  let score = (stickinessScore * 0.3) + (adoptionAvg * 0.25) + (activationScore * 0.2) + (loginScore * 0.15) + (commsScore * 0.1) - ticketPenalty;
  
  // Clamp between 0 and 100
  return Math.max(0, Math.min(100, Math.round(score)));
}

// ==========================================
// 2. FILTERING & AGGREGATION ENGINE
// ==========================================

function filterDataset() {
  const { segment, cohort, timeframe } = AppState.filters;
  
  AppState.filteredCustomers = AppState.customers.filter(customer => {
    // Segment filter
    const matchesSegment = segment === 'all' || customer.segment === segment;
    // Cohort filter
    const matchesCohort = cohort === 'all' || customer.cohort === cohort;
    
    return matchesSegment && matchesCohort;
  });
}

function calculateAggregatedKPIs() {
  if (AppState.filteredCustomers.length === 0) {
    updateKPIDOM(0, 0, 0, 0);
    return;
  }
  
  const tf = AppState.filters.timeframe;
  let totalDauCount = 0;
  let totalLogsChecked = 0;
  let totalSessionMins = 0;
  let totalSessions = 0;
  let totalActivation = 0;
  let totalHealth = 0;
  
  AppState.filteredCustomers.forEach(cust => {
    // Get history for the current timeframe (last N days)
    const activeHistory = cust.history.slice(-tf);
    
    activeHistory.forEach(day => {
      totalLogsChecked++;
      if (day.active) {
        totalDauCount++;
        totalSessionMins += day.sessionDuration;
        totalSessions++;
      }
    });
    
    totalActivation += cust.activationRate;
    totalHealth += cust.healthScore;
  });
  
  const avgDauMau = totalLogsChecked > 0 ? (totalDauCount / totalLogsChecked) : 0;
  const avgSession = totalSessions > 0 ? (totalSessionMins / totalSessions) : 0;
  const avgActivation = totalActivation / AppState.filteredCustomers.length;
  const avgHealth = totalHealth / AppState.filteredCustomers.length;
  
  updateKPIDOM(avgDauMau, avgSession, avgActivation, avgHealth);
}

function updateKPIDOM(dauMau, session, activation, health) {
  // Update sticky cards with DOM elements
  const dauMauVal = Math.round(dauMau * 100);
  const sessionVal = Math.round(session * 10) / 10;
  const activationVal = Math.round(activation);
  const healthVal = Math.round(health);
  
  document.getElementById('kpi-dau-mau').innerText = `${dauMauVal}%`;
  document.getElementById('kpi-session').innerText = `${sessionVal}m`;
  document.getElementById('kpi-activation').innerText = `${activationVal}%`;
  document.getElementById('kpi-health').innerText = `${healthVal}/100`;
  
  // Set nice trend variables (mock comparisons that shifts realistically)
  const offset = (dauMauVal + healthVal) % 5;
  const isUp = (dauMauVal % 2 === 0);
  
  setTrendIndicator('kpi-dau-mau-trend', isUp, (offset + 1.2).toFixed(1));
  setTrendIndicator('kpi-session-trend', isUp, (offset * 1.5 + 0.4).toFixed(1));
  setTrendIndicator('kpi-activation-trend', true, (activationVal > 60 ? 3.4 : 1.1).toFixed(1));
  
  // Count how many at-risk accounts are currently flagged
  const atRiskCount = AppState.filteredCustomers.filter(c => c.healthScore < 65).length;
  const healthTrendElement = document.getElementById('kpi-health-trend');
  if (atRiskCount > 0) {
    healthTrendElement.className = 'kpi-trend down';
    healthTrendElement.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="6 9 12 15 18 9"/></svg>
      <span class="trend-val">${atRiskCount} accounts</span>
    `;
  } else {
    healthTrendElement.className = 'kpi-trend up';
    healthTrendElement.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="18 15 12 9 6 15"/></svg>
      <span class="trend-val">Optimal</span>
    `;
  }
}

function setTrendIndicator(elementId, isUp, value) {
  const el = document.getElementById(elementId);
  if (!el) return;
  if (isUp) {
    el.className = 'kpi-trend up';
    el.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="18 15 12 9 6 15"/></svg>
      <span class="trend-val">+${value}%</span>
    `;
  } else {
    el.className = 'kpi-trend down';
    el.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="6 9 12 15 18 9"/></svg>
      <span class="trend-val">-${value}%</span>
    `;
  }
}

// ==========================================
// 3. CHARTS DRAWING ENGINE (CHART.JS CONFIG)
// ==========================================

function destroyChart(name) {
  if (AppState.charts[name]) {
    AppState.charts[name].destroy();
    delete AppState.charts[name];
  }
}

function updateAllCharts() {
  renderDAUMAUTrendChart();
  renderMilestoneFunnelChart();
  renderFeatureAdoptionChart();
  renderCommsChart();
  renderTicketsChart();
}

// Theme Color Constant Definitions
const CSS_COLORS = {
  primary: '#6366f1',
  primaryGlow: 'rgba(99, 102, 241, 0.15)',
  secondary: '#a855f7',
  secondaryGlow: 'rgba(168, 85, 247, 0.15)',
  success: '#10b981',
  successGlow: 'rgba(16, 185, 129, 0.15)',
  info: '#06b6d4',
  infoGlow: 'rgba(6, 182, 212, 0.15)',
  warning: '#f59e0b',
  danger: '#ef4444',
  gridLines: 'rgba(255, 255, 255, 0.05)',
  textMuted: '#94a3b8',
  textMain: '#f8fafc'
};

// Line Chart: Stickiness DAU/MAU over time
function renderDAUMAUTrendChart() {
  destroyChart('dauMau');
  const canvas = document.getElementById('dauMauChart');
  if (!canvas) return;
  
  const tf = AppState.filters.timeframe;
  
  // Calculate average DAU/MAU ratio for each day in timeframe
  const dailyRatios = [];
  const dateLabels = [];
  
  // Build days list
  const today = new Date();
  const dayDates = [];
  for (let i = tf - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    dayDates.push(d.toISOString().split('T')[0]);
    
    // Format date string for label e.g., "May 12"
    dateLabels.push(d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }));
  }
  
  // Calculate ratio for each day
  dayDates.forEach(dateStr => {
    let activeInDay = 0;
    let totalInDay = 0;
    
    AppState.filteredCustomers.forEach(cust => {
      const historicalDay = cust.history.find(h => h.dateStr === dateStr);
      if (historicalDay) {
        totalInDay++;
        if (historicalDay.active) activeInDay++;
      }
    });
    
    const ratio = totalInDay > 0 ? (activeInDay / totalInDay) : 0;
    dailyRatios.push(Math.round(ratio * 100));
  });

  const ctx = canvas.getContext('2d');
  
  // Gradient fill builder
  const primaryGradient = ctx.createLinearGradient(0, 0, 0, 240);
  primaryGradient.addColorStop(0, 'rgba(99, 102, 241, 0.35)');
  primaryGradient.addColorStop(1, 'rgba(99, 102, 241, 0)');
  
  AppState.charts.dauMau = new Chart(ctx, {
    type: 'line',
    data: {
      labels: dateLabels,
      datasets: [{
        label: 'Stickiness Ratio (DAU/MAU %)',
        data: dailyRatios,
        borderColor: CSS_COLORS.primary,
        borderWidth: 2.5,
        backgroundColor: primaryGradient,
        fill: true,
        tension: 0.38,
        pointBackgroundColor: CSS_COLORS.primary,
        pointBorderColor: '#090d16',
        pointBorderWidth: 1.5,
        pointRadius: dailyRatios.length > 30 ? 0 : 3.5,
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleColor: '#fff',
          bodyColor: CSS_COLORS.textMuted,
          borderColor: CSS_COLORS.primary,
          borderWidth: 1,
          padding: 10,
          cornerRadius: 8,
          displayColors: false,
          callbacks: {
            label: (context) => `Stickiness: ${context.parsed.y}%`
          }
        }
      },
      scales: {
        x: {
          grid: { color: CSS_COLORS.gridLines },
          ticks: { color: CSS_COLORS.textMuted, font: { family: 'Inter', size: 10 } }
        },
        y: {
          min: 0,
          max: 100,
          grid: { color: CSS_COLORS.gridLines },
          ticks: {
            color: CSS_COLORS.textMuted,
            font: { family: 'Inter', size: 10 },
            callback: (val) => `${val}%`
          }
        }
      }
    }
  });
}

// Funnel Chart: Milestones Completion Rates
function renderMilestoneFunnelChart() {
  destroyChart('milestones');
  const canvas = document.getElementById('milestoneFunnelChart');
  if (!canvas) return;
  
  // Calculate completion counts
  const milestoneKeys = ['accountSetup', 'firstIntegration', 'firstFlow', 'teamInvited', 'productionLive'];
  const labels = ['Account Setup', 'First Integration', 'First Flow (TTV)', 'Team Invited', 'Production Live'];
  const completionRates = [];
  
  const totalCount = AppState.filteredCustomers.length;
  
  milestoneKeys.forEach(key => {
    if (totalCount === 0) {
      completionRates.push(0);
      return;
    }
    const completed = AppState.filteredCustomers.filter(c => c.milestones[key].completed).length;
    completionRates.push(Math.round((completed / totalCount) * 100));
  });

  const ctx = canvas.getContext('2d');
  
  AppState.charts.milestones = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        data: completionRates,
        backgroundColor: [
          'rgba(16, 185, 129, 0.75)', // Emerald
          'rgba(6, 182, 212, 0.75)',  // Cyan
          'rgba(99, 102, 241, 0.75)', // Indigo
          'rgba(168, 85, 247, 0.75)', // Purple
          'rgba(245, 158, 11, 0.75)'  // Amber
        ],
        borderColor: [
          CSS_COLORS.success,
          CSS_COLORS.info,
          CSS_COLORS.primary,
          CSS_COLORS.secondary,
          CSS_COLORS.warning
        ],
        borderWidth: 1,
        borderRadius: 6
      }]
    },
    options: {
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          borderColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1,
          callbacks: {
            label: (context) => `Completed: ${context.parsed.x}%`
          }
        }
      },
      scales: {
        x: {
          min: 0,
          max: 100,
          grid: { color: CSS_COLORS.gridLines },
          ticks: {
            color: CSS_COLORS.textMuted,
            font: { size: 10 },
            callback: (val) => `${val}%`
          }
        },
        y: {
          grid: { display: false },
          ticks: { color: CSS_COLORS.textMain, font: { weight: '600', size: 11 } }
        }
      }
    }
  });
}

// Radar Chart: Feature Adoption Rates
function renderFeatureAdoptionChart() {
  destroyChart('adoption');
  const canvas = document.getElementById('featureAdoptionChart');
  if (!canvas) return;
  
  const features = ['FlowBuilder', 'AICopilot', 'IntegrationsHub', 'AnalyticsPortal'];
  const labels = ['Flow Builder', 'AI Copilot', 'Integrations Hub', 'Analytics Portal'];
  const averages = [];
  
  features.forEach(feat => {
    if (AppState.filteredCustomers.length === 0) {
      averages.push(0);
      return;
    }
    const sum = AppState.filteredCustomers.reduce((acc, curr) => acc + curr.featureAdoption[feat], 0);
    averages.push(Math.round(sum / AppState.filteredCustomers.length));
  });

  const ctx = canvas.getContext('2d');
  
  AppState.charts.adoption = new Chart(ctx, {
    type: 'radar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Feature Adoption %',
        data: averages,
        backgroundColor: 'rgba(168, 85, 247, 0.25)', // Translucent Purple
        borderColor: CSS_COLORS.secondary,
        borderWidth: 2,
        pointBackgroundColor: CSS_COLORS.secondary,
        pointBorderColor: '#090d16',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: CSS_COLORS.secondary
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          borderColor: CSS_COLORS.secondary,
          borderWidth: 1
        }
      },
      scales: {
        r: {
          min: 0,
          max: 100,
          grid: { color: 'rgba(255, 255, 255, 0.08)' },
          angleLines: { color: 'rgba(255, 255, 255, 0.08)' },
          pointLabels: {
            color: CSS_COLORS.textMain,
            font: { family: 'Plus Jakarta Sans', weight: '600', size: 10 }
          },
          ticks: {
            display: false, // Hides numeric ticks to keep clean
            backdropColor: 'transparent'
          }
        }
      }
    }
  });
}

// Grouped Bar Chart: Email Opens vs In-App CTR
function renderCommsChart() {
  destroyChart('comms');
  const canvas = document.getElementById('commsChart');
  if (!canvas) return;
  
  // We can group by Segment (Enterprise, Mid-Market, SMB) to show a comparative view
  const segments = ['Enterprise', 'Mid-Market', 'SMB'];
  const emailAverages = [];
  const inAppAverages = [];
  
  segments.forEach(seg => {
    const clients = AppState.filteredCustomers.filter(c => c.segment === seg);
    if (clients.length === 0) {
      emailAverages.push(0);
      inAppAverages.push(0);
      return;
    }
    
    const emailSum = clients.reduce((acc, c) => acc + c.emailOpenRate, 0);
    const inAppSum = clients.reduce((acc, c) => acc + c.inAppCTR, 0);
    
    emailAverages.push(Math.round(emailSum / clients.length));
    inAppAverages.push(Math.round(inAppSum / clients.length));
  });

  const ctx = canvas.getContext('2d');
  
  AppState.charts.comms = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: segments,
      datasets: [
        {
          label: 'Email Open Rate',
          data: emailAverages,
          backgroundColor: CSS_COLORS.info,
          borderColor: CSS_COLORS.info,
          borderWidth: 1,
          borderRadius: 4
        },
        {
          label: 'In-App CTR',
          data: inAppAverages,
          backgroundColor: CSS_COLORS.warning,
          borderColor: CSS_COLORS.warning,
          borderWidth: 1,
          borderRadius: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            color: CSS_COLORS.textMuted,
            font: { family: 'Inter', size: 9 },
            boxWidth: 10
          }
        },
        tooltip: {
          backgroundColor: '#0f172a',
          borderColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1,
          callbacks: {
            label: (context) => `${context.dataset.label}: ${context.parsed.y}%`
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: CSS_COLORS.textMain, font: { weight: '600', size: 10 } }
        },
        y: {
          min: 0,
          max: 100,
          grid: { color: CSS_COLORS.gridLines },
          ticks: {
            color: CSS_COLORS.textMuted,
            font: { size: 9 },
            callback: (val) => `${val}%`
          }
        }
      }
    }
  });
}

// Stacked Area Chart: Open vs Resolved Tickets over time (representing 5 weeks)
function renderTicketsChart() {
  destroyChart('tickets');
  const canvas = document.getElementById('ticketsChart');
  if (!canvas) return;
  
  // Weekly simulation trends
  const labels = ['Wk -4', 'Wk -3', 'Wk -2', 'Wk -1', 'Current'];
  
  // Aggregate current tickets
  const totalOpen = AppState.filteredCustomers.reduce((acc, c) => acc + c.openTickets, 0);
  const totalResolved = AppState.filteredCustomers.reduce((acc, c) => acc + c.resolvedTickets, 0);
  
  // Simulate historical weeks based on current ratios
  const baseOpen = Math.round(totalOpen * 1.2);
  const baseResolved = Math.round(totalResolved * 0.7);
  
  const openTrend = [
    Math.max(1, Math.round(baseOpen * 0.75)),
    Math.max(1, Math.round(baseOpen * 0.95)),
    Math.max(1, Math.round(baseOpen * 1.15)),
    Math.max(1, Math.round(baseOpen * 0.85)),
    totalOpen
  ];
  
  const resolvedTrend = [
    Math.max(1, Math.round(baseResolved * 0.6)),
    Math.max(1, Math.round(baseResolved * 0.8)),
    Math.max(1, Math.round(baseResolved * 1.0)),
    Math.max(1, Math.round(baseResolved * 1.2)),
    totalResolved
  ];

  const ctx = canvas.getContext('2d');
  
  AppState.charts.tickets = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [
        {
          label: 'Active Tickets',
          data: openTrend,
          borderColor: CSS_COLORS.danger,
          backgroundColor: 'rgba(239, 68, 68, 0.12)',
          fill: true,
          tension: 0.3
        },
        {
          label: 'Resolved Tickets',
          data: resolvedTrend,
          borderColor: CSS_COLORS.success,
          backgroundColor: 'rgba(16, 185, 129, 0.12)',
          fill: true,
          tension: 0.3
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: true,
          position: 'top',
          labels: {
            color: CSS_COLORS.textMuted,
            font: { family: 'Inter', size: 9 },
            boxWidth: 10
          }
        },
        tooltip: {
          backgroundColor: '#0f172a',
          borderColor: 'rgba(255, 255, 255, 0.1)',
          borderWidth: 1
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: CSS_COLORS.textMuted, font: { size: 9 } }
        },
        y: {
          grid: { color: CSS_COLORS.gridLines },
          ticks: { color: CSS_COLORS.textMuted, font: { size: 9 } }
        }
      }
    }
  });
}

// ==========================================
// 4. DATA TABLE RENDERING
// ==========================================

function renderCustomersTable(searchTerm = '') {
  const tbody = document.getElementById('at-risk-tbody');
  if (!tbody) return;
  tbody.innerHTML = '';
  
  // Sort filtered customers by Health score ascending (lowest health at top)
  let list = [...AppState.filteredCustomers];
  
  if (searchTerm) {
    const s = searchTerm.toLowerCase();
    list = list.filter(c => 
      c.name.toLowerCase().includes(s) ||
      c.segment.toLowerCase().includes(s) ||
      c.cohort.toLowerCase().includes(s) ||
      c.healthScore.toString().includes(s)
    );
  }
  
  list.sort((a, b) => a.healthScore - b.healthScore);
  
  if (list.length === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align: center; color: var(--text-dark); padding: 2rem;">No matching customer records found.</td></tr>`;
    return;
  }
  
  list.forEach(cust => {
    // Generate health badge style
    let healthClass = 'good';
    if (cust.healthScore < 50) {
      healthClass = 'critical';
    } else if (cust.healthScore < 75) {
      healthClass = 'warning';
    }
    
    // Segment pill class
    const segClass = cust.segment.toLowerCase().replace(' ', '-');
    
    // DAU/MAU calculation
    const last30 = cust.history.slice(-30);
    const activeCount = last30.filter(h => h.active).length;
    const dmRatio = Math.round((activeCount / 30) * 100);
    
    const tr = document.createElement('tr');
    tr.dataset.id = cust.id;
    tr.innerHTML = `
      <td style="font-weight: 700; color: #fff;">${cust.name}</td>
      <td><span class="status-pill ${segClass}">${cust.segment}</span></td>
      <td><code style="font-family: var(--font-mono); font-size: 0.8rem; opacity: 0.8;">${cust.cohort}</code></td>
      <td style="font-weight: 500;">${dmRatio}%</td>
      <td>
        <span style="display:inline-flex; align-items:center; gap:0.25rem; font-weight: 600; color:${cust.openTickets > 0 ? 'var(--danger)' : 'var(--text-dark)'}">
          ${cust.openTickets}
        </span>
      </td>
      <td><span class="health-badge ${healthClass}">${cust.healthScore}</span></td>
      <td style="text-align: right;">
        <button class="action-btn view-details" data-id="${cust.id}">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.2" d="M9 5l7 7-7 7"/></svg>
          View Profile
        </button>
      </td>
    `;
    
    // Clicking anywhere on row opens the drawer
    tr.addEventListener('click', (e) => {
      if (!e.target.closest('.action-btn')) {
        openCustomerDrawer(cust.id);
      }
    });
    
    tbody.appendChild(tr);
  });
  
  // Attach event listeners for buttons explicitly
  tbody.querySelectorAll('.view-details').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-id');
      openCustomerDrawer(id);
    });
  });
}

function updateSimulatorDropdown() {
  const select = document.getElementById('sim-customer');
  if (!select) return;
  
  const prevSelected = select.value;
  select.innerHTML = '';
  
  // Sort alphabetically for simulator ease of use
  const sorted = [...AppState.customers].sort((a, b) => a.name.localeCompare(b.name));
  
  sorted.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.innerText = `${c.name} (Health: ${c.healthScore})`;
    if (c.id === prevSelected) opt.selected = true;
    select.appendChild(opt);
  });
}

// ==========================================
// 5. DETAIL DRAWER SLIDE-OUT PANEL
// ==========================================

function openCustomerDrawer(id) {
  AppState.selectedCustomerId = id;
  const cust = AppState.customers.find(c => c.id === id);
  if (!cust) return;
  
  document.getElementById('drawer-company-name').innerText = cust.name;
  document.getElementById('drawer-company-domain').innerText = cust.domain;
  document.getElementById('drawer-segment').innerText = cust.segment;
  document.getElementById('drawer-cohort').innerText = cust.cohort;
  
  const ttvText = cust.timeToValue ? `${cust.timeToValue} days` : 'Not Completed';
  document.getElementById('drawer-ttv').innerText = ttvText;
  document.getElementById('drawer-health').innerText = `${cust.healthScore}/100`;
  
  // Individual Stats
  const last30 = cust.history.slice(-30);
  const activeDays = last30.filter(h => h.active);
  const dmRatio = Math.round((activeDays.length / 30) * 100);
  
  const avgDuration = activeDays.length > 0 ? 
    Math.round(activeDays.reduce((acc, curr) => acc + curr.sessionDuration, 0) / activeDays.length) : 0;
  
  const adoptAvg = Math.round((
    cust.featureAdoption.FlowBuilder +
    cust.featureAdoption.AICopilot +
    cust.featureAdoption.IntegrationsHub +
    cust.featureAdoption.AnalyticsPortal
  ) / 4);
  
  document.getElementById('drawer-dau-mau').innerText = `${dmRatio}%`;
  document.getElementById('drawer-duration').innerText = `${avgDuration}m`;
  document.getElementById('drawer-adoption').innerText = `${adoptAvg}%`;
  
  // Timeline Milestones list builder
  const timeline = document.getElementById('drawer-timeline');
  timeline.innerHTML = '';
  
  const stepKeys = [
    { key: 'accountSetup', title: 'Account Configuration Initialized' },
    { key: 'firstIntegration', title: 'First Cloud Integration Activated' },
    { key: 'firstFlow', title: 'First Automated Flow Built' },
    { key: 'teamInvited', title: 'Team Collaboration Seats Invited' },
    { key: 'productionLive', title: 'Production Live Mode Status Enabled' }
  ];
  
  stepKeys.forEach(step => {
    const data = cust.milestones[step.key];
    const item = document.createElement('div');
    item.className = `timeline-step ${data.completed ? 'completed' : 'pending'}`;
    
    item.innerHTML = `
      <div class="step-info">
        <span class="step-title">${step.title}</span>
        <span class="step-date">${data.completed ? `Completed: ${data.date}` : 'Awaiting Telemetry'}</span>
      </div>
    `;
    timeline.appendChild(item);
  });
  
  // Communication Stats
  document.getElementById('drawer-email-open').innerText = `${cust.emailOpenRate}%`;
  document.getElementById('drawer-inapp-ctr').innerText = `${cust.inAppCTR}%`;
  
  // Tickets
  document.getElementById('drawer-active-tickets').innerText = cust.openTickets;
  document.getElementById('drawer-resolved-tickets').innerText = cust.resolvedTickets;
  
  // Display layout drawer
  document.getElementById('drawer-backdrop').classList.add('active');
  document.getElementById('customer-drawer').classList.add('active');
}

function closeCustomerDrawer() {
  document.getElementById('drawer-backdrop').classList.remove('active');
  document.getElementById('customer-drawer').classList.remove('active');
  AppState.selectedCustomerId = null;
}

// ==========================================
// 6. TOAST NOTIFICATION QUEUE SYSTEM
// ==========================================

function triggerToast(type, title, message) {
  const container = document.getElementById('toast-container');
  if (!container) return;
  
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Select icon based on severity
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><polyline points="20 6 9 17 4 12"/></svg>`;
  } else if (type === 'info') {
    iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`;
  } else if (type === 'warning') {
    iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`;
  } else {
    iconSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
  }
  
  toast.innerHTML = `
    <div class="toast-icon">${iconSvg}</div>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
  `;
  
  container.appendChild(toast);
  
  // Autoclose after 4s
  setTimeout(() => {
    toast.style.animation = 'toastSlideIn 0.3s reverse ease-in forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ==========================================
// 7. TELEMETRY EVENT SIMULATOR
// ==========================================

function handleSimulateLogin() {
  const select = document.getElementById('sim-customer');
  const id = select.value;
  const cust = AppState.customers.find(c => c.id === id);
  if (!cust) return;
  
  // Set last day in history as active, and add a session length
  const lastIndex = cust.history.length - 1;
  cust.history[lastIndex].active = true;
  cust.history[lastIndex].sessionDuration = Math.round(20 + Math.random() * 45);
  cust.loginFrequency += 1;
  
  // Add some other active logs in the recent history to reflect login frequency surge
  for (let i = 1; i <= 3; i++) {
    const idx = lastIndex - Math.floor(Math.random() * 8);
    if (idx >= 0) {
      cust.history[idx].active = true;
      if (cust.history[idx].sessionDuration === 0) {
        cust.history[idx].sessionDuration = Math.round(15 + Math.random() * 25);
      }
    }
  }
  
  const oldHealth = cust.healthScore;
  cust.healthScore = calculateHealthScore(cust);
  const diff = cust.healthScore - oldHealth;
  const healthDirection = diff >= 0 ? `(+${diff})` : `(${diff})`;
  
  // Re-run dashboard pipelines
  filterDataset();
  calculateAggregatedKPIs();
  updateAllCharts();
  renderCustomersTable(document.getElementById('customer-search').value);
  updateSimulatorDropdown();
  
  // If drawer is opened on this customer, refresh it
  if (AppState.selectedCustomerId === id) openCustomerDrawer(id);
  
  triggerToast(
    'success', 
    'Telemetry: Login Event', 
    `${cust.name} logged in. New Session: ${cust.history[lastIndex].sessionDuration}m. Health score: ${cust.healthScore} ${healthDirection}`
  );
}

function handleSimulateBuildFlow() {
  const select = document.getElementById('sim-customer');
  const id = select.value;
  const cust = AppState.customers.find(c => c.id === id);
  if (!cust) return;
  
  // Find next milestone to complete
  const milestonesList = [
    { key: 'accountSetup', title: 'Account Setup' },
    { key: 'firstIntegration', title: 'First Integration' },
    { key: 'firstFlow', title: 'First Flow built (Time-to-Value!)' },
    { key: 'teamInvited', title: 'Team seats invited' },
    { key: 'productionLive', title: 'Go live production' }
  ];
  
  let completedSomething = false;
  let milestoneCompletedTitle = '';
  
  for (let m of milestonesList) {
    if (!cust.milestones[m.key].completed) {
      cust.milestones[m.key].completed = true;
      cust.milestones[m.key].date = new Date().toISOString().split('T')[0];
      
      // If completing firstFlow, set Time to value
      if (m.key === 'firstFlow') {
        cust.timeToValue = Math.round(6 + Math.random() * 8);
      }
      
      completedSomething = true;
      milestoneCompletedTitle = m.title;
      break;
    }
  }
  
  // Update activation rating
  const completedList = Object.values(cust.milestones).filter(mil => mil.completed);
  cust.activationRate = Math.round((completedList.length / 5) * 100);
  
  // Boost feature usage
  cust.featureAdoption.FlowBuilder = Math.min(100, cust.featureAdoption.FlowBuilder + 15);
  cust.featureAdoption.AICopilot = Math.min(100, cust.featureAdoption.AICopilot + 10);
  
  const oldHealth = cust.healthScore;
  cust.healthScore = calculateHealthScore(cust);
  const diff = cust.healthScore - oldHealth;
  
  if (completedSomething) {
    filterDataset();
    calculateAggregatedKPIs();
    updateAllCharts();
    renderCustomersTable(document.getElementById('customer-search').value);
    updateSimulatorDropdown();
    if (AppState.selectedCustomerId === id) openCustomerDrawer(id);
    
    triggerToast(
      'success', 
      'Milestone Completed!', 
      `${cust.name} finished: "${milestoneCompletedTitle}". Journey progress at ${cust.activationRate}%. Health: ${cust.healthScore} (+${diff})`
    );
  } else {
    triggerToast(
      'info', 
      'Journey Completed Already', 
      `${cust.name} has already unlocked all onboarding milestones!`
    );
  }
}

function handleSimulateTicket() {
  const select = document.getElementById('sim-customer');
  const id = select.value;
  const cust = AppState.customers.find(c => c.id === id);
  if (!cust) return;
  
  cust.openTickets += 1;
  
  const oldHealth = cust.healthScore;
  cust.healthScore = calculateHealthScore(cust);
  const diff = cust.healthScore - oldHealth;
  
  filterDataset();
  calculateAggregatedKPIs();
  updateAllCharts();
  renderCustomersTable(document.getElementById('customer-search').value);
  updateSimulatorDropdown();
  if (AppState.selectedCustomerId === id) openCustomerDrawer(id);
  
  triggerToast(
    'error', 
    'Alert: Critical Incident', 
    `${cust.name} created a new support ticket. Health dropped to ${cust.healthScore} (${diff} pts)`
  );
}

function handleSimulateResolveTicket() {
  const select = document.getElementById('sim-customer');
  const id = select.value;
  const cust = AppState.customers.find(c => c.id === id);
  if (!cust) return;
  
  if (cust.openTickets > 0) {
    cust.openTickets -= 1;
    cust.resolvedTickets += 1;
    
    const oldHealth = cust.healthScore;
    cust.healthScore = calculateHealthScore(cust);
    const diff = cust.healthScore - oldHealth;
    
    filterDataset();
    calculateAggregatedKPIs();
    updateAllCharts();
    renderCustomersTable(document.getElementById('customer-search').value);
    updateSimulatorDropdown();
    if (AppState.selectedCustomerId === id) openCustomerDrawer(id);
    
    triggerToast(
      'success', 
      'Support Incident Resolved', 
      `Ticket resolved for ${cust.name}. Health recovered to ${cust.healthScore} (+${diff} pts)`
    );
  } else {
    triggerToast(
      'info', 
      'No Open Tickets', 
      `No pending support incidents found for ${cust.name}.`
    );
  }
}

function handleSimulateCommunications() {
  const select = document.getElementById('sim-customer');
  const id = select.value;
  const cust = AppState.customers.find(c => c.id === id);
  if (!cust) return;
  
  cust.inAppCTR = Math.min(100, cust.inAppCTR + 12);
  cust.emailOpenRate = Math.min(100, cust.emailOpenRate + 8);
  
  const oldHealth = cust.healthScore;
  cust.healthScore = calculateHealthScore(cust);
  const diff = cust.healthScore - oldHealth;
  
  filterDataset();
  calculateAggregatedKPIs();
  updateAllCharts();
  renderCustomersTable(document.getElementById('customer-search').value);
  updateSimulatorDropdown();
  if (AppState.selectedCustomerId === id) openCustomerDrawer(id);
  
  triggerToast(
    'info', 
    'In-App Engagement Logged', 
    `${cust.name} opened announcements and clicked. CTR increased to ${cust.inAppCTR}%. Health: ${cust.healthScore} (+${diff})`
  );
}

// ==========================================
// 8. EVENT BINDING & INTERACTIVITY INITIALIZATION
// ==========================================

function initEventListeners() {
  // 1. Global Interactive Filters
  document.getElementById('segment-filter').addEventListener('change', (e) => {
    AppState.filters.segment = e.target.value;
    filterDataset();
    calculateAggregatedKPIs();
    updateAllCharts();
    renderCustomersTable();
  });
  
  document.getElementById('cohort-filter').addEventListener('change', (e) => {
    AppState.filters.cohort = e.target.value;
    filterDataset();
    calculateAggregatedKPIs();
    updateAllCharts();
    renderCustomersTable();
  });
  
  document.getElementById('timeframe-filter').addEventListener('change', (e) => {
    AppState.filters.timeframe = parseInt(e.target.value, 10);
    calculateAggregatedKPIs();
    updateAllCharts();
    renderCustomersTable();
  });
  
  // 2. Client search bar
  document.getElementById('customer-search').addEventListener('input', (e) => {
    renderCustomersTable(e.target.value);
  });
  
  // 3. Detail Drawer Closers
  document.getElementById('drawer-close').addEventListener('click', closeCustomerDrawer);
  document.getElementById('drawer-backdrop').addEventListener('click', closeCustomerDrawer);
  
  // Esc key closes drawer
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeCustomerDrawer();
  });
  
  // 4. Telemetry Simulator Buttons
  document.getElementById('sim-login-btn').addEventListener('click', handleSimulateLogin);
  document.getElementById('sim-flow-btn').addEventListener('click', handleSimulateBuildFlow);
  document.getElementById('sim-ticket-btn').addEventListener('click', handleSimulateTicket);
  document.getElementById('sim-resolve-btn').addEventListener('click', handleSimulateResolveTicket);
  document.getElementById('sim-email-btn').addEventListener('click', handleSimulateCommunications);
}

// Global dashboard launcher
window.addEventListener('DOMContentLoaded', () => {
  // Initialize datasets
  initCustomerDatabase();
  filterDataset();
  
  // Build and bind GUI
  calculateAggregatedKPIs();
  updateAllCharts();
  renderCustomersTable();
  updateSimulatorDropdown();
  initEventListeners();
  
  // Send welcome announcement toast
  setTimeout(() => {
    triggerToast(
      'info', 
      'CS Operations System Live', 
      'PulseFlow telemetry feeds online. Feel free to filter, view profiles, or simulate client events!'
    );
  }, 1000);
});
