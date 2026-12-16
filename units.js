// Rechnet Mengenangaben ("2 EL", "4 Stück", "1/2 Packung") in Gramm bzw. ml um - nur für die
// Nährwerte. Angezeigt wird immer die Angabe aus dem Rezept.
// Genutzt von index.html, scripts/export-to-obsidian.mjs und scripts/add-recipe.mjs.
(function (root) {
  // Gramm je Einheit, wenn für die Zutat nichts Eigenes hinterlegt ist.
  // Stück, Packung usw. haben bewusst keinen Standardwert: die hängen von der Zutat ab.
  var DEFAULTS = { el: 15, tl: 5, prise: 0.5, tropfen: 0.05, spritzer: 3, schuss: 10, klecks: 30 };

  // Der erste Treffer gewinnt, speziellere Namen stehen deshalb vorne.
  var TABLE = [
    [/^(dill|schnittlauch|petersilie)/, { el: 3, tl: 1 }],
    [/gewürzgurke/, { st: 30 }],
    [/otello|keks/, { st: 10 }],
    [/gurke/, { st: 400 }],
    [/frühlingszwiebel/, { st: 15 }],
    [/zwiebel/, { st: 90 }],
    [/knoblauch/, { st: 4, zehe: 4 }],
    [/zitronensaft/, { zitrone: 40, el: 10, tl: 4 }],
    [/^zitrone/, { st: 80 }],
    [/limettensaft/, { el: 10, tl: 4 }],
    [/öl\b/, { el: 10, tl: 4, ml: 0.92 }],
    [/^eigelb/, { st: 20 }],
    [/^(ei|eier)$/, { st: 60 }],
    [/zucchini/, { st: 200 }],
    [/^paprika$/, { st: 150 }],
    [/^karotte|^möhre/, { st: 80 }],
    [/^apfel/, { st: 150 }],
    [/^tomate$/, { st: 100 }],
    [/ingwer/, { st: 15, cm: 5 }],
    [/eisbergsalat|^salat$/, { st: 500, kopf: 500 }],
    [/salatblätter/, { st: 10, blatt: 10 }],
    [/reispapier/, { st: 10, blatt: 10 }],
    [/backpulver/, { tl: 4, el: 12, st: 15, packung: 15 }],
    [/vanille ?zucker/, { st: 8, packung: 8 }],
    [/paradiescreme/, { st: 74, packung: 74 }],
    [/burgerbrötchen|toastbrötchen/, { st: 80 }],
    [/burgerkäse/, { st: 20, scheibe: 20 }],
    [/bacon/, { st: 12, scheibe: 12 }],
    [/^wraps?$/, { st: 62 }],
    [/passierte tomaten/, { packung: 500 }],
    [/butter/, { st: 20, el: 14, tl: 5 }],
    [/kakao/, { el: 8, tl: 3 }],
    [/erythrit/, { el: 12, tl: 4 }],
    [/zucker/, { el: 15, tl: 5 }],
    [/mehl|stärke/, { el: 10, tl: 3 }],
    [/gemüsebrühe/, { el: 12, tl: 4 }],
    [/tomatenmark/, { el: 15, tl: 6 }],
    [/kaffee/, { el: 6, tl: 2 }],
    [/senf/, { el: 15, tl: 6 }],
    [/frischkäse/, { el: 20, tl: 10 }],
  ];

  var UNITS = [
    [/^(kg|kilo)/, 'kg'], [/^g\b|^gramm/, 'g'], [/^ml\b/, 'ml'], [/^(l|liter)\b/, 'l'],
    [/^(el\b|esslöffel)/, 'el'], [/^(tl\b|teelöffel)/, 'tl'], [/^(prisen?|priese)/, 'prise'],
    [/^(stück|stck|stk|st\b)/, 'st'], [/^zehen?/, 'zehe'], [/^scheiben?/, 'scheibe'],
    [/^(packung|packungen|päckchen|pck|pkg|tüte|beutel)/, 'packung'], [/^(kopf|köpfe)/, 'kopf'],
    [/^(blatt|blätter)/, 'blatt'], [/^tropfen/, 'tropfen'], [/^spritzer/, 'spritzer'],
    [/^schuss/, 'schuss'], [/^klecks/, 'klecks'], [/^cm\b/, 'cm'], [/^zitronen?\b/, 'zitrone'],
  ];

  var FRACTIONS = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75 };

  function readNumber(s) {
    var m;
    if ((m = s.match(/^(\d+)\s+(\d+)\/(\d+)/))) return [+m[1] + m[2] / m[3], m[0].length];
    if ((m = s.match(/^(\d+)\/(\d+)/))) return [m[1] / m[2], m[0].length];
    if ((m = s.match(/^(\d*)\s*([½⅓⅔¼¾])/))) return [(+m[1] || 0) + FRACTIONS[m[2]], m[0].length];
    if ((m = s.match(/^\d+(\.\d+)?/))) return [parseFloat(m[0]), m[0].length];
    if ((m = s.match(/^(ein|eine|einen)\b/))) return [1, m[0].length];
    return null;
  }

  function baseName(n) { return String(n || '').toLowerCase().replace(/\s*\(.*?\)/g, '').trim(); }

  // Ergebnis: Gramm/ml, oder null wenn die Angabe nicht umgerechnet werden kann.
  function gramsOf(amount, name) {
    var s = String(amount == null ? '' : amount).toLowerCase().trim().replace(/,/g, '.').replace(/^(ca\.?|etwa)\s*/, '');
    if (!s || s === '-') return null;
    var factor = 1, num = null, n;
    if ((n = readNumber(s))) {
      num = n[0]; s = s.slice(n[1]).trim();
      var range = s.match(/^[-–]\s*/);
      if (range) {
        var second = readNumber(s.slice(range[0].length));
        if (second) { num = (num + second[0]) / 2; s = s.slice(range[0].length + second[1]).trim(); }
      }
    }
    var size;
    if ((size = s.match(/^(gehäufte?r?|gute?r?)(?=\s|$)\s*/))) { factor = 1.4; s = s.slice(size[0].length); }
    else if ((size = s.match(/^(kleine[rsn]?)(?=\s|$)\s*/))) { factor = 0.75; s = s.slice(size[0].length); if (!s) s = 'stück'; }
    else if ((size = s.match(/^(große[rsn]?)(?=\s|$)\s*/))) { factor = 1.33; s = s.slice(size[0].length); if (!s) s = 'stück'; }

    var unit = null;
    for (var i = 0; i < UNITS.length; i++) if (UNITS[i][0].test(s)) { unit = UNITS[i][1]; break; }
    if (!unit) {
      if (s && !/^[(+]/.test(s)) return null; // unbekannte Einheit: lieber nichts raten
      if (num === null) return null;
      unit = 'st';
    }
    if (num === null) num = 1;
    num *= factor;

    if (unit === 'g') return num;
    if (unit === 'kg') return num * 1000;

    var key = baseName(name), own = {};
    for (var j = 0; j < TABLE.length; j++) if (TABLE[j][0].test(key)) { own = TABLE[j][1]; break; }
    if (unit === 'ml') return num * (own.ml || 1);
    if (unit === 'l') return num * 1000 * (own.ml || 1);
    var per = own[unit] != null ? own[unit] : DEFAULTS[unit];
    return per == null ? null : num * per;
  }

  root.gramsOf = gramsOf;
  if (typeof module !== 'undefined' && module.exports) module.exports = { gramsOf: gramsOf };
})(typeof window !== 'undefined' ? window : globalThis);
