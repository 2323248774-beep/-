(function (global) {
  "use strict";

  var STORAGE = {
    role: "bomcham.role",
    font: "bomcham.font",
    demo: "bomcham.demo",
    longpress: "bomcham.sosLongpress",
    gateway: "bomcham.gateway"
  };

  var ROUTES = ["home", "health", "alerts", "family", "settings"];
  var state = {
    role: readStorage(STORAGE.role),
    font: readStorage(STORAGE.font) || "large",
    demo: readStorage(STORAGE.demo) === "1",
    longpress: readStorage(STORAGE.longpress) === "1",
    gatewayUrl: readStorage(STORAGE.gateway) || "",
    client: null,
    connection: "connecting",
    connected: false,
    profiles: [],
    elderId: null,
    data: null,
    contacts: [],
    alerts: [],
    cards: [],
    cardIndex: 0,
    cardDb: null,
    route: "home",
    loading: false,
    pollTimer: null,
    toastTimer: null,
    installPrompt: null,
    sos: {
      mode: "idle",
      countdown: 5,
      timer: null,
      longPressTimer: null,
      longPressTriggered: false,
      longPressStartedAt: 0
    }
  };

  var els = {};

  function tr(key, vars) {
    return global.I18N ? global.I18N.t(key, vars) : key;
  }

  function $(selector) {
    return document.querySelector(selector);
  }

  function $all(selector) {
    return Array.prototype.slice.call(document.querySelectorAll(selector));
  }

  function readStorage(key) {
    try {
      return global.localStorage.getItem(key);
    } catch (err) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      if (value == null) global.localStorage.removeItem(key);
      else global.localStorage.setItem(key, String(value));
    } catch (err) {
      /* localStorage can be disabled */
    }
  }

  function cacheElements() {
    els.roleScreen = $("#role-screen");
    els.mainApp = $("#main-app");
    els.roleDemo = $("#role-demo");
    els.connectionStrip = $("#connection-strip");
    els.connectionDot = $("#connection-dot");
    els.connectionText = $("#connection-text");
    els.connectionRetry = $("#connection-retry");
    els.offlineBanner = $("#offline-banner");
    els.offlineCall = $("#offline-call");
    els.demoBanner = $("#demo-banner");
    els.elderSelector = $("#elder-selector");
    els.main = $("#main");
    els.elderName = $("#elder-name");
    els.statusText = $("#status-text");
    els.statusBadge = $("#status-badge");
    els.lastUpdate = $("#last-update");
    els.medsValue = $("#meds-value");
    els.medsNote = $("#meds-note");
    els.tempValue = $("#temp-value");
    els.tempNote = $("#temp-note");
    els.presenceValue = $("#presence-value");
    els.presenceNote = $("#presence-note");
    els.activityValue = $("#activity-value");
    els.activityNote = $("#activity-note");
    els.familyHumidityValue = $("#family-humidity-value");
    els.familySleepValue = $("#family-sleep-value");
    els.familyDeviceValue = $("#family-device-value");
    els.beijingTime = $("#beijing-time");
    els.idCardSection = $("#id-card-section");
    els.cardCounter = $("#card-counter");
    els.cardEmpty = $("#card-empty");
    els.cardStage = $("#card-stage");
    els.cardViewButton = $("#card-view-button");
    els.cardImage = $("#card-image");
    els.cardPlaceholder = $("#card-placeholder");
    els.cardForm = $("#card-form");
    els.cardType = $("#card-type");
    els.cardHolder = $("#card-holder");
    els.cardNumber = $("#card-number");
    els.cardExpiry = $("#card-expiry");
    els.cardNotes = $("#card-notes");
    els.cardSave = $("#card-save");
    els.cardReplace = $("#card-replace");
    els.cardDelete = $("#card-delete");
    els.cardPrev = $("#card-prev");
    els.cardNext = $("#card-next");
    els.cardAdd = $("#card-add");
    els.cardPhotoInput = $("#card-photo-input");
    els.cardViewer = $("#card-viewer");
    els.cardViewerImage = $("#card-viewer-image");
    els.cardViewerTitle = $("#card-viewer-title");
    els.cardViewerMeta = $("#card-viewer-meta");
    els.cardViewerNotes = $("#card-viewer-notes");
    els.cardZoom = $("#card-zoom");
    els.cardViewerClose = $("#card-viewer-close");
    els.homeTimeline = $("#home-timeline");
    els.healthGrid = $("#health-grid");
    els.healthList = $("#health-list");
    els.alertsList = $("#alerts-list");
    els.contactsList = $("#contacts-list");
    els.alertCount = $("#alert-count");
    els.sosButton = $("#sos-button");
    els.sosSub = $("#sos-button .sos-sub");
    els.sosHelp = $("#sos-help");
    els.sosOverlay = $("#sos-overlay");
    els.sosDialogTitle = $("#sos-dialog-title");
    els.sosDialogMessage = $("#sos-dialog-message");
    els.sosCountdown = $("#sos-countdown");
    els.sosCancel = $("#sos-cancel");
    els.sosConfirm = $("#sos-confirm");
    els.sosRetry = $("#sos-retry");
    els.sosCallLink = $("#sos-call-link");
    els.sosClose = $("#sos-close");
    els.toast = $("#toast");
    els.fontOptions = $("#font-options");
    els.languageSelect = $("#language-select");
    els.roleOptions = $("#role-options");
    els.longpressToggle = $("#longpress-toggle");
    els.demoToggle = $("#demo-toggle");
    els.gatewayInput = $("#gateway-input");
    els.installHint = $("#install-hint");
    els.installButton = $("#install-button");
  }

  function init() {
    cacheElements();
    var params = new URLSearchParams(global.location.search);
    if (params.get("demo") === "1") {
      state.demo = true;
      if (!state.role) state.role = "elder";
    }
    applyDocumentSettings();
    renderBeijingTime();
    global.setInterval(renderBeijingTime, 30000);
    bindEvents();
    registerServiceWorker();
    loadIdCards();

    if (state.role) {
      startApp();
    } else {
      showRoleScreen();
    }
  }

  function applyDocumentSettings() {
    document.documentElement.setAttribute("data-font", state.font || "large");
    document.body.setAttribute("data-role", state.role || "elder");
    if (global.I18N) global.I18N.apply(document);
  }

  function showRoleScreen() {
    els.roleScreen.classList.remove("hidden");
    els.mainApp.classList.add("hidden");
  }

  function startApp() {
    els.roleScreen.classList.add("hidden");
    els.mainApp.classList.remove("hidden");
    document.body.setAttribute("data-role", state.role || "elder");
    updateSettingsUI();
    renderConnection();
    renderDemoBanner();
    renderOfflineBanner();
    setRoute(routeFromHash(), false);
    startPolling();

    if (state.demo) {
      loadMockData();
    } else {
      connectGateway();
    }
  }

  function routeFromHash() {
    var route = String(global.location.hash || "")
      .replace(/^#\/?/, "")
      .trim();
    return ROUTES.indexOf(route) >= 0 ? route : "home";
  }

  function setRoute(route, updateHash) {
    var next = ROUTES.indexOf(route) >= 0 ? route : "home";
    state.route = next;
    $all(".view").forEach(function (view) {
      view.classList.toggle("hidden", view.getAttribute("data-route") !== next);
    });
    $all(".bottom-nav-item").forEach(function (item) {
      var active = item.getAttribute("data-nav") === next;
      item.classList.toggle("active", active);
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
    if (updateHash !== false) {
      var hash = "#/" + next;
      if (global.location.hash !== hash) {
        global.history.replaceState(null, "", hash);
      }
    }
    if (next === "settings") updateSettingsUI();
    global.scrollTo({ top: 0, behavior: "auto" });
  }

  function connectGateway() {
    if (state.demo) return;
    if (state.client) state.client.close();

    state.connection = "connecting";
    state.connected = false;
    renderConnection();

    state.client = new global.GatewayClient({
      url: state.gatewayUrl || undefined,
      onStatus: function (status, detail) {
        state.connection = status;
        state.connected = status === "connected";
        renderConnection(detail);
        if (state.connected && !state.demo) loadData();
      },
      onEvent: function () {
        /* The gateway may push cron or channel events; polling covers the UI. */
      }
    });

    state.client.connect().catch(function () {
      state.connection = "disconnected";
      state.connected = false;
      renderConnection();
    });
  }

  function loadMockData() {
    if (!global.MOCK_DATA) return;
    state.profiles = global.MOCK_DATA.getProfiles();
    if (!state.elderId || !findProfile(state.elderId)) {
      state.elderId = state.profiles.length ? state.profiles[0].id : "ba_noi";
    }
    var profile = findProfile(state.elderId) || {
      id: "ba_noi",
      name: "老人一",
      contacts: []
    };
    var data = global.MOCK_DATA.getElderData(state.elderId);
    state.data = data;
    state.contacts = global.MOCK_DATA.getContacts(state.elderId);
    state.alerts = (data.alerts || []).slice();
    state.connected = false;
    renderAll();
    renderConnection();
    renderDemoBanner();
    renderOfflineBanner();
    if (profile && !data.name) data.name = profile.name;
  }

  async function loadData() {
    if (state.demo) {
      loadMockData();
      return;
    }
    if (state.loading || !state.client || !state.client.isConnected()) return;
    state.loading = true;
    try {
      await loadRealProfiles();
      if (!state.elderId) {
        state.elderId = state.profiles.length ? state.profiles[0].id : "ba_noi";
      }
      await loadElderData(state.elderId);
    } catch (err) {
      showToast(tr("toast.commandFailed"));
    } finally {
      state.loading = false;
    }
  }

  async function loadRealProfiles() {
    var result = await memorySearch("eldercare_profiles", 1);
    var value = firstMemoryValue(result);
    var elders = [];
    if (value && Array.isArray(value.elders)) elders = value.elders;
    else if (Array.isArray(value)) elders = value;
    elders = elders.filter(function (elder) {
      return elder && elder.active !== false;
    });
    if (elders.length === 0) {
      elders = [
        {
          id: "ba_noi",
          name: "老人一",
          active: true,
          contacts: [],
          ha_entities: {}
        }
      ];
    }
    state.profiles = elders;
    if (!state.elderId || !findProfile(state.elderId)) {
      state.elderId = elders[0].id;
    }
  }

  async function loadElderData(elderId) {
    var profile = findProfile(elderId) || {
      id: elderId,
      name: "老人一",
      contacts: []
    };
    var today = localDateKey();
    var prefix = "eldercare_" + elderId + "_";

    var baseResults = await Promise.allSettled([
      memorySearch(prefix + "check_", 5),
      memorySearch(prefix + "sleep_" + today, 1),
      memorySearch(prefix + "med_taken_" + today.replace(/-/g, ""), 20),
      memorySearch(prefix + "medication_list", 1),
      memorySearch(prefix + "health_", 10),
      memorySearch(prefix + "sos_active", 1),
      memorySearch(prefix + "alert_", 10),
      memorySearch("eldercare_contacts", 1)
    ]);

    var checkItems = settledItems(baseResults[0]);
    var sleepItems = settledItems(baseResults[1]);
    var medTakenItems = settledItems(baseResults[2]);
    var medListItems = settledItems(baseResults[3]);
    var healthItems = settledItems(baseResults[4]);
    var sosItems = settledItems(baseResults[5]);
    var alertItems = settledItems(baseResults[6]);
    var contactItems = settledItems(baseResults[7]);

    var check = flattenObject(firstMemoryValue(checkItems[0]) || {});
    var sleep = flattenObject(firstMemoryValue(sleepItems[0]) || {});
    var medList = flattenObject(firstMemoryValue(medListItems[0]) || {});
    var sos = flattenObject(firstMemoryValue(sosItems[0]) || {});

    var eventQueries = ["check_", "exercise_", "visitor_", "call_", "med_taken_", "sos_"];
    var eventResults = await Promise.allSettled(
      eventQueries.map(function (query) {
        return memorySearch(prefix + query, 6);
      })
    );

    var events = [];
    eventResults.forEach(function (result, index) {
      if (result.status !== "fulfilled") return;
      normalizeMemoryItems(result.value).forEach(function (item) {
        var value = flattenObject(parseMemoryValue(item) || {});
        var key = String(item.key || value.key || "");
        var query = eventQueries[index];
        var kind = "unknown";
        if (query === "check_") kind = "check";
        else if (query === "exercise_") kind = "exercise";
        else if (query === "visitor_") kind = "visitor";
        else if (query === "call_") kind = "call";
        else if (query === "med_taken_") kind = "med";
        else if (query === "sos_") kind = "sos";
        events.push({
          kind: kind,
          level: value.level || value.status || "",
          name: value.name || value.short_name || value.visitor || value.caller || "",
          timestamp: value.timestamp || value.created_at || value.time || item.timestamp || null,
          key: key
        });
      });
    });

    var medsTotal = Array.isArray(medList.medications) ? medList.medications.length : null;
    var medsTaken = medTakenItems.length;
    if (medsTotal != null && medsTaken > medsTotal) medsTaken = medsTotal;

    var contacts = Array.isArray(profile.contacts) ? profile.contacts : [];
    if (contacts.length === 0) {
      var contactValue = firstMemoryValue(contactItems[0]);
      if (contactValue && Array.isArray(contactValue.contacts)) contacts = contactValue.contacts;
      else if (Array.isArray(contactValue)) contacts = contactValue;
    }

    var health = healthItems
      .map(function (item) {
        return normalizeHealthItem(item);
      })
      .filter(Boolean);

    var motionMinutes =
      check.motion_minutes != null
        ? Number(check.motion_minutes)
        : check.motionMinutes != null
          ? Number(check.motionMinutes)
          : null;

    var data = {
      status: check.level || check.status || "unknown",
      temperature: numberOrNull(check.temperature),
      humidity: numberOrNull(check.humidity),
      presence:
        check.presence === true || check.presence === "on"
          ? true
          : check.presence === false || check.presence === "off"
            ? false
            : null,
      motionMinutes: Number.isFinite(motionMinutes) ? motionMinutes : null,
      sleepHours: numberOrNull(sleep.total_hours || sleep.hours),
      medsTaken: medsTaken,
      medsTotal: medsTotal,
      medications: Array.isArray(medList.medications) ? medList.medications : [],
      lastCheck: check.timestamp || check.created_at || null,
      lastActivity:
        Number.isFinite(motionMinutes) && motionMinutes >= 0
          ? new Date(Date.now() - motionMinutes * 60000).toISOString()
          : null,
      health: health,
      events: dedupeEvents(events),
      contacts: contacts,
      sosActive: sos.resolved === false || sos.active === true
    };

    var alerts = [];
    if (data.sosActive) {
      alerts.push({
        level: "emergency",
        title: tr("alerts.sosTitle"),
        body: tr("alerts.sosBody"),
        timestamp: sos.triggered_at || data.lastCheck
      });
    }
    if (data.status === "warning" || data.status === "emergency" || data.status === "attention") {
      alerts.push({
        level: data.status === "emergency" ? "emergency" : "warning",
        title: tr("alerts.checkTitle"),
        body: tr("alerts.checkBody", { level: statusLabel(data.status) }),
        timestamp: data.lastCheck
      });
    }
    data.events.forEach(function (event) {
      if (event.kind === "sos") {
        alerts.push({
          level: "emergency",
          title: tr("alerts.sosTitle"),
          body: tr("alerts.sosBody"),
          timestamp: event.timestamp
        });
      }
    });
    alertItems.forEach(function (item) {
      var value = flattenObject(parseMemoryValue(item) || {});
      alerts.push({
        level: value.level === "emergency" ? "emergency" : value.level === "warning" ? "warning" : "info",
        title: value.title || tr("alerts.info"),
        body: value.message || value.body || "",
        timestamp: value.timestamp || value.created_at || item.timestamp || null
      });
    });

    if (medsTotal != null && medsTaken < medsTotal) {
      alerts.push({
        level: "warning",
        title: tr("alerts.medTitle"),
        body: tr("alerts.medBody", { count: medsTotal - medsTaken }),
        timestamp: data.lastCheck
      });
    }

    state.data = data;
    state.contacts = contacts;
    state.alerts = dedupeAlerts(alerts).sort(sortByNewest);
    renderAll();
  }

  function settledItems(result) {
    if (!result || result.status !== "fulfilled") return [];
    return normalizeMemoryItems(result.value);
  }

  function normalizeMemoryItems(result) {
    if (!result) return [];
    if (Array.isArray(result)) return result;
    if (Array.isArray(result.items)) return result.items;
    if (Array.isArray(result.results)) return result.results;
    if (result.value != null) return [result];
    return [];
  }

  function firstMemoryValue(result) {
    var items = normalizeMemoryItems(result);
    if (!items.length) return null;
    return parseMemoryValue(items[0]);
  }

  function parseMemoryValue(item) {
    if (item == null) return null;
    var value =
      typeof item === "object" && Object.prototype.hasOwnProperty.call(item, "value")
        ? item.value
        : item;
    if (typeof value === "string") {
      try {
        return JSON.parse(value);
      } catch (err) {
        return value;
      }
    }
    return value;
  }

  function flattenObject(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    if (value.data && typeof value.data === "object" && !Array.isArray(value.data)) {
      return Object.assign({}, value.data, value);
    }
    return value;
  }

  function normalizeHealthItem(item) {
    var value = flattenObject(parseMemoryValue(item) || {});
    if (!value || typeof value !== "object") return null;
    var values = value.values || {};
    var display =
      value.value != null
        ? value.value
        : value.text != null
          ? value.text
          : values.systolic != null
            ? String(values.systolic) + "/" + String(values.diastolic || "")
            : Object.keys(values).length
              ? String(values[Object.keys(values)[0]])
              : "--";
    return {
      type: value.type || "note",
      label: healthLabel(value.type || "note"),
      value: String(display),
      unit: value.unit || "",
      status: value.status || "normal",
      timestamp: value.timestamp || value.created_at || value.time || item.timestamp || null
    };
  }

  function healthLabel(type) {
    var keys = {
      blood_pressure: "health.bp",
      glucose: "health.glucose",
      heart_rate: "health.heartRate",
      temperature: "health.tempValue",
      spo2: "health.spo2",
      weight: "health.weight",
      note: "health.note"
    };
    return tr(keys[type] || "health.other");
  }

  function numberOrNull(value) {
    if (value == null || value === "") return null;
    var number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function dedupeEvents(events) {
    var seen = Object.create(null);
    return events
      .filter(function (event) {
        var key = String(event.key || "") + "|" + String(event.timestamp || "") + "|" + event.kind;
        if (seen[key]) return false;
        seen[key] = true;
        return true;
      })
      .sort(sortByNewest);
  }

  function dedupeAlerts(alerts) {
    var seen = Object.create(null);
    return alerts.filter(function (alert) {
      var key = String(alert.title || "") + "|" + String(alert.body || "") + "|" + String(alert.timestamp || "");
      if (seen[key]) return false;
      seen[key] = true;
      return true;
    });
  }

  function sortByNewest(a, b) {
    return timestampValue(b && b.timestamp) - timestampValue(a && a.timestamp);
  }

  function timestampValue(value) {
    if (!value) return 0;
    var time = new Date(value).getTime();
    return Number.isFinite(time) ? time : 0;
  }

  function localDateKey() {
    var now = new Date();
    var month = String(now.getMonth() + 1).padStart(2, "0");
    var day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
  }

  function findProfile(id) {
    return state.profiles.filter(function (profile) {
      return profile.id === id;
    })[0];
  }

  function currentProfile() {
    return (
      findProfile(state.elderId) || {
        id: state.elderId || "ba_noi",
        name: "老人一",
        contacts: []
      }
    );
  }

  function statusLabel(level) {
    var key = "status." + (level || "unknown");
    var text = tr(key);
    return text === key ? tr("status.unknown") : text;
  }

  function statusInfo(level) {
    var normalized = ["normal", "attention", "warning", "emergency"].indexOf(level) >= 0
      ? level
      : "unknown";
    return {
      level: normalized,
      className: "status-" + normalized,
      text: statusLabel(normalized)
    };
  }

  function alertLevelLabel(level) {
    if (level === "emergency") return tr("alerts.emergency");
    if (level === "warning") return tr("alerts.warning");
    return tr("alerts.info");
  }

  function renderAll() {
    renderHeader();
    renderHome();
    renderHealth();
    renderAlerts();
    renderFamily();
    renderElderSelector();
    updateSettingsUI();
    renderConnection();
    renderDemoBanner();
  }

  function renderHeader() {
    var profile = currentProfile();
    var data = state.data || {};
    var info = statusInfo(data.status);
    if (els.elderName) els.elderName.textContent = profile.name || "老人一";
    if (els.statusText) els.statusText.textContent = info.text;
    if (els.statusBadge) {
      els.statusBadge.className = "status-badge " + info.className;
      els.statusBadge.textContent = info.text;
    }
    if (els.lastUpdate) {
      els.lastUpdate.textContent = data.lastCheck
        ? tr("home.updated", { time: formatTime(data.lastCheck) })
        : tr("common.loading");
    }
    var importantAlerts = state.alerts.filter(function (alert) {
      return alert.level === "warning" || alert.level === "emergency";
    });
    if (els.alertCount) {
      els.alertCount.textContent = String(importantAlerts.length);
      els.alertCount.classList.toggle("hidden", importantAlerts.length === 0);
    }
  }

  function renderHome() {
    var data = state.data || {};
    var info = statusInfo(data.status);
    if (els.statusText) els.statusText.textContent = info.text;
    if (els.statusBadge) {
      els.statusBadge.className = "status-badge " + info.className;
      els.statusBadge.textContent = info.text;
    }

    if (els.medsValue) {
      els.medsValue.textContent =
        data.medsTotal != null ? String(data.medsTaken || 0) + "/" + String(data.medsTotal) : "--";
    }
    if (els.medsNote) {
      if (data.medsTotal != null) {
        var remaining = Math.max(0, Number(data.medsTotal) - Number(data.medsTaken || 0));
        els.medsNote.textContent =
          remaining > 0
            ? tr("home.medsPending", { count: remaining })
            : tr("home.medsTaken", { taken: data.medsTaken || 0, total: data.medsTotal });
      } else {
        els.medsNote.textContent = tr("home.medsUnknown");
      }
    }

    if (els.tempValue) {
      els.tempValue.textContent = data.temperature != null ? data.temperature + "°C" : "--";
    }
    if (els.tempNote) {
      els.tempNote.textContent =
        data.temperature != null ? tr("home.tempNormal") : tr("home.tempUnknown");
    }

    if (els.presenceValue) {
      els.presenceValue.textContent =
        data.presence === true
          ? tr("home.presenceIn")
          : data.presence === false
            ? tr("home.presenceOut")
            : "--";
    }
    if (els.presenceNote) {
      els.presenceNote.textContent =
        data.presence == null ? tr("home.presenceUnknown") : "";
    }

    if (els.activityValue) {
      els.activityValue.textContent =
        data.motionMinutes != null ? tr("home.minutes", { minutes: data.motionMinutes }) : "--";
    }
    if (els.activityNote) {
      els.activityNote.textContent =
        data.motionMinutes != null ? tr("home.activityRecent") : tr("home.activityUnknown");
    }

    if (els.familyHumidityValue) {
      els.familyHumidityValue.textContent = data.humidity != null ? data.humidity + "%" : "--";
    }
    if (els.familySleepValue) {
      els.familySleepValue.textContent = data.sleepHours != null ? data.sleepHours + " h" : "--";
    }
    renderDeviceStatus();
    renderOfflineBanner();
    renderIdCards();
    renderTimeline(els.homeTimeline, data.events || [], 6);
  }

  function renderDeviceStatus() {
    if (!els.familyDeviceValue) return;
    els.familyDeviceValue.textContent = state.demo
      ? tr("family.deviceDemo")
      : state.connected
        ? tr("family.deviceOnline")
        : tr("family.deviceOffline");
  }

  function renderOfflineBanner() {
    if (!els.offlineBanner) return;
    var offline = global.navigator && global.navigator.onLine === false;
    var show = offline && !state.demo;
    els.offlineBanner.classList.toggle("hidden", !show);
    if (!els.offlineCall) return;
    var phone = state.contacts.length && state.contacts[0].phone ? state.contacts[0].phone : "";
    els.offlineCall.classList.toggle("hidden", !show || !phone);
    if (phone) {
      els.offlineCall.href = "tel:" + phone;
      els.offlineCall.textContent = tr("offline.call");
    }
  }

  function renderTimeline(container, events, limit) {
    if (!container) return;
    container.textContent = "";
    var list = events.slice(0, limit || 6);
    if (list.length === 0) {
      container.appendChild(emptyState(tr("home.noEvents")));
      return;
    }
    list.forEach(function (event) {
      var item = document.createElement("div");
      item.className = "timeline-item";
      var time = document.createElement("span");
      time.className = "timeline-time";
      time.textContent = formatTime(event.timestamp);
      var text = document.createElement("span");
      text.className = "timeline-text";
      text.textContent = eventText(event);
      item.appendChild(time);
      item.appendChild(text);
      container.appendChild(item);
    });
  }

  function eventText(event) {
    if (event.kind === "check") {
      return tr("home.eventCheck", { level: statusLabel(event.level) });
    }
    if (event.kind === "exercise") return tr("home.eventExercise");
    if (event.kind === "visitor") return tr("home.eventVisitor");
    if (event.kind === "call") return tr("home.eventCall");
    if (event.kind === "med") {
      return tr("home.eventMed", { name: event.name ? "：" + event.name : "" });
    }
    if (event.kind === "sos") return tr("home.eventSos");
    return tr("home.eventUnknown");
  }

  function renderHealth() {
    if (!els.healthGrid) return;
    var data = state.data || {};
    var info = statusInfo(data.status);
    els.healthGrid.innerHTML = [
      detailCard("i-thermometer", tr("health.temp"), data.temperature != null ? data.temperature + "°C" : "--", tr("health.lastCheck") + " " + formatTime(data.lastCheck)),
      detailCard("i-heart", tr("health.humidity"), data.humidity != null ? data.humidity + "%" : "--", tr("health.presence") + " " + presenceText(data.presence)),
      detailCard("i-person", tr("health.presence"), presenceText(data.presence), tr("health.activity") + " " + (data.motionMinutes != null ? tr("home.minutes", { minutes: data.motionMinutes }) : "--")),
      detailCard("i-moon", tr("health.sleep"), data.sleepHours != null ? Number(data.sleepHours).toFixed(1) + " h" : "--", tr("health.lastCheck") + " " + formatTime(data.lastCheck)),
      detailCard("i-pill", tr("health.meds"), data.medsTotal != null ? String(data.medsTaken || 0) + "/" + String(data.medsTotal) : "--", info.text),
      detailCard("i-clock", tr("health.activity"), data.motionMinutes != null ? tr("home.minutes", { minutes: data.motionMinutes }) : "--", tr("health.lastCheck") + " " + formatTime(data.lastCheck))
    ].join("");

    if (!els.healthList) return;
    els.healthList.textContent = "";
    var health = data.health || [];
    if (health.length === 0) {
      els.healthList.appendChild(emptyState(tr("health.noData")));
      return;
    }
    health.slice(0, 8).forEach(function (item) {
      var row = document.createElement("div");
      row.className = "list-item";
      var icon = document.createElement("span");
      icon.className = "list-icon";
      icon.innerHTML = iconSvg("i-heart");
      var copy = document.createElement("div");
      copy.className = "list-copy";
      var title = document.createElement("strong");
      title.textContent = item.label;
      var value = document.createElement("p");
      value.textContent = item.value + (item.unit ? " " + item.unit : "");
      var meta = document.createElement("div");
      meta.className = "list-meta";
      meta.textContent = formatDateTime(item.timestamp);
      copy.appendChild(title);
      copy.appendChild(value);
      copy.appendChild(meta);
      row.appendChild(icon);
      row.appendChild(copy);
      els.healthList.appendChild(row);
    });
  }

  function detailCard(iconName, label, value, note) {
    return (
      '<article class="detail-card">' +
      '<span class="metric-icon">' +
      iconSvg(iconName) +
      "</span>" +
      '<span class="detail-label">' +
      escapeHtml(label) +
      "</span>" +
      "<strong>" +
      escapeHtml(value) +
      "</strong>" +
      "<small>" +
      escapeHtml(note || "") +
      "</small>" +
      "</article>"
    );
  }

  function presenceText(value) {
    if (value === true) return tr("home.presenceIn");
    if (value === false) return tr("home.presenceOut");
    return tr("common.unknown");
  }

  function renderAlerts() {
    if (!els.alertsList) return;
    els.alertsList.textContent = "";
    var alerts = state.alerts.slice().sort(sortByNewest);
    if (alerts.length === 0) {
      els.alertsList.appendChild(emptyState(tr("alerts.empty")));
      return;
    }
    alerts.forEach(function (alert) {
      var level = alert.level === "emergency" ? "emergency" : alert.level === "warning" ? "warning" : "info";
      var item = document.createElement("article");
      item.className = "list-item alert-" + level;
      var icon = document.createElement("span");
      icon.className = "list-icon";
      icon.innerHTML = iconSvg(level === "info" ? "i-clock" : "i-alert");
      var copy = document.createElement("div");
      copy.className = "list-copy";
      var title = document.createElement("strong");
      title.textContent = alert.title || alertLevelLabel(level);
      var body = document.createElement("p");
      body.textContent = alert.body || "";
      var meta = document.createElement("div");
      meta.className = "list-meta";
      var tag = document.createElement("span");
      tag.className = "tag";
      tag.textContent = alertLevelLabel(level);
      meta.appendChild(tag);
      var time = document.createElement("span");
      time.textContent = formatDateTime(alert.timestamp);
      meta.appendChild(time);
      copy.appendChild(title);
      if (alert.body) copy.appendChild(body);
      copy.appendChild(meta);
      item.appendChild(icon);
      item.appendChild(copy);
      els.alertsList.appendChild(item);
    });
  }

  function renderFamily() {
    if (!els.contactsList) return;
    els.contactsList.textContent = "";
    var contacts = state.contacts || [];
    if (contacts.length === 0) {
      els.contactsList.appendChild(emptyState(tr("family.noContacts")));
      return;
    }
    contacts.forEach(function (contact, index) {
      var item = document.createElement("article");
      item.className = "list-item";
      var icon = document.createElement("span");
      icon.className = "list-icon";
      icon.innerHTML = iconSvg("i-phone");
      var copy = document.createElement("div");
      copy.className = "list-copy";
      var title = document.createElement("strong");
      title.textContent = contact.name || tr("family.contactFallback");
      var relation = document.createElement("p");
      relation.textContent = contact.relation || tr("family.relation");
      var actions = document.createElement("div");
      actions.className = "contact-actions";
      var call = document.createElement("button");
      call.type = "button";
      call.className = "small-button";
      call.innerHTML = iconSvg("i-phone") + "<span>" + escapeHtml(tr("family.call")) + "</span>";
      call.addEventListener("click", function () {
        callContact(index);
      });
      actions.appendChild(call);
      copy.appendChild(title);
      copy.appendChild(relation);
      copy.appendChild(actions);
      item.appendChild(icon);
      item.appendChild(copy);
      els.contactsList.appendChild(item);
    });
  }

  function renderElderSelector() {
    if (!els.elderSelector) return;
    els.elderSelector.textContent = "";
    if (!state.profiles || state.profiles.length <= 1) {
      els.elderSelector.classList.add("hidden");
      return;
    }
    els.elderSelector.classList.remove("hidden");
    state.profiles.forEach(function (profile) {
      var button = document.createElement("button");
      button.type = "button";
      button.className = "elder-tab" + (profile.id === state.elderId ? " active" : "");
      button.textContent = profile.name || profile.id;
      button.addEventListener("click", function () {
        switchElder(profile.id);
      });
      els.elderSelector.appendChild(button);
    });
  }

  function switchElder(id) {
    state.elderId = id;
    if (state.demo) loadMockData();
    else loadData();
  }

  function renderConnection(detail) {
    if (!els.connectionStrip) return;
    var text = tr("common.connecting");
    var stripClass = "connection-strip";
    var dotClass = "connection-dot connecting";
    var showRetry = false;

    if (state.demo) {
      text = tr("common.demo");
      stripClass += " demo";
      dotClass = "connection-dot connecting";
      els.connectionStrip.classList.add("hidden");
    } else {
      els.connectionStrip.classList.remove("hidden");
    }
    if (!state.demo && state.connected) {
      text = tr("common.connected");
      dotClass = "connection-dot connected";
    } else if (!state.demo && state.connection === "disconnected") {
      text = tr("common.disconnected");
      stripClass += " disconnected";
      dotClass = "connection-dot disconnected";
      showRetry = true;
    }

    els.connectionStrip.className = stripClass;
    els.connectionStrip.classList.toggle("hidden", state.demo);
    if (els.connectionDot) els.connectionDot.className = dotClass;
    if (els.connectionText) els.connectionText.textContent = text;
    if (els.connectionRetry) els.connectionRetry.classList.toggle("hidden", !showRetry);
    if (detail && detail.error && state.connection === "disconnected") {
      els.connectionStrip.title = String(detail.error);
    }
    renderDeviceStatus();
  }

  function renderDemoBanner() {
    if (!els.demoBanner) return;
    els.demoBanner.classList.toggle("hidden", !state.demo);
  }

  function updateSettingsUI() {
    if (!els.fontOptions) return;
    $all("[data-font-option]").forEach(function (button) {
      button.classList.toggle("active", button.getAttribute("data-font-option") === state.font);
    });
    $all("[data-role-option]").forEach(function (button) {
      button.classList.toggle("active", button.getAttribute("data-role-option") === state.role);
    });
    if (els.languageSelect) els.languageSelect.value = global.I18N.getLang();
    if (els.demoToggle) els.demoToggle.checked = state.demo;
    if (els.longpressToggle) els.longpressToggle.checked = state.longpress;
    if (els.gatewayInput && document.activeElement !== els.gatewayInput) {
      els.gatewayInput.value = state.gatewayUrl || "";
    }
    renderSosLabels();
    renderInstallHint();
  }

  function renderSosLabels() {
    if (els.sosSub) {
      els.sosSub.textContent = tr(state.longpress ? "home.sosHintLongpress" : "home.sosHint");
    }
    if (els.sosHelp) {
      els.sosHelp.textContent = tr(state.longpress ? "home.sosHelpLongpress" : "home.sosHelp");
    }
  }

  function renderInstallHint() {
    if (!els.installHint) return;
    var isIOS = /iPad|iPhone|iPod/.test(global.navigator.userAgent || "");
    if (state.installPrompt) {
      els.installHint.textContent = tr("settings.installReady");
      els.installButton.classList.remove("hidden");
    } else {
      els.installHint.textContent = isIOS
        ? tr("settings.installIOS")
        : tr("settings.installUnavailable");
      els.installButton.classList.add("hidden");
    }
  }

  function bindEvents() {
    document.addEventListener("click", function (event) {
      var nav = event.target.closest("[data-nav]");
      if (nav) {
        setRoute(nav.getAttribute("data-nav"), true);
      }
    });

    $all("#role-screen [data-role]").forEach(function (button) {
      button.addEventListener("click", function () {
        chooseRole(button.getAttribute("data-role"), false);
      });
    });

    if (els.roleDemo) {
      els.roleDemo.addEventListener("click", function () {
        chooseRole("elder", true);
      });
    }

    var btnAlerts = $("#btn-alerts");
    if (btnAlerts) btnAlerts.addEventListener("click", function () {
      setRoute("alerts", true);
    });
    var btnSettings = $("#btn-settings");
    if (btnSettings) btnSettings.addEventListener("click", function () {
      setRoute("settings", true);
    });

    if (els.connectionRetry) {
      els.connectionRetry.addEventListener("click", function () {
        if (state.demo) {
          state.demo = false;
          writeStorage(STORAGE.demo, "0");
          renderDemoBanner();
          connectGateway();
        } else {
          connectGateway();
        }
      });
    }

    bindSos();
    bindActions();

    if (els.fontOptions) {
      els.fontOptions.addEventListener("click", function (event) {
        var button = event.target.closest("[data-font-option]");
        if (!button) return;
        state.font = button.getAttribute("data-font-option");
        writeStorage(STORAGE.font, state.font);
        document.documentElement.setAttribute("data-font", state.font);
        updateSettingsUI();
      });
    }

    if (els.languageSelect) {
      els.languageSelect.addEventListener("change", function () {
        global.I18N.setLang(els.languageSelect.value, { notify: false });
        renderAll();
      });
    }

    if (els.roleOptions) {
      els.roleOptions.addEventListener("click", function (event) {
        var button = event.target.closest("[data-role-option]");
        if (!button) return;
        state.role = button.getAttribute("data-role-option");
        writeStorage(STORAGE.role, state.role);
        document.body.setAttribute("data-role", state.role);
        renderAll();
        updateSettingsUI();
        showToast(tr("role.changed"));
      });
    }

    if (els.demoToggle) {
      els.demoToggle.addEventListener("change", function () {
        state.demo = els.demoToggle.checked;
        writeStorage(STORAGE.demo, state.demo ? "1" : "0");
        renderDemoBanner();
        renderConnection();
        if (state.demo) {
          if (state.client) state.client.close();
          loadMockData();
          renderOfflineBanner();
          showToast(tr("demo.active"));
        } else {
          renderOfflineBanner();
          showToast(tr("demo.inactive"));
          connectGateway();
        }
        updateSettingsUI();
      });
    }

    if (els.longpressToggle) {
      els.longpressToggle.addEventListener("change", function () {
        state.longpress = els.longpressToggle.checked;
        writeStorage(STORAGE.longpress, state.longpress ? "1" : "0");
        renderSosLabels();
        showToast(tr(state.longpress ? "toast.longpressOn" : "toast.longpressOff"));
      });
    }

    var gatewaySave = $("#gateway-save");
    if (gatewaySave) {
      gatewaySave.addEventListener("click", function () {
        var raw = els.gatewayInput ? els.gatewayInput.value.trim() : "";
        if (raw) {
          try {
            global.GatewayClient.normalizeGatewayUrl(raw);
          } catch (err) {
            showToast(tr("settings.gatewayInvalid"));
            return;
          }
        }
        state.gatewayUrl = raw;
        writeStorage(STORAGE.gateway, raw);
        showToast(tr("settings.gatewaySaved"));
        if (!state.demo) connectGateway();
      });
    }

    if (els.installButton) {
      els.installButton.addEventListener("click", function () {
        if (!state.installPrompt) return;
        state.installPrompt.prompt();
        state.installPrompt.userChoice.finally(function () {
          state.installPrompt = null;
          renderInstallHint();
        });
      });
    }

    var resetButton = $("#reset-button");
    if (resetButton) {
      resetButton.addEventListener("click", function () {
        if (!global.confirm(tr("settings.resetConfirm"))) return;
        [STORAGE.role, STORAGE.font, STORAGE.demo, STORAGE.longpress, STORAGE.gateway].forEach(function (key) {
          writeStorage(key, null);
        });
        if (global.I18N) writeStorage("bomcham.lang", null);
        global.location.reload();
      });
    }

    global.addEventListener("hashchange", function () {
      setRoute(routeFromHash(), false);
    });

    global.addEventListener("online", function () {
      renderOfflineBanner();
      if (!state.demo) connectGateway();
    });

    global.addEventListener("offline", function () {
      renderOfflineBanner();
    });

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && state.connected && !state.demo) loadData();
    });

    global.addEventListener("beforeinstallprompt", function (event) {
      event.preventDefault();
      state.installPrompt = event;
      renderInstallHint();
    });

    global.addEventListener("appinstalled", function () {
      state.installPrompt = null;
      renderInstallHint();
      showToast(tr("settings.installReady"));
    });

    global.addEventListener("bomcham:language", function () {
      renderAll();
    });
  }

  function chooseRole(role, demo) {
    state.role = role === "family" ? "family" : "elder";
    state.demo = Boolean(demo);
    writeStorage(STORAGE.role, state.role);
    writeStorage(STORAGE.demo, state.demo ? "1" : "0");
    document.body.setAttribute("data-role", state.role);
    startApp();
  }

  function bindSos() {
    if (!els.sosButton) return;

    els.sosButton.addEventListener("click", function (event) {
      if (state.longpress && event.detail !== 0) return;
      startSosCountdown();
    });

    els.sosButton.addEventListener("pointerdown", function (event) {
      if (!state.longpress) return;
      if (event.button != null && event.button !== 0) return;
      clearSosTimer();
      state.sos.longPressTriggered = false;
      state.sos.longPressStartedAt = Date.now();
      state.sos.longPressTimer = global.setTimeout(function () {
        state.sos.longPressTriggered = true;
        state.sos.longPressTimer = null;
        beginSosSend();
      }, 2000);
    });

    ["pointerup", "pointercancel", "pointerleave"].forEach(function (eventName) {
      els.sosButton.addEventListener(eventName, function () {
        if (!state.longpress) return;
        var heldFor = Date.now() - state.sos.longPressStartedAt;
        if (state.sos.longPressTimer) {
          global.clearTimeout(state.sos.longPressTimer);
          state.sos.longPressTimer = null;
        }
        if (!state.sos.longPressTriggered && heldFor > 250) {
          showToast(tr("sos.longpressHint"));
        }
      });
    });

    els.sosButton.addEventListener("contextmenu", function (event) {
      event.preventDefault();
    });

    if (els.sosCancel) els.sosCancel.addEventListener("click", hideSos);
    if (els.sosClose) els.sosClose.addEventListener("click", hideSos);
    if (els.sosConfirm) {
      els.sosConfirm.addEventListener("click", function () {
        beginSosSend();
      });
    }
    if (els.sosRetry) {
      els.sosRetry.addEventListener("click", function () {
        beginSosSend();
      });
    }
    if (els.sosCallLink) {
      els.sosCallLink.addEventListener("click", function (event) {
        if (state.demo) {
          event.preventDefault();
          showToast(tr("toast.callDemo"));
        }
      });
    }

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !els.sosOverlay.classList.contains("hidden")) {
        if (state.sos.mode !== "sending") hideSos();
      }
    });
  }

  function bindActions() {
    var callFamily = $("#btn-call-family");
    if (callFamily) callFamily.addEventListener("click", callFirstContact);

    var refresh = $("#btn-refresh-health");
    if (refresh) {
      refresh.addEventListener("click", function () {
        loadData().then(function () {
          showToast(tr("toast.refreshed"));
        });
      });
    }

    var music = $("#btn-music");
    if (music) {
      music.addEventListener("click", function () {
        sendCommand("mở nhạc cho " + currentProfile().name);
      });
    }

    var message = $("#btn-message");
    if (message) {
      message.addEventListener("click", function () {
        var text = global.prompt(tr("family.messagePrompt") || "要对房间里的音箱说什么？");
        if (text && text.trim()) {
          sendCommand("nhắn " + currentProfile().name + ": " + text.trim());
        }
      });
    }

    var camera = $("#btn-camera");
    if (camera) {
      camera.addEventListener("click", function () {
        sendCommand("camera phòng " + currentProfile().name);
      });
    }

    var video = $("#btn-video");
    if (video) {
      video.addEventListener("click", function () {
        sendCommand("gọi video cho " + currentProfile().name);
      });
    }

    var familyRemind = $("#btn-family-remind");
    if (familyRemind) {
      familyRemind.addEventListener("click", function () {
        sendCommand(tr("family.reminderText"));
      });
    }

    bindIdCards();
  }

  function startSosCountdown() {
    if (els.sosOverlay && !els.sosOverlay.classList.contains("hidden")) return;
    clearSosTimer();
    state.sos.mode = "countdown";
    state.sos.countdown = 5;
    updateSosDialog();
    els.sosOverlay.classList.remove("hidden");
    els.sosCancel.focus();
    state.sos.timer = global.setInterval(function () {
      state.sos.countdown -= 1;
      if (state.sos.countdown <= 0) {
        clearSosTimer();
        beginSosSend();
        return;
      }
      updateSosDialog();
    }, 1000);
  }

  async function beginSosSend() {
    clearSosTimer();
    state.sos.mode = "sending";
    updateSosDialog();
    els.sosOverlay.classList.remove("hidden");
    try {
      await triggerSos();
      state.sos.mode = "success";
      state.sos.sentAt = new Date().toISOString();
      updateSosDialog();
      vibrate([80, 60, 120]);
    } catch (err) {
      state.sos.mode = "failed";
      updateSosDialog();
      vibrate([120, 80, 120]);
    }
  }

  async function triggerSos() {
    if (state.demo) {
      await delay(900);
      return { demo: true };
    }
    if (!state.client || !state.client.isConnected()) {
      throw new Error("gateway is not connected");
    }
    try {
      return await state.client.request(
        "sos.trigger",
        { elderId: state.elderId, source: "web" },
        15000
      );
    } catch (err) {
      return await state.client.request(
        "chat.send",
        { text: "SOS " + currentProfile().name },
        15000
      );
    }
  }

  function updateSosDialog() {
    var mode = state.sos.mode;
    var countdown = state.sos.countdown;
    var profile = currentProfile();
    var phone = state.contacts.length && state.contacts[0].phone ? state.contacts[0].phone : "";

    els.sosCountdown.classList.add("hidden");
    els.sosCancel.classList.add("hidden");
    els.sosConfirm.classList.add("hidden");
    els.sosRetry.classList.add("hidden");
    els.sosClose.classList.add("hidden");
    els.sosCallLink.classList.add("hidden");

    if (mode === "countdown") {
      els.sosDialogTitle.textContent = tr("sos.countdownTitle");
      els.sosDialogMessage.textContent = tr("sos.countdownMessage", { seconds: countdown });
      els.sosCountdown.textContent = String(countdown);
      els.sosCountdown.classList.remove("hidden");
      els.sosCancel.classList.remove("hidden");
      els.sosConfirm.classList.remove("hidden");
      return;
    }

    if (mode === "sending") {
      els.sosDialogTitle.textContent = tr("sos.sendingTitle");
      els.sosDialogMessage.textContent = tr("sos.sendingMessage");
      return;
    }

    if (mode === "success") {
      els.sosDialogTitle.textContent = tr("sos.successTitle");
      els.sosDialogMessage.textContent = tr("sos.successMessage", {
        time: formatTime(state.sos.sentAt)
      });
      els.sosClose.classList.remove("hidden");
      if (phone) {
        els.sosCallLink.href = "tel:" + phone;
        els.sosCallLink.textContent = tr("sos.call");
        els.sosCallLink.classList.remove("hidden");
      }
      return;
    }

    if (mode === "failed") {
      els.sosDialogTitle.textContent = tr("sos.failedTitle");
      els.sosDialogMessage.textContent = tr("sos.failedMessage");
      els.sosRetry.classList.remove("hidden");
      els.sosClose.classList.remove("hidden");
      if (phone) {
        els.sosCallLink.href = "tel:" + phone;
        els.sosCallLink.textContent = tr("sos.call") + " — " + (state.contacts[0].name || profile.name);
        els.sosCallLink.classList.remove("hidden");
      } else {
        els.sosDialogMessage.textContent = tr("sos.failedMessage") + " " + tr("sos.noPhone");
      }
    }
  }

  function hideSos() {
    clearSosTimer();
    state.sos.mode = "idle";
    state.sos.countdown = 5;
    els.sosOverlay.classList.add("hidden");
  }

  function clearSosTimer() {
    if (state.sos.timer) {
      global.clearInterval(state.sos.timer);
      state.sos.timer = null;
    }
    if (state.sos.longPressTimer) {
      global.clearTimeout(state.sos.longPressTimer);
      state.sos.longPressTimer = null;
    }
  }

  function callContact(index) {
    var contact = state.contacts[index];
    if (!contact || !contact.phone) {
      showToast(tr("toast.noPhone"));
      return;
    }
    if (state.demo) {
      showToast(tr("toast.callDemo"));
      return;
    }
    global.location.href = "tel:" + contact.phone;
  }

  function callFirstContact() {
    if (!state.contacts.length) {
      showToast(tr("toast.noPhone"));
      return;
    }
    callContact(0);
  }

  async function sendCommand(text) {
    if (state.demo) {
      showToast(tr("toast.commandSent"));
      return;
    }
    if (!state.client || !state.client.isConnected()) {
      showToast(tr("toast.commandFailed"));
      return;
    }
    try {
      await state.client.request("chat.send", { text: text }, 12000);
      showToast(tr("toast.commandSent"));
    } catch (err) {
      try {
        await state.client.request("send", { text: text }, 12000);
        showToast(tr("toast.commandSent"));
      } catch (fallbackErr) {
        showToast(tr("toast.commandFailed"));
      }
    }
  }

  function startPolling() {
    if (state.pollTimer) global.clearInterval(state.pollTimer);
    state.pollTimer = global.setInterval(function () {
      if (document.visibilityState !== "visible") return;
      if (state.demo) {
        loadMockData();
      } else if (state.connected) {
        loadData();
      }
    }, 30000);
  }

  function renderBeijingTime() {
    if (!els.beijingTime) return;
    var formatter = new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      hour12: true,
      hourCycle: "h12",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit"
    });
    try {
      var parts = formatter.formatToParts(new Date());
      var value = {};
      parts.forEach(function (part) {
        value[part.type] = part.value;
      });
      var period = value.dayPeriod || "";
      var hour = value.hour || "--";
      var minute = value.minute || "--";
      els.beijingTime.textContent =
        value.month + "月" + value.day + "日" + (period ? " " + period + " " : " ") + hour + ":" + minute;
    } catch (err) {
      els.beijingTime.textContent = formatter.format(new Date());
    }
  }

  var ID_CARD_DB_NAME = "bomcham-family";
  var ID_CARD_STORE = "idCards";

  function openIdCardDb() {
    if (state.cardDb) return Promise.resolve(state.cardDb);
    if (!("indexedDB" in global)) return Promise.reject(new Error("IndexedDB unavailable"));
    return new Promise(function (resolve, reject) {
      var request = global.indexedDB.open(ID_CARD_DB_NAME, 1);
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains(ID_CARD_STORE)) {
          db.createObjectStore(ID_CARD_STORE, { keyPath: "id" });
        }
      };
      request.onsuccess = function () {
        state.cardDb = request.result;
        resolve(request.result);
      };
      request.onerror = function () {
        reject(request.error || new Error("IndexedDB open failed"));
      };
    });
  }

  function idCardRequest(mode, action) {
    return openIdCardDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var transaction = db.transaction(ID_CARD_STORE, mode);
        var store = transaction.objectStore(ID_CARD_STORE);
        var request = action(store);
        transaction.oncomplete = function () {
          resolve(request && request.result);
        };
        transaction.onerror = function () {
          reject(transaction.error || new Error("IndexedDB transaction failed"));
        };
        transaction.onabort = function () {
          reject(transaction.error || new Error("IndexedDB transaction aborted"));
        };
      });
    });
  }

  function listIdCards() {
    return idCardRequest("readonly", function (store) {
      return store.getAll();
    });
  }

  function putIdCard(card) {
    return idCardRequest("readwrite", function (store) {
      return store.put(card);
    });
  }

  function deleteIdCardById(id) {
    return idCardRequest("readwrite", function (store) {
      return store.delete(id);
    });
  }

  function cardTypeKey(type) {
    var keys = {
      id: "card.typeId",
      transit: "card.typeTransit",
      social: "card.typeSocial",
      other: "card.typeOther"
    };
    return keys[type] || "card.typeOther";
  }

  function createIdCard() {
    return {
      id: "card_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8),
      type: "id",
      name: "",
      number: "",
      expiry: "",
      notes: "",
      photo: "",
      createdAt: new Date().toISOString()
    };
  }

  function currentIdCard() {
    return state.cards[state.cardIndex] || null;
  }

  function sortIdCards() {
    state.cards.sort(function (a, b) {
      return String(a.createdAt || "").localeCompare(String(b.createdAt || ""));
    });
  }

  function loadIdCards() {
    return listIdCards()
      .then(function (cards) {
        state.cards = cards || [];
        sortIdCards();
        state.cardIndex = Math.min(state.cardIndex, Math.max(0, state.cards.length - 1));
        renderIdCards();
      })
      .catch(function () {
        state.cards = [];
        renderIdCards();
        showToast(tr("card.loadFailed"));
      });
  }

  function saveIdCard(card) {
    return putIdCard(card)
      .then(function () {
        var found = state.cards.some(function (item, index) {
          if (item.id !== card.id) return false;
          state.cards[index] = card;
          return true;
        });
        if (!found) state.cards.push(card);
        sortIdCards();
        state.cardIndex = Math.max(0, state.cards.findIndex(function (item) {
          return item.id === card.id;
        }));
        renderIdCards();
        showToast(tr("card.saved"));
      })
      .catch(function () {
        renderIdCards();
        showToast(tr("card.saveFailed"));
      });
  }

  function removeIdCard(id) {
    return deleteIdCardById(id)
      .then(function () {
        state.cards = state.cards.filter(function (item) {
          return item.id !== id;
        });
        state.cardIndex = Math.min(state.cardIndex, Math.max(0, state.cards.length - 1));
        renderIdCards();
        showToast(tr("card.deleted"));
      })
      .catch(function () {
        showToast(tr("card.saveFailed"));
      });
  }

  function cardAltText(card) {
    var type = tr(cardTypeKey(card.type));
    var name = card.name ? " — " + card.name : "";
    return tr("card.photoAlt", { type: type, name: name });
  }

  function readImageFile(file) {
    if (!file || String(file.type || "").indexOf("image/") !== 0) {
      return Promise.reject(new Error("Not an image"));
    }
    return new Promise(function (resolve, reject) {
      var objectUrl = global.URL.createObjectURL(file);
      var image = new Image();
      image.onload = function () {
        try {
          var scale = Math.min(1, 1200 / Math.max(image.naturalWidth || 1, image.naturalHeight || 1));
          var width = Math.max(1, Math.round((image.naturalWidth || 1) * scale));
          var height = Math.max(1, Math.round((image.naturalHeight || 1) * scale));
          var canvas = global.document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;
          var context = canvas.getContext("2d");
          context.drawImage(image, 0, 0, width, height);
          var dataUrl = canvas.toDataURL("image/jpeg", 0.82);
          global.URL.revokeObjectURL(objectUrl);
          if (String(dataUrl).indexOf("data:image/") !== 0) throw new Error("Image encode failed");
          resolve(dataUrl);
        } catch (err) {
          global.URL.revokeObjectURL(objectUrl);
          reject(err);
        }
      };
      image.onerror = function () {
        global.URL.revokeObjectURL(objectUrl);
        reject(new Error("Image read failed"));
      };
      image.src = objectUrl;
    });
  }

  function renderIdCards() {
    if (!els.cardCounter) return;
    var count = state.cards.length;
    var card = currentIdCard();
    els.cardCounter.textContent = count
      ? tr("card.counter", { index: state.cardIndex + 1, total: count })
      : tr("card.empty");
    els.cardEmpty.classList.toggle("hidden", count > 0);
    els.cardStage.classList.toggle("hidden", count === 0);
    els.cardAdd.textContent = count ? tr("card.addAnother") : tr("card.addPhoto");
    els.cardPrev.disabled = count <= 1;
    els.cardNext.disabled = count <= 1;
    els.cardSave.disabled = count === 0;
    els.cardReplace.disabled = count === 0;
    els.cardDelete.disabled = count === 0;
    if (!card) return;

    var photo = Boolean(card.photo);
    els.cardImage.classList.toggle("hidden", !photo);
    els.cardPlaceholder.classList.toggle("hidden", photo);
    els.cardViewButton.classList.toggle("no-photo", !photo);
    if (photo) {
      els.cardImage.src = card.photo;
      els.cardImage.alt = cardAltText(card);
      els.cardViewButton.setAttribute("aria-label", tr("card.viewPhoto", { name: card.name || tr(cardTypeKey(card.type)) }));
    } else {
      els.cardImage.removeAttribute("src");
      els.cardImage.alt = "";
      els.cardViewButton.setAttribute("aria-label", tr("card.placeholder"));
    }

    els.cardType.value = card.type || "id";
    els.cardHolder.value = card.name || "";
    els.cardNumber.value = card.number || "";
    els.cardExpiry.value = card.expiry || "";
    els.cardNotes.value = card.notes || "";
  }

  function saveCardFields() {
    var card = currentIdCard();
    if (!card) return;
    card.type = els.cardType.value || "other";
    card.name = els.cardHolder.value.trim().slice(0, 80);
    card.number = els.cardNumber.value.trim().slice(0, 80);
    card.expiry = els.cardExpiry.value.trim().slice(0, 40);
    card.notes = els.cardNotes.value.trim().slice(0, 400);
    saveIdCard(card);
  }

  function showCardViewer(card) {
    if (!card || !card.photo) {
      showToast(tr("card.noPhoto"));
      return;
    }
    els.cardViewerImage.src = card.photo;
    els.cardViewerImage.alt = cardAltText(card);
    els.cardViewerTitle.textContent =
      tr(cardTypeKey(card.type)) + (card.name ? " — " + card.name : "");
    els.cardViewerMeta.textContent = [
      card.number ? tr("card.number") + "：" + card.number : "",
      card.expiry ? tr("card.expiry") + "：" + card.expiry : ""
    ].filter(Boolean).join("  |  ") || "--";
    els.cardViewerNotes.textContent = card.notes || "--";
    els.cardViewer.classList.remove("hidden", "zoomed");
    els.cardZoom.textContent = tr("card.zoomIn");
    els.cardViewerClose.focus();
  }

  function hideCardViewer() {
    els.cardViewer.classList.add("hidden", "zoomed");
    els.cardZoom.textContent = tr("card.zoomIn");
    els.cardViewButton.focus();
  }

  function handleCardPhoto(file, mode) {
    if (!file) return;
    showToast(tr("card.processing"));
    readImageFile(file)
      .then(function (photo) {
        if (mode === "add" && state.cards.length > 0) {
          var nextCard = createIdCard();
          nextCard.photo = photo;
          return saveIdCard(nextCard).then(function () {
            state.cardIndex = state.cards.findIndex(function (item) {
              return item.id === nextCard.id;
            });
            renderIdCards();
          });
        }
        var card = currentIdCard() || createIdCard();
        card.photo = photo;
        return saveIdCard(card);
      })
      .catch(function () {
        showToast(tr("card.saveFailed"));
      })
      .finally(function () {
        els.cardPhotoInput.value = "";
      });
  }

  function bindIdCards() {
    if (els.cardForm) {
      els.cardForm.addEventListener("submit", function (event) {
        event.preventDefault();
        saveCardFields();
      });
    }
    if (els.cardSave) els.cardSave.addEventListener("click", saveCardFields);
    if (els.cardReplace) {
      els.cardReplace.addEventListener("click", function () {
        els.cardPhotoInput.dataset.mode = "replace";
        els.cardPhotoInput.click();
      });
    }
    if (els.cardDelete) {
      els.cardDelete.addEventListener("click", function () {
        var card = currentIdCard();
        if (!card) return;
        if (!global.confirm(tr("card.deleteConfirm"))) return;
        removeIdCard(card.id);
      });
    }
    if (els.cardPrev) {
      els.cardPrev.addEventListener("click", function () {
        if (state.cards.length < 2) return;
        state.cardIndex = (state.cardIndex - 1 + state.cards.length) % state.cards.length;
        renderIdCards();
      });
    }
    if (els.cardNext) {
      els.cardNext.addEventListener("click", function () {
        if (state.cards.length < 2) return;
        state.cardIndex = (state.cardIndex + 1) % state.cards.length;
        renderIdCards();
      });
    }
    if (els.cardAdd) {
      els.cardAdd.addEventListener("click", function () {
        els.cardPhotoInput.dataset.mode = "add";
        els.cardPhotoInput.click();
      });
    }
    if (els.cardPhotoInput) {
      els.cardPhotoInput.addEventListener("change", function () {
        handleCardPhoto(els.cardPhotoInput.files && els.cardPhotoInput.files[0], els.cardPhotoInput.dataset.mode || "add");
      });
    }
    if (els.cardViewButton) {
      els.cardViewButton.addEventListener("click", function () {
        showCardViewer(currentIdCard());
      });
    }
    if (els.cardZoom) {
      els.cardZoom.addEventListener("click", function () {
        var zoomed = els.cardViewer.classList.toggle("zoomed");
        els.cardZoom.textContent = tr(zoomed ? "card.zoomOut" : "card.zoomIn");
      });
    }
    if (els.cardViewerClose) els.cardViewerClose.addEventListener("click", hideCardViewer);
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !els.cardViewer.classList.contains("hidden")) hideCardViewer();
    });
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in global.navigator)) return;
    if (global.location.protocol !== "http:" && global.location.protocol !== "https:") return;
    global.navigator.serviceWorker.register("sw.js").catch(function () {
      /* Offline support is optional; the page still works online. */
    });
  }

  function showToast(message) {
    if (!els.toast || !message) return;
    els.toast.textContent = message;
    els.toast.classList.add("show");
    if (state.toastTimer) global.clearTimeout(state.toastTimer);
    state.toastTimer = global.setTimeout(function () {
      els.toast.classList.remove("show");
    }, 2800);
  }

  function emptyState(text) {
    var div = document.createElement("div");
    div.className = "empty-state";
    div.textContent = text;
    return div;
  }

  function iconSvg(name) {
    return '<svg class="icon" aria-hidden="true"><use href="#' + escapeHtml(name) + '"></use></svg>';
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatTime(value) {
    if (!value) return "--";
    var date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "--";
    return new Intl.DateTimeFormat(global.I18N.getLang(), {
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  function formatDateTime(value) {
    if (!value) return "--";
    var date = new Date(value);
    if (!Number.isFinite(date.getTime())) return "--";
    return new Intl.DateTimeFormat(global.I18N.getLang(), {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }

  function delay(ms) {
    return new Promise(function (resolve) {
      global.setTimeout(resolve, ms);
    });
  }

  function vibrate(pattern) {
    if (global.navigator && typeof global.navigator.vibrate === "function") {
      global.navigator.vibrate(pattern);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
