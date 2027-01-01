class PowerClusterCard extends HTMLElement {
  set hass(hass) {
    this._hass = hass;
    if (!this.content) {
      this.initializeCard();
    }
    this.updateValues();
  }

  setConfig(config) {
    if (!config || !config.entity_l1) {
      throw new Error("Please provide at least entity_l1.");
    }
    this.config = {
      voltage: 230,
      breaker_l1: 16,
      breaker_l2: 16,
      breaker_l3: 16,
      breaker_controlled: 16,
      hide_unavailable_controlled: true,
      show_shadow: false,
      title_label: "TOTAL LOAD",
      l1_label: "L1",
      l2_label: "L2",
      l3_label: "L3",
      controlled_label: "OFF-PEAK",
      ...config,
    };
    this._lastLayoutKey = null;
    if (this.content) {
      this.applyShadowSetting();
      this.applyTitleLabel();
      if (this._hass) {
        this.updateValues();
      }
    }
  }

  getCardSize() {
    return 6;
  }

  escapeXml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  normalizeLabel(raw, fallback, maxChars) {
    if (typeof raw !== "string") return fallback;
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    return trimmed.length > maxChars ? trimmed.slice(0, maxChars).trim() : trimmed;
  }

  polarToCartesian(centerX, centerY, radius, angleInDegrees) {
    const angleInRadians = ((angleInDegrees - 90) * Math.PI) / 180.0;
    return {
      x: centerX + radius * Math.cos(angleInRadians),
      y: centerY + radius * Math.sin(angleInRadians),
    };
  }

  describeArc(x, y, radius, startAngle, endAngle) {
    const start = this.polarToCartesian(x, y, radius, endAngle);
    const end = this.polarToCartesian(x, y, radius, startAngle);
    const delta = (((endAngle - startAngle) % 360) + 360) % 360;
    const largeArcFlag = delta > 180 ? "1" : "0";
    return ["M", start.x, start.y, "A", radius, radius, 0, largeArcFlag, 1, end.x, end.y].join(" ");
  }

  valueToAngle(val, max) {
    if (!max || max <= 0) return -125;
    const clamped = Math.max(0, Math.min(val, max));
    return -125 + (clamped / max) * 250;
  }

  lerpColor(hexA, hexB, t) {
    const clamped = Math.max(0, Math.min(1, t));
    const a = parseInt(hexA.slice(1), 16);
    const b = parseInt(hexB.slice(1), 16);
    const r = Math.round(((a >> 16) & 255) + (((b >> 16) & 255) - ((a >> 16) & 255)) * clamped);
    const g = Math.round(((a >> 8) & 255) + (((b >> 8) & 255) - ((a >> 8) & 255)) * clamped);
    const bl = Math.round((a & 255) + ((b & 255) - (a & 255)) * clamped);
    return `rgb(${r}, ${g}, ${bl})`;
  }

  colorForRatio(ratio) {
    const yellowT = 0.8125;
    const redT = 1.0;
    if (ratio < yellowT * 0.72) {
      return this.lerpColor("#00e676", "#64dd17", ratio / (yellowT * 0.72));
    }
    if (ratio < yellowT) {
      return this.lerpColor("#64dd17", "#ffd600", (ratio - yellowT * 0.72) / (yellowT * 0.28));
    }
    if (ratio < redT - 0.04) {
      return this.lerpColor("#ffd600", "#ff3d00", (ratio - yellowT) / (redT - 0.04 - yellowT));
    }
    return "#ff1744";
  }

  renderGradientArc(cx, cy, radius, strokeWidth, steps = 96) {
    const startAngle = -125;
    const endAngle = 125;
    const span = endAngle - startAngle;
    let segments = "";

    for (let i = 0; i < steps; i++) {
      const t0 = i / steps;
      const t1 = (i + 1) / steps;
      const midRatio = (t0 + t1) * 0.5;
      const a0 = startAngle + t0 * span;
      const a1 = startAngle + t1 * span + (i === steps - 1 ? 0 : 1.1);
      const color = i >= steps - 4 ? "#ff1744" : this.colorForRatio(midRatio);
      segments += `<path d="${this.describeArc(cx, cy, radius, a0, a1)}" fill="none" stroke="${color}" stroke-width="${strokeWidth}" stroke-linecap="${i === steps - 1 ? "round" : "butt"}"/>`;
    }

    return `
      <path d="${this.describeArc(cx, cy, radius, startAngle, endAngle)}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="${strokeWidth + 3}" stroke-linecap="round"/>
      <g>${segments}</g>
    `;
  }

  generateTicks(cx, cy, radius, max, minorStep, majorLen, oddThousandLen, minorLen, oddThousandWidth, minorWidth) {
    if (!max || max <= 0) return "";
    let ticks = "";
    const step = Math.max(1, minorStep);

    for (let v = 0; v <= max; v += step) {
      const ratio = v / max;
      const isOddThousand = v > 0 && v % 1000 === 0 && Math.floor(v / 1000) % 2 === 1;
      const isEvenThousand = v > 0 && v % 2000 === 0;
      const len = isOddThousand ? oddThousandLen : isEvenThousand ? majorLen : minorLen;
      const width = isOddThousand ? oddThousandWidth : isEvenThousand ? 2.6 : minorWidth;

      const angle = this.valueToAngle(v, max);
      const outer = this.polarToCartesian(cx, cy, radius, angle);
      const inner = this.polarToCartesian(cx, cy, radius - len, angle);

      let color = "rgba(215, 230, 245, 0.65)";
      if (ratio >= 1.0) color = "rgba(255, 82, 82, 0.98)";
      else if (ratio >= 0.8125) color = "rgba(255, 224, 90, 0.95)";
      else if (isOddThousand) color = "rgba(255, 255, 255, 0.95)";
      else if (isEvenThousand) color = "rgba(240, 248, 255, 0.88)";

      ticks += `<line x1="${outer.x}" y1="${outer.y}" x2="${inner.x}" y2="${inner.y}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" />`;
    }
    return ticks;
  }

  generateMainNumbers(cx, cy, radius, max) {
    if (!max || max <= 0) return "";
    const maxK = Math.floor(max / 1000);
    const marks = [];
    for (let k = 0; k <= maxK; k += 2) {
      marks.push(k);
    }
    if (marks[marks.length - 1] !== maxK && maxK > 0) {
      marks.push(maxK);
    }

    return marks
      .map((k) => {
        const val = k * 1000;
        const ratio = val / max;
        const angle = this.valueToAngle(val, max);
        const pt = this.polarToCartesian(cx, cy, radius, angle);
        const colorAttr = ratio >= 1.0 ? 'fill="#ff5252"' : ratio >= 0.8125 ? 'fill="#ffd54f"' : "";
        return `<text x="${pt.x.toFixed(1)}" y="${(pt.y + 6.5).toFixed(1)}" class="tick-text" font-size="19" ${colorAttr}>${this.escapeXml(k)}</text>`;
      })
      .join("");
  }

  updateArcMarker(elId, value, max, radius) {
    const el = this.content.getElementById(elId);
    if (!el) return;
    const angle = this.valueToAngle(value, max);
    const tip = this.polarToCartesian(300, 290, radius, angle);
    const rot = angle + 180;
    el.setAttribute("transform", `translate(${tip.x.toFixed(2)}, ${tip.y.toFixed(2)}) rotate(${rot.toFixed(2)})`);
  }

  applyShadowSetting() {
    if (!this.content) return;
    const svg = this.content.getElementById("gauge-svg");
    const showArtifacts = Boolean(this.config && this.config.show_shadow);
    if (svg) {
      svg.classList.toggle("show-artifacts", showArtifacts);
    }
  }

  applyTitleLabel() {
    if (!this.content || !this.config) return;
    const titleEl = this.content.getElementById("title-label");
    if (!titleEl) return;
    const titleText = this.normalizeLabel(this.config.title_label, "TOTAL LOAD", 18).toUpperCase();
    const titleSize = titleText.length > 14 ? 14.5 : titleText.length > 10 ? 16.5 : 18;
    titleEl.setAttribute("font-size", String(titleSize));
    titleEl.textContent = titleText;
  }

  initializeCard() {
    const shadow = this.shadowRoot || this.attachShadow({ mode: "open" });

    shadow.innerHTML = `
      <style>
        :host { display: block; }
        ha-card {
          background: transparent;
          box-shadow: none;
          filter: none;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 6px;
        }
        svg {
          width: 100%;
          max-width: 560px;
          height: auto;
          font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          user-select: none;
          overflow: hidden;
          filter: none;
        }
        svg.show-artifacts {
          overflow: visible;
        }
        svg:not(.show-artifacts) .ghost-artifacts {
          display: none;
        }
        svg:not(.show-artifacts) .main-dial-group {
          clip-path: url(#clip-main-dial);
        }
        .needle, .sub-needle, .arc-marker {
          transition: transform 0.6s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .digital-text {
          fill: #ffffff;
          font-family: 'Segoe UI', Roboto, sans-serif;
          font-weight: 700;
          text-anchor: middle;
        }
        .side-box {
          fill: rgba(5, 9, 13, 0.94);
          stroke-width: 1.25;
        }
        .side-label {
          font-size: 10.5px;
          font-weight: 800;
          text-anchor: middle;
          letter-spacing: 0.9px;
        }
        .side-value {
          fill: #ffffff;
          font-size: 15.5px;
          font-weight: 700;
          text-anchor: middle;
        }
        .unit-text {
          fill: #7cc4ff;
          font-weight: 700;
          text-anchor: middle;
          letter-spacing: 1.5px;
        }
        .scale-text {
          fill: #90a4ae;
          font-weight: 700;
          text-anchor: middle;
          letter-spacing: 1.2px;
        }
        .label-text {
          fill: #f4f8fb;
          text-anchor: middle;
          font-weight: 800;
          letter-spacing: 0.7px;
        }
        .tick-text {
          fill: #eef4f8;
          font-weight: 700;
          text-anchor: middle;
        }
      </style>
      <ha-card>
        <svg viewBox="0 0 600 695" id="gauge-svg">
          <defs>
            <clipPath id="clip-main-dial">
              <circle cx="300" cy="290" r="283"/>
            </clipPath>
            <clipPath id="clip-sub-dial">
              <circle cx="0" cy="0" r="69"/>
            </clipPath>
            <linearGradient id="chrome-ring" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#e3ebf2"/>
              <stop offset="18%" stop-color="#586673"/>
              <stop offset="45%" stop-color="#14191f"/>
              <stop offset="72%" stop-color="#9aa9b8"/>
              <stop offset="100%" stop-color="#2c353f"/>
            </linearGradient>
            <radialGradient id="dial-bg" cx="50%" cy="42%" r="58%">
              <stop offset="0%" stop-color="#182028"/>
              <stop offset="62%" stop-color="#0a0e13"/>
              <stop offset="100%" stop-color="#040608"/>
            </radialGradient>
            <linearGradient id="needle-ice" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="45%" stop-color="#9be7ff"/>
              <stop offset="100%" stop-color="#1e88e5"/>
            </linearGradient>
            <linearGradient id="needle-warm" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#fff3e0"/>
              <stop offset="50%" stop-color="#ff7043"/>
              <stop offset="100%" stop-color="#d84315"/>
            </linearGradient>
            <linearGradient id="glass-reflection" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
              <stop offset="35%" stop-color="#ffffff" stop-opacity="0.03"/>
              <stop offset="65%" stop-color="#ffffff" stop-opacity="0.0"/>
            </linearGradient>
            <radialGradient id="hub-chrome" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stop-color="#ffffff"/>
              <stop offset="35%" stop-color="#78909c"/>
              <stop offset="80%" stop-color="#1c242b"/>
              <stop offset="100%" stop-color="#090c0f"/>
            </radialGradient>
          </defs>

          <!-- Kapcsolható külső/alsó átfedő kör-maradványok (show_shadow: true esetén látszanak) -->
          <g class="ghost-artifacts" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="4" pointer-events="none">
            <circle cx="300" cy="290" r="292"/>
            <circle cx="150" cy="542" r="76"/>
            <circle cx="300" cy="590" r="76"/>
            <circle cx="450" cy="542" r="76"/>
          </g>

          <g class="main-dial-group">
            <circle cx="300" cy="290" r="282" fill="url(#chrome-ring)"/>
            <circle cx="300" cy="290" r="271" fill="#090c10"/>
            <circle cx="300" cy="290" r="265" fill="url(#chrome-ring)" opacity="0.55"/>
            <circle cx="300" cy="290" r="258" fill="url(#dial-bg)"/>

            ${this.renderGradientArc(300, 290, 230, 15, 96)}

            <g id="main-ticks"></g>
            <g id="main-numbers"></g>

            <g id="marker-min" class="arc-marker" style="display: none;">
              <polygon points="0,0 -7.5,-14 7.5,-14" fill="#29b6f6" stroke="#08121a" stroke-width="1.2"/>
            </g>
            <g id="marker-max" class="arc-marker" style="display: none;">
              <polygon points="0,0 -7.5,-14 7.5,-14" fill="#ff5252" stroke="#1a0808" stroke-width="1.2"/>
            </g>

            <text x="300" y="196" id="title-label" class="label-text" font-size="18" fill="#90a4ae"></text>
            <text x="300" y="218" class="scale-text" font-size="13">×1000 W</text>

            <g id="daily-min-box" style="display: none;">
              <rect x="128" y="264" width="76" height="52" rx="8" class="side-box" stroke="rgba(41,182,246,0.65)"/>
              <text x="166" y="281" class="side-label" fill="#4fc3f7">MIN</text>
              <text x="166" y="305" id="val-daily-min" class="side-value">0 W</text>
            </g>

            <rect x="218" y="366" width="164" height="62" rx="10" fill="rgba(5,9,13,0.92)" stroke="rgba(255,255,255,0.16)" stroke-width="1.2"/>
            <text x="300" y="403" id="val-total" class="digital-text" font-size="35">0</text>
            <text x="300" y="422" class="unit-text" font-size="13">WATT</text>

            <g id="daily-max-box" style="display: none;">
              <rect x="396" y="264" width="76" height="52" rx="8" class="side-box" stroke="rgba(255,82,82,0.65)"/>
              <text x="434" y="281" class="side-label" fill="#ff8a80">MAX</text>
              <text x="434" y="305" id="val-daily-max" class="side-value">0 W</text>
            </g>

            <g id="needle-total" class="needle" transform="rotate(-125, 300, 290)">
              <polygon points="293,290 300,52 307,290" fill="url(#needle-ice)"/>
            </g>
            <circle cx="300" cy="290" r="23" fill="url(#hub-chrome)" stroke="#cfd8dc" stroke-width="1.5"/>
            <circle cx="300" cy="290" r="7.5" fill="#0d1217"/>

            <path d="M 44,242 A 256,256 0 0,1 556,242 A 380,150 0 0,1 44,242 Z" fill="url(#glass-reflection)" pointer-events="none"/>
          </g>

          <g id="sub-gauges"></g>
        </svg>
      </ha-card>
    `;
    this.content = shadow;
    this.applyShadowSetting();
    this.applyTitleLabel();
  }

  getSubLabelFontSize(text) {
    if (text.length <= 3) return 18;
    if (text.length <= 6) return 13.5;
    if (text.length <= 9) return 11;
    return 9.5;
  }

  renderSubGauge(id, label, cx, cy, maxVal) {
    const subTicks = this.generateTicks(0, 0, 45.5, maxVal, 200, 7.5, 11.5, 4, 2.2, 0.9);
    const fontSize = this.getSubLabelFontSize(label);
    const labelY = label.length <= 3 ? -21 : -23;
    const clipAttr = this.config && this.config.show_shadow ? "" : 'clip-path="url(#clip-sub-dial)"';

    return `
      <g transform="translate(${cx}, ${cy})">
        <g ${clipAttr}>
          <circle cx="0" cy="0" r="68" fill="url(#chrome-ring)"/>
          <circle cx="0" cy="0" r="62" fill="url(#dial-bg)"/>

          ${this.renderGradientArc(0, 0, 50, 6.5, 64)}
          ${subTicks}

          <text x="0" y="${labelY}" id="label-${this.escapeXml(id)}" class="label-text" font-size="${fontSize}"></text>

          <rect x="-42" y="24" width="84" height="24" rx="6" fill="rgba(5,9,13,0.94)" stroke="rgba(255,255,255,0.18)" stroke-width="1"/>
          <text x="0" y="41" id="val-${this.escapeXml(id)}" class="digital-text" font-size="13.5">0 W</text>

          <g id="needle-${this.escapeXml(id)}" class="sub-needle" transform="rotate(-125, 0, 0)">
            <polygon points="-2.6,0 0,-45 2.6,0" fill="url(#needle-warm)"/>
          </g>
          <circle cx="0" cy="0" r="7" fill="url(#hub-chrome)"/>

          <path d="M -56,-14 A 58,58 0 0,1 56,-14 A 84,30 0 0,1 -56,-14 Z" fill="url(#glass-reflection)" pointer-events="none"/>
        </g>
      </g>
    `;
  }

  isEntityAvailable(entityId) {
    if (!this._hass || !entityId) return false;
    const stateObj = this._hass.states[entityId];
    if (!stateObj) return false;
    const raw = String(stateObj.state ?? "").trim().toLowerCase();
    if (!raw || raw === "unknown" || raw === "unavailable" || raw === "none") return false;
    return !Number.isNaN(parseFloat(raw));
  }

  getNumericValue(entityId) {
    if (!this.isEntityAvailable(entityId)) return 0;
    return parseFloat(this._hass.states[entityId].state);
  }

  getBreakerMax(breakerConfig, voltage) {
    const amps = Number.isFinite(parseFloat(breakerConfig)) ? parseFloat(breakerConfig) : 16;
    const volts = Number.isFinite(parseFloat(voltage)) ? parseFloat(voltage) : 230;
    return amps * volts * 1.13;
  }

  syncLayoutAndScales(visibleGauges, totalMax) {
    const showArtifacts = Boolean(this.config && this.config.show_shadow);
    const gaugeKey = visibleGauges.map((g) => `${g.id}:${Math.round(g.max)}:${g.label}`).join("|");
    const layoutKey = `${gaugeKey}|${Math.round(totalMax)}|${showArtifacts}`;
    if (this._lastLayoutKey === layoutKey) return;
    this._lastLayoutKey = layoutKey;

    const mainTicksEl = this.content.getElementById("main-ticks");
    const mainNumbersEl = this.content.getElementById("main-numbers");
    if (mainTicksEl) {
      mainTicksEl.innerHTML = this.generateTicks(300, 290, 221, totalMax, 200, 14, 21, 7, 3.2, 1.15);
    }
    if (mainNumbersEl) {
      mainNumbersEl.innerHTML = this.generateMainNumbers(300, 290, 184, totalMax);
    }

    const container = this.content.getElementById("sub-gauges");
    if (!container) return;

    const count = visibleGauges.length;
    if (count === 0) {
      container.innerHTML = "";
      return;
    }

    const coordsByCount = {
      1: [[300, 560]],
      2: [[195, 560], [405, 560]],
      3: [[150, 542], [300, 590], [450, 542]],
      4: [[105, 510], [235, 588], [365, 588], [495, 510]],
    };
    const coords = coordsByCount[count] || coordsByCount[4];

    container.innerHTML = visibleGauges
      .map((g, idx) => {
        const [cx, cy] = coords[idx];
        return this.renderSubGauge(g.id, g.label, cx, cy, g.max);
      })
      .join("");

    for (const g of visibleGauges) {
      const labelEl = this.content.getElementById(`label-${g.id}`);
      if (labelEl) {
        labelEl.textContent = g.label;
      }
    }
  }

  updateValues() {
    if (!this.content || !this.config) return;

    const voltage = Number.isFinite(parseFloat(this.config.voltage)) ? parseFloat(this.config.voltage) : 230;
    const labels = {
      l1: this.normalizeLabel(this.config.l1_label, "L1", 6).toUpperCase(),
      l2: this.normalizeLabel(this.config.l2_label, "L2", 6).toUpperCase(),
      l3: this.normalizeLabel(this.config.l3_label, "L3", 6).toUpperCase(),
      controlled: this.normalizeLabel(this.config.controlled_label, "OFF-PEAK", 11),
    };

    const gauges = [];
    const hasL2 = Boolean(this.config.entity_l2);
    const hasL3 = Boolean(this.config.entity_l3);
    const hasControlledConfig = Boolean(this.config.entity_controlled);
    const controlledAvailable = hasControlledConfig && this.isEntityAvailable(this.config.entity_controlled);
    const showControlled =
      hasControlledConfig && (this.config.hide_unavailable_controlled === false ? true : controlledAvailable);

    const anySubGaugeVisible = hasL2 || hasL3 || showControlled;

    if (anySubGaugeVisible) {
      gauges.push({
        id: "l1",
        label: labels.l1,
        value: this.getNumericValue(this.config.entity_l1),
        max: this.getBreakerMax(this.config.breaker_l1, voltage),
      });
      if (hasL2) {
        gauges.push({
          id: "l2",
          label: labels.l2,
          value: this.getNumericValue(this.config.entity_l2),
          max: this.getBreakerMax(this.config.breaker_l2, voltage),
        });
      }
      if (hasL3) {
        gauges.push({
          id: "l3",
          label: labels.l3,
          value: this.getNumericValue(this.config.entity_l3),
          max: this.getBreakerMax(this.config.breaker_l3, voltage),
        });
      }
      if (showControlled) {
        gauges.push({
          id: "controlled",
          label: labels.controlled,
          value: this.getNumericValue(this.config.entity_controlled),
          max: this.getBreakerMax(this.config.breaker_controlled, voltage),
        });
      }
    }

    const activeInputs = anySubGaugeVisible
      ? gauges
      : [
          {
            id: "l1",
            label: labels.l1,
            value: this.getNumericValue(this.config.entity_l1),
            max: this.getBreakerMax(this.config.breaker_l1, voltage),
          },
        ];

    const totalValue = activeInputs.reduce((sum, g) => sum + g.value, 0);
    const totalMax = activeInputs.reduce((sum, g) => sum + g.max, 0);

    this.syncLayoutAndScales(gauges, totalMax);

    const valTotal = this.content.getElementById("val-total");
    const needleTotal = this.content.getElementById("needle-total");
    if (valTotal) valTotal.textContent = `${Math.round(totalValue)}`;
    if (needleTotal) {
      needleTotal.setAttribute("transform", `rotate(${this.valueToAngle(totalValue, totalMax)}, 300, 290)`);
    }

    const hasDailyMin = Boolean(this.config.entity_daily_min) && this.isEntityAvailable(this.config.entity_daily_min);
    const hasDailyMax = Boolean(this.config.entity_daily_max) && this.isEntityAvailable(this.config.entity_daily_max);

    const minBox = this.content.getElementById("daily-min-box");
    const minMarker = this.content.getElementById("marker-min");
    const minValEl = this.content.getElementById("val-daily-min");
    if (minBox && minMarker) {
      if (hasDailyMin) {
        const minVal = this.getNumericValue(this.config.entity_daily_min);
        minBox.style.display = "";
        minMarker.style.display = "";
        if (minValEl) minValEl.textContent = `${Math.round(minVal)} W`;
        this.updateArcMarker("marker-min", minVal, totalMax, 237.5);
      } else {
        minBox.style.display = "none";
        minMarker.style.display = "none";
      }
    }

    const maxBox = this.content.getElementById("daily-max-box");
    const maxMarker = this.content.getElementById("marker-max");
    const maxValEl = this.content.getElementById("val-daily-max");
    if (maxBox && maxMarker) {
      if (hasDailyMax) {
        const maxVal = this.getNumericValue(this.config.entity_daily_max);
        maxBox.style.display = "";
        maxMarker.style.display = "";
        if (maxValEl) maxValEl.textContent = `${Math.round(maxVal)} W`;
        this.updateArcMarker("marker-max", maxVal, totalMax, 237.5);
      } else {
        maxBox.style.display = "none";
        maxMarker.style.display = "none";
      }
    }

    for (const g of gauges) {
      const valEl = this.content.getElementById(`val-${g.id}`);
      const needleEl = this.content.getElementById(`needle-${g.id}`);
      if (valEl) valEl.textContent = `${Math.round(g.value)} W`;
      if (needleEl) {
        needleEl.setAttribute("transform", `rotate(${this.valueToAngle(g.value, g.max)}, 0, 0)`);
      }
    }
  }
}

customElements.define("power-cluster-card", PowerClusterCard);
