# Power Cluster Card

Egyéni Home Assistant Lovelace kártya SVG-alapú, fordulatszámmérő-stílusú teljesítmény-műszerfallal.

![Power Cluster Card](images/power-cluster-card.jpg)

## Funkciók

* **Számított összesítés:** a fő műszer értéke és maximuma a látható kisműszerek összegéből adódik.
* **Dinamikus elrendezés:** csak az `entity_l1` kötelező; az `L2`, `L3` és a vezérelt (`entity_controlled`) óra a megadott/elérhető entitások alapján jelenik meg.
* **Automatikus skálázás:** a maximum a megadott feszültség (`voltage`) és kismegszakító-értékek (`breaker_*`) alapján számolódik (alapértelmezett: `230 V`, `16 A`).
* **Napi MIN / MAX:** opcionális `entity_daily_min` és `entity_daily_max` entitások külső háromszög jelölőkkel és belső digitális kijelzőkkel.
* **Feliratok és `show_shadow`:** egyedi címkék (`title_label`, `l1_label`, `l2_label`, `l3_label`, `controlled_label`) és kapcsolható vágás/átfedés-megjelenítés (`show_shadow`, alapértelmezett: `false`).

## Telepítés

### Marketplace (Custom repository)

1. Marketplace → **Custom repositories** → add meg a tárház URL-jét, kategória: **Dashboard**.
2. Telepítsd, majd frissíts (`Ctrl + F5` / app cache törlése).

### Kézi telepítés

1. Másold a `power-cluster-card.js` fájlt ide: `/config/www/community/power-cluster-card/power-cluster-card.js`.
2. **Beállítások → Dashboardok → ⋮ → Erőforrások**: `/local/community/power-cluster-card/power-cluster-card.js?v=1.0.0` (JavaScript module).

## Konfiguráció

| Kulcs | Típus | Alapértelmezett | Leírás |
| --- | --- | --- | --- |
| `entity_l1` | string | *kötelező* | L1 teljesítmény (W). |
| `entity_l2` | string | - | L2 teljesítmény (W). |
| `entity_l3` | string | - | L3 teljesítmény (W). |
| `entity_controlled` | string | - | Vezérelt áramkör teljesítménye (W). |
| `entity_daily_min` | string | - | Napi minimum (W). |
| `entity_daily_max` | string | - | Napi maximum (W). |
| `voltage` | number | `230` | Feszültség (V). |
| `breaker_l1` | number | `16` | L1 kismegszakító (A). |
| `breaker_l2` | number | `16` | L2 kismegszakító (A). |
| `breaker_l3` | number | `16` | L3 kismegszakító (A). |
| `breaker_controlled` | number | `16` | Vezérelt kismegszakító (A). |
| `hide_unavailable_controlled` | boolean | `true` | Elrejti a vezérelt órát, ha nem elérhető. |
| `title_label` | string | `"TOTAL LOAD"` | Fő műszer felirata. |
| `l1_label` | string | `"L1"` | L1 felirata. |
| `l2_label` | string | `"L2"` | L2 felirata. |
| `l3_label` | string | `"L3"` | L3 felirata. |
| `controlled_label` | string | `"OFF-PEAK"` | Vezérelt óra felirata. |
| `show_shadow` | boolean | `false` | Vágás nélküli külső/alsó átfedő kör-rétegek. |

## Példa

```yaml
type: custom:power-cluster-card
voltage: 230
breaker_l1: 16
breaker_l2: 16
breaker_l3: 16
breaker_controlled: 16
entity_l1: sensor.fazis_l1_w
entity_l2: sensor.fazis_l2_w
entity_l3: sensor.fazis_l3_w
entity_controlled: sensor.vezerelt_w
entity_daily_min: sensor.mai_min_fogyasztas_w
entity_daily_max: sensor.mai_max_fogyasztas_w
title_label: TOTAL LOAD
controlled_label: Vezérelt
show_shadow: false
```

## Licenc

[MIT](LICENSE)

## Támogatás

Ha hasznosnak találod a kártyát, a fejlesztést a [Ko-fi](https://ko-fi.com/friedmann77) oldalon vagy [PayPal-on](https://www.paypal.me/friedmann77) keresztül támogathatod.
