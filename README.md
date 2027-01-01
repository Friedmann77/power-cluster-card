# Power Cluster Card

Custom Home Assistant Lovelace card featuring an SVG tachometer-style power dashboard.

![Power Cluster Card](images/power-cluster-card.jpg)

## Features

* **Calculated total:** main gauge value and maximum are derived from the sum of visible sub-gauges.
* **Dynamic layout:** only `entity_l1` is required; `L2`, `L3`, and the controlled circuit (`entity_controlled`) appear based on configured/available entities.
* **Automatic scaling:** maximum is calculated from `voltage` and breaker ratings (`breaker_*`), defaulting to `230 V` and `16 A`.
* **Daily MIN / MAX:** optional `entity_daily_min` and `entity_daily_max` sensors with outer triangular arc markers and inner digital readouts.
* **Labels & `show_shadow`:** custom labels (`title_label`, `l1_label`, `l2_label`, `l3_label`, `controlled_label`) and toggleable unclipped outer/bottom ring layers (`show_shadow`, default: `false`).

## Installation

### Marketplace (Custom repository)

1. Marketplace → **Custom repositories** → add the repository URL, category: **Dashboard**.
2. Install, then refresh (`Ctrl + F5` / clear app cache).

### Manual installation

1. Copy `power-cluster-card.js` to `/config/www/community/power-cluster-card/power-cluster-card.js`.
2. **Settings → Dashboards → ⋮ → Resources**: `/local/community/power-cluster-card/power-cluster-card.js?v=1.0.0` (JavaScript module).

## Configuration

| Key | Type | Default | Description |
| --- | --- | --- | --- |
| `entity_l1` | string | *required* | L1 power sensor (W). |
| `entity_l2` | string | - | L2 power sensor (W). |
| `entity_l3` | string | - | L3 power sensor (W). |
| `entity_controlled` | string | - | Controlled circuit power sensor (W). |
| `entity_daily_min` | string | - | Daily minimum sensor (W). |
| `entity_daily_max` | string | - | Daily maximum sensor (W). |
| `voltage` | number | `230` | Nominal voltage (V). |
| `breaker_l1` | number | `16` | L1 breaker rating (A). |
| `breaker_l2` | number | `16` | L2 breaker rating (A). |
| `breaker_l3` | number | `16` | L3 breaker rating (A). |
| `breaker_controlled` | number | `16` | Controlled circuit breaker rating (A). |
| `hide_unavailable_controlled` | boolean | `true` | Hide the controlled gauge when unavailable. |
| `title_label` | string | `"TOTAL LOAD"` | Main gauge label. |
| `l1_label` | string | `"L1"` | L1 label. |
| `l2_label` | string | `"L2"` | L2 label. |
| `l3_label` | string | `"L3"` | L3 label. |
| `controlled_label` | string | `"OFF-PEAK"` | Controlled gauge label. |
| `show_shadow` | boolean | `false` | Show unclipped outer/bottom overlapping ring layers. |

## Example

```yaml
type: custom:power-cluster-card
voltage: 230
breaker_l1: 16
breaker_l2: 16
breaker_l3: 16
breaker_controlled: 16
entity_l1: sensor.phase_l1_w
entity_l2: sensor.phase_l2_w
entity_l3: sensor.phase_l3_w
entity_controlled: sensor.controlled_w
entity_daily_min: sensor.daily_min_power_w
entity_daily_max: sensor.daily_max_power_w
title_label: TOTAL LOAD
controlled_label: OFF-PEAK
show_shadow: false
```

## License

[MIT](LICENSE)

## Support

If you find this card useful, you can support its development on [Ko-fi](https://ko-fi.com/friedmann77) or via [PayPal](https://www.paypal.me/friedmann77).
