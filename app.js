/* Bento New Tab — Consolidated Vanilla Application Script (MV3 CSP Compliant) */

(function () {
  'use strict';

  /* ========================================================================
     1. Constants, Schema Defaults & Single Consolidated State Manager
     ======================================================================== */

  const STORAGE_KEYS = {
    settings: 'bento_newtab_settings_v1',
    weatherCache: 'bento_newtab_weather_cache_v1',
    themeOverride: 'bento_newtab_theme_override',
  };

  const DEFAULT_ACCENT = '#B6CDD1';
  const DEFAULT_SECONDARY_ACCENT = '#8EAAB0';
  const DARK_CHARCOAL = '#19171a';
  const PURE_WHITE = '#ffffff';
  const DEFAULT_LAT = '25.3176';
  const DEFAULT_LON = '82.9739';
  const DEFAULT_CITY = 'Varanasi';
  const WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;
  const GEO_MAX_AGE_MS = 1800000;
  const GEO_TIMEOUT_MS = 10000;
  const CUSTOM_FONT_LINK_ID = 'bentoCustomFontLink';
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const DEFAULT_CONFIG = {
    personal: {
      name: 'Sai',
    },
    weather: {
      apiKey: '',
      autoLocation: true,
      locationName: '',
      latitude: '',
      longitude: '',
      icons: 'OneDark',
      unit: 'C',
    },
    accessibility: {
      themeMode: 'auto',
      accentColor: DEFAULT_ACCENT,
      secondaryAccentColor: DEFAULT_SECONDARY_ACCENT,
      hoverLinkEffect: true,
      timeFormat: '12',
      fontFamilyUrl: '',
      fontFamily: '',
    },
    gridLinks: [
      {
        id: 'grid-youtube',
        title: 'YouTube',
        url: 'https://www.youtube.com/',
        icon: 'ti-brand-youtube',
        type: 'link',
        items: [],
      },
      {
        id: 'grid-gmail',
        title: 'Gmail',
        url: 'https://mail.google.com/',
        icon: 'ti-brand-gmail',
        type: 'link',
        items: [],
      },
      {
        id: 'grid-gemini',
        title: 'Gemini',
        url: 'https://gemini.google.com/',
        icon: 'ti-brand-google-gemini',
        type: 'link',
        items: [],
      },
      {
        id: 'grid-fmhy',
        title: 'FMHY',
        url: 'https://fmhy.net/',
        icon: 'ti-player-play',
        type: 'link',
        items: [],
      },
      {
        id: 'grid-university',
        title: 'University',
        url: '',
        icon: 'ti-school',
        type: 'dropdown',
        items: [
          { title: 'Samarth', url: 'https://bhu.samarth.edu.in/index.php/site/login' },
          { title: 'Namaste BHU', url: 'https://namaste.bhu.edu.in/' },
        ],
      },
    ],
    list1: {
      title: 'Socials',
      icon: 'ti-users',
      links: [
        { title: 'Instagram', url: 'https://www.instagram.com/', icon: 'ti-brand-instagram' },
        { title: 'X', url: 'https://x.com/', icon: 'ti-brand-x' },
      ],
    },
    list2: {
      title: 'Bookmarks',
      icon: 'ti-bookmarks',
      links: [],
    },
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function normalizeHex(raw, fallback) {
    const cleaned = String(raw || '').trim();
    const candidate = cleaned.startsWith('#') ? cleaned : '#' + cleaned;
    return /^#[0-9a-fA-F]{6}$/.test(candidate) ? candidate.toUpperCase() : fallback;
  }

  function normalizeIcon(raw, fallback) {
    const val = String(raw || '').trim();
    if (!val) return fallback || 'ti-link';
    const parts = val.split(/\s+/).filter(Boolean);
    const match = parts.find(function (p) {
      return p.startsWith('ti-');
    }) || parts[parts.length - 1];
    if (!match) return fallback || 'ti-link';
    return match.startsWith('ti-') ? match : 'ti-' + match;
  }

  function sanitizeUrl(raw) {
    const val = String(raw || '').trim();
    if (!val) return '';
    if (/^(https?:|mailto:|chrome:)/i.test(val)) return val;
    if (/^[a-z0-9-]+(\.[a-z0-9-]+)+/i.test(val)) return 'https://' + val;
    return '';
  }

  function isValidFontUrl(raw) {
    const val = String(raw || '').trim();
    if (!val || val.includes('...')) return false;
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (e) {
      return false;
    }
  }

  const Store = {
    readRaw(key) {
      try {
        return localStorage.getItem(key);
      } catch (e) {
        return null;
      }
    },

    writeRaw(key, value) {
      try {
        localStorage.setItem(key, value);
      } catch (e) {
        // Ignore storage quota or restricted context errors
      }
    },

    removeKey(key) {
      try {
        localStorage.removeItem(key);
      } catch (e) {
        // Ignore storage errors
      }
    },

    readJson(key) {
      const raw = this.readRaw(key);
      if (!raw) return null;
      try {
        return JSON.parse(raw);
      } catch (e) {
        return null;
      }
    },

    writeJson(key, data) {
      try {
        this.writeRaw(key, JSON.stringify(data));
      } catch (e) {
        // Ignore serialization errors
      }
    },

    mergeConfig(raw) {
      const merged = clone(DEFAULT_CONFIG);
      if (!raw || typeof raw !== 'object') return merged;

      if (raw.personal && typeof raw.personal === 'object' && typeof raw.personal.name === 'string') {
        merged.personal.name = raw.personal.name.trim() || DEFAULT_CONFIG.personal.name;
      }

      if (raw.weather && typeof raw.weather === 'object') {
        if (typeof raw.weather.apiKey === 'string') merged.weather.apiKey = raw.weather.apiKey.trim();
        if (typeof raw.weather.autoLocation === 'boolean') merged.weather.autoLocation = raw.weather.autoLocation;
        if (typeof raw.weather.locationName === 'string') {
          merged.weather.locationName = raw.weather.locationName.trim();
        }
        if (raw.weather.latitude !== undefined && raw.weather.latitude !== null && String(raw.weather.latitude).trim() !== '') {
          merged.weather.latitude = String(raw.weather.latitude).trim();
        }
        if (raw.weather.longitude !== undefined && raw.weather.longitude !== null && String(raw.weather.longitude).trim() !== '') {
          merged.weather.longitude = String(raw.weather.longitude).trim();
        }
        if (['OneDark', 'Nord', 'Dark', 'White'].includes(raw.weather.icons)) {
          merged.weather.icons = raw.weather.icons;
        }
        if (raw.weather.unit === 'C' || raw.weather.unit === 'F') {
          merged.weather.unit = raw.weather.unit;
        }
      }

      if (raw.accessibility && typeof raw.accessibility === 'object') {
        if (['auto', 'dark', 'light'].includes(raw.accessibility.themeMode)) {
          merged.accessibility.themeMode = raw.accessibility.themeMode;
        }
        merged.accessibility.accentColor = normalizeHex(raw.accessibility.accentColor, DEFAULT_ACCENT);
        merged.accessibility.secondaryAccentColor = normalizeHex(
          raw.accessibility.secondaryAccentColor,
          DEFAULT_SECONDARY_ACCENT
        );
        if (typeof raw.accessibility.hoverLinkEffect === 'boolean') {
          merged.accessibility.hoverLinkEffect = raw.accessibility.hoverLinkEffect;
        }
        if (raw.accessibility.timeFormat === '12' || raw.accessibility.timeFormat === '24') {
          merged.accessibility.timeFormat = raw.accessibility.timeFormat;
        }
        if (typeof raw.accessibility.fontFamilyUrl === 'string') {
          const fontUrl = raw.accessibility.fontFamilyUrl.trim();
          merged.accessibility.fontFamilyUrl = isValidFontUrl(fontUrl) ? fontUrl : '';
        }
        if (typeof raw.accessibility.fontFamily === 'string') {
          merged.accessibility.fontFamily = raw.accessibility.fontFamily.trim();
        }
      }

      if (Array.isArray(raw.gridLinks)) {
        merged.gridLinks = raw.gridLinks.map(function (item, idx) {
          const isDropdown = Boolean(item && item.type === 'dropdown');
          return {
            id: (item && item.id) || 'grid-' + idx + '-' + Date.now(),
            title: (item && typeof item.title === 'string' && item.title.trim()) || 'Link ' + (idx + 1),
            url: isDropdown ? '' : sanitizeUrl(item && item.url),
            icon: normalizeIcon(item && item.icon, isDropdown ? 'ti-school' : 'ti-link'),
            type: isDropdown ? 'dropdown' : 'link',
            items:
              isDropdown && Array.isArray(item.items)
                ? item.items.map(function (sub) {
                    return {
                      title: (sub && typeof sub.title === 'string' && sub.title.trim()) || 'Link',
                      url: sanitizeUrl(sub && sub.url),
                    };
                  })
                : [],
          };
        });
      }

      ['list1', 'list2'].forEach(function (listKey) {
        const src = raw[listKey];
        if (!src || typeof src !== 'object') return;
        const def = DEFAULT_CONFIG[listKey];
        merged[listKey] = {
          title: (typeof src.title === 'string' && src.title.trim()) || def.title,
          icon: normalizeIcon(src.icon, def.icon),
          links: Array.isArray(src.links)
            ? src.links.map(function (l) {
                return {
                  title: (l && typeof l.title === 'string' && l.title.trim()) || 'Link',
                  url: sanitizeUrl(l && l.url),
                  icon: l && l.icon ? normalizeIcon(l.icon, '') : '',
                };
              })
            : clone(def.links),
        };
      });

      return merged;
    },

    loadSettings() {
      return this.mergeConfig(this.readJson(STORAGE_KEYS.settings));
    },

    saveSettings(next) {
      const normalized = this.mergeConfig(next);
      this.writeJson(STORAGE_KEYS.settings, normalized);
      return normalized;
    },

    resetAll() {
      this.removeKey(STORAGE_KEYS.settings);
      this.removeKey(STORAGE_KEYS.weatherCache);
      this.removeKey(STORAGE_KEYS.themeOverride);
      return clone(DEFAULT_CONFIG);
    },

    getThemeOverride() {
      const val = this.readRaw(STORAGE_KEYS.themeOverride);
      return val === 'dark' || val === 'light' ? val : null;
    },

    setThemeOverride(mode) {
      if (mode === 'dark' || mode === 'light') {
        this.writeRaw(STORAGE_KEYS.themeOverride, mode);
      } else {
        this.removeKey(STORAGE_KEYS.themeOverride);
      }
    },

    readWeatherCache(cacheId) {
      const parsed = this.readJson(STORAGE_KEYS.weatherCache);
      if (!parsed || parsed.cacheId !== cacheId) return null;
      if (Date.now() - parsed.timestamp > WEATHER_CACHE_TTL_MS) return null;
      return parsed.data || null;
    },

    writeWeatherCache(cacheId, data) {
      this.writeJson(STORAGE_KEYS.weatherCache, {
        cacheId: cacheId,
        timestamp: Date.now(),
        data: data,
      });
    },

    clearWeatherCache() {
      this.removeKey(STORAGE_KEYS.weatherCache);
    },
  };

  /* ========================================================================
     2. Application Runtime State & Shared UI Helpers
     ======================================================================== */

  let settings = Store.loadSettings();
  let openDropdownWrap = null;
  let quickAddOpen = false;
  let toastTimer = null;

  function showToast(message) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove('is-visible');
    }, 2600);
  }

  function setTextIfChanged(el, nextText) {
    if (el && el.textContent !== nextText) {
      el.textContent = nextText;
    }
  }

  /* ========================================================================
     3. Theme, Accent Contrast & Custom Font Engine
     ======================================================================== */

  const systemMediaQuery =
    typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  function computeAccentContrast(hex) {
    const clean = hex.replace(/^#/, '');
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);

    const toLinear = function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const lum = 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
    const charcoalLum = 0.2126 * toLinear(25) + 0.7152 * toLinear(23) + 0.0722 * toLinear(26);
    const ratioDark = (Math.max(lum, charcoalLum) + 0.05) / (Math.min(lum, charcoalLum) + 0.05);
    const ratioLight = (1 + 0.05) / (lum + 0.05);
    return ratioDark >= ratioLight ? DARK_CHARCOAL : PURE_WHITE;
  }

  function applyAccentColors(rawAccent, rawSecondary) {
    const accent = normalizeHex(rawAccent, DEFAULT_ACCENT);
    const secondary = normalizeHex(rawSecondary, DEFAULT_SECONDARY_ACCENT);
    const contrast = computeAccentContrast(accent);

    document.documentElement.style.setProperty('--accent', accent);
    document.documentElement.style.setProperty('--accent-secondary', secondary);
    document.documentElement.style.setProperty('--accent-contrast', contrast);
  }

  function applyCustomFont(fontUrl, fontFamily) {
    const existing = document.getElementById(CUSTOM_FONT_LINK_ID);
    if (isValidFontUrl(fontUrl)) {
      const cleanUrl = fontUrl.trim();
      if (existing) {
        if (existing.getAttribute('href') !== cleanUrl) existing.setAttribute('href', cleanUrl);
      } else {
        const link = document.createElement('link');
        link.id = CUSTOM_FONT_LINK_ID;
        link.rel = 'stylesheet';
        link.href = cleanUrl;
        document.head.appendChild(link);
      }
    } else if (existing) {
      existing.remove();
    }

    const cleanFamily = String(fontFamily || '').trim();
    if (cleanFamily) {
      document.documentElement.style.setProperty('--font-family', cleanFamily);
    } else {
      document.documentElement.style.removeProperty('--font-family');
    }
  }

  function resolveIsDark(cfg) {
    const override = Store.getThemeOverride();
    if (override) return override === 'dark';

    const mode = cfg.accessibility.themeMode;
    if (mode === 'dark') return true;
    if (mode === 'light') return false;
    return systemMediaQuery ? systemMediaQuery.matches : true;
  }

  function applyTheme(cfg, suppressTransition) {
    const isDark = resolveIsDark(cfg);
    const acc = cfg.accessibility;
    const root = document.documentElement;

    if (suppressTransition) document.body.classList.add('notransition');

    root.classList.toggle('darktheme', isDark);
    root.classList.toggle('lighttheme', !isDark);
    root.style.colorScheme = isDark ? 'dark' : 'light';

    document.body.classList.toggle('darktheme', isDark);
    document.body.classList.toggle('lighttheme', !isDark);
    document.body.classList.toggle('hover-effect-enabled', acc.hoverLinkEffect !== false);

    applyAccentColors(acc.accentColor, acc.secondaryAccentColor);
    applyCustomFont(acc.fontFamilyUrl, acc.fontFamily);

    const themeBtn = document.getElementById('themeButton');
    const themeIcon = document.getElementById('themeIcon');
    if (themeBtn && themeIcon) {
      const source = Store.getThemeOverride() ? 'Manual' : acc.themeMode === 'auto' ? 'System Auto' : 'Fixed';
      themeIcon.className = isDark ? 'ti ti-sun' : 'ti ti-moon';
      themeBtn.title = isDark
        ? 'Switch to light mode (' + source + ': Dark)'
        : 'Switch to dark mode (' + source + ': Light)';
      themeBtn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    }

    if (suppressTransition) {
      void document.body.offsetHeight;
      document.body.classList.remove('notransition');
    }
  }

  /* ========================================================================
     4. Diff-Guarded Clock, Date & Greeting
     ======================================================================== */

  const clockEls = {};
  let clockTimerId = null;

  function getGreetingPrefix(hour) {
    if (hour >= 5 && hour < 12) return 'Good morning';
    if (hour >= 12 && hour < 17) return 'Good afternoon';
    if (hour >= 17 && hour < 21) return 'Good evening';
    return 'Good night';
  }

  function renderClock() {
    const now = new Date();
    const rawHour = now.getHours();
    const is12Hour = settings.accessibility.timeFormat !== '24';
    const hourText = is12Hour ? String(rawHour % 12 || 12) : String(rawHour).padStart(2, '0');
    const minText = String(now.getMinutes()).padStart(2, '0');
    const periodText = is12Hour ? (rawHour >= 12 ? 'PM' : 'AM') : '';
    const monthText = MONTHS[now.getMonth()];
    const dayText = String(now.getDate());
    const greetingText = getGreetingPrefix(rawHour) + ', ' + (settings.personal.name || 'Sai');

    setTextIfChanged(clockEls.hour, hourText);
    setTextIfChanged(clockEls.minutes, minText);
    if (clockEls.ampm) {
      setTextIfChanged(clockEls.ampm, periodText);
      clockEls.ampm.classList.toggle('hidden', !is12Hour);
    }
    setTextIfChanged(clockEls.month, monthText);
    setTextIfChanged(clockEls.day, dayText);
    setTextIfChanged(clockEls.greetings, greetingText);
  }

  /* ========================================================================
     5. Weather, Browser Geolocation & Open-Meteo City Search
     ======================================================================== */

  let lastWeatherRenderKey = '';
  let weatherRequestSeq = 0;

  function mapWmoToCondition(code, isDay) {
    const s = isDay ? 'd' : 'n';
    const n = Number(code);
    if (n === 0) return { desc: 'Clear sky', icon: '01' + s };
    if (n === 1) return { desc: 'Mainly clear', icon: '02' + s };
    if (n === 2) return { desc: 'Partly cloudy', icon: '02' + s };
    if (n === 3) return { desc: 'Overcast', icon: '04' + s };
    if (n === 45 || n === 48) return { desc: 'Foggy', icon: '50' + s };
    if (n >= 51 && n <= 57) return { desc: 'Drizzle', icon: '09' + s };
    if (n >= 61 && n <= 65) return { desc: 'Rain', icon: '10' + s };
    if (n === 66 || n === 67 || (n >= 71 && n <= 77) || n === 85 || n === 86) {
      return { desc: n <= 67 ? 'Freezing rain' : 'Snow', icon: '13' + s };
    }
    if (n >= 80 && n <= 82) return { desc: 'Rain showers', icon: '09' + s };
    if (n >= 95 && n <= 99) return { desc: 'Thunderstorm', icon: '11' + s };
    return { desc: 'Fair', icon: '03' + s };
  }

  function renderWeather(data, weatherCfg) {
    const iconPack = weatherCfg.icons || 'OneDark';
    const unit = weatherCfg.unit === 'F' ? 'F' : 'C';
    const tempText =
      typeof data.tempC === 'number' && !Number.isNaN(data.tempC)
        ? Math.round(unit === 'F' ? (data.tempC * 9) / 5 + 32 : data.tempC) + '°' + unit
        : '--°' + unit;
    const descText = data.description || 'Unavailable';
    const iconId = data.iconId || 'unknown';
    const renderKey = [iconPack, iconId, tempText, descText].join('|');

    if (renderKey === lastWeatherRenderKey) return;
    lastWeatherRenderKey = renderKey;

    const iconWrap = document.getElementById('weatherIcon');
    const tempEl = document.getElementById('weatherTemp');
    const descEl = document.getElementById('weatherDesc');

    if (iconWrap) {
      const iconSrc = 'assets/icons/' + encodeURIComponent(iconPack) + '/' + encodeURIComponent(iconId) + '.png';
      const existingImg = iconWrap.querySelector('img');
      if (existingImg && existingImg.getAttribute('src') === iconSrc) {
        existingImg.alt = descText;
      } else {
        iconWrap.innerHTML = '';
        const img = document.createElement('img');
        img.src = iconSrc;
        img.alt = descText;
        img.addEventListener('error', function () {
          iconWrap.innerHTML = '<i class="ti ti-cloud weather-icon-fallback" aria-hidden="true"></i>';
        });
        iconWrap.appendChild(img);
      }
    }

    setTextIfChanged(tempEl, tempText);
    setTextIfChanged(descEl, descText);
  }

  function hasValidCoords(weatherCfg) {
    if (!weatherCfg) return false;
    const latStr =
      weatherCfg.latitude !== undefined && weatherCfg.latitude !== null ? String(weatherCfg.latitude).trim() : '';
    const lonStr =
      weatherCfg.longitude !== undefined && weatherCfg.longitude !== null ? String(weatherCfg.longitude).trim() : '';
    if (!latStr || !lonStr) return false;
    return Number.isFinite(Number(latStr)) && Number.isFinite(Number(lonStr));
  }

  function resolveWeatherCoords(weatherCfg) {
    if (hasValidCoords(weatherCfg)) {
      return {
        latitude: String(weatherCfg.latitude).trim(),
        longitude: String(weatherCfg.longitude).trim(),
      };
    }
    return {
      latitude: DEFAULT_LAT,
      longitude: DEFAULT_LON,
    };
  }

  function buildWeatherCacheId(weatherCfg) {
    const coords = resolveWeatherCoords(weatherCfg);
    const roundedLat = Number(coords.latitude).toFixed(3);
    const roundedLon = Number(coords.longitude).toFixed(3);
    const tempUnit = weatherCfg && weatherCfg.unit === 'F' ? 'F' : 'C';
    const provider = weatherCfg && weatherCfg.apiKey ? 'owm' : 'meteo';
    return [roundedLat, roundedLon, tempUnit, provider].join('|');
  }

  async function fetchOpenMeteo(lat, lon) {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=' +
      encodeURIComponent(lat) +
      '&longitude=' +
      encodeURIComponent(lon) +
      '&current=temperature_2m,weather_code,is_day';
    const res = await fetch(url);
    if (!res.ok) throw new Error('Open-Meteo unavailable');
    const json = await res.json();
    const cur = json.current || {};
    const mapped = mapWmoToCondition(cur.weather_code, cur.is_day !== 0);
    return {
      tempC: Number(cur.temperature_2m),
      description: mapped.desc,
      iconId: mapped.icon,
    };
  }

  async function fetchOpenWeatherMap(lat, lon, apiKey) {
    const url =
      'https://api.openweathermap.org/data/2.5/weather?lat=' +
      encodeURIComponent(lat) +
      '&lon=' +
      encodeURIComponent(lon) +
      '&units=metric&appid=' +
      encodeURIComponent(apiKey);
    const res = await fetch(url);
    if (!res.ok) throw new Error('OpenWeatherMap unavailable');
    const json = await res.json();
    const entry = Array.isArray(json.weather) && json.weather[0] ? json.weather[0] : {};
    return {
      tempC: Number(json.main && json.main.temp),
      description: entry.description || 'Clear',
      iconId: entry.icon || 'unknown',
    };
  }

  async function fetchAndRenderWeather(weatherCfg, forceRefresh, requestSeq) {
    const seq = typeof requestSeq === 'number' ? requestSeq : ++weatherRequestSeq;
    const coords = resolveWeatherCoords(weatherCfg);
    const lat = coords.latitude;
    const lon = coords.longitude;
    const cacheId = buildWeatherCacheId(weatherCfg);

    if (forceRefresh) {
      Store.clearWeatherCache();
      lastWeatherRenderKey = '';
    } else {
      const cached = Store.readWeatherCache(cacheId);
      if (cached) {
        renderWeather(cached, weatherCfg);
        return;
      }
    }

    try {
      let data;
      if (weatherCfg.apiKey) {
        try {
          data = await fetchOpenWeatherMap(lat, lon, weatherCfg.apiKey);
        } catch (owmErr) {
          data = await fetchOpenMeteo(lat, lon);
        }
      } else {
        data = await fetchOpenMeteo(lat, lon);
      }

      if (seq !== weatherRequestSeq) return;

      if (data && !Number.isNaN(data.tempC)) {
        Store.writeWeatherCache(cacheId, data);
        renderWeather(data, weatherCfg);
      }
    } catch (err) {
      if (seq !== weatherRequestSeq) return;
      renderWeather({ tempC: null, description: 'Weather offline', iconId: 'unknown' }, weatherCfg);
    }
  }

  async function reverseGeocodeCity(lat, lon) {
    try {
      const url =
        'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' +
        encodeURIComponent(lat) +
        '&longitude=' +
        encodeURIComponent(lon) +
        '&localityLanguage=en';
      const res = await fetch(url);
      if (!res.ok) return '';
      const data = await res.json();
      const city = data.city || data.locality || data.principalSubdivision || '';
      const country = data.countryName || '';
      return city && country ? city + ', ' + country : city || country || '';
    } catch (e) {
      return '';
    }
  }

  async function detectBrowserLocation(forceFresh) {
    const pos = await new Promise(function (resolve, reject) {
      if (!navigator.geolocation || typeof navigator.geolocation.getCurrentPosition !== 'function') {
        reject(new Error('Geolocation unavailable'));
        return;
      }
      navigator.geolocation.getCurrentPosition(resolve, reject, {
        maximumAge: forceFresh ? 0 : GEO_MAX_AGE_MS,
        timeout: GEO_TIMEOUT_MS,
        enableHighAccuracy: false,
      });
    });

    const latitude = pos.coords.latitude.toFixed(4);
    const longitude = pos.coords.longitude.toFixed(4);
    const locationName = await reverseGeocodeCity(latitude, longitude);
    return {
      latitude: latitude,
      longitude: longitude,
      locationName: locationName || 'Current Location',
    };
  }

  async function loadWeather(forceRefresh) {
    const seq = ++weatherRequestSeq;
    const weatherCfg = Object.assign({}, settings.weather);

    if (!forceRefresh && hasValidCoords(weatherCfg)) {
      const cached = Store.readWeatherCache(buildWeatherCacheId(weatherCfg));
      if (cached) renderWeather(cached, weatherCfg);
    }

    if (weatherCfg.autoLocation !== false) {
      try {
        const detected = await detectBrowserLocation(false);
        if (seq !== weatherRequestSeq || settings.weather.autoLocation === false) return;

        const changed =
          detected.latitude !== settings.weather.latitude ||
          detected.longitude !== settings.weather.longitude ||
          (detected.locationName && detected.locationName !== settings.weather.locationName);

        if (changed) {
          const next = clone(settings);
          next.weather.latitude = detected.latitude;
          next.weather.longitude = detected.longitude;
          next.weather.locationName = detected.locationName;
          settings = Store.saveSettings(next);
          draftWeatherCoords = {
            latitude: settings.weather.latitude,
            longitude: settings.weather.longitude,
            locationName: settings.weather.locationName,
          };
          updateActiveLocationDisplay(settings.weather.locationName);
        }

        await fetchAndRenderWeather(settings.weather, forceRefresh || changed, seq);
        return;
      } catch (geoErr) {
        if (seq !== weatherRequestSeq) return;
        // Silent fallback: keep saved coordinates if present, or Varanasi (25.3176, 82.9739) if none were ever set
      }
    }

    if (seq !== weatherRequestSeq) return;
    await fetchAndRenderWeather(settings.weather, forceRefresh, seq);
  }

  async function searchCities(query) {
    const trimmed = String(query || '').trim();
    if (!trimmed) return [];
    const url =
      'https://geocoding-api.open-meteo.com/v1/search?name=' +
      encodeURIComponent(trimmed) +
      '&count=5&language=en&format=json';
    const res = await fetch(url);
    if (!res.ok) throw new Error('City search unavailable');
    const json = await res.json();
    const list = Array.isArray(json.results) ? json.results : [];
    return list.map(function (item) {
      return {
        name: item.name || '',
        admin1: item.admin1 || '',
        country: item.country || '',
        latitude: Number(item.latitude).toFixed(4),
        longitude: Number(item.longitude).toFixed(4),
      };
    });
  }

  /* ========================================================================
     6. Bento Grid Tiles (with University Dropdown) & List Cards
     ======================================================================== */

  function closeAllDropdowns() {
    if (!openDropdownWrap) return;
    openDropdownWrap.classList.remove('is-open');
    const trigger = openDropdownWrap.querySelector('.grid-tile');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    openDropdownWrap = null;
  }

  function renderGridLinks() {
    const container = document.getElementById('gridLinksContainer');
    if (!container) return;

    closeAllDropdowns();
    container.innerHTML = '';

    const items = settings.gridLinks || [];
    items.forEach(function (item, idx) {
      const wrap = document.createElement('div');
      wrap.className = 'grid-tile-wrap' + (items.length === 5 && idx === 4 ? ' span-two' : '');

      const iconClass = normalizeIcon(item.icon, 'ti-link');

      if (item.type === 'dropdown') {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'grid-tile grid-tile--dropdown';
        btn.setAttribute('aria-haspopup', 'true');
        btn.setAttribute('aria-expanded', 'false');
        btn.title = item.title || 'Dropdown';

        const iconEl = document.createElement('i');
        iconEl.className = 'ti ' + iconClass + ' grid-tile-icon';
        iconEl.setAttribute('aria-hidden', 'true');

        const labelEl = document.createElement('span');
        labelEl.className = 'grid-tile-label';
        const labelText = document.createElement('span');
        labelText.textContent = item.title || 'University';
        const chevron = document.createElement('i');
        chevron.className = 'ti ti-chevron-down grid-tile-chevron';
        chevron.setAttribute('aria-hidden', 'true');
        labelEl.appendChild(labelText);
        labelEl.appendChild(chevron);

        btn.appendChild(iconEl);
        btn.appendChild(labelEl);

        const menu = document.createElement('div');
        menu.className = 'tile-dropdown';
        menu.setAttribute('role', 'menu');

        const subItems = Array.isArray(item.items) ? item.items : [];
        if (subItems.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'tile-dropdown-empty';
          empty.textContent = 'Add links in Settings';
          menu.appendChild(empty);
        } else {
          subItems.forEach(function (sub) {
            const safeUrl = sanitizeUrl(sub.url);
            const a = document.createElement('a');
            a.className = 'tile-dropdown-item';
            a.href = safeUrl || '#';
            a.setAttribute('role', 'menuitem');
            if (safeUrl) a.rel = 'noopener noreferrer';

            const span = document.createElement('span');
            span.textContent = sub.title || 'Link';
            const arrow = document.createElement('i');
            arrow.className = 'ti ti-arrow-up-right';
            arrow.setAttribute('aria-hidden', 'true');

            a.appendChild(span);
            a.appendChild(arrow);
            menu.appendChild(a);
          });
        }

        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          const willOpen = !wrap.classList.contains('is-open');
          closeAllDropdowns();
          if (willOpen) {
            wrap.classList.add('is-open');
            btn.setAttribute('aria-expanded', 'true');
            openDropdownWrap = wrap;
          }
        });

        wrap.appendChild(btn);
        wrap.appendChild(menu);
      } else {
        const safeUrl = sanitizeUrl(item.url);
        const a = document.createElement('a');
        a.className = 'grid-tile';
        a.href = safeUrl || '#';
        a.title = item.title || '';
        if (safeUrl) a.rel = 'noopener noreferrer';

        const iconEl = document.createElement('i');
        iconEl.className = 'ti ' + iconClass + ' grid-tile-icon';
        iconEl.setAttribute('aria-hidden', 'true');

        const labelEl = document.createElement('span');
        labelEl.className = 'grid-tile-label';
        labelEl.textContent = item.title || 'Link';

        a.appendChild(iconEl);
        a.appendChild(labelEl);
        wrap.appendChild(a);
      }

      container.appendChild(wrap);
    });
  }

  function mutateBookmarks(action, payload) {
    const next = clone(settings);
    if (!Array.isArray(next.list2.links)) next.list2.links = [];

    if (action === 'add' && payload) {
      next.list2.links.push(payload);
      settings = Store.saveSettings(next);
      renderListCard(document.getElementById('list2Card'), settings.list2, true);
      showToast('Bookmark added');
    } else if (action === 'remove' && typeof payload === 'number') {
      next.list2.links.splice(payload, 1);
      settings = Store.saveSettings(next);
      renderListCard(document.getElementById('list2Card'), settings.list2, true);
      showToast('Bookmark removed');
    }
  }

  function renderListCard(cardEl, listCfg, isEditableBookmarks) {
    if (!cardEl) return;
    cardEl.innerHTML = '';

    const header = document.createElement('div');
    header.className = 'list-card-header';

    const headerIcon = document.createElement('i');
    headerIcon.className =
      'ti ' + normalizeIcon(listCfg.icon, isEditableBookmarks ? 'ti-bookmarks' : 'ti-users') + ' list-card-icon';
    headerIcon.setAttribute('aria-hidden', 'true');

    const headerTitle = document.createElement('span');
    headerTitle.className = 'list-card-title';
    headerTitle.textContent = listCfg.title || (isEditableBookmarks ? 'Bookmarks' : 'Socials');

    header.appendChild(headerIcon);
    header.appendChild(headerTitle);
    cardEl.appendChild(header);

    const listBody = document.createElement('div');
    listBody.className = 'list-items';

    const links = Array.isArray(listCfg.links) ? listCfg.links : [];
    if (links.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'list-empty-state';
      empty.textContent = isEditableBookmarks ? 'No bookmarks yet' : 'No links added';
      listBody.appendChild(empty);
    } else {
      links.forEach(function (link, idx) {
        const row = document.createElement('div');
        row.className = 'list-link-row';

        const safeUrl = sanitizeUrl(link.url);
        const a = document.createElement('a');
        a.className = 'list-link';
        a.href = safeUrl || '#';
        a.title = link.url || link.title || '';
        if (safeUrl) a.rel = 'noopener noreferrer';

        if (link.icon) {
          const li = document.createElement('i');
          li.className = 'ti ' + normalizeIcon(link.icon, '');
          li.setAttribute('aria-hidden', 'true');
          a.appendChild(li);
        }

        const span = document.createElement('span');
        span.textContent = link.title || 'Link';
        a.appendChild(span);
        row.appendChild(a);

        if (isEditableBookmarks) {
          const removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.className = 'bookmark-remove-btn';
          removeBtn.title = 'Remove bookmark';
          removeBtn.setAttribute('aria-label', 'Remove ' + (link.title || 'bookmark'));
          removeBtn.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
          removeBtn.addEventListener('click', function (ev) {
            ev.preventDefault();
            ev.stopPropagation();
            mutateBookmarks('remove', idx);
          });
          row.appendChild(removeBtn);
        }

        listBody.appendChild(row);
      });
    }

    cardEl.appendChild(listBody);

    if (isEditableBookmarks) {
      const footer = document.createElement('div');
      footer.className = 'bookmark-quick-add';

      if (!quickAddOpen) {
        const addBtn = document.createElement('button');
        addBtn.type = 'button';
        addBtn.className = 'bookmark-add-trigger';
        addBtn.innerHTML = '<i class="ti ti-plus" aria-hidden="true"></i><span>Add bookmark</span>';
        addBtn.addEventListener('click', function () {
          quickAddOpen = true;
          renderListCard(cardEl, settings.list2, true);
          const input = cardEl.querySelector('.bookmark-inline-title');
          if (input) input.focus();
        });
        footer.appendChild(addBtn);
      } else {
        const form = document.createElement('form');
        form.className = 'bookmark-inline-form';

        const titleInput = document.createElement('input');
        titleInput.type = 'text';
        titleInput.className = 'bookmark-inline-input bookmark-inline-title';
        titleInput.placeholder = 'Title (e.g. GitHub)';
        titleInput.required = true;

        const urlInput = document.createElement('input');
        urlInput.type = 'text';
        urlInput.className = 'bookmark-inline-input';
        urlInput.placeholder = 'URL (e.g. github.com)';
        urlInput.required = true;

        const actions = document.createElement('div');
        actions.className = 'bookmark-inline-actions';

        const saveBtn = document.createElement('button');
        saveBtn.type = 'submit';
        saveBtn.className = 'bookmark-inline-save';
        saveBtn.textContent = 'Add';

        const cancelBtn = document.createElement('button');
        cancelBtn.type = 'button';
        cancelBtn.className = 'bookmark-inline-cancel';
        cancelBtn.textContent = 'Cancel';
        cancelBtn.addEventListener('click', function () {
          quickAddOpen = false;
          renderListCard(cardEl, settings.list2, true);
        });

        actions.appendChild(saveBtn);
        actions.appendChild(cancelBtn);
        form.appendChild(titleInput);
        form.appendChild(urlInput);
        form.appendChild(actions);

        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          const title = titleInput.value.trim();
          const url = sanitizeUrl(urlInput.value.trim());
          if (!title || !url) return;
          quickAddOpen = false;
          mutateBookmarks('add', { title: title, url: url, icon: '' });
        });

        footer.appendChild(form);
      }

      cardEl.appendChild(footer);
    }
  }

  function renderAllLinks() {
    renderGridLinks();
    renderListCard(document.getElementById('list1Card'), settings.list1, false);
    renderListCard(document.getElementById('list2Card'), settings.list2, true);
  }

  /* ========================================================================
     7. Settings Screen Controller
     ======================================================================== */

  let draftGridLinks = [];
  let draftList1Links = [];
  let draftList2Links = [];
  let draftWeatherCoords = { latitude: '', longitude: '', locationName: '' };
  let citySearchDebounce = null;
  let resetConfirmTimer = null;

  function setRadioValue(name, value) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function (input) {
      input.checked = input.value === String(value);
    });
  }

  function getRadioValue(name, fallback) {
    const checked = document.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : fallback;
  }

  function updateIconPreview(el, rawIcon, fallback) {
    if (!el) return;
    el.innerHTML = '<i class="ti ' + normalizeIcon(rawIcon, fallback) + '" aria-hidden="true"></i>';
  }

  function updateActiveLocationDisplay(locationName) {
    const el = document.getElementById('activeLocationDisplay');
    if (!el) return;
    el.textContent = 'Active location: ' + (locationName || DEFAULT_CITY);
  }

  function applyLiveAccentsFromInputs() {
    const primaryPicker = document.getElementById('inputAccentColor');
    const primaryHex = document.getElementById('inputAccentColorHex');
    const secondaryPicker = document.getElementById('inputSecondaryAccent');
    const secondaryHex = document.getElementById('inputSecondaryAccentHex');

    const primaryVal = normalizeHex(
      primaryHex && primaryHex.value.trim() ? primaryHex.value : primaryPicker && primaryPicker.value,
      DEFAULT_ACCENT
    );
    const secondaryVal = normalizeHex(
      secondaryHex && secondaryHex.value.trim() ? secondaryHex.value : secondaryPicker && secondaryPicker.value,
      DEFAULT_SECONDARY_ACCENT
    );

    applyAccentColors(primaryVal, secondaryVal);
  }

  function bindColorPair(pickerId, hexId) {
    const picker = document.getElementById(pickerId);
    const hex = document.getElementById(hexId);
    if (!picker || !hex) return;

    const onPickerChange = function () {
      hex.value = picker.value.toUpperCase();
      applyLiveAccentsFromInputs();
    };

    const onHexInput = function () {
      const normalized = normalizeHex(hex.value, '');
      if (normalized) {
        picker.value = normalized.toLowerCase();
        applyLiveAccentsFromInputs();
      }
    };

    const onHexCommit = function () {
      const normalized = normalizeHex(hex.value, '');
      if (normalized) {
        hex.value = normalized;
        picker.value = normalized.toLowerCase();
        applyLiveAccentsFromInputs();
      }
    };

    picker.addEventListener('input', onPickerChange);
    picker.addEventListener('change', onPickerChange);
    hex.addEventListener('input', onHexInput);
    hex.addEventListener('change', onHexCommit);
  }

  function renderGridEditor() {
    const container = document.getElementById('gridLinksEditor');
    if (!container) return;
    container.innerHTML = '';

    draftGridLinks.forEach(function (item, index) {
      const card = document.createElement('div');
      card.className = 'editor-card';

      const mainRow = document.createElement('div');
      mainRow.className = 'editor-grid-row';

      const preview = document.createElement('span');
      preview.className = 'icon-preview';
      updateIconPreview(preview, item.icon, item.type === 'dropdown' ? 'ti-school' : 'ti-link');

      const titleInput = document.createElement('input');
      titleInput.type = 'text';
      titleInput.className = 'text-input';
      titleInput.placeholder = 'Title';
      titleInput.value = item.title || '';
      titleInput.setAttribute('aria-label', 'Grid item title');
      titleInput.addEventListener('input', function () {
        draftGridLinks[index].title = titleInput.value;
      });

      const urlInput = document.createElement('input');
      urlInput.type = 'text';
      urlInput.className = 'text-input';
      urlInput.placeholder = item.type === 'dropdown' ? 'Dropdown menu (edit links below)' : 'https://...';
      urlInput.value = item.type === 'dropdown' ? '' : item.url || '';
      urlInput.disabled = item.type === 'dropdown';
      urlInput.setAttribute('aria-label', 'Grid item URL');
      urlInput.addEventListener('input', function () {
        draftGridLinks[index].url = urlInput.value;
      });

      const iconInput = document.createElement('input');
      iconInput.type = 'text';
      iconInput.className = 'text-input';
      iconInput.placeholder = 'ti-brand-youtube';
      iconInput.value = item.icon || '';
      iconInput.setAttribute('aria-label', 'Grid item Tabler icon name');
      iconInput.addEventListener('input', function () {
        draftGridLinks[index].icon = iconInput.value;
        updateIconPreview(preview, iconInput.value, 'ti-link');
      });

      const typeSelect = document.createElement('select');
      typeSelect.className = 'select-input';
      typeSelect.setAttribute('aria-label', 'Grid item type');
      typeSelect.innerHTML = '<option value="link">Link</option><option value="dropdown">Dropdown</option>';
      typeSelect.value = item.type === 'dropdown' ? 'dropdown' : 'link';
      typeSelect.addEventListener('change', function () {
        draftGridLinks[index].type = typeSelect.value;
        if (typeSelect.value === 'dropdown' && !Array.isArray(draftGridLinks[index].items)) {
          draftGridLinks[index].items = [{ title: '', url: '' }];
        }
        renderGridEditor();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'row-delete-btn';
      delBtn.title = 'Remove grid item';
      delBtn.setAttribute('aria-label', 'Remove ' + (item.title || 'grid item'));
      delBtn.innerHTML = '<i class="ti ti-trash" aria-hidden="true"></i>';
      delBtn.addEventListener('click', function () {
        draftGridLinks.splice(index, 1);
        renderGridEditor();
      });

      mainRow.appendChild(preview);
      mainRow.appendChild(titleInput);
      mainRow.appendChild(urlInput);
      mainRow.appendChild(iconInput);
      mainRow.appendChild(typeSelect);
      mainRow.appendChild(delBtn);
      card.appendChild(mainRow);

      if (item.type === 'dropdown') {
        const subBox = document.createElement('div');
        subBox.className = 'dropdown-sub-box';

        const subHead = document.createElement('div');
        subHead.className = 'dropdown-sub-header';
        const subLabel = document.createElement('span');
        subLabel.textContent = 'Dropdown Links';
        const addSubBtn = document.createElement('button');
        addSubBtn.type = 'button';
        addSubBtn.className = 'btn btn-subtle';
        addSubBtn.innerHTML = '<i class="ti ti-plus" aria-hidden="true"></i><span>Add Dropdown Link</span>';
        addSubBtn.addEventListener('click', function () {
          if (!Array.isArray(draftGridLinks[index].items)) draftGridLinks[index].items = [];
          draftGridLinks[index].items.push({ title: '', url: '' });
          renderGridEditor();
        });
        subHead.appendChild(subLabel);
        subHead.appendChild(addSubBtn);
        subBox.appendChild(subHead);

        (item.items || []).forEach(function (sub, subIdx) {
          const subRow = document.createElement('div');
          subRow.className = 'dropdown-sub-row';

          const subTitle = document.createElement('input');
          subTitle.type = 'text';
          subTitle.className = 'text-input';
          subTitle.placeholder = 'Link Title (e.g. Samarth)';
          subTitle.value = sub.title || '';
          subTitle.addEventListener('input', function () {
            draftGridLinks[index].items[subIdx].title = subTitle.value;
          });

          const subUrl = document.createElement('input');
          subUrl.type = 'text';
          subUrl.className = 'text-input';
          subUrl.placeholder = 'https://...';
          subUrl.value = sub.url || '';
          subUrl.addEventListener('input', function () {
            draftGridLinks[index].items[subIdx].url = subUrl.value;
          });

          const subDel = document.createElement('button');
          subDel.type = 'button';
          subDel.className = 'row-delete-btn';
          subDel.title = 'Remove dropdown link';
          subDel.setAttribute('aria-label', 'Remove dropdown link');
          subDel.innerHTML = '<i class="ti ti-x" aria-hidden="true"></i>';
          subDel.addEventListener('click', function () {
            draftGridLinks[index].items.splice(subIdx, 1);
            renderGridEditor();
          });

          subRow.appendChild(subTitle);
          subRow.appendChild(subUrl);
          subRow.appendChild(subDel);
          subBox.appendChild(subRow);
        });

        card.appendChild(subBox);
      }

      container.appendChild(card);
    });
  }

  function renderListEditor(containerId, listArr, onReRender) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';

    listArr.forEach(function (link, index) {
      const card = document.createElement('div');
      card.className = 'editor-card';

      const row = document.createElement('div');
      row.className = 'editor-list-row';

      const titleInput = document.createElement('input');
      titleInput.type = 'text';
      titleInput.className = 'text-input';
      titleInput.placeholder = 'Title';
      titleInput.value = link.title || '';
      titleInput.setAttribute('aria-label', 'Link title');
      titleInput.addEventListener('input', function () {
        listArr[index].title = titleInput.value;
      });

      const urlInput = document.createElement('input');
      urlInput.type = 'text';
      urlInput.className = 'text-input';
      urlInput.placeholder = 'https://...';
      urlInput.value = link.url || '';
      urlInput.setAttribute('aria-label', 'Link URL');
      urlInput.addEventListener('input', function () {
        listArr[index].url = urlInput.value;
      });

      const iconInput = document.createElement('input');
      iconInput.type = 'text';
      iconInput.className = 'text-input';
      iconInput.placeholder = 'Icon (optional, e.g. ti-brand-x)';
      iconInput.value = link.icon || '';
      iconInput.setAttribute('aria-label', 'Optional Tabler icon');
      iconInput.addEventListener('input', function () {
        listArr[index].icon = iconInput.value;
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'row-delete-btn';
      delBtn.title = 'Remove link';
      delBtn.setAttribute('aria-label', 'Remove link');
      delBtn.innerHTML = '<i class="ti ti-trash" aria-hidden="true"></i>';
      delBtn.addEventListener('click', function () {
        listArr.splice(index, 1);
        onReRender();
      });

      row.appendChild(titleInput);
      row.appendChild(urlInput);
      row.appendChild(iconInput);
      row.appendChild(delBtn);
      card.appendChild(row);
      container.appendChild(card);
    });
  }

  function renderList1Editor() {
    renderListEditor('list1LinksEditor', draftList1Links, renderList1Editor);
  }

  function renderList2Editor() {
    renderListEditor('list2LinksEditor', draftList2Links, renderList2Editor);
  }

  function populateSettingsForm(cfg) {
    document.getElementById('inputName').value = cfg.personal.name || 'Sai';

    setRadioValue('autoLocation', cfg.weather.autoLocation !== false ? 'yes' : 'no');
    draftWeatherCoords = {
      latitude: cfg.weather.latitude || '',
      longitude: cfg.weather.longitude || '',
      locationName: cfg.weather.locationName || '',
    };
    updateActiveLocationDisplay(draftWeatherCoords.locationName);

    const cityInput = document.getElementById('inputCitySearch');
    const cityResults = document.getElementById('citySearchResults');
    if (cityInput) cityInput.value = '';
    if (cityResults) {
      cityResults.innerHTML = '';
      cityResults.classList.add('hidden');
    }

    document.getElementById('inputWeatherApiKey').value = cfg.weather.apiKey || '';
    document.getElementById('inputWeatherIcons').value = cfg.weather.icons || 'OneDark';
    setRadioValue('weatherUnit', cfg.weather.unit || 'C');

    setRadioValue('themeMode', cfg.accessibility.themeMode || 'auto');

    const accent = normalizeHex(cfg.accessibility.accentColor, DEFAULT_ACCENT);
    const secondary = normalizeHex(cfg.accessibility.secondaryAccentColor, DEFAULT_SECONDARY_ACCENT);
    document.getElementById('inputAccentColor').value = accent.toLowerCase();
    document.getElementById('inputAccentColorHex').value = accent;
    document.getElementById('inputSecondaryAccent').value = secondary.toLowerCase();
    document.getElementById('inputSecondaryAccentHex').value = secondary;

    setRadioValue('hoverLinkEffect', cfg.accessibility.hoverLinkEffect !== false ? 'yes' : 'no');
    setRadioValue('timeFormat', cfg.accessibility.timeFormat || '12');

    document.getElementById('inputFontFamilyUrl').value = cfg.accessibility.fontFamilyUrl || '';
    document.getElementById('inputFontFamily').value = cfg.accessibility.fontFamily || '';

    draftGridLinks = clone(cfg.gridLinks || []);
    draftList1Links = clone(cfg.list1.links || []);
    draftList2Links = clone(cfg.list2.links || []);

    document.getElementById('inputList1Title').value = cfg.list1.title || 'Socials';
    document.getElementById('inputList1Icon').value = cfg.list1.icon || 'ti-users';
    updateIconPreview(document.getElementById('previewList1Icon'), cfg.list1.icon, 'ti-users');

    document.getElementById('inputList2Title').value = cfg.list2.title || 'Bookmarks';
    document.getElementById('inputList2Icon').value = cfg.list2.icon || 'ti-bookmarks';
    updateIconPreview(document.getElementById('previewList2Icon'), cfg.list2.icon, 'ti-bookmarks');

    renderGridEditor();
    renderList1Editor();
    renderList2Editor();
  }

  function collectSettingsForm() {
    const cleanList = function (arr) {
      return arr
        .filter(function (l) {
          return (l.title && l.title.trim()) || (l.url && l.url.trim());
        })
        .map(function (l) {
          return {
            title: (l.title || '').trim() || 'Link',
            url: sanitizeUrl(l.url),
            icon: l.icon && l.icon.trim() ? normalizeIcon(l.icon, '') : '',
          };
        });
    };

    const rawFontUrl = document.getElementById('inputFontFamilyUrl').value.trim();

    return {
      personal: {
        name: document.getElementById('inputName').value.trim() || 'Sai',
      },
      weather: {
        apiKey: document.getElementById('inputWeatherApiKey').value.trim(),
        autoLocation: getRadioValue('autoLocation', 'yes') === 'yes',
        locationName: draftWeatherCoords.locationName || '',
        latitude: draftWeatherCoords.latitude || '',
        longitude: draftWeatherCoords.longitude || '',
        icons: document.getElementById('inputWeatherIcons').value || 'OneDark',
        unit: getRadioValue('weatherUnit', 'C'),
      },
      accessibility: {
        themeMode: getRadioValue('themeMode', 'auto'),
        accentColor: normalizeHex(
          document.getElementById('inputAccentColorHex').value,
          normalizeHex(document.getElementById('inputAccentColor').value, DEFAULT_ACCENT)
        ),
        secondaryAccentColor: normalizeHex(
          document.getElementById('inputSecondaryAccentHex').value,
          normalizeHex(document.getElementById('inputSecondaryAccent').value, DEFAULT_SECONDARY_ACCENT)
        ),
        hoverLinkEffect: getRadioValue('hoverLinkEffect', 'yes') === 'yes',
        timeFormat: getRadioValue('timeFormat', '12'),
        fontFamilyUrl: isValidFontUrl(rawFontUrl) ? rawFontUrl : '',
        fontFamily: document.getElementById('inputFontFamily').value.trim(),
      },
      gridLinks: draftGridLinks
        .filter(function (item) {
          return (item.title && item.title.trim()) || (item.url && item.url.trim()) || item.type === 'dropdown';
        })
        .map(function (item, idx) {
          const isDropdown = item.type === 'dropdown';
          return {
            id: item.id || 'grid-' + idx + '-' + Date.now(),
            title: (item.title || '').trim() || 'Link',
            url: isDropdown ? '' : sanitizeUrl(item.url),
            icon: normalizeIcon(item.icon, isDropdown ? 'ti-school' : 'ti-link'),
            type: isDropdown ? 'dropdown' : 'link',
            items: isDropdown
              ? (item.items || [])
                  .filter(function (sub) {
                    return (sub.title && sub.title.trim()) || (sub.url && sub.url.trim());
                  })
                  .map(function (sub) {
                    return {
                      title: (sub.title || '').trim() || 'Link',
                      url: sanitizeUrl(sub.url),
                    };
                  })
              : [],
          };
        }),
      list1: {
        title: document.getElementById('inputList1Title').value.trim() || 'Socials',
        icon: normalizeIcon(document.getElementById('inputList1Icon').value, 'ti-users'),
        links: cleanList(draftList1Links),
      },
      list2: {
        title: document.getElementById('inputList2Title').value.trim() || 'Bookmarks',
        icon: normalizeIcon(document.getElementById('inputList2Icon').value, 'ti-bookmarks'),
        links: cleanList(draftList2Links),
      },
    };
  }

  function openSettings() {
    closeAllDropdowns();
    populateSettingsForm(settings);
    document.getElementById('homeView').classList.add('hidden');
    document.getElementById('topControls').classList.add('hidden');
    document.getElementById('settingsView').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function closeSettings() {
    applyTheme(settings, false);
    document.getElementById('settingsView').classList.add('hidden');
    document.getElementById('homeView').classList.remove('hidden');
    document.getElementById('topControls').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function applyAll(forceWeatherRefresh) {
    applyTheme(settings, false);
    renderClock();
    renderAllLinks();
    loadWeather(Boolean(forceWeatherRefresh));
  }

  /* ========================================================================
     8. Single-Bind Event Wiring & Bootstrap
     ======================================================================== */

  function bindSettingsControls() {
    bindColorPair('inputAccentColor', 'inputAccentColorHex');
    bindColorPair('inputSecondaryAccent', 'inputSecondaryAccentHex');

    // Reset Accents
    const resetAccentsBtn = document.getElementById('resetAccentsBtn');
    if (resetAccentsBtn) {
      resetAccentsBtn.addEventListener('click', function () {
        document.getElementById('inputAccentColor').value = DEFAULT_ACCENT.toLowerCase();
        document.getElementById('inputAccentColorHex').value = DEFAULT_ACCENT;
        document.getElementById('inputSecondaryAccent').value = DEFAULT_SECONDARY_ACCENT.toLowerCase();
        document.getElementById('inputSecondaryAccentHex').value = DEFAULT_SECONDARY_ACCENT;
        applyAccentColors(DEFAULT_ACCENT, DEFAULT_SECONDARY_ACCENT);
        showToast('Accents reset to defaults (click Save Changes to persist)');
      });
    }

    // Refresh Location Now
    const refreshLocBtn = document.getElementById('refreshLocationBtn');
    if (refreshLocBtn) {
      refreshLocBtn.addEventListener('click', async function () {
        refreshLocBtn.disabled = true;
        const labelSpan = refreshLocBtn.querySelector('span');
        const originalText = labelSpan ? labelSpan.textContent : 'Refresh Location Now';
        if (labelSpan) labelSpan.textContent = 'Detecting…';

        try {
          const detected = await detectBrowserLocation(true);
          draftWeatherCoords = {
            latitude: detected.latitude,
            longitude: detected.longitude,
            locationName: detected.locationName,
          };
          updateActiveLocationDisplay(detected.locationName);

          const next = clone(settings);
          next.weather.latitude = detected.latitude;
          next.weather.longitude = detected.longitude;
          next.weather.locationName = detected.locationName;
          settings = Store.saveSettings(next);
          Store.clearWeatherCache();
          fetchAndRenderWeather(settings.weather, true);
          showToast('Location updated: ' + detected.locationName);
        } catch (err) {
          showToast('Location unavailable — using ' + (draftWeatherCoords.locationName || DEFAULT_CITY));
        } finally {
          refreshLocBtn.disabled = false;
          if (labelSpan) labelSpan.textContent = originalText;
        }
      });
    }

    // Open-Meteo City Search
    const citySearchInput = document.getElementById('inputCitySearch');
    const searchCityBtn = document.getElementById('searchCityBtn');
    const citySearchResults = document.getElementById('citySearchResults');

    async function runCitySearch() {
      if (!citySearchInput || !citySearchResults) return;
      const query = citySearchInput.value.trim();
      if (query.length < 2) {
        citySearchResults.innerHTML = '';
        citySearchResults.classList.add('hidden');
        return;
      }

      citySearchResults.classList.remove('hidden');
      citySearchResults.innerHTML = '<div class="city-search-status">Searching cities…</div>';

      try {
        const matches = await searchCities(query);
        citySearchResults.innerHTML = '';

        if (matches.length === 0) {
          citySearchResults.innerHTML = '<div class="city-search-status">No matching cities found</div>';
          return;
        }

        matches.forEach(function (city) {
          const itemBtn = document.createElement('button');
          itemBtn.type = 'button';
          itemBtn.className = 'city-result-item';
          itemBtn.setAttribute('role', 'option');

          const mainDiv = document.createElement('div');
          mainDiv.className = 'city-result-main';

          const nameSpan = document.createElement('span');
          nameSpan.className = 'city-result-name';
          nameSpan.textContent = city.name;
          mainDiv.appendChild(nameSpan);

          const metaParts = [city.admin1, city.country].filter(Boolean);
          if (metaParts.length > 0) {
            const metaSpan = document.createElement('span');
            metaSpan.className = 'city-result-meta';
            metaSpan.textContent = metaParts.join(', ');
            mainDiv.appendChild(metaSpan);
          }

          itemBtn.appendChild(mainDiv);
          itemBtn.addEventListener('click', function () {
            const fullName = [city.name, city.country].filter(Boolean).join(', ');
            draftWeatherCoords = {
              latitude: city.latitude,
              longitude: city.longitude,
              locationName: fullName,
            };
            setRadioValue('autoLocation', 'no');
            updateActiveLocationDisplay(fullName);
            citySearchInput.value = fullName;
            citySearchResults.innerHTML = '';
            citySearchResults.classList.add('hidden');

            const next = clone(settings);
            next.weather.latitude = city.latitude;
            next.weather.longitude = city.longitude;
            next.weather.locationName = fullName;
            next.weather.autoLocation = false;
            settings = Store.saveSettings(next);

            Store.clearWeatherCache();
            fetchAndRenderWeather(settings.weather, true);
            showToast('Weather updated for ' + fullName);
          });

          citySearchResults.appendChild(itemBtn);
        });
      } catch (err) {
        citySearchResults.innerHTML = '<div class="city-search-status">Could not reach Open-Meteo geocoding</div>';
      }
    }

    if (searchCityBtn) searchCityBtn.addEventListener('click', runCitySearch);
    if (citySearchInput) {
      citySearchInput.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter') {
          ev.preventDefault();
          clearTimeout(citySearchDebounce);
          runCitySearch();
        }
      });
      citySearchInput.addEventListener('input', function () {
        clearTimeout(citySearchDebounce);
        if (citySearchInput.value.trim().length < 2) {
          citySearchResults.innerHTML = '';
          citySearchResults.classList.add('hidden');
          return;
        }
        citySearchDebounce = setTimeout(runCitySearch, 380);
      });
    }

    // Live List Icon Previews
    const list1IconInput = document.getElementById('inputList1Icon');
    if (list1IconInput) {
      list1IconInput.addEventListener('input', function () {
        updateIconPreview(document.getElementById('previewList1Icon'), list1IconInput.value, 'ti-users');
      });
    }

    const list2IconInput = document.getElementById('inputList2Icon');
    if (list2IconInput) {
      list2IconInput.addEventListener('input', function () {
        updateIconPreview(document.getElementById('previewList2Icon'), list2IconInput.value, 'ti-bookmarks');
      });
    }

    // Add Row Buttons
    document.getElementById('addGridLinkBtn').addEventListener('click', function () {
      draftGridLinks.push({ id: 'grid-' + Date.now(), title: '', url: '', icon: 'ti-link', type: 'link', items: [] });
      renderGridEditor();
    });
    document.getElementById('addList1LinkBtn').addEventListener('click', function () {
      draftList1Links.push({ title: '', url: '', icon: '' });
      renderList1Editor();
    });
    document.getElementById('addList2LinkBtn').addEventListener('click', function () {
      draftList2Links.push({ title: '', url: '', icon: '' });
      renderList2Editor();
    });

    // Save Changes
    document.getElementById('settingsForm').addEventListener('submit', function (ev) {
      ev.preventDefault();
      const next = collectSettingsForm();
      const weatherChanged =
        next.weather.latitude !== settings.weather.latitude ||
        next.weather.longitude !== settings.weather.longitude ||
        next.weather.apiKey !== settings.weather.apiKey ||
        next.weather.autoLocation !== settings.weather.autoLocation ||
        next.weather.icons !== settings.weather.icons ||
        next.weather.unit !== settings.weather.unit;

      if (weatherChanged) {
        Store.clearWeatherCache();
      }
      Store.setThemeOverride(null);
      settings = Store.saveSettings(next);
      applyAll(weatherChanged);
      showToast('Settings saved');
    });

    // Export Settings JSON
    document.getElementById('exportSettingsBtn').addEventListener('click', function () {
      const blob = new Blob([JSON.stringify(collectSettingsForm(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'bento-newtab-settings.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
      showToast('Settings exported');
    });

    // Import Settings JSON
    const fileInput = document.getElementById('importFileInput');
    document.getElementById('importSettingsBtn').addEventListener('click', function () {
      fileInput.value = '';
      fileInput.click();
    });

    fileInput.addEventListener('change', function () {
      const file = fileInput.files && fileInput.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = function () {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          Store.setThemeOverride(null);
          Store.clearWeatherCache();
          settings = Store.saveSettings(parsed);
          populateSettingsForm(settings);
          applyAll(true);
          showToast('Settings imported');
        } catch (err) {
          showToast('Could not import file: invalid JSON');
        }
      };
      reader.readAsText(file);
    });

    // Two-step Reset Defaults
    const resetBtn = document.getElementById('resetDefaultsBtn');
    resetBtn.addEventListener('click', function () {
      if (!resetBtn.classList.contains('is-confirming')) {
        resetBtn.classList.add('is-confirming');
        resetBtn.textContent = 'Click again to reset';
        clearTimeout(resetConfirmTimer);
        resetConfirmTimer = setTimeout(function () {
          resetBtn.classList.remove('is-confirming');
          resetBtn.textContent = 'Reset Defaults';
        }, 4000);
        return;
      }

      clearTimeout(resetConfirmTimer);
      resetBtn.classList.remove('is-confirming');
      resetBtn.textContent = 'Reset Defaults';
      settings = Store.resetAll();
      populateSettingsForm(settings);
      applyAll(true);
      showToast('Defaults restored');
    });
  }

  function boot() {
    clockEls.hour = document.getElementById('hour');
    clockEls.minutes = document.getElementById('minutes');
    clockEls.ampm = document.getElementById('ampm');
    clockEls.month = document.getElementById('month');
    clockEls.day = document.getElementById('day');
    clockEls.greetings = document.getElementById('greetings');

    applyTheme(settings, true);
    renderClock();
    if (clockTimerId !== null) clearInterval(clockTimerId);
    clockTimerId = setInterval(renderClock, 1000);

    renderAllLinks();
    loadWeather(false);

    // Live OS/browser theme listener (bound once)
    if (systemMediaQuery) {
      const onSystemThemeChange = function () {
        if (settings.accessibility.themeMode === 'auto' && !Store.getThemeOverride()) {
          applyTheme(settings, false);
        }
      };
      if (typeof systemMediaQuery.addEventListener === 'function') {
        systemMediaQuery.addEventListener('change', onSystemThemeChange);
      } else if (typeof systemMediaQuery.addListener === 'function') {
        systemMediaQuery.addListener(onSystemThemeChange);
      }
    }

    // Top-right Controls & Navigation
    document.getElementById('themeButton').addEventListener('click', function () {
      const currentlyDark = document.body.classList.contains('darktheme');
      Store.setThemeOverride(currentlyDark ? 'light' : 'dark');
      applyTheme(settings, false);
    });
    document.getElementById('settingsButton').addEventListener('click', openSettings);
    document.getElementById('backToHomeBtn').addEventListener('click', closeSettings);

    // Single Global Outside-Click & Escape Listeners
    document.addEventListener('click', function (ev) {
      if (openDropdownWrap && !openDropdownWrap.contains(ev.target)) {
        closeAllDropdowns();
      }
    });

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      const settingsView = document.getElementById('settingsView');
      const isSettingsOpen = settingsView && !settingsView.classList.contains('hidden');
      const tag = document.activeElement && document.activeElement.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (isSettingsOpen && !isTyping) {
        closeSettings();
      } else {
        closeAllDropdowns();
      }
    });

    bindSettingsControls();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
