/* Typed questions for the Pecos example: a small, fixed grammar (no language model, nothing sent anywhere).
 *
 * parse(text) turns an English sentence into {intent, site, sites[], reads[], volume_mgd, period, subbasin, missing[], assumed[]}. It is a pure function.
 * mount(el, api) shows the chat under the map. The page repeats what it understood, ASKS when a piece is missing (which site, how much), and DECLINES when no run
 * exists for the request. Numbers come only from window.PECOS_RESULTS (made by bench/make_pecos_results.py from the finished runs); a request with no run behind it is
 * declined and the runs that exist are listed. A language model could later turn free text into the same object; it would still not produce any number. */
(function (root) {
  'use strict';
  var MGD = 0.0438126;                                   // m3/s in one million gallons per day
  /* TWO SETS OF RUNS ("eras"), the same 14 scenarios each: the recent years 2022-2025 (the default: the effect of a release today, on a very low river) and 2003-2009 (the earlier set).
     A question that names no years is read as the recent set and says so; a question that names years (2003 to 2009, 2022 to 2025) or "earlier" / "recent" picks the set. */
  var ERA_LABEL = { recent: '2022–2025', early: '2003–2009' }, DRY_YEAR = { recent: 2024, early: 2003 };
  var PERIODS = { all: 'all year, every year', dry: 'the driest year only', summer: 'June to September only' };
  function periodText(period, era) { return period === 'dry' ? 'the dry year ' + DRY_YEAR[era || 'recent'] + ' only' : PERIODS[period]; }
  var EXAMPLES = ['Release 4.2 MGD at site A', 'Compare sites A, B and C at 10 MGD', 'How far does the water go from site A?', 'Release 10 MGD at km 100', 'How many dry days would 4.2 MGD at site A leave at Girvin?', 'What can I ask?'];
  var READ_KEY = { A: 'A_Orla', B: 'B_Pecos', C: 'C_Girvin', dam: 'RedBluff', sheffield: 'Sheffield', mouth: 'mouth' };
  function RUNS() { return (root.PECOS_RESULTS && root.PECOS_RESULTS.runs) || []; }
  function runKey(r) { return Object.keys(r.mgd).sort().join(''); }
  function dispId(id) { var r = RUNS().filter(function (x) { return x.id === id; })[0]; return r ? r.name + ' · ' + ERA_LABEL[r.era] : id; }
  function eraInfo(era) { return ((root.PECOS_RESULTS && root.PECOS_RESULTS.eras) || []).filter(function (e) { return e.key === era; })[0] || {}; }
  function findRun(sites, vol, period, era) {            // the run with exactly these sites, each releasing `vol` MGD, on this schedule, in this set of years
    return RUNS().filter(function (r) { return r.era === (era || 'recent') && runKey(r) === sites.slice().sort().join('') && r.schedule === period && Object.keys(r.mgd).every(function (k) { return Math.abs(r.mgd[k] - vol) < 0.005; }); })[0];
  }
  function volumesFor(sites, period, era) {
    return RUNS().filter(function (r) { return r.era === (era || 'recent') && runKey(r) === sites.slice().sort().join('') && r.schedule === period; }).map(function (r) { return r.mgd[Object.keys(r.mgd)[0]]; }).sort(function (a, b) { return a - b; });
  }
  var SITE_PATTERNS = [                                  // tag: A, B, C, or a key of the reference points
    ['A', /\bsite\s*a\b|\borla\b|\bsalt creek\b/g], ['B', /\bsite\s*b\b|\bbarstow\b|\bpecos\b(?!\s*(river|model|watershed|basin|case|example))/g],
    ['C', /\bsite\s*c\b|\bgirvin\b/g], ['dam', /\bred bluff\b|\bthe dam\b|\bdam\b/g], ['sheffield', /\bsheffield\b/g], ['mouth', /\brio grande\b|\bmouth\b/g]];

  function norm(s) { return ' ' + String(s).toLowerCase().replace(/[,;:!?()"]/g, ' ').replace(/\.(?!\d)/g, ' ').replace(/\s+/g, ' ') + ' '; }
  function mentions(t) {
    var out = [];
    SITE_PATTERNS.forEach(function (sp) { var re = new RegExp(sp[1].source, 'g'), m; while ((m = re.exec(t))) out.push({ tag: sp[0], at: m.index }); });
    out.sort(function (a, b) { return a.at - b.at; });
    return out.filter(function (m, i) { return i === 0 || m.tag !== out[i - 1].tag; });
  }
  function number(t, units) {                            // [value, unit] for the first "number unit" found
    var re = /(\d+(?:\.\d+)?)\s*(mgd|mgal\/d|million gallons(?: per day| a day| daily)?|m3\/s|m\^3\/s|m³\/s|cms|cubic met(?:er|re)s? per second|barrels? (?:per|a|each) day|bbl\/d|bpd|b\/d|acre[- ]?(?:feet|foot|ft) (?:per|a) year|acre[- ]?(?:feet|ft)\/y\w*|af\/y\w*|afy)/, m = re.exec(t);
    if (!m) return null;
    return [parseFloat(m[1]), /mgd|mgal|million/.test(m[2]) ? 'mgd' : /barrel|bbl|bpd|b\/d/.test(m[2]) ? 'bpd' : /acre|af/.test(m[2]) ? 'afy' : 'm3s'];
  }

  /* SPANISH. A fixed phrase map from Spanish to the English grammar below (no translation model, nothing sent anywhere): the same parser then reads the result. It covers the
     questions of this page: release a volume at a site, compare sites, what reaches a gauge, the periods, which runs exist, land use of a subbasin, where is a place. */
  var ES_NUM = { cero: 0, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, quince: 15, veinte: 20, veinticinco: 25, treinta: 30, cincuenta: 50 };
  var ES_LET = { a: 'A', b: 'B', be: 'B', ve: 'B', c: 'C', ce: 'C', se: 'C' };
  function unaccent(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function looksSpanish(s) {
    return /[¿¡ñ]/.test(String(s)) || /\b(sitios?|pendientes?|suelos?|elevacion|altitud|bombe\w+|riego|freatico|subterranea|acuiferos?|pozos|regantes|agricultores|sustitu\w+|reempla\w+|liber\w+|descarg\w+|vierto|verter|vertido|millones|galones|compara|comparar|comparacion|comparamos|salinidad|salinizacion|salinizar|cloruros?|contaminacion|contaminantes?|calidad del agua|rendimiento|peces|fauna|salud|potable|cuanta sal|que pasa|que ocurre|que sucede|cuanto|cuanta|rio abajo|aguas abajo|verano|ano seco|sequia|caudal|corridas|escenarios|subcuenca|uso del suelo|uso de suelo|desembocadura|presa|donde esta|todos los anos|ochenta|permisos?|solicitud(?:es)?|barriles|dias secos|sin caudal|que meses|por mes|mensual(?:es)?|confiable|limitaciones|incertidumbre|ayuda|ejemplos|antes y ahora|ambos periodos)\b/.test(unaccent(s));
  }
  function esToEn(s) {
    var t = ' ' + unaccent(s).replace(/[¿?¡!;:()"]/g, ' ').replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ') + ' ';
    t = t.replace(/\bcero (?:punto|coma) ochenta y cuatro\b/g, '0.84').replace(/\bveinte y cinco\b/g, '25')
         .replace(/\b(cero|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|quince|veinticinco|veinte|treinta|cincuenta)\b/g, function (m, w) { return ES_NUM[w]; })
         .replace(/(\d+) (?:punto|coma) ((?:\d )*\d)(?= |$)/g, function (m, a, b) { return a + '.' + b.replace(/ /g, ''); });
    t = t.replace(/\bmillon(?:es)? de galon(?:es)? (?:por|al|cada|diarios?)(?: dia)?\b/g, 'mgd').replace(/\b(?:eme ?ge ?de|emegede|emejede|m ?g ?d)\b/g, 'mgd').replace(/\bmetros cubicos por segundo\b|\bm3 por segundo\b/g, 'm3/s');
    t = t.replace(/\bsitios?\s+((?:a|b|be|ve|c|ce|se)(?:(?:\s*,\s*|\s+y\s+|\s+e\s+)(?:a|b|be|ve|c|ce|se))*)(?= |$)/g, function (m, list) {
      var L = list.split(/\s*,\s*|\s+y\s+|\s+e\s+/).map(function (x) { return ES_LET[x]; });
      return 'site ' + (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]);
    });
    t = t.replace(/\b(en|desde)\s+((?:a|b|c|be|ce)(?:\s*,\s*(?:a|b|c|be|ce))*(?:\s+(?:y|e)\s+(?:a|b|c|be|ce))?)(?= |$)/g, function (m, prep, list) {      // "en A, B y C" with no word "sitio"
      var L = list.split(/\s*,\s*|\s+y\s+|\s+e\s+/).map(function (x) { return ES_LET[x]; });
      return (prep === 'desde' ? 'from ' : 'at ') + 'site ' + (L.length > 1 ? L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1] : L[0]);
    }).replace(/\bdesde\b/g, 'from');
    t = t.replace(/\bhasta donde (?:llega|va|alcanza)\w*\b|\bque tan lejos (?:llega|va|alcanza)\w*\b|\bhasta que punto (?:llega|va|alcanza)\w*\b/g, 'how far').replace(/\bdonde se (?:pierde|pierden|infiltra|infiltran|va)\w*\b/g, 'where is it lost').replace(/\bkilometro\s*(\d+)/g, 'km $1').replace(/\bcanal\s*(\d+)/g, 'channel $1')
         .replace(/\bcuanto (?:debo|necesito|tengo que|hay que|se debe|puedo)(?: liberar| soltar| descargar| echar)?\b/g, 'how much do i need to release').replace(/\bpara (?:tener|llegar a|lograr|obtener|conseguir)\b/g, 'to get')
         .replace(/\ba lo sumo\b|\bcomo maximo\b|\bno mas de\b/g, 'at most');
    t = t.replace(/\ba donde va (?:todo )?el agua(?: descargada| liberada| tratada)?\b/g, 'where does the discharged water go').replace(/\bnivel freatico\b|\bnivel del agua subterranea\b|\btabla de agua\b/g, 'water table').replace(/\bagua subterranea\b/g, 'groundwater').replace(/\bacuiferos?\b/g, 'aquifer')
         .replace(/\bbombe\w+\b/g, 'pumping').replace(/\bpozos?\b/g, 'wells').replace(/\b(?:riego|regar|regadio|regadios)\b/g, 'irrigation').replace(/\bagricultur\w+\b|\bagricol\w+\b/g, 'agriculture')
         .replace(/\bregantes\b|\bagricultores\b/g, 'farmers').replace(/\bcampos\b|\bparcelas\b/g, 'fields').replace(/\bsustitu\w+|\breempla\w+/g, 'replace')
         .replace(/\bcuanto (?:sube|subiria|subira|aumenta)\b/g, 'how much does it rise').replace(/\bcuanto (?:tarda|demora)\b/g, 'how long').replace(/\bdescenso\b|\bcaida\b/g, 'decline')
         .replace(/\b(?:la )?ruta\b|\bopcion\b/g, 'route');
    t = t.replace(/\bque corridas\b|\bcuales corridas\b|\bque escenarios\b|\bcuales escenarios\b|\bcuales son las corridas\b|\bque simulaciones\b/g, 'which runs')
         .replace(/\buso (?:del|de) suelo\b|\bcobertura\b/g, 'land use').replace(/\bpendientes?\b/g, 'slope').replace(/\bsuelos?\b/g, 'soil').replace(/\bsalinidad\b|\bsalinizacion\b/g, 'salinity').replace(/\bsalinizar\w*|\bsalinice\w*/g, 'salinize').replace(/\bsales\b|\bsal\b/g, 'salts').replace(/\bcloruros?\b/g, 'chloride').replace(/\bcalidad del agua\b/g, 'water quality').replace(/\bcontaminacion\b|\bcontaminantes?\b/g, 'contaminant').replace(/\brendimiento\b/g, 'crop yield').replace(/\bdano\w*/g, 'damage').replace(/\bpeces\b|\bpez\b/g, 'fish').replace(/\bfauna\b/g, 'wildlife').replace(/\bsalud\b/g, 'health').replace(/\bpotable\b/g, 'drinking').replace(/\b(?:elevacion|altitud)\b/g, 'elevation').replace(/\b(slope|soil|elevation|terrain) y\b/g, '$1 and').replace(/\b(?:en|cerca de|de) (girvin|orla|sheffield|grandfalls|barstow)\b/g, 'at $1').replace(/\bsub ?cuencas?\s+(\d+)/g, 'subbasin $1')
         .replace(/\bque (?:pasa|ocurre|sucede|pasaria|efecto)\b/g, 'what happens').replace(/\bcuant[oa] (?:agua )?llega\w*\b|\bcuanto de la descarga llega\b/g, 'how much reaches').replace(/\bllega\w*\b/g, 'reaches')
         .replace(/\brio abajo\b|\baguas abajo\b/g, 'downstream').replace(/\bcaudal\b/g, 'flow').replace(/\bcual sitio\b|\bque sitio es mejor\b|\bmejor sitio\b/g, 'which site').replace(/\bcompar\w+/g, 'compare')
         .replace(/\bdonde (?:esta|queda)\b|\bmuestra\w*\b|\bmapa\b/g, 'where is').replace(/\b(?:la )?presa\b|\bel embalse\b/g, 'red bluff').replace(/\b(?:la )?desembocadura\b/g, 'mouth')
         .replace(/\b(liber\w+|descarg\w+|vert\w+|solt\w+|echa\w*|agreg\w+|anad\w+)\b/g, 'release')
         .replace(/\bano de sequia\b|\bano seco\b|\bsequia\b/g, 'dry year').replace(/\bde junio a septiembre\b|\bjunio a septiembre\b|\bverano\b/g, 'june to september')
         .replace(/\bpermisos?\b|\bsolicitud(?:es)?\b/g, 'permit application').replace(/\bbarriles? (?:por|al|cada) dia\b/g, 'barrels per day').replace(/\bpies? acre (?:por|al) ano\b/g, 'acre-feet per year')
         .replace(/\bdias secos\b|\bsin caudal\b|\bsin flow\b|\bse seca\b|\bcuantos dias\b/g, 'dry days').replace(/\bque meses\b|\bpor mes\b|\bmensual(?:es)?\b|\bcuando (?:es|esta) mas bajo\b/g, 'which months')
         .replace(/\bconfiables?\b|\bconfianza\b|\blimitaciones\b|\blimites\b|\bincertidumbre\b|\bque tan bueno\b/g, 'reliable').replace(/\bantes y ahora\b|\bambos periodos\b|\bentre periodos\b/g, 'then and now')
         .replace(/\bque puedo preguntar\b|\bque se puede preguntar\b|\bayuda\b|\bejemplos\b/g, 'what can i ask')
         .replace(/\banos? recientes?\b|\breciente(?:s|mente)?\b|\bactual(?:es|mente)?\b|\bhoy\b|\bahora\b/g, 'recent years').replace(/\banos? anteriores?\b|\banterior(?:es)?\b|\banos? antiguos?\b|\bhistoric\w+\b|\bantes\b/g, 'earlier years')
         .replace(/\btodos los anos\b|\bcada ano\b|\btodo el periodo\b|\btodo el registro\b/g, 'all years');
    t = t.replace(/\b(?:cultivos?|cosechas?)\b/g, 'crops').replace(/\b(?:peces|pez)\b/g, 'fish').replace(/\bfauna\b|\bvida silvestre\b/g, 'wildlife')
         .replace(/\bsalud\b/g, 'health').replace(/\bpotable\b|\bbeber\b/g, 'drinking water').replace(/\bsegur[oa]s?\b/g, 'safe')
         .replace(/\bpara (?:el |la |los |las )?(?=crops\b|fish\b|irrigation\b)/g, 'for ');
    return t.replace(/\s+/g, ' ').trim();
  }

  var reachWords = {
    reach: function (t) { return /\bhow far\b|\bwhere (?:does|do|will|would|is|are|did)\b[^?]*\b(?:lost|lose|loses|losing|go|goes|disappear\w*|vanish\w*|infiltrat\w*|seep\w*|end up|gone)\b|\b(?:lost|losses|loses|disappear\w*|vanish\w*|infiltrat\w*|seeps?|seepage)\b|\bhalf of (?:it|the water)\b|\bhow much (?:is |of it is )?(?:left|remains?|survives?)\b|\balong the river\b|\briver profile\b/.test(t); },
  };
  function parse(text, ctx) {
    if (looksSpanish(text)) text = esToEn(text);
    var raw = String(text || '').slice(0, 300).replace(/(\d),(\d{3})\b/g, '$1$2').replace(/\b(\d+(?:\.\d+)?)\s*k\b/gi, function (m, n) { return n * 1000; }).replace(/\b(?:sites?\s+)?([ABC])\b(?![.'\u2019-])/g, 'site $1'), t = norm(raw), out = { intent: 'help', site: null, sites: [], reads: [], volume_mgd: null, volume_note: '', period: null, subbasin: null, missing: [], assumed: [], units: null };
    var ms = mentions(t), vol = number(t, true);
    out.scope = scopeOf(t);
    /* a point of the river: "km 100", "channel 60", or a gauge named as the place of the release; several volumes at several places ("5 MGD at A and 8 MGD at B") */
    var kmM = /\bkm\s*(\d{1,3})\b|\b(\d{1,3})\s*km\b|\bkilomet\w*\s*(\d{1,3})\b/.exec(t), chM = /\bchannel\s*(\d{1,2})\b|\bch\s*(\d{1,2})\b/.exec(t), gaugeAt = /\b(?:at|from|near|in)\s+(grandfalls|sheffield)\b/.exec(t);
    out.at = null;
    if (chM) { var cn = parseInt(chM[1] || chM[2], 10); if (cn >= 1 && cn <= 81) out.at = { ch: cn }; }
    else if (kmM && root.PecosReach && root.PecosReach.ready()) out.at = { ch: root.PecosReach.km2ch(parseFloat(kmM[1] || kmM[2] || kmM[3])) };
    else if (gaugeAt && /\b(release|discharg|inject|put|add|place|what if)\w*/.test(t)) out.at = { ch: gaugeAt[1] === 'grandfalls' ? 57 : 23 };
    var PL = { 'site a': 80, 'site b': 69, 'site c': 44, orla: 80, barstow: 69, girvin: 44 }, mixed = [], mm, seen = {};
    function addMix(pl, v) { var km = /^km\s*(\d+)/.exec(pl), c = km ? (root.PecosReach && root.PecosReach.ready() ? root.PecosReach.km2ch(parseFloat(km[1])) : null) : PL[pl]; if (c && !seen[c]) { seen[c] = 1; mixed.push({ ch: c, mgd: parseFloat(v) }); } }
    var re1 = /(\d+(?:\.\d+)?)\s*mgd\s*(?:at|in|from|to|on)?\s*(site [abc]|km\s*\d{1,3}|orla|barstow|girvin)\b/g, re2 = /(site [abc]|orla|barstow|girvin)\s*(?:with|gets|at|=)?\s*(\d+(?:\.\d+)?)\s*mgd\b/g;
    while ((mm = re1.exec(t))) addMix(mm[2], mm[1]);
    while ((mm = re2.exec(t))) addMix(mm[1], mm[2]);
    out.mix = mixed.length >= 2 ? mixed : null;
    /* the volume asked back from a target: "how much do I need to release at A to get 0.3 m3/s at Girvin", "...so that it is at most 50 % of the river at Girvin" */
    var pctM = /(\d+(?:\.\d+)?)\s*(?:%|percent)/.exec(t), unM = /(\d+(?:\.\d+)?)\s*(?:m3\/s|m\^3\/s|m\u00b3\/s|cms)/.exec(t);
    var inv = /\b(how much|what volume|what amount|how many mgd|how big)\b/.test(t) && /\b(need|needed|required|to (?:get|reach|have|give|add|keep|achieve|deliver|bring|provide|ensure|make)|so that|such that|at most|no more than|not more than|up to|maximum|max)\b/.test(t) && !!(unM || pctM);
    out.target = unM ? { kind: 'added', m3s: parseFloat(unM[1]) } : (pctM ? { kind: 'cap', pct: parseFloat(pctM[1]) } : null);
    out.target_ch = /grandfalls/.test(t) ? 57 : /sheffield/.test(t) ? 23 : /\b(?:mouth|rio grande)\b/.test(t) ? 1 : /\borla gauge\b|\bgauge at orla\b/.test(t) ? 79 : 43;
    var sb = /sub-?basins?\s*#?\s*(\d{1,4})/.exec(t);
    if (sb) out.subbasin = parseInt(sb[1], 10);
    out.volume_mgd = vol ? (vol[1] === 'mgd' ? vol[0] : vol[1] === 'bpd' ? vol[0] * 42 / 1e6 : vol[1] === 'afy' ? vol[0] / 1120.2 : vol[0] / MGD) : null;
    out.units = vol;
    /* the years: 2003 to 2009 is the earlier set of runs, 2022 to 2025 the recent one. Words or years name it; with none, the recent set is assumed (below). */
    var yrs = t.match(/\b20(?:0[3-9]|2[2-5])\b/g) || [], earlyY = yrs.some(function (y) { return +y <= 2009; }), recentY = yrs.some(function (y) { return +y >= 2022; });
    out.era = null; out.era_said = true;
    if (earlyY && !recentY) out.era = 'early'; else if (recentY && !earlyY) out.era = 'recent';
    else if (/\b(recent|current|currently|today|nowadays|now|these years|last years|last few years)\b/.test(t)) out.era = 'recent';
    else if (/\b(earlier|older|historic\w*|first set)\b/.test(t)) out.era = 'early';
    if (/\bdry year\b|\bdrought\b|\bdriest\b/.test(t) || (yrs.length === 1 && (yrs[0] === '2003' || yrs[0] === '2024'))) out.period = 'dry';
    else if (/\bjune\b.*\bsep|\bjun\b.*\bsep|\bsummer\b/.test(t)) out.period = 'summer';
    else if (/\ball years\b|\bwhole record\b|\bevery year\b|\bfull record\b|\bentire\b/.test(t)) out.period = 'all';

    var verb = /\b(release|discharg|inject|put|add|place|dump)\w*/.exec(t);
    if (verb && /^add/.test(verb[0]) && /\b(does|do|would|will|did|could|can)\b[^?.]{0,60}\badd/.test(t)) verb = /\b(release|discharg|inject|put|place|dump)\w*/.exec(t);   // "how much salt does 7 MGD at site A add at Girvin": add is what is measured, not the verb of releasing
    var vAt = verb ? verb.index : -1;
    var tags = ms.map(function (m) { return m.tag; });
    if (ms.length) {
      var rel = null;
      if (vAt >= 0) rel = ms.filter(function (m) { return m.at > vAt; })[0] || ms[0];
      else if (ms.length === 1 && !/happens at|reaches|arrives|flow at|downstream/.test(t)) rel = ms[0];
      var fm = /\bfrom\b/.exec(t);                                                      // "how much reaches the Rio Grande from site B": the site after "from" is the release
      if (!rel && fm) rel = ms.filter(function (m) { return m.at > fm.index && ['A', 'B', 'C'].indexOf(m.tag) >= 0; })[0] || null;
      out.site = rel ? rel.tag : null;
      out.reads = ms.filter(function (m) { return m !== rel; }).map(function (m) { return m.tag; });
      var after = vAt >= 0 ? ms.filter(function (m) { return m.at > vAt; }) : [];                // "release 4.2 MGD at A, B and C": several release sites, nothing read
      if (rel && after.length > 1 && after.every(function (m) { return ['A', 'B', 'C'].indexOf(m.tag) >= 0; }) && !/happens|reaches|arrives|flow at|downstream|how much/.test(t)) {
        out.sites = after.map(function (m) { return m.tag; }); out.reads = [];
      } else if (rel) out.sites = [rel.tag];
    }
    out.gauge = /grandfalls/.test(t) ? '08437710' : /sheffield/.test(t) ? '08447000' : /\borla gauge\b|\bgauge at orla\b/.test(t) ? '08412500' : '08446500';
    if (/\bwhat (can|could|should) i (ask|know|get)\b|\bwhat can you (do|tell|answer|show)\b|\bwhat questions\b|\bhelp\b|\bexamples?\b|\bwho is this for\b/.test(t)) out.intent = 'ask';
    else if (/\b(which|what|list|show|available)\b.*\b(runs?|scenarios?|simulations?)\b|\bwhat can i (run|try)\b/.test(t)) out.intent = 'runs';
    else if (/\b(convert|how much is|in m3\/s|in mgd|equals?|equivalent)\b/.test(t) && vol) out.intent = 'units';
    else if (/\b(trust|reliab\w*|accura\w*|limitations?|limits|caveats?|uncertain\w*|validat\w*|calibrat\w*|how good|believe|assumptions?)\b/.test(t)) out.intent = 'limits';
    else if (/\b(permits?|applications?|applied|real (volumes?|requests?|cases?))\b/.test(t) && !vol) out.intent = 'permits';
    else if (fateWords(t)) out.intent = 'fate';
    else if (aqKind(t)) { out.intent = 'aquifer'; out.aq = aqKind(t); }
    else if ((earlyY && recentY) || /\bthen and now\b|\bboth (periods|sets|eras)\b|\bover the years\b|\bearlier (vs|versus|and|than|compared)\b|\b(change|changes|changed|differ\w*) (over|between|across) (the )?(years|periods|time)\b/.test(t)) out.intent = 'eras';
    else if (/\b(dry days?|days? (of )?(no|zero) flow|no[- ]flow|zero flow|dr(y|ies) up|goes? dry|stops? flowing|how many days)\b/.test(t)) out.intent = 'drydays';
    else if (/\b(which|what) months?\b|\bmonth by month\b|\bmonthly\b|\bby month\b|\bseasonal\w*\b|\bwhen (is|are|does|do|would)\b.*\b(lowest|driest|most|least|matter|worst)\b/.test(t)) out.intent = 'months';
    else if (inv) out.intent = 'inverse';
    else if (mixed.length >= 2) out.intent = 'mix';
    else if (reachWords.reach(t)) out.intent = 'reach';
    else if (out.at && /\b(release|discharg|inject|put|add|place|what if|what happens|effect|impact)\w*/.test(t)) out.intent = 'anywhere';
    else if (/\bland ?use\b|\bland ?cover\b|\bcrops?\b|\bcropland\b|\bshrub\b|\brange ?lands?\b|\bpasture\b|\bforest\b|\burban\b|\bslopes?\b|\bsteep\w*\b|\belevation\b|\bdem\b|\bterrain\b|\bsoils?\b|\bhydrologic group\b|\brunoff group\b|\bhrus?\b/.test(t)) {
      out.intent = 'landuse';
      out.layer = /\bslopes?\b|\bsteep\w*\b/.test(t) ? 'slope' : /\bsoils?\b|\bhydrologic group\b|\brunoff group\b/.test(t) ? 'soil' : /\belevation\b|\bdem\b|\bterrain\b/.test(t) ? 'terrain' : 'landuse';
    }
    else if (/\bcompare\b|\bversus\b|\bvs\b|\bwhich site\b|\bbest site\b/.test(t)) out.intent = 'compare';
    else if (/\b(release|discharg|inject|put|add|place|what happens|effect|impact|downstream|reaches|how much water|dry year|drought|june|summer)\w*/.test(t) || (vol && out.site)) out.intent = 'release';
    else if (/\bwhere\b|\blocate\b|\bshow\b|\bzoom\b|\bgo to\b|\bfind\b|\bmap\b/.test(t) && ms.length) out.intent = 'where';
    if (out.intent === 'where' && !ms.length) out.intent = 'help';

    if (out.intent === 'inverse') {
      var isite = /\bsite ([abc])\b|\b(orla|barstow)\b/.exec(t);
      out.site = isite ? (isite[1] ? isite[1].toUpperCase() : isite[2] === 'orla' ? 'A' : 'B') : null; out.sites = out.site ? [out.site] : [];
      if (out.units && out.units[1] !== 'mgd') out.volume_mgd = null;
    }
    if (out.intent === 'aquifer' || out.intent === 'fate') {                              // the site of the stop-pumping route is the one named (a gauge such as Girvin is not a site here)
      var asm = /\bsite\s*([abc])\b/.exec(t); out.site = asm ? asm[1].toUpperCase() : (/\b(orla|salt creek)\b/.test(t) ? 'A' : /\bbarstow\b/.test(t) ? 'B' : null);
      out.sites = out.site ? [out.site] : []; out.reads = [];
    }
    var needsRun = out.intent === 'drydays' || out.intent === 'months';
    if ((needsRun || out.intent === 'release') && !out.site) { var sm = /\bsite\s*([abc])\b/.exec(t); if (sm) { out.site = sm[1].toUpperCase(); out.sites = [out.site]; out.reads = out.reads.filter(function (g) { return g !== out.site; }); } }   // "4.2 MGD at site A ... at Girvin": the site named as a site is the release
    if (needsRun) {
      if (!out.site || out.sites.some(function (g) { return ['A', 'B', 'C'].indexOf(g) < 0; })) out.missing.push('site');
      if (out.volume_mgd == null) out.missing.push('volume');
      if (out.period == null) { out.period = 'all'; out.assumed.push('no schedule given, so a release on every day'); }
    }
    var defaultEra = function () { if (!out.era) { out.era = 'recent'; out.era_said = false; out.assumed.push('the recent years 2022–2025 (add “2003–2009” to ask for the earlier runs)'); } };
    if (out.intent === 'release') {
      if (!out.site || out.sites.some(function (g) { return ['A', 'B', 'C'].indexOf(g) < 0; })) out.missing.push('site');
      if (out.volume_mgd == null) out.missing.push('volume');
      if (out.period == null) { out.period = 'all'; out.assumed.push('no schedule given, so a release on every day'); }
      defaultEra();
    }
    if (needsRun || ['reach', 'anywhere', 'mix', 'inverse'].indexOf(out.intent) >= 0) defaultEra();
    if (out.intent === 'permits' && !out.era) { out.era = 'recent'; out.era_said = false; }
    if (out.intent === 'compare') {
      out.compare = tags.filter(function (g) { return ['A', 'B', 'C'].indexOf(g) >= 0; });
      if (out.compare.length < 2) { out.compare = ['A', 'B', 'C']; out.assumed.push('sites A, B and C'); }
      if (out.volume_mgd == null) out.missing.push('volume');
      if (out.period == null) { out.period = 'all'; out.assumed.push('no schedule given, so a release on every day'); }
      defaultEra();
    }
    if (out.intent === 'where') out.site = out.site || ms[0].tag;
    if (out.intent === 'landuse' && out.subbasin == null && ms.length) out.site = out.site || ms[0].tag;
    return out;
  }

  /* what a speech model often writes for these words -> the words of the grammar. Domain-specific on purpose. */
  var NUMS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, 'twenty five': 25, 'twenty-five': 25, thirty: 30, fifty: 50 };
  function fixSpeech(s) {
    var t = ' ' + String(s).toLowerCase().replace(/\s+/g, ' ') + ' ';
    /* sounds a Spanish accent often turns into other English words, only where the grammar expects a number or a site letter */
    t = t.replace(/\b(em ?gee ?dee|m ?d ?g|mgb|mjd|mgt|emgd|m ?g ?t)\b/g, 'mgd').replace(/\b(for|fore|four's)\s+(point|mgd|m\.? ?g\.? ?d)/g, 'four $2').replace(/\bpoint\s+(to|too|tu)\b/g, 'point two').replace(/\b(to|too|tu)\s+(mgd|m\.? ?g\.? ?d)/g, 'two $2')
         .replace(/\b(ate|eat)\s+(mgd|m\.? ?g\.? ?d)/g, 'eight $2').replace(/\b(tin|tan|ten's)\s+(mgd|m\.? ?g\.? ?d)/g, 'ten $2')
         .replace(/\b(saite|sayt|sate|seit|sight|side|cite|sit|sites)\s+(a|be|bee|b|see|sea|c|ay|eh|bi|si)\b/g, function (m, w, x) { return 'site ' + ({ be: 'b', bee: 'b', bi: 'b', see: 'c', sea: 'c', si: 'c', ay: 'a', eh: 'a' }[x] || x); });
    t = t.replace(/\b(m\.? ?g\.? ?d\.?|mg d|mg\/d|million gallons? (?:per|a) day|million gallons daily)\b/g, 'mgd')
         .replace(/\b(cubic met(?:er|re)s? per second|meters? cubed per second|cubic m per second)\b/g, 'm3/s')
         .replace(/\b(sight|side|cite|sit)\s+(a|be|bee|b|see|sea|c|ay)\b/g, function (m, w, x) { return 'site ' + ({ be: 'b', bee: 'b', see: 'c', sea: 'c', ay: 'a' }[x] || x); })
         .replace(/\b(gervin|girvan|girvin|gerwin|kervin|girwin)\b/g, 'girvin').replace(/\bbar stow\b|\bbars toe\b|\bbarstow\b/g, 'barstow')
         .replace(/\b(\w+) point (\w+)\b/g, function (m, a, b) { return (NUMS[a] != null && NUMS[b] != null) ? NUMS[a] + '.' + NUMS[b] : m; })
         .replace(/\btwenty[- ]five\b/g, '25').replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|fifty)\b(?=\s*(mgd|m3\/s|cms))/g, function (w) { return NUMS[w]; });
    return t.trim();
  }

  function fmtVol(mgd) { return (Math.round(mgd * 100) / 100) + ' MGD (' + (mgd * MGD).toFixed(3) + ' m³/s)'; }
  function siteBy(api, tag) { var key = { dam: 'Red Bluff', sheffield: 'Sheffield', mouth: 'Mouth at the Rio Grande' }[tag]; return api.sites.filter(function (s) { return key ? s.name.indexOf(key) === 0 : s.tag === tag; })[0]; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var NF = function (x, d) { return (x < 0 ? '\u2212' : '') + Math.abs(x).toFixed(d == null ? 3 : d); };
  function runWindow(run) { return [run.window, run.window_label]; }                // the window of the change: the whole years of the era, or the one year of a dry-year release
  function onFraction(run) { var m = /^(\d+)-(\d+)$/.exec(run.months); return run.schedule === 'summer' && m ? (m[2] - m[1] + 1) / 12 : 1; }
  /* the river as the USGS gauges recorded it in the years of the runs, and the same river with the release added day by day (observed + run - base): the one view that does not use the
     model's own flows, which are far above the gauges' in 2022-2025. Needs window.PECOS_EFFECTS (made by bench/make_pecos_effects.py). */
  function observedTable(run) {
    var E = root.PECOS_EFFECTS, W = E && E.with_obs && E.with_obs[run.id], O = E && E.observed && E.observed[run.era];
    if (!W || !O || !run.gauges.length) return '';
    var rows = run.gauges.map(function (g) {
      var o = O[g.site_no], w = W[g.site_no]; if (!o || !w) return '';
      return '<tr><td>' + esc(g.name) + '</td><td>' + NF(o.fdc[4], 2) + ' \u2192 ' + NF(w.fdc[4], 2) + ' m\u00b3/s</td><td>' + NF(o.fdc[6], 2) + ' \u2192 ' + NF(w.fdc[6], 2) + ' m\u00b3/s</td><td>' + NF(o.mean, 2) + ' \u2192 ' + NF(w.mean, 2) + ' m\u00b3/s</td></tr>';
    }).join('');
    return '<br><b>The observed river with this release added</b> (USGS flow of ' + ERA_LABEL[run.era] + ' + the change the run gives on the same day; the model\u2019s own flows are not used):<table><tr class="muted"><td></td><td>median flow</td><td>low flow (exceeded 90 % of days)</td><td>mean flow</td></tr>' + rows + '</table>';
  }
  function releaseTables(run, p, api, I) {
    var w = runWindow(run), tf = onFraction(run), keys = Object.keys(run.points), want = p.reads.map(function (g) { return READ_KEY[g]; }).filter(Boolean), notes = [], rows = [], ann = [];
    keys.forEach(function (k) {
      var pt = run.points[k]; if (!(pt.release_mgd > 0)) return;
      var ch = pt.change_m3s[w[0]], rel = pt.release_mgd * MGD * tf, pc = rel > 0 ? ch / rel * 100 : null;
      ann.push({ channel: pt.channel, text: NF(ch) + ' m³/s' });
      if (want.length && want.indexOf(k) < 0) return;
      rows.push('<tr><td>' + esc(pt.name) + ' <span class="muted">(ch ' + pt.channel + ')</span></td><td>' + (ch >= 0 ? '+' : '') + NF(ch) + ' m³/s</td><td>' + (pc == null ? '' : NF(pc, 1) + ' % of the release') + '</td></tr>');
    });
    var more = I('Run ' + esc(dispId(run.id)) + ' · ' + esc(run.basis) + ' · ' + fmtVol(run.total_mgd) + ' = ' + run.acre_ft_per_year.toLocaleString('en-US') + ' acre-ft per year ≈ ' + run.barrels_per_day.toLocaleString('en-US') + ' barrels per day.');
    if (want.length && !rows.length) more += '<br>That place is upstream of the release: the model shows no change there.';
    else more += '<br><b>Change in river flow, mean of ' + w[1] + '</b> (run minus the same model without the release):<table>' + rows.join('') + '</table>';
    if (run.schedule !== 'all') more += I('The release is on ' + periodText(run.schedule, run.era).replace(' only', '') + (run.schedule === 'summer' ? ', so the mean over the whole period is a third of the release.' : '.') + ' Percentages are of the water released in that window.');
    var gv = run.gauges.filter(function (g) { return g.site_no === '08446500'; })[0] || run.gauges[run.gauges.length - 1];
    if (run.gauges.length && !want.length) {
      var gn = eraInfo(run.era).gauge_notes || {}, short = false, ew = ERA_LABEL[run.era];
      more += '<br><b>At the USGS gauges</b> (observed flow, ' + ew + ', days with a record):<table><tr class="muted"><td></td><td>release arriving</td><td>observed median</td><td>release as share of the river: all days</td><td>lowest 10 % of days</td></tr>' + run.gauges.map(function (g) {
        var nr = run.era === 'early' && run.schedule === 'dry' && gn[g.site_no];
        if (gn[g.site_no]) short = true;
        return '<tr><td>' + esc(g.name) + '</td>' + (nr ? '<td colspan="4" class="muted">no gauge record in 2003 (it starts in mid-2007)</td>' : '<td>' + NF(g.arrives_m3s) + ' m³/s</td><td>' + NF(g.obs_median_m3s) + ' m³/s</td><td>' + NF(g.share_all_pct, 1) + ' %</td><td>' + NF(g.share_low10_pct, 1) + ' %</td>') + '</tr>'; }).join('') + '</table>';
      if (short && !(run.era === 'early' && run.schedule === 'dry')) notes.push('Grandfalls and Sheffield have gauge records only from mid-2007, so their shares rest on about 900 days.');
      if (run.schedule !== 'all') notes.push(gv.on_days ? 'The gauge figures (flow that arrives, shares of the river) are over the ' + gv.days + ' days on which the water is released, not over the whole period.' : 'The shares average every day of ' + ew + ', including days with no release, so they are lower than during the release. While the water is released, ' + NF(gv.arrives_pct_on, 0) + ' % of it reaches ' + esc(gv.name) + '.');
      more += observedTable(run);
      if (run.era === 'recent') {
        var bo = (eraInfo('recent').base_vs_usgs || []).filter(function (b) { return /Orla/.test(b.gauge); })[0];
        notes.push('In 2022–2025 the observed river is very low' + (gv ? ' (median flow at Girvin ' + NF(gv.obs_median_m3s, 2) + ' m³/s' + (bo ? '; the Orla gauge reads zero on ' + NF(bo.obs_zero_days_pct, 0) + ' % of the days' : '') + ')' : '') +
          ', so a release is a large part of it. The model’s own flows are far above the gauges’ in these years: read the changes, not the model’s flows.');
      }
    }
    notes.push('Flow only (no salts yet), a developer build of the model, and sites that are channel centres: not a prediction and not a permit assessment.');
    more += '<br>' + I(notes.join(' '));
    var single = RC() && RC().ready() && Object.keys(run.site_channels).length === 1, k1 = single ? run.site_channels[Object.keys(run.site_channels)[0]] : null;
    var paint = function () { if (single) api.paintRiver({ share: RC().from(k1, run.era).share, origin: k1, originText: 'release at ' + pointShort(k1), title: 'share of the release still in the river' }); };
    api.annotate(ann); paint();
    if (root.PecosEffects) root.PecosEffects.show(run.id);                            // the charts below follow the run
    var res = '';
    if (want.length) res = rows.length ? '<table>' + rows.join('') + '</table>' : 'That place is upstream of the release: the model shows no change there.';
    else {
      var mo = run.points.mouth, moCh = mo && mo.change_m3s[w[0]], relMean = run.total_mgd * MGD * tf;
      if (gv && gv.arrives_m3s != null) res = 'At the Girvin gauge <b>' + NF(gv.arrives_m3s) + ' m³/s</b> arrives (<b>' + NF(gv.arrives_pct_on, 0) + ' %</b> of the release)' + (gv.share_low10_pct != null ? '. On the lowest-flow days the release makes up <b>' + NF(gv.share_low10_pct, 0) + ' %</b> of the river there (measured gauge record plus the release)' : '');
      if (moCh != null && relMean > 0) res += (res ? '. ' : '') + '<b>' + NF(moCh / relMean * 100, 0) + ' %</b> of the release reaches the Rio Grande';
      res += '.';
    }
    var links = [mapLink(), chartLink(1, { run: run.id })];
    if (run.gauges.length) links.push(chartLink(5, { run: run.id, gauge: '08446500' }));
    return { head: res, more: more, links: links, map: function () { api.whole(); api.annotate(ann); paint(); } };
  }
  function compareAnswer(p, rs, said, api, I) {
    var out = [], miss = [], ann = [], res = [], era = p.era || 'recent';
    rs.forEach(function (g) {
      var r = findRun([g], p.volume_mgd, p.period, p.era); if (!r) { miss.push(g); return; }
      var gi = r.gauges.filter(function (x) { return x.site_no === '08446500'; })[0], mo = r.points.mouth, w = runWindow(r)[0], rel = r.total_mgd * MGD * onFraction(r), ch = mo.change_m3s[w];
      out.push('<tr><td>' + g + '</td><td>' + (gi ? NF(gi.arrives_m3s) + ' m³/s (' + NF(gi.arrives_pct_on, 0) + ' %)' : '') + '</td><td>' + (gi ? NF(gi.share_low10_pct, 1) + ' %' : '') + '</td><td>' + NF(ch) + ' m³/s (' + NF(ch / rel * 100, 0) + ' %)</td></tr>');
      res.push({ g: g, gi: gi && gi.arrives_pct_on, mo: ch / rel * 100 });
      ann.push({ channel: r.site_channels[g], text: g + ' → mouth ' + NF(ch) + ' m³/s' });
    });
    if (!out.length) { var vv = volumesFor(['B'], 'all', p.era); return { html: 'No run exists for that volume and schedule. Runs at each single site exist for ' + vv.join(', ') + ' MGD.', ask: vv.map(function (x) { return 'Compare sites A, B and C at ' + x + ' MGD'; }) }; }
    api.annotate(ann);
    var best = res.slice().sort(function (a, b) { return (b.gi || 0) - (a.gi || 0); })[0];
    return { html: '<b>Sites ' + rs.join(', ') + ' compared, ' + fmtVol(p.volume_mgd) + '</b>, ' + ERA_LABEL[era] + ': share of the release that reaches the Girvin gauge ' + res.map(function (x) { return x.g + ' <b>' + NF(x.gi, 0) + ' %</b>'; }).join(', ') +
        (best && res.length > 1 ? ' (most: site ' + best.g + ')' : '') + '; the Rio Grande ' + res.map(function (x) { return x.g + ' ' + NF(x.mo, 0) + ' %'; }).join(', ') + '.',
      more: '<table><tr class="muted"><td>site</td><td>reaches the Girvin gauge (share of the release)</td><td>release as share of the river at Girvin, lowest 10 % of days</td><td>reaches the mouth (share)</td></tr>' + out.join('') + '</table>' +
        (miss.length ? I('No run for site ' + miss.join(', ') + ' at this volume.') + '<br>' : '') + I('Same volume released at each site on its own; mean of ' + ERA_LABEL[era] + '. Flow only; developer build; not a prediction.'),
      links: [mapLink(), chartLink(3, { vol: p.volume_mgd, run: (findRun([rs[0]], p.volume_mgd, p.period, p.era) || {}).id })], map: function () { api.whole(); api.annotate(ann); } };
  }

  /* ---- which run does the user mean? E1 to E4 of the design, applied to the words of the request ----------------------------------------------------------------
   * The "causes" are the runs that exist; the evidence is what the user wrote (site, volume, schedule). A run that contradicts a word is ruled out (verdict absent, probability 0);
   * a run that agrees is visible; a run the words cannot tell apart is "cannot tell" (neutral). E1 gives a probability to each run and one to "no run". E3 answers when
   * p_max >= 1 - kappa; otherwise E4 picks the question with the best net value (value of the information minus its cost, kappa = cost of asking / cost of a wrong answer),
   * or declines. Same code as the Pecos case of the paper (src/pecos_decision.js). A NEW use of the equations (proposed, not part of the registered results):
   * the parse of the words and the accuracy of the user's reply (0.95) are assumed. */
  var DP = { w: 4, alpha: 1, beta: 1, s0: 0.2, T: 1, gamma: 0.5, acc: 0.95 };      // middle of the registered grid of parameters
  function kappaNow() { var e = document.getElementById('peK'), k = e ? parseFloat(e.value) : 0.3; return k > 0 ? k : 0.3; }
  function slotOf(run, slot) {
    var ks = Object.keys(run.mgd).sort();
    return slot === 'site' ? ks.join('+') : slot === 'volume' ? ks.map(function (k) { return run.mgd[k]; }).join('+') : run.schedule;
  }
  function readRun(run, p, box) {                                                    // box (optional) receives k = the number of your words that the run matches
    var explicitP = !p.assumed.some(function (a) { return /schedule/.test(a); }), hits = 0;
    if (p.era && p.era !== run.era) return 'absent';                                   // the years named (or assumed: the recent set) rule out the other set of runs
    if (p.era && p.era_said) hits++;
    if (p.sites.length && p.missing.indexOf('site') < 0) { if (p.sites.slice().sort().join('') !== runKey(run)) return 'absent'; hits++; }
    if (p.volume_mgd != null) { if (!Object.keys(run.mgd).every(function (k) { return Math.abs(run.mgd[k] - p.volume_mgd) < 0.005; })) return 'absent'; hits++; }
    if (explicitP) { if (p.period !== run.schedule) return 'absent'; hits++; }
    if (box) box.k = Math.max(1, hits);
    if (!hits) return 'cannot tell';
    if (!explicitP && run.schedule !== 'all') return 'cannot tell';                  // no schedule words: a release every day is the default reading
    return 'visible';
  }
  /* The loss behind E3 and E4. The registered form counts a wrong RUN as 1 and the right one as 0, so the expected loss of the best reply is 1 - p_max and E3 answers when
   * 1 - p_max <= kappa. The answer-relevant form (added 2026-12-10) counts a wrong NUMBER: two runs that give nearly the same numbers (the same site at 4.2 and at 10 MGD:
   * the share that arrives is the same) cost almost nothing to confuse, two that give different numbers cost a lot. With 0/1 loss it is exactly the registered rule.
   * What counts as a wrong number is ASSUMED: a figure of the reply (share at the Girvin gauge, share of the river on the lowest-flow days, share that reaches the Rio Grande)
   * off by LOSS.pp points of the release, or the flow at Girvin off by a factor LOSS.ratio, counts as one wrong answer; smaller differences count in proportion. */
  var LOSS = { pp: 20, ratio: 1.5 };
  var RULE = { v: 'run' };                                                          // 'run' (default, registered) or 'answer'. On the 348 simulated requests of src/pecos_eqtest.js the two decide the same
  var HL = {};
  function headline(run) {
    if (HL[run.id]) return HL[run.id];
    var gv = run.gauges.filter(function (g) { return g.site_no === '08446500'; })[0] || run.gauges[run.gauges.length - 1] || {}, w = runWindow(run), mo = run.points && run.points.mouth, rel = run.total_mgd * MGD * onFraction(run);
    return (HL[run.id] = { g: gv.arrives_pct_on, low: gv.share_low10_pct, flow: gv.arrives_m3s, mo: (mo && rel > 0 && mo.change_m3s[w[0]] != null) ? mo.change_m3s[w[0]] / rel * 100 : null });
  }
  function lossNum(a, b) {
    if (a.id === b.id) return 0;
    var x = headline(a), y = headline(b), d = 0;
    ['g', 'low', 'mo'].forEach(function (k) { if (x[k] != null && y[k] != null) d = Math.max(d, Math.abs(x[k] - y[k]) / LOSS.pp); });
    if (x.flow > 0 && y.flow > 0) d = Math.max(d, Math.abs(Math.log(x.flow / y.flow)) / Math.log(LOSS.ratio));
    return Math.min(1, d);
  }
  function lossFor(rule) { return rule === 'run' ? function (a, b) { return a.id === b.id ? 0 : 1; } : lossNum; }
  function probs(pi) { var P = {}; pi.forEach(function (x) { P[x[0]] = x[1]; }); return P; }
  function bestOption(pi, cand, L) {                                                // the reply with the smallest expected loss: the numbers of one run, or "no run matches"
    var P = probs(pi), pn = P.none || 0, best = { kind: 'none', run: null, risk: 1 - pn };
    cand.forEach(function (a) {
      var rk = pn;
      cand.forEach(function (r) { rk += (P[r.id] || 0) * L(a, r); });
      if (rk < best.risk - 1e-12 || (Math.abs(rk - best.risk) <= 1e-12 && best.kind === 'run' && (P[a.id] || 0) > (P[best.run.id] || 0))) best = { kind: 'run', run: a, risk: rk };
    });
    return best;
  }
  function evoiSlot(pi, cand, slot, L, R0) {                                         // expected value of asking for one slot: loss of the best reply now minus the expected loss after the person answers
    var val = {}, outs = [], P = probs(pi);
    cand.forEach(function (r) { val[r.id] = slotOf(r, slot); if (outs.indexOf(val[r.id]) < 0) outs.push(val[r.id]); });
    var n = outs.length; if (n < 2) return { evoi: 0, outs: outs, after: R0 };
    var tot = 0;
    outs.forEach(function (o) {
      var w = {}, sw = 0, wn = (P.none || 0) / n, bestRisk;
      cand.forEach(function (r) { w[r.id] = (P[r.id] || 0) * (val[r.id] === o ? DP.acc : (1 - DP.acc) / (n - 1)); sw += w[r.id]; });
      bestRisk = sw;                                                               // reply "no run matches"
      cand.forEach(function (a) { var rk = wn; cand.forEach(function (r) { rk += w[r.id] * L(a, r); }); if (rk < bestRisk) bestRisk = rk; });
      tot += bestRisk;
    });
    return { evoi: R0 - tot, outs: outs, after: tot };
  }
  function understood(p, api) {
    var nm = function (g) { var x = siteBy(api, g); return x ? esc(x.name.replace(/^[A-C]\. /, '').replace(/ \(.*$/, '')) : g; }, bits = [];
    if (p.sites.length && p.missing.indexOf('site') < 0) bits.push(p.sites.length > 1 ? 'sites ' + p.sites.join(', ') + ' (each)' : 'site ' + p.sites[0] + ' (' + nm(p.sites[0]) + ')');
    if (p.volume_mgd != null) bits.push(fmtVol(p.volume_mgd));
    bits.push(p.period === 'all' ? 'every day' : (periodText(p.period, p.era) || 'schedule not said'));
    if (p.era) bits.push(ERA_LABEL[p.era]);
    if (p.reads.length) bits.push('reading at ' + p.reads.map(nm).join(' and '));
    return '<b>Release: ' + bits.join(', ') + '.</b>';
  }
  function ceilP(k) {                                                              // highest p_max the constants allow: one run that matches on k words, nothing else
    var PD = root.PecosDecision; if (!PD) return 1;
    var r = PD.e1({ causes: ['x'] }, { verdicts: { x: 'visible' }, items: { x: k || 1 } }, DP, DP.s0, DP.T, DP.gamma, 'corrected');
    return r.pi.filter(function (x) { return x[0] === 'x'; })[0][1];
  }
  function ruleNow() { var e = document.getElementById('peRule'); return e ? e.value : RULE.v; }
  /* E1 to E4 for one request, no text: what the page does and why. The page and the test of "do the equations help" (src/pecos_eqtest.js) both call it. */
  function decideCore(p, kappa, rule, opts) {
    var runs = RUNS(), PD = root.PecosDecision, L = lossFor(rule || RULE.v), verdicts = {}, items = {}, box;
    runs.forEach(function (r) { box = {}; verdicts[r.id] = readRun(r, p, box); items[r.id] = opts && opts.oneWord ? 1 : (box.k || 1); });
    var calc = PD.e1({ causes: runs.map(function (r) { return r.id; }) }, { verdicts: verdicts, items: items }, DP, DP.s0, DP.T, DP.gamma, 'corrected');
    var pi = calc.pi.filter(function (x) { return x[1] > 0; }), m = PD.e2(pi, []), cand = runs.filter(function (r) { return verdicts[r.id] !== 'absent'; }), bo = bestOption(pi, cand, L), thr = 1 - kappa;
    var core = { runs: runs, verdicts: verdicts, items: items, calc: calc, pi: pi, m: m, cand: cand, best: bo, risk0: bo.risk, kappa: kappa, thr: thr, rule: rule || RULE.v, nets: null, L: L };
    if (bo.risk <= kappa + 1e-9) {
      core.run = bo.run; core.action = bo.kind === 'none' ? 'none' : ((m.top === bo.run.id && m.pmax >= thr - 1e-9) ? 'answer' : 'assume');
      return core;
    }
    core.nets = ['site', 'volume', 'schedule'].map(function (slot) { var e = evoiSlot(pi, cand, slot, L, bo.risk); return { slot: slot, evoi: e.evoi, outs: e.outs, after: e.after }; }).sort(function (a, b) { return b.evoi - a.evoi; });
    if (core.nets[0].evoi - kappa > 1e-9) { core.action = 'ask'; core.slot = core.nets[0].slot; } else core.action = 'decline';
    return core;
  }
  function slotSpread(cand) {                                                         // how far the figures of the reply move over the runs still possible: min and max of each
    var g = [], mo = [], fl = [];
    cand.forEach(function (r) { var h = headline(r); if (h.g != null) g.push(h.g); if (h.mo != null) mo.push(h.mo); if (h.flow > 0) fl.push(h.flow); });
    var rg = function (a) { return a.length ? [Math.min.apply(null, a), Math.max.apply(null, a)] : null; };
    return { g: rg(g), mo: rg(mo), flow: rg(fl) };
  }
  function whyAsk(cand, I) {                                                          // the reason for the question: what moves in the reply
    var sp = slotSpread(cand), bits = [];
    if (sp.g && (sp.g[1] - sp.g[0] >= 5 || (sp.mo && sp.mo[1] - sp.mo[0] >= 5))) bits.push(NF(sp.g[0], 0) + ' to ' + NF(sp.g[1], 0) + ' % of the release at the Girvin gauge' + (sp.mo ? ' and ' + NF(sp.mo[0], 0) + ' to ' + NF(sp.mo[1], 0) + ' % at the Rio Grande' : ''));
    if (sp.flow && sp.flow[1] / sp.flow[0] >= LOSS.ratio) bits.push('a flow at Girvin from ' + NF(sp.flow[0], 2) + ' to ' + NF(sp.flow[1], 2) + ' m³/s');
    return bits.length ? ' ' + I('Why ask: the runs that still fit your words give ' + bits.join(', and ') + '.') : '';
  }
  function whyHtml(c, outcome) {
    var P = probs(c.pi), rowsHtml = '', ruled = 0, kappa = c.kappa, thr = c.thr, m = c.m, answerRule = c.rule === 'answer';
    c.calc.rows.forEach(function (r) { if (!r.kept) ruled++; });
    c.calc.rows.filter(function (r) { return r.kept; }).sort(function (a, b) { return P[b.h] - P[a.h]; }).forEach(function (r) {
      rowsHtml += '<tr><td>' + esc(dispId(r.h)) + '</td><td>' + r.v + (c.items[r.h] > 1 && r.v === 'visible' ? ' (' + c.items[r.h] + ' words)' : '') + '</td><td>' + r.z.toFixed(2) + '</td><td>' + (P[r.h] * 100).toFixed(1) + ' %</td></tr>';
    });
    rowsHtml += '<tr><td>no run matches</td><td></td><td></td><td>' + ((P.none || 0) * 100).toFixed(1) + ' %</td></tr>';
    var h = '<details class="pe-why"><summary>Why this reply?</summary>' +
      '<p><b>E1</b>: each run gets a score z that grows with the number of your words it matches (site, volume, schedule, years), and becomes a probability. ' + ruled + ' runs are ruled out because their site, volume, schedule or years differ from your words (when you name no years, the recent runs 2022–2025 are the default reading).</p>' +
      '<table><tr class="muted"><td>run</td><td>what your words say</td><td>score z</td><td>probability</td></tr>' + rowsHtml + '</table>' +
      '<p><b>E2</b>: the largest probability is p_max = ' + (m.pmax * 100).toFixed(1) + ' % (' + esc(m.top === 'none' ? 'no run matches' : dispId(m.top)) + ').</p>' +
      '<p><b>E3</b>: ' + (answerRule
        ? 'the tool answers when the expected loss of its best reply is at most κ = ' + kappa.toFixed(2) + '. A reply counts as wrong when a figure it shows is off by ' + LOSS.pp + ' points of the release, or the flow by a factor ' + LOSS.ratio + ' (smaller gaps count in proportion), so runs that give the same figures are not told apart. Expected loss of the best reply now: <b>' + c.risk0.toFixed(3) + '</b> (the registered rule, which counts only the wrong run, would use 1 − p_max = ' + (1 - m.pmax).toFixed(3) + ').'
        : 'with κ = ' + kappa.toFixed(2) + ' the tool answers when p_max ≥ 1 − κ = ' + (thr * 100).toFixed(0) + ' % (the registered rule: only the right run counts).') + ' ' + outcome + '</p>';
    if (c.nets) h += '<p><b>E4</b>: value of asking = loss of the best reply now minus the expected loss after your reply; net value = value − κ:</p><table><tr class="muted"><td>ask for the</td><td>loss after asking</td><td>value</td><td>net</td></tr>' + c.nets.map(function (n) { return '<tr><td>' + n.slot + '</td><td>' + n.after.toFixed(3) + '</td><td>' + n.evoi.toFixed(3) + '</td><td>' + (n.evoi - kappa >= 0 ? '+' : '') + (n.evoi - kappa).toFixed(3) + '</td></tr>'; }).join('') + '</table>';
    return h + '<p class="muted">Same equations and code as the Pecos case of the paper (parameters w 4, T 1, γ 0.5). Here the “causes” are the runs you might mean, not defects of the model: a proposed use, not a registered result. The reading of your words, the accuracy of your reply (95 %) and what counts as a wrong number are assumed.</p><p><b>What p means.</b> It is the probability that this is the run you meant. It says nothing about how reliable the hydrology is: for that, see “How reliable are these results?”. Highest p reachable with these constants: ' + (ceilP(1) * 100).toFixed(0) + ' % when one word matches, ' + (ceilP(3) * 100).toFixed(1) + ' % when three do, because “no run matches” keeps a fixed weight.</p></details>';
  }
  function spreadNote(c, run, I) {                                                   // answered on an assumption: what the other runs that fit the words would have said
    var P = probs(c.pi), others = c.cand.filter(function (r) { return r.id !== run.id && (P[r.id] || 0) >= 0.01; });
    if (!others.length) return '';
    var h0 = headline(run), dg = 0, dm = 0, df = 1;
    others.forEach(function (r) { var h = headline(r); if (h.g != null && h0.g != null) dg = Math.max(dg, Math.abs(h.g - h0.g)); if (h.mo != null && h0.mo != null) dm = Math.max(dm, Math.abs(h.mo - h0.mo)); if (h.flow > 0 && h0.flow > 0) df = Math.max(df, h.flow / h0.flow, h0.flow / h.flow); });
    return I('Your words also fit ' + others.length + ' other run' + (others.length > 1 ? 's' : '') + ' (' + others.slice(0, 4).map(function (r) { return esc(dispId(r.id)); }).join(', ') + (others.length > 4 ? ', …' : '') + '). Their figures differ from these by at most ' + NF(dg, 0) + ' points of the release at Girvin and ' + NF(dm, 0) + ' at the Rio Grande' + (df > 1.05 ? ', and their flow by a factor ' + NF(df, 1) : '') + ', so I did not ask.') + '<br>';
  }
  /* A volume that was never run, between two volumes that were: the figures of the two neighbours bracket it. The shares are almost the same at every volume (the river treats a
   * small release like a large one), and the flow grows in proportion to the volume, so the flow is scaled from each neighbour. A range from runs, not a run; outside the volumes run, no range. */
  function bracketFor(p) {
    if (p.sites.length !== 1 || p.volume_mgd == null) return null;
    var era = p.era || 'recent', key = p.sites[0], v = p.volume_mgd, same = RUNS().filter(function (r) { return r.era === era && runKey(r) === key && r.schedule === p.period; }).map(function (r) { return { run: r, v: r.mgd[key] }; }).sort(function (a, b) { return a.v - b.v; }), lo = null, hi = null;
    same.forEach(function (x) { if (x.v < v - 0.005) lo = x; if (x.v > v + 0.005 && !hi) hi = x; });
    if (!lo || !hi) return null;
    var hl = headline(lo.run), hh = headline(hi.run), rg = function (a, b) { return (a == null || b == null) ? null : [Math.min(a, b), Math.max(a, b)]; };
    return { lo: lo, hi: hi, v: v, g: rg(hl.g, hh.g), mo: rg(hl.mo, hh.mo), low: rg(hl.low, hh.low), flow: rg(hl.flow * v / lo.v, hh.flow * v / hi.v) };
  }
  function bracketHtml(b, p, I) {
    var rng = function (a, d, u) { if (!a) return ''; return Math.abs(a[1] - a[0]) < (d === 0 ? 1 : 0.01) ? 'about ' + NF((a[0] + a[1]) / 2, d) + u : NF(a[0], d) + ' to ' + NF(a[1], d) + u; };
    return '<b>No run at ' + fmtVol(b.v) + ' for site ' + p.sites[0] + '</b>, but the runs at ' + b.lo.v + ' and ' + b.hi.v + ' MGD bracket it. At the Girvin gauge ' + rng(b.flow, 2, ' m³/s') + ' would arrive (' + rng(b.g, 0, ' %') + ' of the release)' + (b.low ? ', ' + rng(b.low, 0, ' %') + ' of the river on the lowest-flow days' : '') + (b.mo ? '; ' + rng(b.mo, 0, ' %') + ' reaches the Rio Grande' : '') + '. ' +
      I('A range from the two neighbouring runs, with the flow scaled to the volume: not a run of its own.');
  }
  function decideRelease(p, api, I) {
    var runs = RUNS(), PD = root.PecosDecision;
    if (!runs.length || !PD) return { html: 'No run results are loaded in this page.' };
    var kappa = kappaNow(), c = decideCore(p, kappa, ruleNow()), thr = c.thr, m = c.m, said = understood(p, api);
    LAST = { action: c.action, run: c.run };
    if (c.action === 'answer' || c.action === 'assume') {
      var run = c.run, note = '';
      if (p.missing.length) {                                                         // the words named no site or volume, but one reply is good enough: say so
        p.sites = Object.keys(run.mgd); p.site = p.sites[0]; p.volume_mgd = run.mgd[p.site]; p.missing = [];
        p.assumed.push(c.action === 'answer' ? 'site and volume taken from the run that fits your words' : 'site and volume taken from the most likely run (' + dispId(run.id) + ')'); said = understood(p, api);
      }
      if (c.action === 'assume') note = spreadNote(c, run, I);
      api.whole();
      var rt = releaseTables(run, p, api, I);
      return { html: said + '<br>' + rt.head, more: (p.assumed.length ? I('Assumed: ' + p.assumed.join('; ') + '.') + '<br>' : '') + note + rt.more + whyHtml(c, c.action === 'answer' ? 'It answers.' : 'p_max is ' + (m.pmax * 100).toFixed(0) + ' %, but the runs that fit give about the same figures, so asking would not change the reply: it answers and says what it assumed.'), links: rt.links, map: rt.map };
    }
    api.whole();
    if (c.action === 'none') {                                                        // E3: "none of the known causes" is itself the answer
      var rs = p.sites, vols = rs.length ? volumesFor(rs, p.period, p.era) : [], dryTxt = 'the dry year ' + DRY_YEAR[p.era || 'recent'], br = bracketFor(p);
      LAST.bracket = !!br;
      if (br) return { html: said + '<br>' + bracketHtml(br, p, I) + whyHtml(c, 'No run matches, but the runs at the two neighbouring volumes bracket the request, so it gives the range and says that it is not a run.'), ask: vols.map(function (x) { return x + ' MGD'; }), keep: true, links: [mapLink(), chartLink(3, { vol: br.lo.v, run: br.lo.run.id })], map: function () { api.whole(); } };
      var msg = rs.length && vols.length ? 'There is no run at that volume. For ' + (rs.length > 1 ? 'these sites together' : 'site ' + rs[0]) + (p.period === 'all' ? '' : ' with this schedule') + ', runs exist for ' + vols.join(', ') + ' MGD.'
        : (rs.length && p.period !== 'all' ? 'A release ' + { dry: 'only in ' + dryTxt, summer: 'only from June to September' }[p.period] + ' was run only for site A at 10 MGD.' : 'No run matches that combination of site, volume and schedule.');
      var chipsN = rs.length && vols.length ? vols.map(function (x) { return x + ' MGD'; }) : (p.period !== 'all' ? ['Release 10 MGD at site A in June to September', 'Release 10 MGD at site A in ' + dryTxt] : ['Which runs are there?']);
      return { html: said + '<br>' + msg + ' ' + I('I will not make up a number for a run that does not exist.') + whyHtml(c, 'The most likely reading is that no run matches, so it says so.'),
               ask: chipsN, keep: rs.length > 0 && vols.length > 0 };
    }
    var cand = c.cand, best = c.nets && c.nets[0];
    if (c.action === 'ask') {
      var q, chipsQ, why = whyAsk(cand, I);
      if (best.slot === 'site') {
        q = 'Which site? A (Orla), B (Pecos / Barstow) or C (Girvin).';
        chipsQ = best.outs.map(function (o) { var ks = o.split('+'); if (ks.length === 1) return 'Site ' + o; var r0 = cand.filter(function (r) { return slotOf(r, 'site') === o; })[0]; return 'Release ' + r0.mgd[Object.keys(r0.mgd)[0]] + ' MGD at ' + ks.join(', '); });
      } else if (best.slot === 'volume') {
        var vs = best.outs.slice().sort(function (a, b) { return parseFloat(a) - parseFloat(b); });
        q = 'How much water? For example 4.2 MGD (0.184 m³/s). Runs exist for ' + vs.map(function (x) { return x.split('+')[0]; }).join(', ') + ' MGD' + (p.sites.length > 1 ? ' at each of these sites' : '') + '.';
        chipsQ = vs.map(function (x) { return x.split('+')[0] + ' MGD'; });
      } else {
        q = 'Which schedule: every day of the year, only the dry year ' + DRY_YEAR[p.era || 'recent'] + ', or only June to September?';
        chipsQ = best.outs.map(function (o) { return { all: 'All years', dry: 'The dry year ' + DRY_YEAR[p.era || 'recent'], summer: 'June to September' }[o]; });
      }
      return { html: said + '<br>' + q + why + whyHtml(c, 'The expected loss of the best reply (' + c.risk0.toFixed(2) + ') is above κ, so it asks (E4 picked the question: ' + best.slot + ').'), ask: chipsQ, keep: true };
    }
    var guess = m.top !== 'none' ? runs.filter(function (r) { return r.id === m.top; })[0] : null, gks = guess ? Object.keys(guess.mgd) : [];
    var gtxt = guess ? 'release at ' + (gks.length > 1 ? 'sites ' + gks.join(', ') : 'site ' + gks[0]) + ' ' + guess.mgd[gks[0]] + ' mgd ' + { all: 'all years', dry: 'dry year', summer: 'june to september' }[guess.schedule] : '';
    var why4 = whyHtml(c, 'The expected loss of the best reply is above κ and no question has a positive net value, so it declines.');
    if (p.volume_mgd == null && !p.sites.length) return { html: said + '<br>Tell me <b>where</b> (site A, B or C) and <b>how much</b> (for example 4.2 MGD), and I will answer from the finished run.' + why4, ask: ['Release 4.2 MGD at site A', 'Which runs are there?'], keep: true };
    return { html: said + '<br>I decline to pick a run: ' + (guess ? 'my best guess is ' + esc(dispId(guess.id)) + ' (' + (m.pmax * 100).toFixed(0) + ' %), below the ' + (thr * 100).toFixed(0) + ' % needed at this κ' : 'no run is likely enough') + ', and asking would not pay. ' +
      'Say the site, the volume and the schedule.' +
      why4.replace('</details>', '<p class="muted">A small κ is demanding: some probability always stays on “no run matches”, so even a complete request may be declined.</p></details>'), ask: (guess ? [gtxt.replace(/^release/, 'Release')] : []).concat(['Which runs are there?']) };
  }

  /* ---- MORE QUESTIONS, for the people who would read these results: a permit reviewer, someone who lives or farms downstream, a water planner, an operator.
   * Every number is read from a finished run (PECOS_RESULTS) or from the observed USGS gauges with the change of the run added day by day (PECOS_EFFECTS); nothing is computed
   * that a run does not give. A question that needs one run asks for the site and the volume, and declines when there is no run, like the release question. */
  var GAUGE = { '08412500': ['Orla', 79], '08437710': ['Grandfalls', 57], '08446500': ['Girvin', 43], '08447000': ['Sheffield', 23] };
  var MONTH_NAME = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var UNIT_NAME = { mgd: 'MGD', m3s: 'm³/s', bpd: 'barrels per day', afy: 'acre-feet per year' };
  function EFF() { return root.PECOS_EFFECTS || {}; }
  function gaugeOf(run, site) { return run.gauges.filter(function (g) { return g.site_no === site; })[0]; }
  function fmtN(x) { return Math.round(x).toLocaleString('en-US'); }

  function resolveRun(p) {                               // the run the words point to, or the reply that asks for what is missing / says there is none
    var rs = p.sites.length ? p.sites : (p.site ? [p.site] : []);
    if (p.missing.indexOf('site') >= 0 || !rs.length) return { reply: { html: 'Which site? A (Orla), B (Pecos / Barstow) or C (Girvin).', ask: ['Site A', 'Site B', 'Site C'], keep: true } };
    if (p.missing.indexOf('volume') >= 0) { var av = volumesFor(rs, p.period, p.era); return { reply: { html: 'How much water? For example 4.2 MGD (0.184 m³/s). Runs exist for ' + av.join(', ') + ' MGD.', ask: av.map(function (x) { return x + ' MGD'; }), keep: true } }; }
    var run = findRun(rs, p.volume_mgd, p.period, p.era);
    if (!run) { var vols = volumesFor(rs, p.period, p.era); return { reply: { html: 'There is no run at that volume and schedule. ' + (vols.length ? 'For ' + (rs.length > 1 ? 'these sites together' : 'site ' + rs[0]) + ' runs exist for ' + vols.join(', ') + ' MGD. ' : '') + '<span class="muted">I will not make up a number for a run that does not exist.</span>', ask: vols.map(function (x) { return x + ' MGD'; }), keep: vols.length > 0 } }; }
    return { run: run };
  }

  function unitsAnswer(v, unit) {
    var mgd = unit === 'mgd' ? v : unit === 'bpd' ? v * 42 / 1e6 : unit === 'afy' ? v / 1120.2 : v / MGD;
    var all = [0.84, 4.2, 5.04, 10, 25], near = all.slice().sort(function (a, b) { return Math.abs(a - mgd) - Math.abs(b - mgd); })[0];
    var forms = { mgd: NF(mgd, mgd < 1 ? 3 : 2) + ' MGD', m3s: NF(mgd * MGD, 3) + ' m³/s', bpd: fmtN(mgd * 1e6 / 42) + ' barrels per day', afy: fmtN(mgd * 1120.2) + ' acre-feet per year' };
    var others = ['mgd', 'm3s', 'bpd', 'afy'].filter(function (k) { return k !== unit; });
    return { html: (v % 1 ? String(v) : fmtN(v)) + ' ' + UNIT_NAME[unit] + ' = <b>' + forms[others[0]] + '</b>' + others.slice(1).map(function (k) { return ' = ' + forms[k]; }).join('') + '.' +
      '<br><span class="muted">The runs release 0.84, 4.2, 5.04, 10 and 25 MGD at site A (4.2, 10 and 25 at B and C); the closest to this volume is ' + near + ' MGD.</span>', ask: ['Release ' + near + ' MGD at site A'] };
  }

  function permitsAnswer(p) {
    var era = p.era || 'recent', rs = RUNS().filter(function (r) { return r.era === era && r.basis === 'volume of a real permit application'; }).sort(function (a, b) { return a.total_mgd - b.total_mgd; }), E = EFF();
    if (!rs.length) return { html: 'No run is based on a permit application in this set of years.' };
    var note = { 0.84: 'phase 2 of application WQ0005495000 to the TCEQ', 4.2: 'phase 3, the final volume, of the same application' };
    var rows = rs.map(function (r) {
      var g = gaugeOf(r, '08446500'), mo = r.points.mouth.change_m3s[r.window];
      return '<tr><td>' + r.total_mgd + ' MGD <span class="muted">(' + (note[r.total_mgd] || '') + ')</span></td><td>' + fmtN(r.barrels_per_day) + '</td><td>' + NF(g.arrives_m3s) + ' m³/s</td><td>' + NF(g.share_all_pct, 0) + ' % / ' + NF(g.share_low10_pct, 0) + ' %</td><td>' + NF(mo) + ' m³/s</td></tr>';
    }).join('');
    var o = E.observed && E.observed[era] && E.observed[era]['08446500'], r4 = rs.filter(function (r) { return r.total_mgd === 4.2; })[0], w = r4 && E.with_obs && E.with_obs[r4.id] && E.with_obs[r4.id]['08446500'];
    return { html: '<b>Volumes of a real permit application</b> (WQ0005495000, released at site A, ' + ERA_LABEL[era] + (p.era_said ? '' : ', assumed') + '): ' + rs.map(function (r) { return '<b>' + r.total_mgd + '</b>'; }).join(', ') + ' MGD. (The 5.04 MGD run is illustrative: the two phases added together, not an application.)' +
        (o && w ? ' With 4.2 MGD the observed median flow at Girvin goes from ' + NF(o.fdc[4], 2) + ' to <b>' + NF(w.fdc[4], 2) + ' m³/s</b>, and the low flow (exceeded 90 % of days) from ' + NF(o.fdc[6], 2) + ' to <b>' + NF(w.fdc[6], 2) + ' m³/s</b>.' : ''),
      more: '<table><tr class="muted"><td>volume</td><td>barrels per day</td><td>reaches the Girvin gauge</td><td>share of the observed river at Girvin: all days / lowest 10 % of days</td><td>reaches the Rio Grande</td></tr>' + rows + '</table>' +
        '<span class="muted">These are the volumes of the application, not a review of it: the sites are channel centres, the model is not calibrated and the runs are flow only.</span>',
      links: r4 ? [chartLink(5, { run: r4.id, gauge: '08446500' })] : [], ask: ['Release 4.2 MGD at site A', 'How many dry days would 4.2 MGD at site A leave at Girvin?'] };
  }

  function erasAnswer(p, api) {
    var rs = p.sites.length ? p.sites : (p.site ? [p.site] : ['A']), vol = p.volume_mgd != null ? p.volume_mgd : 10, per = p.period || 'all', a = findRun(rs, vol, per, 'recent'), b = findRun(rs, vol, per, 'early'), E = EFF();
    if (!a || !b) { var vols = volumesFor(rs, per, 'recent'); return { html: 'There is no pair of runs for that site, volume and schedule. ' + (vols.length ? 'For ' + (rs.length > 1 ? 'these sites together' : 'site ' + rs[0]) + ' runs exist for ' + vols.join(', ') + ' MGD in both sets of years.' : ''), ask: vols.map(function (x) { return 'Compare 2003–2009 and 2022–2025 for site A at ' + x + ' MGD'; }) }; }
    var cell = function (r) {
      var g = gaugeOf(r, '08446500'), mo = r.points.mouth.change_m3s[r.window], rel = r.total_mgd * MGD * onFraction(r), o = E.observed && E.observed[r.era]['08446500'], w = E.with_obs && E.with_obs[r.id] && E.with_obs[r.id]['08446500'];
      return [NF(g.arrives_pct_on, 0) + ' %', NF(mo / rel * 100, 0) + ' %', o ? NF(o.fdc[4], 2) + ' m³/s' : '', o && w ? NF(w.fdc[4], 2) + ' m³/s' : '', NF(g.share_all_pct, 0) + ' % / ' + NF(g.share_low10_pct, 0) + ' %'];
    }, ca = cell(a), cb = cell(b), lab = ['reaches the Girvin gauge (share of the release)', 'reaches the Rio Grande (share of the release)', 'observed median flow at Girvin', 'median flow at Girvin with the release added', 'release as share of the river at Girvin: all days / lowest 10 %'];
    var rows = lab.map(function (l, i) { return '<tr><td>' + l + '</td><td>' + ca[i] + '</td><td>' + cb[i] + '</td></tr>'; }).join('');
    return { html: '<b>The same release in both sets of years</b> (' + (rs.length > 1 ? 'sites ' + rs.join(', ') + ' (each)' : 'site ' + rs[0]) + ', ' + fmtVol(vol) + '): reaches Girvin <b>' + ca[0] + '</b> in 2022–2025 and <b>' + cb[0] + '</b> in 2003–2009; reaches the Rio Grande ' + ca[1] + ' and ' + cb[1] + '. The recent river is far lower, so the same water is a much bigger part of it.',
      more: '<table><tr class="muted"><td></td><td>2022–2025</td><td>2003–2009</td></tr>' + rows + '</table><span class="muted">The share that arrives differs by up to 2.5 points between the two sets of years. They also differ in groundwater pumping (on in 2022–2025, off in 2003–2009); in the same years, with and without pumping, the difference is below 0.5 points.</span>',
      links: [chartLink(1, { run: a.id }), chartLink(1, { run: b.id })].map(function (l, i) { l.t = i ? '2003–2009' : '2022–2025'; return l; }) };
  }

  function dryDaysAnswer(p, api, I) {
    var r = resolveRun(p); if (r.reply) return r.reply;
    var run = r.run, E = EFF(), lines = [], key = null;
    var rows = run.gauges.map(function (g) {
      var o = E.observed && E.observed[run.era][g.site_no], w = E.with_obs && E.with_obs[run.id] && E.with_obs[run.id][g.site_no]; if (!o || !w || !o.below) return '';
      if (g.site_no === '08446500' || !key) key = { g: g, o: o, w: w };
      return '<tr><td>' + esc(g.name) + '</td><td>' + NF(o.below['0.01'], 0) + ' % → ' + NF(w.below['0.01'], 0) + ' %</td><td>' + NF(o.below['0.1'], 0) + ' % → ' + NF(w.below['0.1'], 0) + ' %</td><td class="muted">' + o.days + '</td></tr>';
    }).join('');
    api.whole();
    return { html: understood(p, api) + (key ? '<br>At the <b>' + esc(key.g.name) + '</b> gauge (' + ERA_LABEL[run.era] + '), days with almost no flow. ' + (key.o.below['0.01'] >= 0.5 || key.w.below['0.01'] >= 0.5 ? 'Under 0.01 m³/s: <b>' + NF(key.o.below['0.01'], 0) + ' %</b> of the days without the release, <b>' + NF(key.w.below['0.01'], 0) + ' %</b> with it. ' : '') + 'Under 0.1 m³/s: <b>' + NF(key.o.below['0.1'], 0) + ' %</b> of the days without the release, <b>' + NF(key.w.below['0.1'], 0) + ' %</b> with it.' : '<br>The gauges are upstream of this release, so their days do not change.'),
      more: (p.assumed.length ? I('Assumed: ' + p.assumed.join('; ') + '.') + '<br>' : '') + '<b>Days with almost no flow, as observed and with this release added</b> (USGS gauges, ' + ERA_LABEL[run.era] + '; run ' + esc(dispId(run.id)) + '):' +
        '<table><tr class="muted"><td></td><td>days under 0.01 m³/s (10 L/s)</td><td>days under 0.1 m³/s</td><td>days with a record</td></tr>' + rows + '</table>' +
        I('Share of days, from the USGS flow of each day plus the change the run gives on that day. A gauge upstream of the release is not listed.' + (run.schedule !== 'all' ? ' This release is on only ' + periodText(run.schedule, run.era).replace(' only', '') + ', so the share of days is averaged over the whole window.' : '') + ' Flow only; developer build; not a prediction.'),
      links: key ? [chartLink(5, { run: run.id, gauge: key.g.site_no })] : [] };
  }

  function monthsAnswer(p, api, I) {
    var r = resolveRun(p); if (r.reply) return r.reply;
    var run = r.run, E = EFF(), site = p.gauge, g = gaugeOf(run, site), nm = GAUGE[site][0];
    if (!g) return { html: understood(p, api) + '<br>The ' + nm + ' gauge is upstream of this release, so the river there does not change. Try Girvin or Sheffield.', ask: ['Which months matter most at Girvin for 10 MGD at site A?'] };
    var o = E.observed[run.era][site].month, w = E.with_obs[run.id][site].month, best = -1, low = -1, rows = '';
    for (var i = 0; i < 12; i++) {
      if (o[i] == null || w[i] == null) { rows += '<tr><td>' + MONTH_NAME[i] + '</td><td colspan="3" class="muted">no record</td></tr>'; continue; }
      var sh = w[i] > 0 ? (w[i] - o[i]) / w[i] * 100 : 0;
      if (best < 0 || sh > ((w[best] - o[best]) / w[best] * 100)) best = i;
      if (low < 0 || o[i] < o[low]) low = i;
      rows += '<tr><td>' + MONTH_NAME[i] + '</td><td>' + NF(o[i], 2) + '</td><td>' + NF(w[i], 2) + '</td><td>' + NF(sh, 0) + ' %</td></tr>';
    }
    api.whole();
    var bsh = best >= 0 && w[best] > 0 ? (w[best] - o[best]) / w[best] * 100 : 0;
    return { html: understood(p, api) + '<br>At the <b>' + nm + '</b> gauge (' + ERA_LABEL[run.era] + ') the river is lowest in <b>' + (low >= 0 ? MONTH_NAME[low] : '') + '</b>' + (low >= 0 ? ' (' + NF(o[low], 2) + ' m³/s)' : '') + ' and the release is the biggest part of it in <b>' + (best >= 0 ? MONTH_NAME[best] : '') + '</b> (' + NF(bsh, 0) + ' % of the river).',
      more: (p.assumed.length ? I('Assumed: ' + p.assumed.join('; ') + '.') + '<br>' : '') + '<b>Month by month at the ' + nm + ' gauge</b> (mean flow, m³/s; USGS ' + ERA_LABEL[run.era] + ', run ' + esc(dispId(run.id)) + '):' +
        '<table><tr class="muted"><td></td><td>observed</td><td>with the release</td><td>release as share of the river</td></tr>' + rows + '</table>' + I('Monthly means of the days with a record. Flow only; developer build; not a prediction.'),
      links: [chartLink(4, { run: run.id, pt: GAUGE[site][1] })] };
  }

  function limitsAnswer() {
    var ri = eraInfo('recent'), bo = (ri.base_vs_usgs || []).filter(function (b) { return /Girvin/.test(b.gauge); })[0], wu = (ri.warmup_check || [])[2];
    return { html: '<b>How far to trust these answers.</b> Each one is what a finished run of the Pecos SWAT+ model gave: <b>flow only</b>, a <b>model that is not calibrated</b> and a developer build. Points between the sites and mixes are estimates (they match the real runs to within ' + (reachReady() ? NF(Math.max(RC().checkPts('recent'), RC().checkPts('early')), 1) : '0.2') + ' points of percent where that can be checked). With no run for your question, it says so; it never makes up a number.',
      more: '<ul class="pe-ul">' +
      '<li><b>What they are.</b> The page never runs the model: every number is read from a finished run or from the USGS gauges with the change of the run added day by day.</li>' +
      '<li><b>The model is not calibrated.</b> ' + (bo ? 'In 2022–2025 its mean flow at Girvin is ' + NF(bo.sim_mean_m3s, 1) + ' m³/s against ' + NF(bo.obs_mean_m3s, 2) + ' observed' : 'Its flows are far above the gauges’') + ' (1.5 to 16 times at the four gauges in 2003–2009). That is why the answers use the <i>change</i> a release produces and add it to the observed river.</li>' +
      '<li><b>The same release gives the same share.</b> The share that reaches Girvin changes by less than 2 points with the volume (0.84 to 25 MGD) and by up to 2.5 points between the two sets of years, which makes it a stable result of the model, but it is still the model’s.</li>' +
      '<li><b>Points between the sites and mixes are estimates.</b> Only A, B and C were run. For any other point the share is the one the nearest run upstream keeps down each stretch, and a mix is the sum of single-site results.</li>' +
      '<li><b>The stop-pumping route (S) is one volume and four years.</b> Only 4.2 MGD of PDPW was run, replacing the pumping of the nearest Texas cropland cells (one for one, no crop simulated), with groundwater pumping on in both runs; the water table was still rising in 2025, and the model as inherited had pumping off.</li>' +
      '<li><b>Groundwater pumping.</b> All the runs of 2022–2025 have groundwater pumping on (912 Mm³ per year, mostly New Mexico), as the project now runs the model; the model as inherited, and the earlier runs of 2003–2009, have it off. On the 11 releases run both ways for 2022–2025, the share that arrives at Girvin or at the mouth differs by less than 0.5 points of percent, and the base river drops about 1 %.</li>' +
      '<li><b>Developer build.</b> The runs use SWAT+ 62.0.1 with patches of the project: one lets GWFLOW’s river exchange reach the streamflow, one is the water-loss fix below. They have not been repeated with an official SWAT+ release.</li>' +
      '<li><b>Water-loss fault, corrected on 28 December 2026.</b> With groundwater flow on, the program removed channel-bed seepage from the river without giving it to the aquifer. Every run of this page was made again with the fault corrected; a control run with the old program gave exactly the old flows, so the change in the numbers comes from the correction alone.</li>' +
      '<li><b>Warm-up.</b> ' + (wu ? 'Starting three years earlier changes the 2022–2025 base flow at Girvin by ' + NF(wu.diff_pct, 1) + ' %; ' : '') + 'whether it changes the share that arrives was not tested.</li>' +
      '<li><b>Scenarios, not permits.</b> The sites are channel centres and the volumes 10 and 25 MGD are illustrative; the page is not a permit assessment. Not included: climate change, other sources of water, effluent quality.</li></ul>', ask: ['What can I ask?', 'Which runs are there?'] };
  }

  function askAnswer() {
    var G = function (who, qs) { return '<li><b>' + who + '</b><br>' + qs.map(function (q) { return '“' + q + '”'; }).join(' &middot; ') + '</li>'; };
    return { html: '<b>What you can ask</b> (in English or Spanish; 2022–2025 unless you name the years): <b>where a release goes</b> along the river, <b>mixes</b> of releases, <b>how much to release</b> for a goal, <b>dry days</b>, <b>months</b>, the <b>permit volumes</b>, the <b>land use, slope and soil</b> of a place, the <b>water table</b> when PDPW (polished desalinated produced water) replaces pumping, the <b>irrigation</b> runs and Roswell NM, and where a discharge goes. Salts, crops and fish were <b>not run</b>: the page says so and shows what was measured in pilot plants. You can also click the river or a subbasin. Pick one:',
      more: '<ul class="pe-ul">' +
      G('Reviewing a permit', ['What do the permit applications add?', 'Release 4.2 MGD at site A', 'How reliable are these results?']) +
      G('Living or farming downstream', ['How many dry days would 4.2 MGD at site A leave at Girvin?', 'Which months matter most at Girvin for 10 MGD at site A?', 'How much reaches the Rio Grande from site B at 25 MGD?']) +
      G('Planning where to release', ['Compare sites A, B and C at 10 MGD', 'Release 10 MGD at site B in the dry year', 'Release 10 MGD at site A in June to September']) +
      G('Operating a treatment plant', ['Release 100,000 barrels per day at site A', 'How much is 4.2 MGD in barrels per day?', 'Release 12,000 acre-feet per year at site A']) +
      G('Landowners, ranchers', ['Slope and soil at Girvin', 'What is the elevation of subbasin 95?']) +
      G('Agriculture: treated water used for irrigation instead of pumping (run: the water table, the river, where the water stays)', ['What happens to the water table if 4.2 MGD replaces pumping near site B?', 'How much of the pumping does 4.2 MGD replace near site A?', 'How long until the water table rises near site C?', 'Does replacing pumping change the river?', 'How far does the rise of the water table reach?', 'Discharge to the river or replace pumping: which is better?']) +
      G('Agriculture: crops and soil (not run: the page says so and gives what was measured in pilot plants)', ['Will irrigating with produced water salinize the soil?', 'Is the water safe for crops?']) +
      G('Looking along the river (or click on it)', ['How far does the water go from site A?', 'Where is the water lost?', 'Where does the discharged water go?', 'Release 10 MGD at km 100']) +
      G('Sizing a release', ['How much do I need to release at site A to get 0.3 m³/s at Girvin?', 'Release 5 MGD at A and 8 MGD at B']) +
      G('Comparing then and now', ['Compare 2003–2009 and 2022–2025 for 10 MGD at site A']) +
      G('Salts and fish (not run: the page says so and gives what was measured in pilot plants)', ['What happens to salinity if I release 4.2 MGD at site B?', 'How much salt does 7 MGD at site A add at Girvin?', 'Is it safe for fish?']) +
      G('A volume that was not run: you get a range from the runs at 4.2 and 10 MGD', ['Release 7 MGD at site B']) +
      G('What has been run', ['Which runs are there?', 'How reliable are these results?']) + '</ul>', ask: ['What happens to the water table if 4.2 MGD replaces pumping near site B?', 'Is the water safe for crops?', 'How far does the water go from site A?', 'Release 10 MGD at km 100', 'Release 5 MGD at A and 8 MGD at B', 'How much do I need to release at site A to get 0.3 m³/s at Girvin?', 'What do the permit applications add?', 'How many dry days would 4.2 MGD at site A leave at Girvin?', 'Slope and soil at Girvin', 'How reliable are these results?'] };
  }

  /* ---- where the water goes along the river (PecosReach, the profile of the 81 channels): how far it goes, a release at any point, mixes of releases, the volume needed ---- */
  var SITE_CH = { A: 80, B: 69, C: 44 };
  var CHART_LABEL = { 1: 'Chart 1: how much stays in the river', 2: 'Chart 2: flow curve', 3: 'Chart 3: which site raises the flow', 4: 'Chart 4: month by month', 5: 'Chart 5: observed river with the release', 6: 'Chart 6: water table by year', 7: 'Chart 7: rise by year', 8: 'Chart 8: how far the rise reaches', 9: 'Chart 9: discharge and stop pumping', 10: 'Chart 10: where the discharged water goes', 11: 'Chart 11: families, zones, irrigation' };
  function RC() { return root.PecosReach; }
  function reachReady() { return RC() && RC().ready(); }
  function pointName(ch) { return { 80: 'site A (Orla / Salt Creek)', 69: 'site B (Pecos / Barstow)', 44: 'site C (Girvin)' }[ch] || ('km ' + NF(RC().chInfo(ch).km, 0) + ' (channel ' + ch + ')'); }
  function pointShort(ch) { return { 80: 'site A', 69: 'site B', 44: 'site C' }[ch] || ('km ' + NF(RC().chInfo(ch).km, 0)); }
  function releasePts(p) {                               // [{ch}] the release points the words name
    if (p.at) return [{ ch: p.at.ch }];
    var s = (p.sites || []).length ? p.sites : (p.site ? [p.site] : []);
    return s.filter(function (g) { return SITE_CH[g]; }).map(function (g) { return { ch: SITE_CH[g] }; });
  }
  function shareNotes(share, k) {                         // a label where the share is below 100 % and has changed since the last label
    var last = null;
    return RC().places(k).filter(function (pl) { var v = Math.round(RC().at(share, pl.ch) * 100), keep = RC().at(share, pl.ch) < 0.995 && v !== last; if (keep) last = v; return keep; }).map(function (pl) { return { channel: pl.ch, text: NF(RC().at(share, pl.ch) * 100, 0) + ' %' }; });
  }
  function gaugeObs(era, ch) {                           // the observed river at a gauge in this set of years (from any run of the era)
    var r = RUNS().filter(function (x) { return x.era === era; })[0]; if (!r) return null;
    return r.gauges.filter(function (g) { return g.channel === ch; })[0] || null;
  }
  var TARGET_NAME = { 79: 'the Orla gauge', 69: 'Pecos / Barstow', 57: 'the Grandfalls gauge', 43: 'the Girvin gauge', 23: 'the Sheffield gauge', 1: 'the mouth at the Rio Grande' };
  function lossList(k, era, I) {                         // the stretches where the model loses water, below channel k
    var L = RC().losses(RC().from(80, era).share, 80).filter(function (l) { return l.ch0 < k; });
    if (!L.length) return '<br>' + I('The model loses no water below this point.');
    return '<br><b>Where the model loses water</b> (net loss: evaporation and the exchange with the aquifer together):<ul class="pe-ul">' + L.map(function (l) {
      return '<li>' + (l.ch0 === l.ch1 ? 'channel ' + l.ch0 : 'channels ' + l.ch0 + '–' + l.ch1) + ', km ' + NF(l.km0, 0) + '–' + NF(l.km1, 0) + (l.ch1 === 1 ? ' (the last channel, which ends at the Rio Grande)' : '') + ': <b>' + NF(l.rel * 100, 0) + ' %</b> of the water that arrives there is lost</li>';
    }).join('') + '</ul>' + I('Everywhere else the model passes the water on unchanged, so the loss falls in few places rather than building up gradually. In the budget of 4.2 MGD, most of what is lost evaporates, from four channels that are about 1,000 m wide in the model (a width still to be confirmed with the model owner). (Corrected on 28 December 2026: earlier figures lost much more here, because the program removed channel-bed seepage from the river without giving it to the aquifer.) Take it as how the model behaves, not as a measurement.');
  }
  function placeRows(share, k, mgd) {
    return RC().places(k).map(function (pl) {
      var s = RC().at(share, pl.ch);
      return '<tr><td>' + pl.name + ' <span class="muted">(km ' + NF(RC().chInfo(pl.ch).km, 0) + ')</span></td><td>' + NF(s * 100, 0) + ' %</td>' + (mgd != null ? '<td>' + NF(s * mgd * MGD) + ' m³/s</td>' : '') + '</tr>';
    }).join('');
  }
  /* An answer is short: the result in a line or two (html), what a person may want to check folded away (more), and buttons that show it: on the map (map, which repeats what the
   * answer did to the map) or in one of the charts below (links). */
  function chartLink(n, o) { var l = { k: 'chart', n: n }; for (var x in (o || {})) l[x] = o[x]; return l; }
  function mapLink() { return { k: 'map' }; }
  function runIdFor(src, era, mgd) { var r = findRun([src], mgd || 10, 'all', era) || findRun([src], 10, 'all', era) || findRun([src], 4.2, 'all', era); return r ? r.id : null; }
  function noLead(s) { return String(s).replace(/^<br>/, ''); }
  function keyShares(sh, k) {                             // "76 % at the Girvin gauge and 31 % at the Rio Grande", for the points below the release
    return [[43, 'at the Girvin gauge'], [1, 'at the Rio Grande']].filter(function (x) { return x[0] < k; }).map(function (x) { return '<b>' + NF(RC().at(sh, x[0]) * 100, 0) + ' %</b> ' + x[1]; }).join(' and ');
  }
  function reachAnswer(p, api, I) {
    if (!reachReady()) return { html: 'The profile of the river is not loaded in this page.' };
    var era = p.era || 'recent', pts = releasePts(p), mgd = p.volume_mgd, ass = p.era_said ? '' : ' ' + I('(Assumed: 2022–2025.)'), k, sh, show, f;
    if (!pts.length) {
      var cols = [80, 69, 44], pl = RC().places(80), prof = cols.map(function (c) { return RC().from(c, era).share; });
      show = function () { api.whole(); api.paintRiver({ share: prof[0], origin: 80, originText: 'release at A', title: 'share of a release at A still in the river' }); api.annotate(shareNotes(prof[0], 80)); };
      show();
      return { html: '<b>How far does the water go?</b> Still in the river at the Girvin gauge: ' + prof.map(function (s, i) { return '<b>' + NF(RC().at(s, 43) * 100, 0) + ' %</b> of a release at ' + 'ABC'.charAt(i); }).join(', ') + ' (mean of the volumes run, ' + ERA_LABEL[era] + '; one volume can differ by a point or two). The map shows A; click the river for any other point.',
        more: 'Share of a release still in the river, from each site:<table><tr class="muted"><td></td><td>released at A</td><td>at B</td><td>at C</td></tr>' + pl.map(function (q) {
          return '<tr><td>' + q.name + ' <span class="muted">(km ' + NF(RC().chInfo(q.ch).km, 0) + ')</span></td>' + cols.map(function (c, i) { return '<td>' + (q.ch < c ? NF(RC().at(prof[i], q.ch) * 100, 0) + ' %' : '–') + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>' + noLead(lossList(80, era, I)),
        links: [mapLink(), chartLink(1, { run: runIdFor('A', era) })], map: show, ask: ['How far does the water go from site B?', 'Release 10 MGD at km 100', 'Compare sites A, B and C at 10 MGD'] };
    }
    k = pts[0].ch; f = RC().from(k, era); sh = f.share;
    var half = RC().crossing(sh, k, 0.5), real = { 80: 1, 69: 1, 44: 1 }[k];
    show = function () { api.whole(); api.paintRiver({ share: sh, origin: k, originText: 'release at ' + pointShort(k), title: 'share of the release still in the river' }); api.annotate(shareNotes(sh, k)); };
    show();
    return { html: '<b>Release at ' + esc(pointShort(k)) + '</b>' + (mgd != null ? ' (' + fmtVol(mgd) + ')' : '') + ', ' + ERA_LABEL[era] + '. Still in the river (mean of the volumes run): ' + keyShares(sh, k) + '.' +
        (mgd != null && k > 43 ? ' At Girvin that is <b>' + NF(RC().at(sh, 43) * mgd * MGD) + ' m³/s</b>.' : '') +
        (half ? ' Half is gone between km ' + NF(RC().chInfo(half.ch + 1).km, 0) + ' and ' + NF(half.km, 0) + '.' : ''),
      more: '<table><tr class="muted"><td></td><td>still in the river</td>' + (mgd != null ? '<td>flow added</td>' : '') + '</tr>' + placeRows(sh, k, mgd) + '</table>' + noLead(lossList(k, era, I)) + '<br>' +
        I(real ? 'This is a site of the runs: the shares are the finished run.' : 'There is no run at this point: the shares are those the run of site ' + f.src + ' keeps down each stretch (see “How reliable are these results?”).') + ' ' + I('Flow only; the model is a developer build.'),
      links: [mapLink(), chartLink(1, { run: runIdFor(f.src, era, mgd) })], map: show, ask: ['How far does the water go from site B?', 'Release 10 MGD at km 100'] };
  }
  function anywhereAnswer(p, api, I) {
    if (!reachReady()) return { html: 'The profile of the river is not loaded in this page.' };
    var era = p.era || 'recent', k = p.at.ch, mgd = p.volume_mgd, ci = RC().chInfo(k);
    if (mgd == null) return { html: 'How much water at ' + esc(pointName(k)) + '? Any volume from 0.84 to 25 MGD works (the share that stays in the river changes by less than 2 points between them).', ask: ['4.2 MGD', '10 MGD', '25 MGD'], keep: true };
    if (k > 80) k = 80;
    var f = RC().from(k, era), sh = f.share, g = gaugeObs(era, 43), real = { 80: 'A', 69: 'B', 44: 'C' }[k], head = '<b>Release ' + fmtVol(mgd) + ' at ' + esc(pointName(k)) + '</b>, ' + ERA_LABEL[era] + (p.era_said ? '' : ' ' + I('(assumed)')) + ': ';
    if (g && k > 43) {
      var add = RC().at(sh, 43) * mgd * MGD, share = add / (add + g.obs_low10_mean_m3s) * 100;
      head += 'at the Girvin gauge <b>' + NF(add) + ' m³/s</b> arrives (<b>' + NF(RC().at(sh, 43) * 100, 0) + ' %</b> of the release), equal to ' + NF(add / g.obs_median_m3s * 100, 0) + ' % of the observed median flow and <b>' + NF(share, 0) + ' %</b> of the river on the lowest-flow days.';
    } else head += 'still in the river: ' + keyShares(sh, k) + '.';
    var show = function () { api.whole(); api.paintRiver({ share: sh, origin: k, originText: 'release at ' + pointShort(k), title: 'share of the release still in the river' }); api.annotate(shareNotes(sh, k)); };
    show();
    var rid = runIdFor(f.src, era, real ? mgd : 10), links = [mapLink(), chartLink(1, { run: rid })];
    if (g && k > 43) links.push(chartLink(5, { run: rid, gauge: '08446500' }));
    return { html: head,
      more: 'Mean while the water is released:<table><tr class="muted"><td></td><td>still in the river</td><td>flow added</td></tr>' + placeRows(sh, k, mgd) + '</table>' + noLead(lossList(k, era, I)) + '<br>' +
        I(real ? 'This is a site of the runs: the numbers are the finished run' + (RUNS().some(function (r) { return r.era === era && Object.keys(r.mgd).join('') === real && Math.abs(r.mgd[real] - mgd) < 0.005 && r.schedule === 'all'; }) ? ' at this volume.' : ' scaled to this volume (the share changes by less than 2 points with the volume).')
          : 'There is no run at this point. The estimate takes the share that the run of site ' + f.src + ' keeps down each stretch of the river (the charts show that run). The same method gives the real runs of B and C to within ' + NF(RC().checkPts(era), 1) + ' points of percent. Flow only; not a permit assessment.'),
      links: links, map: show, ask: ['How far does the water go from site B?', 'Release ' + mgd + ' MGD at km ' + NF(Math.max(8, ci.km - 40), 0), 'How much do I need to release at site A to get 0.3 m³/s at Girvin?'] };
  }
  function mixAnswer(p, api, I) {
    if (!reachReady()) return { html: 'The profile of the river is not loaded in this page.' };
    var era = p.era || 'recent', rel = p.mix.map(function (m) { return { ch: m.ch, mgd: m.mgd }; }), M = RC().mix(rel, era), tot = M.total, totMgd = tot / MGD, top = Math.max.apply(null, rel.map(function (r) { return r.ch; }));
    var rows = RC().places(top).map(function (pl) { var a = RC().at(M.add, pl.ch); return '<tr><td>' + pl.name + ' <span class="muted">(km ' + NF(RC().chInfo(pl.ch).km, 0) + ')</span></td><td>' + NF(a) + ' m³/s</td><td>' + NF(a / tot * 100, 0) + ' %</td></tr>'; }).join('');
    var g = gaugeObs(era, 43), head = '<b>' + rel.map(function (r) { return fmtVol(r.mgd) + ' at ' + esc(pointShort(r.ch)); }).join(' + ') + '</b> (' + NF(totMgd, 2) + ' MGD together), ' + ERA_LABEL[era] + (p.era_said ? '' : ' ' + I('(assumed)')) + ': ';
    if (g && top > 43) { var a43 = RC().at(M.add, 43); head += 'at the Girvin gauge <b>' + NF(a43) + ' m³/s</b> arrives (<b>' + NF(a43 / tot * 100, 0) + ' %</b> of the total), equal to ' + NF(a43 / g.obs_median_m3s * 100, 0) + ' % of the observed median flow and ' + NF(a43 / (a43 + g.obs_low10_mean_m3s) * 100, 0) + ' % of the river on the lowest-flow days.'; }
    else head += NF(RC().at(M.add, 1) / tot * 100, 0) + ' % of the total reaches the Rio Grande.';
    var abc = findRun(['A', 'B', 'C'], 4.2, 'all', era), chk = '';
    if (abc) {
      var gi = abc.gauges.filter(function (x) { return x.site_no === '08446500'; })[0], s3 = (RC().at(RC().from(80, era).share, 43) + RC().at(RC().from(69, era).share, 43) + RC().at(RC().from(44, era).share, 43)) / 3 * 100;
      if (gi) chk = ' Check: for A + B + C at 4.2 MGD each, adding the single-site shares gives ' + NF(s3, 1) + ' % at the Girvin gauge and the finished run gives ' + NF(gi.arrives_pct, 1) + ' %.';
    }
    var sh = M.add.map(function (v) { return v / tot; }), same = rel.every(function (r) { return Math.abs(r.mgd - rel[0].mgd) < 0.005; }), sites = rel.map(function (r) { return { 80: 'A', 69: 'B', 44: 'C' }[r.ch]; }), run = same && sites.every(Boolean) ? findRun(sites.slice().sort(), rel[0].mgd, 'all', era) : null;
    var show = function () { api.whole(); api.paintRiver({ share: sh, origin: top, originText: 'release', title: 'added flow as a share of the total released' }); api.annotate(RC().places(top).map(function (pl) { return { channel: pl.ch, text: NF(RC().at(M.add, pl.ch)) + ' m³/s' }; })); };
    show();
    return { html: head,
      more: 'Mean while the water is released:<table><tr class="muted"><td></td><td>flow added</td><td>of the total released</td></tr>' + rows + '</table>' +
        I('This is the sum of the single-site results (the flows add).' + chk + (rel.some(function (r) { return r.mgd > 25; }) || totMgd > 25 ? ' One of the volumes or the total is above 25 MGD, the largest run: the share is assumed to stay the same.' : '') + ' Flow only; not a permit assessment.'),
      links: [mapLink()].concat(run ? [chartLink(1, { run: run.id }), chartLink(5, { run: run.id, gauge: '08446500' })] : []), map: show, ask: ['Release 10 MGD at site A', 'How far does the water go from site B?'] };
  }
  function inverseAnswer(p, api, I) {
    if (!reachReady()) return { html: 'The profile of the river is not loaded in this page.' };
    var era = p.era || 'recent', ch = p.target_ch || 43, tgt = p.target, g = gaugeObs(era, ch), want, how, goal, nm = TARGET_NAME[ch] || ('channel ' + ch);
    var eg = ['How much do I need to release at site A to get 0.3 m³/s at Girvin?', 'How much can I release at site A so that it is at most 50 % of the river at Girvin on the lowest-flow days?'];
    if (!tgt) return { html: 'What should the release deliver? For example: “' + eg[0] + '”, or “' + eg[1] + '”', ask: eg };
    if (tgt.kind === 'cap') {
      if (!(tgt.pct > 0 && tgt.pct < 100)) return { html: 'The share of the river has to be between 0 and 100 %.', ask: eg };
      if (!g) return { html: 'The share of the river needs a gauge: the Orla, Grandfalls, Girvin or Sheffield gauge. For example: “' + eg[1] + '”', ask: eg };
      want = tgt.pct / (100 - tgt.pct) * g.obs_low10_mean_m3s;
      goal = 'To keep the release at most <b>' + NF(tgt.pct, 0) + ' %</b> of the river at ' + nm + ' on the lowest-flow days (at most ' + NF(want) + ' m³/s arriving)';
      how = 'so that the release is at most <b>' + NF(tgt.pct, 0) + ' %</b> of the observed river at ' + nm + ' on the lowest 10 % of days (the river there then averages ' + NF(g.obs_low10_mean_m3s) + ' m³/s, ' + ERA_LABEL[era] + '): at most ' + NF(want) + ' m³/s arriving';
    } else { want = tgt.m3s; goal = 'To add <b>' + NF(want) + ' m³/s</b> at ' + nm; how = 'to add <b>' + NF(want) + ' m³/s</b> at ' + nm; }
    var sites = p.site && SITE_CH[p.site] ? [SITE_CH[p.site]] : [80, 69, 44], rows = [], inl = [], fl = false;
    sites.forEach(function (k) {
      if (!(ch < k)) return;
      var s = RC().at(RC().from(k, era).share, ch), mg = want / (s * MGD), note = mg > 25 ? ' <span class="muted">(above the largest run, 25 MGD)</span>' : mg < 0.84 ? ' <span class="muted">(below the smallest run, 0.84 MGD)</span>' : '';
      if (mg > 25 || mg < 0.84) fl = true;
      inl.push('site ' + { 80: 'A', 69: 'B', 44: 'C' }[k] + ' <b>' + NF(mg, mg < 10 ? 2 : 1) + ' MGD</b>' + (mg > 25 || mg < 0.84 ? '*' : ''));
      rows.push('<tr><td>' + pointName(k) + '</td><td>' + NF(s * 100, 0) + ' %</td><td><b>' + NF(mg, mg < 10 ? 2 : 1) + ' MGD</b>' + note + '</td><td>' + fmtN(mg * 1120.2) + ' acre-ft per year</td></tr>');
    });
    if (!rows.length) return { html: 'That place is upstream of the release: nothing from it reaches ' + nm + '.', ask: eg };
    var k0 = sites[0], sh = RC().from(k0, era).share;
    var show = function () { api.whole(); api.paintRiver({ share: sh, origin: k0, originText: 'release at ' + pointShort(k0), title: 'share of the release still in the river' }); api.annotate([{ channel: ch, text: NF(want) + ' m³/s' }]); };
    show();
    return { html: goal + ', release: ' + inl.join(', ') + '.' + (fl ? ' ' + I('(* outside the runs, 0.84 to 25 MGD)') : '') + (p.era_said ? '' : ' ' + I('(Assumed: 2022–2025.)')),
      more: '<b>Volume to release</b> ' + how + ', years ' + ERA_LABEL[era] + ':<table><tr class="muted"><td>release at</td><td>reaches it</td><td>release needed</td><td></td></tr>' + rows.join('') + '</table>' +
        I('Worked back from the share that stays in the river (within 2 points for any volume from 0.84 to 25 MGD). ' + (fl ? 'Volumes outside 0.84 to 25 MGD were not run: the share is assumed to stay the same. ' : '') + 'This is the mean while the water is released; on single days it varies with the river. Flow only; not a permit assessment.'),
      links: [mapLink()], map: show, ask: ['Release 10 MGD at site A', 'How far does the water go from site B?'] };
  }

  /* ---- where the discharged water goes (the discharge route: 4.2 MGD at A, B or C): arrives, channel-bed seepage, evaporation, net to the aquifer. From the figures of the project (PECOS_AQUIFER.fate). ---- */
  function fateWords(t) {
    return /\bwhere (?:does|do|will|would|did) (?:the |all |most of the |the rest of the |most of it |it )*(?:discharged |released |treated |injected |produced )?(?:water|discharge|release|rest|it|all of it)\b[^?]*\b(?:go|goes|end up|ends up|finish)\b|\bwhat happens to the (?:discharged|released|treated|injected|produced) water\b|\bfate of\b|\bwater budget\b|\bbed seepage\b|\bchannel[- ]bed\b|\bwhere does the rest (?:go|end up)\b|\bwhy (?:is|does) (?:so much |the )?(?:water )?(?:lost|disappear\w*)\b|\bwhere (?:is|are) (?:the water |it |the rest )?(?:being )?lost\b|\bwhere (?:is|are) (?:the )?(?:water )?loss\w*\b|\bwater (?:is )?(?:lost|losses)\b|\blos(?:e|es|ing) (?:the )?water\b|\bevapor\w*|\bhow much (?:of it |water )?(?:is |gets )?(?:lost|seeps)\b/.test(t);
  }
  function fateAnswer(p, api, I) {
    var C = root.PecosAquiferCard, D = root.PECOS_AQUIFER;
    if (!C || !D || !D.fate) return { html: 'The data on where the discharged water goes are not loaded in this page.' };
    var k = p.site && D.fate.sites[p.site] ? p.site : null, sites = k ? [k] : ['A', 'B', 'C'], fa = {}, one = sites.length === 1;
    sites.forEach(function (s) { fa[s] = C.fate(s); });
    var abc = function (key, d) { return sites.map(function (s) { return NF(fa[s][key], d); }).join(' / '); };
    var vol = p.volume_mgd != null && Math.abs(p.volume_mgd - D.volume_mgd) > 0.05 ? 'This was computed for 4.2 MGD. The share that arrives changes by less than 2 points between 0.84 and 25 MGD, but the split of the rest was not checked at other volumes. ' : '';
    var head = one
      ? '<b>Of 4.2 MGD discharged at site ' + sites[0] + '</b> (2022–2025): <b>' + NF(fa[sites[0]].arrives, 0) + ' %</b> reaches the Rio Grande, <b>' + NF(fa[sites[0]].evaporation, 0) + ' %</b> evaporates, ' + NF(fa[sites[0]].aquifer_net, 1) + ' % goes to the aquifer and ' + NF(fa[sites[0]].seepage, 1) + ' % is not accounted for in the budget.'
      : '<b>Of 4.2 MGD discharged</b> (site A / B / C, 2022–2025): <b>' + abc('arrives', 0) + ' %</b> reaches the Rio Grande, <b>' + abc('evaporation', 0) + ' %</b> evaporates, ' + abc('aquifer_net', 1) + ' % goes to the aquifer and ' + abc('seepage', 1) + ' % is not accounted for in the budget.';
    var rows = sites.map(function (s) { var x = fa[s]; return '<tr><td>site ' + s + '</td><td>' + NF(x.arrives, 1) + ' %</td><td>' + NF(x.evaporation, 1) + ' %</td><td>' + NF(x.aquifer_net, 1) + ' %</td><td>' + NF(x.seepage, 1) + ' %</td><td>' + NF(x.river_to_aquifer, 1) + ' %</td><td>' + NF(x.returns_to_channel, 1) + ' %</td></tr>'; }).join('');
    var more = '<table><tr class="muted"><td>of the water discharged</td><td>arrives at the mouth</td><td>evaporates</td><td>net to the aquifer</td><td>not accounted for</td><td>river seeps into the aquifer</td><td>returns to the channel</td></tr>' + rows + '</table>' +
      I('Most of the water that seeps from the river into the aquifer comes back to the channel. The evaporation is mostly from four channels about 1,000 m wide in the model, a width still to be confirmed with the model owner. Corrected on 28 December 2026: earlier figures showed most of the loss as channel-bed seepage, water that the program removed without giving it to the aquifer. ' + D.fate.source) + '<br>' + I('Flow only; a developer build; not a permit assessment.');
    var RC_ = RC(), k0 = one ? sites[0] : 'A', ch0 = SITE_CH[k0], show = function () { api.whole(); if (RC_ && RC_.ready()) { var sh = RC_.from(ch0, 'recent').share; api.paintRiver({ share: sh, origin: ch0, originText: 'release at ' + pointShort(ch0), title: 'share of the release still in the river' }); api.annotate(shareNotes(sh, ch0)); } };
    show();
    return { html: vol + head, more: more, links: [mapLink(), chartLink(10, {}), chartLink(1, { run: runIdFor(k0, 'recent', 4.2) })], map: show, ask: ['Where is the water lost?', 'What happens to the water table if 4.2 MGD replaces pumping?'] };
  }

  /* ---- the stop-pumping route (S): 4.2 MGD of PDPW replaces groundwater pumping near site A, B or C (PecosAquiferCard; runs with pumping on). One volume, four years. ---- */
  function aqKind(t) {
    var cropWord = /\b(crops?|corps?|cropland|croplands|farm ?land|farms?|fields?|farmers?|agricultur\w*|irrigat\w*)\b/, putWord = /\b(add\w*|put\w*|apply\w*|appli(?:es|ed)|spread\w*|send\w*|us(?:e|es|ed|ing)|giv\w+|pour\w*|watering|waters|deliver\w*|irrigat\w*|sprinkl\w*)\b|\bwater (?:the|our|my)\b/;
    var addToCrops = root.PECOS_ZONES && cropWord.test(t) && putWord.test(t) && /\b(water|pdpw|treated|desalinated|produced|mgd|irrigat\w*)\b/.test(t) && !/\bsalin\w*|\bsalts?\b|\bfish\b|\byield\b|\bsafe\b|\bwhere (is|are)\b|\bwhich (crops?|land ?use)\b|\bland ?use\b|\bland ?cover\b/.test(t);   // "what happens if we add water in the crops": the irrigation family (I), also when the word is mistyped
    if (addToCrops || (root.PECOS_ZONES && /\bstop\w*\s+pump\w*\b/.test(t) && /\birrigat\w*|\b(water|put|add)\w*\s+(on|to|in)\s+the\s+(crops?|corps?|fields?)\b/.test(t))) return 'irrig';
    if (root.PECOS_ZONES && (/\broswell\b|\bnew mexico\b|\b(reeves|pecos) count(?:y|ies)\b|\bsprinkler\b|\bcapacity (?:test|of the fields)\b|\b(?:what|which) families\b|\bwhat is (?:pdpw|stop pumping)\b|\bpdpw\b/.test(t) || (/\birrigat\w*\b/.test(t) && /\b(fields?|capacity|demand|take|apply|applied|crops?)\b/.test(t) && !/\bpump\w*|\breplac\w*|\binstead\b/.test(t))) && !/\bsalin\w*|\bsalts?\b|\bfish\b|\byield\b|\bsafe\b/.test(t)) return 'irrig';
    if (!/\bwater ?table\b|\bgroundwater\b|\bground water\b|\baquifers?\b|\bpump\w*\b|\bwells?\b|\bdrawdown\b|\birrigat\w*\b|\bagricultur\w*\b|\bfarm\w*\b|\bfields\b/.test(t)) return null;
    if (/\bhow deep\b|\bdepth to\b|\bwhere is the water ?table\b|\bshallow\b/.test(t) && !/\b(replace\w*|substitut\w*|instead|treated|mgd)\b/.test(t)) return 'depth';
    if (/\b(vs|versus|compared? (to|with)|rather than|instead of|which (route|option|use|is better)|better)\b/.test(t) && /\b(river|discharg\w*|release)\b/.test(t)) return 'route';
    if (/\bhow much\b[^?]*\b(need\w*|enough|required|to (stop|keep|halt|offset|balance|sustain|prevent))\b|\bstop\w*\b[^?]*\b(fall|decline|drawdown|drop)\b|\benough to\b/.test(t)) return 'need';
    if (/\b(how much of the|what share|what percent\w*|what part|what fraction)\b[^?]*\b(pump\w*|irrigation)\b|\bcover\w*\b[^?]*\bpump\w*|\bpump\w*\b[^?]*\bcover\w*/.test(t)) return 'cover';
    if (/\b(which|where|how many)\b[^?]*\b(fields?|cells?|farms?|wells?)\b|\bdistance\b[^?]*\b(fields?|cells?|site|pipeline|farms?)\b|\bpipeline\b|\bconvey\w*\b/.test(t)) return 'cells';
    if (/\b(does|will|would|do)\b[^?]*\b(river|stream|baseflow)\b|\bthe river\b[^?]*\b(change|affect\w*)\b|\briver flow\b/.test(t) && !/\bdischarg/.test(t)) return 'river';
    if (/\bhow long\b|\bwhen\b|\bhow fast\b|\bstill rising\b|\blevels? off\b|\bstabili[sz]\w*\b|\bequilibrium\b|\bper year\b|\beach year\b|\byear by year\b|\bover time\b|\bby 20\d\d\b/.test(t)) return 'time';
    if (/\bhow far\b|\bnearby\b|\bneighbou?r\w*\b|\bmy (well|field|farm|land)\b|\bspread\w*\b|\bextent\b|\breach\w*\b|\baround\b/.test(t)) return 'reach';
    if (/\bdecline\b|\bdecreas\w*\b|\bdrop\b|\bfall\w*\b|\boffset\b|\bcompensat\w*\b|\brecover\w*\b|\bsustain\w*\b/.test(t)) return 'offset';
    return 'rise';
  }
  function aquiferAnswer(p, api, I) {
    var C = root.PecosAquiferCard, D = root.PECOS_AQUIFER;
    if (!C || !D) return { html: 'The water-table runs are not loaded in this page.' };
    var k = p.site && D.sites[p.site] ? p.site : null, sites = k ? [k] : ['A', 'B', 'C'], kind = p.aq || 'rise', f = {}, S1, spec, show, head, more = '', links = [mapLink()], ask = [], R = C.routes();
    sites.forEach(function (s) { f[s] = C.facts(s); }); S1 = f[sites[0]];
    var each = function (fn, sep) { return sites.map(function (s) { return fn(f[s], s); }).join(sep || ', '); };
    var vol = p.volume_mgd != null && Math.abs(p.volume_mgd - D.volume_mgd) > 0.05 ? '<b>Only 4.2 MGD was run</b> for this route (about 4,700 acre-ft per year): there is no run at ' + NF(p.volume_mgd, p.volume_mgd < 10 ? 2 : 1) + ' MGD, and the page does not scale it. ' : '';
    var one = sites.length === 1, who = one ? C.zoneName(sites[0]) + ' (the cells nearest to site ' + sites[0] + ')' : 'Reeves Co. (site A), the Barstow variant (site B) and Pecos Co. (site C)', abc = function (fn) { return sites.map(function (s) { return fn(f[s], s); }).join(' / '); };
    var foot = I('One volume (4.2 MGD) and four years (2022–2025). The PDPW (polished desalinated produced water) is not applied to a crop in this family (S, stop pumping): the wells simply pump less, one for one. Reeves Co. and Pecos Co. are the deck’s names for the cells nearest to sites A and C; the Barstow variant (site B) shares 16 of its 22 cells with Reeves Co. The irrigation runs (I) and Roswell NM are in chart 11. The cells are the nearest Texas cells with pumping and at least 20 % cropland, taken one by one until the volume is covered. Both runs have groundwater pumping on (the 912 Mm³ per year file, mostly New Mexico); the model as inherited had it off. Flow only; not a permit assessment.');
    var table = '<table><tr class="muted"><td></td><td>cells (ha)</td><td>from the site, km</td><td>from the river, km</td><td>rise 2025, mean / largest</td><td>fall without it, 2021–25</td><td>offset</td></tr>' + each(function (x, s) {
      return '<tr><td>' + C.zoneName(s) + ' (site ' + s + ')</td><td>' + x.n + ' (' + x.ha.toLocaleString('en-US') + ')</td><td>' + NF(x.dSite[0], 0) + '–' + NF(x.dSite[1], 0) + '</td><td>' + NF(x.dRiver[0], 0) + '–' + NF(x.dRiver[2], 0) + '</td><td>' + NF(x.rise, 2) + ' / ' + NF(x.riseMax, 2) + ' m</td><td>' + NF(x.fall, 2) + ' m</td><td>' + NF(x.offset, 0) + ' %</td></tr>'; }, '') + '</table>';
    spec = C.spec(sites);
    show = function () { api.whole(); api.base('wtdepth'); api.paintCells(spec); if (api.pumping && (kind === 'cells' || kind === 'cover')) api.pumping(true); };
    if (kind === 'irrig') {                                                                // the irrigation family (I), the zones and Roswell NM, from the deck of the project
      var Z = root.PECOS_ZONES, I_ = Z.irrigation, rg = function (i) { var v = Object.keys(i.mgd).map(function (q) { return i.mgd[q]; }); return Math.min.apply(null, v) + '–' + Math.max.apply(null, v); };
      show = function () { api.whole(); api.base('wtdepth'); if (api.zones) api.zones(true); };
      head = '<b>Irrigation (I)</b> puts the PDPW on the cropland above the cells that stop pumping: a <b>capacity test</b>, not a 4.2 MGD supply. The fields could take <b>' + rg(I_.A) + ' MGD</b> (Reeves Co.), <b>' + rg(I_.C) + ' MGD</b> (Pecos Co.) and <b>' + rg(I_.N) + ' MGD</b> (Roswell NM). Water table in 2025: Reeves Co. +' + NF(I_.A.rise_2025_stop_irrigation, 2) + ' m (+' + NF(I_.A.rise_2025_stop, 2) + ' m if the wells only stop), Pecos Co. +' + NF(I_.C.rise_2025_stop_irrigation, 2) + ' m (+' + NF(I_.C.rise_2025_stop, 2) + ' m), Roswell NM +' + NF(I_.N.rise['2025'], 2) + ' m. Little of the applied water recharges, and the river at the gauges does not change.';
      more = '<table><tr class="muted"><td>zone</td><td>irrigated HRUs / ha</td><td>water applied, Mm³ per year (2022 → 2025)</td><td>rise of the water table, 2025</td></tr>' + ['A', 'C', 'N'].map(function (z) { var i = I_[z]; return '<tr><td>' + Z.zones[z].name + '</td><td>' + i.hrus + ' / ' + i.ha.toLocaleString('en-US') + '</td><td>' + NF(i.mm3['2022'], 1) + ' → ' + NF(i.mm3['2025'], 1) + '</td><td>' + (z === 'N' ? NF(i.rise['2025'], 2) + ' m, with or without irrigation' : NF(i.rise_2025_stop, 2) + ' m stop pumping; ' + NF(i.rise_2025_stop_irrigation, 2) + ' m with irrigation') + '</td></tr>'; }).join('') + '</table>' + I('Little of the applied water recharges (0 to 2 %). PDPW is polished desalinated produced water; the volume is a parameter of the runs (4.2 MGD is the Select Water permit application, 4,705 acre-ft per year). The zones are the deck’s: Reeves Co. (' + Z.zones.A.n_cells + ' cells, 55–64 km from site A), Pecos Co. (' + Z.zones.C.n_cells + ' cells, 13–62 km from site C) and Roswell NM (' + Z.zones.N.n_cells + ' cells, new pumping in New Mexico, no river site). ' + Z.pumping.note + ' ' + Z.rivers + ' Flow only (no salts); crops and soils were not run.') + '<br>' + I('The map shows the zones: Reeves Co. purple, Pecos Co. green, Roswell NM red (the discharge sites A, B, C are the navy, orange and light-blue diamonds).');
      links = [mapLink(), chartLink(11, {})]; ask = ['What happens to the water table if 4.2 MGD replaces pumping?', 'Discharge to the river or replace pumping: which is better?'];
      show();
      return { html: head, more: more, links: links, map: show, ask: ask };
    }
    if (kind === 'depth') {
      spec = k ? C.spec(sites) : null;
      show = function () { api.whole(); api.base('wtdepth'); if (spec) api.paintCells(spec); };
      head = 'In the model (base run, 2025) the water table is <b>' + NF(D.depth_layer.p10_m, 0) + ' m or less</b> below the surface in 10 % of the basin, <b>' + NF(D.depth_layer.median_m, 0) + ' m</b> at the median and <b>' + NF(D.depth_layer.p90_m, 0) + ' m or more</b> in another 10 %. The cells that would stop pumping are shallow: ' +
        NF(Math.min.apply(null, sites.map(function (s) { return f[s].depthRange[0]; })), 0) + ' to ' + NF(Math.max.apply(null, sites.map(function (s) { return f[s].depthRange[1]; })), 0) + ' m. The map shows the depth classes.';
      more = '<span class="muted">Depth to the water table of each 2 km cell, mean of 2025, from the run with pumping on. It is the model’s water table, not a measurement.</span>';
      links = [mapLink()]; ask = ['What happens to the water table if 4.2 MGD replaces pumping?'];
    } else if (kind === 'rise') {
      head = vol + (one
        ? '<b>Replacing pumping with 4.2 MGD near ' + who + '</b> (' + S1.n + ' cells stop pumping): the water table rises <b>' + NF(S1.rise, 1) + ' m</b> on average by 2025 (up to ' + NF(S1.riseMax, 1) + ' m), and the rise fades within 10 km. In those cells it would otherwise fall ' + NF(S1.fall, 1) + ' m from 2021 to 2025, so this offsets <b>' + NF(S1.offset, 0) + ' %</b> of the fall.'
        : '<b>Replacing pumping with 4.2 MGD</b> raises the water table by ' + each(function (x, s) { return '<b>' + NF(x.rise, 1) + ' m</b> (' + C.zoneName(s) + ', site ' + s + ', ' + x.n + ' cells)'; }) + ' on average by 2025 in the cells that stop pumping, offsetting ' + each(function (x) { return NF(x.offset, 0); }, ', ') + ' % of their fall since 2021. The rise fades within 10 km. The map shows all three.');
      more = table + foot; links = [mapLink(), chartLink(6, { site: sites[0] }), chartLink(7, { site: sites[0] })];
      ask = ['How long until the water table rises, and is it still rising?', 'Does replacing pumping change the river?', 'How far does the rise of the water table reach?'];
    } else if (kind === 'time') {
      head = vol + (one
        ? 'At ' + who + ' the rise grows each year: ' + S1.riseYears.slice(3).map(function (v, i) { return NF(v, 2) + ' m in ' + (2022 + i); }).join(', ') + '. It is <b>still rising</b> (+' + NF(S1.lastGain, 2) + ' m in the last year), so where it levels off is not known: only four years were run.'
        : 'After four years the rise is ' + each(function (x, s) { return NF(x.rise, 1) + ' m (' + C.zoneName(s) + ', site ' + s + ')'; }) + ', and it is <b>still rising</b> in every case (+' + each(function (x) { return NF(x.lastGain, 2); }, ', ') + ' m in the last year). Where it levels off is not known: only four years were run.');
      more = '<table><tr class="muted"><td>mean rise, m</td>' + [2022, 2023, 2024, 2025].map(function (y) { return '<td>' + y + '</td>'; }).join('') + '</tr>' + each(function (x, s) { return '<tr><td>' + C.zoneName(s) + ' (site ' + s + ')</td>' + x.riseYears.slice(3).map(function (v) { return '<td>' + NF(v, 2) + '</td>'; }).join('') + '</tr>'; }, '') + '</table>' + I('Warm-up 2019–2021 has the same pumping in both runs, so the rise is zero there. A longer run (and one that stops the replacement) would show the levelling off and the recovery.') + '<br>' + foot;
      links = [mapLink(), chartLink(7, { site: sites[0] }), chartLink(6, { site: sites[0] })]; ask = ['How much of the decline of the water table does it offset?', 'How far does the rise of the water table reach?'];
    } else if (kind === 'reach') {
      head = vol + 'The rise is largest in the cells that stop pumping (' + NF(S1.rise, 1) + ' m' + (one ? '' : ' in ' + C.zoneName(sites[0]) + ', site ' + sites[0]) + ') and fades with distance: <b>' + NF(S1.rings['within 6 km'], 2) + ' m</b> on average within 6 km of them, <b>' + NF(S1.rings['6–10 km'], 2) + ' m</b> at 6–10 km and <b>none beyond 10 km</b> (2025). Click a cell on the map to see its water table.';
      more = '<table><tr class="muted"><td>mean rise 2025, m</td><td>the cells</td><td>within 6 km</td><td>6–10 km</td><td>10–20 km</td></tr>' + each(function (x, s) { return '<tr><td>' + C.zoneName(s) + ' (site ' + s + ')</td><td>' + NF(x.rise, 2) + '</td><td>' + NF(x.rings['within 6 km'], 2) + '</td><td>' + NF(x.rings['6–10 km'], 3) + '</td><td>' + NF(x.rings['10–20 km'], 3) + '</td></tr>'; }, '') + '</table>' + I('Distance from the nearest cell that stops pumping, centre to centre; the cells are 2 km wide.') + '<br>' + foot;
      links = [mapLink(), chartLink(8, { site: sites[0] })]; ask = ['Which fields would receive the water, and how far are they?', 'Does replacing pumping change the river?'];
    } else if (kind === 'offset') {
      head = vol + 'Without the replacement, the water table in those cells falls <b>' + each(function (x, s) { return NF(x.fall, 1) + ' m' + (one ? '' : ' (' + C.zoneName(s) + ', site ' + s + ')'); }) + '</b> from 2021 to 2025 (the base run has pumping on); with it, ' + each(function (x) { return NF(x.fallRun, 1); }, ', ') + ' m: the replacement offsets <b>' + each(function (x) { return NF(x.offset, 0); }, ', ') + ' %</b> of the fall.';
      more = table + foot; links = [mapLink(), chartLink(6, { site: sites[0] })]; ask = ['How much replacement would be needed to stop the water table decline?', 'How long until the water table rises?'];
    } else if (kind === 'need') {
      head = '<b>Only 4.2 MGD was run</b> for this route, so how much would stop the fall completely was not simulated. At 4.2 MGD the replacement offsets ' + each(function (x, s) { return NF(x.offset, 0) + ' % (' + C.zoneName(s) + ', site ' + s + ')'; }) + ' of the fall. If the response were proportional to the volume (not tested), stopping it would take about ' + each(function (x) { return NF(D.volume_mgd / (x.offset / 100), 1); }, ', ') + ' MGD in those cells.';
      more = I('That last number is arithmetic, not a model result: 4.2 MGD divided by the share offset. The water table does not have to respond in proportion, and four years may not show the final response. Runs at other volumes and a longer run would test it.') + '<br>' + table + foot;
      links = [mapLink(), chartLink(6, { site: sites[0] })]; ask = ['How much of the decline of the water table does it offset?', 'How long until the water table rises?'];
    } else if (kind === 'cover') {
      head = vol + '4.2 MGD is <b>' + NF(S1.mm3yr, 1) + ' Mm³ per year</b>: about <b>' + NF(S1.shareTxIrrigation, 1) + ' %</b> of the pumping that looks like Texas irrigation in the model’s pumping file (' + D.pumping_mm3_yr.texas_irrigation + ' Mm³ per year) and ' + NF(S1.shareBasin, 1) + ' % of the whole file (' + D.pumping_mm3_yr.basin_file + ' Mm³ per year, mostly New Mexico). In the ' + (one ? S1.n + ' cells of ' + who : 'cells of each site') + ' it stops <b>' + each(function (x) { return NF(x.pumpShare, 0); }, ', ') + ' %</b> of their pumping.';
      more = table + I('Shares of the Texas irrigation and of the whole file are read from the deck of the project (about 127 of the 200 Mm³ per year in Texas look like irrigation); the share of the cells is from the runs.') + '<br>' + foot;
      links = [mapLink(), chartLink(9, {})]; ask = ['Which fields would receive the water, and how far are they?'];
    } else if (kind === 'cells') {
      head = vol + (one ? 'For ' + who + ', the nearest Texas cells with irrigation pumping and at least 20 % cropland stop pumping until 4.2 MGD is covered: <b>' + S1.n + ' cells</b> (about ' + S1.ha.toLocaleString('en-US') + ' ha), <b>' + NF(S1.dSite[0], 0) + '–' + NF(S1.dSite[1], 0) + ' km</b> from the site and ' + NF(S1.dRiver[0], 0) + '–' + NF(S1.dRiver[2], 0) + ' km from the river (straight lines).'
        : 'The nearest Texas cells with irrigation pumping stop pumping until 4.2 MGD is covered: <b>' + abc(function (x) { return x.n; }) + ' cells</b> (site A / B / C), <b>' + abc(function (x) { return NF(x.dSite[0], 0) + '–' + NF(x.dSite[1], 0); }) + ' km</b> from the site and ' + abc(function (x) { return NF(x.dRiver[0], 0) + '–' + NF(x.dRiver[2], 0); }) + ' km from the river (straight lines).');
      more = table + I('Magenta on the map: the ' + D.pumping_layer.cropland_cells + ' Texas cells with pumping and at least 20 % cropland that can be chosen (grey: the other ' + (D.pumping_layer.cells - D.pumping_layer.cropland_cells).toLocaleString('en-US') + ' Texas cells with pumping). The cells are chosen by distance from the site, nearest first, not by who would receive the water. Site A has no irrigated cells near it, so its cells are far (55–64 km): how the water would get there is not part of the model.') + '<br>' + foot;
      links = [mapLink(), chartLink(9, {})]; ask = ['How far does the rise of the water table reach?', 'How much of the pumping does 4.2 MGD cover?'];
    } else if (kind === 'river') {
      head = vol + 'The river barely changes: at the Girvin gauge <b>+' + abc(function (x) { return NF(x.river.girvin, 4); }) + ' m³/s</b>' + (one ? '' : ' (site ' + sites.join(' / ') + ')') + ', ' + abc(function (x, s) { return NF(R[s].irrigationPct, 1); }) + ' % of the 4.2 MGD, against +' + abc(function (x, s) { return NF(R[s].discharge, 2); }) + ' m³/s if the same volume were discharged into the river. The saved water stays in the aquifer, within about 10 km of the cells.';
      more = '<table><tr class="muted"><td>4.2 MGD at</td><td>river at Girvin, stop pumping (S)</td><td>at the mouth</td><td>river at Girvin, discharge (D)</td></tr>' + each(function (x, s) { return '<tr><td>' + C.zoneName(s) + ' (site ' + s + ')</td><td>+' + NF(x.river.girvin, 4) + ' m³/s</td><td>+' + NF(x.river.mouth, 4) + ' m³/s</td><td>+' + NF(R[s].discharge, 2) + ' m³/s</td></tr>'; }, '') + '</table>' + I('Means of 2022–2025, run minus base run. After four years the effect on the river is still tiny; a longer run could show more of it.') + '<br>' + foot;
      links = [mapLink(), chartLink(9, {})]; ask = ['Discharge to the river or replace pumping: which is better?'];
    } else {                                                                              // route
      head = vol + '<b>Same 4.2 MGD, two routes' + (one ? '' : ' (site ' + sites.join(' / ') + ')') + '.</b> Discharging it adds <b>+' + abc(function (x, s) { return NF(R[s].discharge, 2); }) + ' m³/s</b> to the river at Girvin; replacing pumping adds +' + abc(function (x) { return NF(x.river.girvin, 4); }) + ' m³/s but raises the water table <b>' + abc(function (x) { return NF(x.rise, 1); }) + ' m</b> in the cells that stop pumping. Discharge fills the river; replacement fills the aquifer. Splitting the volume was not simulated.';
      more = I('The effect of a discharge on the water table was not analysed here, and the effect of a replacement on the river is tiny after four years.') + '<br>' + table + foot;
      links = [mapLink(), chartLink(9, {})]; ask = ['How far does the rise of the water table reach?', 'How much of the decline of the water table does it offset?'];
    }
    show();
    return { html: head, more: more, links: links, map: show, ask: ask };
  }

  /* the answer: {html, ask:[quick replies]} ; may move the map through api */
  /* ---- WHAT HAS BEEN RUN, AND WHAT A QUESTION IS ABOUT (E5 as a ledger, E1 and E3 on the quantity asked). The equations above choose a RUN; before that the page has to know that the
   * QUANTITY asked about is one that a run holds. A question about salts, crops or fish names a quantity no run has: the reading "no run holds it" wins, and the reply says so
   * instead of showing a flow as if it were that. A proposed use, not a registered result; the reading of the words is by phrases, and the ledger is written by hand. */
  var LEDGER = [
    { k: 'flow', label: 'Flow of the river, and the share of a release that arrives at a point', state: 'run', where: '28 runs: sites A, B, C and the three together, 0.84 to 25 MGD, 2003–2009 and 2022–2025' },
    { k: 'wtd', label: 'Water table, when treated water replaces pumping', state: 'run', where: '4.2 MGD only, 2022–2025, sites A, B and C' },
    { k: 'fate', label: 'Where a discharge goes (arrives, evaporation, aquifer)', state: 'run', where: '4.2 MGD, 2022–2025, sites A, B and C; less than 2 % is not accounted for in the budget' },
    { k: 'salts', label: 'Salts and water chemistry (river, soil, groundwater)', state: 'not run', where: 'No run with salts has been made' },
    { k: 'crops', label: 'Effect on crops and soils', state: 'not run', where: 'In the stop-pumping runs (S) the water is not applied to a crop; the irrigation runs (I) apply it to the fields but report water use and water table only' },
    { k: 'eco', label: 'Fish, wildlife, health, drinking water', state: 'not modelled', where: 'Not something this model computes' }
  ];
  var SCOPE_SAY = { salts: 'salts and water chemistry', crops: 'effects on crops and soils', eco: 'effects on fish, wildlife, health or drinking water' };
  function scopeOf(t) {                                                              // which quantities that no run holds do the words name?
    var u = String(t).replace(/salt creek/g, ' '), hits = [];
    if (/\b(salin\w*|salts?|tds|dissolved solids|chlorid\w*|sodium|brine\w*|sulfates?|sulphates?|boron|sodicity|electrical conductiv\w*|specific conductance|water quality|contaminant\w*|pollut\w*|pfas|metals?|toxic\w*|hydrocarbon\w*|chemic\w*|mg\/l|ppm|ppb)\b/.test(u)) hits.push('salts');
    if (/\bcrop yields?\b|\byields? of (?:the )?crops?\b|\bdamag\w*|\bharm\w*|\bsalinize\w*|\bsafe for (?:the )?(?:crops?|irrigation|plants?)\b|\bsafe to irrigate\b|\bagronom\w*/.test(u)) hits.push('crops');
    if (/\b(fish|wildlife|habitat|species|ecolog\w*|endangered|birds?|health|drinking|potable|livestock|cattle)\b/.test(u) || (/\b(safe|safety)\b/.test(u) && hits.indexOf('crops') < 0)) hits.push('eco');   // "safe for crops" is about crops only
    return hits;
  }
  function ledgerHtml() {
    return '<table><tr class="muted"><td>quantity</td><td>state</td><td>what exists</td></tr>' + LEDGER.map(function (l) { return '<tr><td>' + esc(l.label) + '</td><td><b>' + l.state + '</b></td><td>' + esc(l.where) + '</td></tr>'; }).join('') + '</table>';
  }
  /* What is KNOWN about the treated water, from the pilot-plant report in src/pecos_wq_data.js (measured, not modelled). One short line per kind of question; the full numbers are in the details. */
  function wqLines(hits, p, I) {
    var W = root.PECOS_WQ; if (!W) return { line: '', more: '' };
    var fm = function (v) { return v > 100 ? Math.round(v).toLocaleString('en-US') : NF(v, 1); }, a = W.analytes, n0 = function (x) { return Math.round(x).toLocaleString('en-US'); }, out = [], low = '';
    if (hits.indexOf('salts') >= 0) {
      out.push('<b>Measured in pilot plants, not in the runs:</b> desalinated water averaged <b>' + n0(a.tds.DPW) + ' mg/L</b> of dissolved salts (raw: ' + n0(a.tds.PW) + '), chloride ' + n0(a.chloride.DPW) + ' to ' + n0(a.chloride.PDPW) + ', boron about ' + NF(a.boron.PDPW, 1) + ' mg/L.');
      var rr = (p.sites.length && p.volume_mgd != null) ? findRun(p.sites, p.volume_mgd, p.period, p.era) : null, br = rr ? null : bracketFor(p), sh = rr ? headline(rr).low : null, sh2 = sh;
      if (br && br.low) { sh = br.low[0]; sh2 = br.low[1]; }
      if (sh != null) out.push('On the lowest-flow days <b>' + (Math.abs(sh2 - sh) < 1 ? 'about ' + n0(sh) : n0(sh) + ' to ' + n0(sh2)) + ' %</b> of the river at Girvin would be this water, so the salinity there is share × treated + (1 − share) × the river’s own. ' + I('The river’s own salinity is not on this page.'));
      else if (hits.indexOf('crops') < 0) out.push(I('How salty the river becomes also needs the river’s own salinity, which is not on this page.'));
    }
    if (hits.indexOf('crops') >= 0) out.push('The report itself says <b>boron</b> has to be removed before crop irrigation' + (hits.indexOf('salts') >= 0 ? '.' : '; polished water averaged <b>' + NF(a.boron.PDPW, 1) + ' mg/L</b>. FAO 29 (Table 1) rates more than 3 mg/L of boron as a severe restriction for irrigation.'));
    if (hits.indexOf('eco') >= 0) out.push('Pilot toxicity tests: <b>' + W.wet.pdpw_ok + ' of ' + W.wet.pdpw_total + '</b> endpoints showed no toxicity in undiluted polished water (desalinated only: ' + W.wet.dpw_ok + ' of ' + W.wet.dpw_total + '); ' + W.drinking.met + ' of ' + W.drinking.compared + ' comparable drinking-water limits met.');
    var more = '<p><b>The treated water, as measured</b> (' + esc(W.source) + '; ' + W.samples.total + ' samples from ' + W.samples.pilots + ' pilots, ' + esc(W.samples.months) + ')</p><table><tr class="muted"><td>mg/L</td><td>raw</td><td>pre-treated</td><td>desalinated</td><td>polished</td></tr>' +
      ['tds', 'chloride', 'sodium', 'boron', 'ammonia'].map(function (k) { var x = a[k]; return '<tr><td>' + x.label + '</td><td>' + fm(x.PW) + '</td><td>' + fm(x.TPW) + '</td><td>' + fm(x.DPW) + '</td><td>' + fm(x.PDPW) + '</td></tr>'; }).join('') + '</table>' +
      '<p class="muted">' + esc(W.caveat) + ' Ammonia ' + esc(W.ammonia_robust_polishing) + ' where polishing was robust. These are averages of detected values from the report’s Table 5; the water released at the sites has not been measured.</p>';
    return { line: out.join('<br>'), more: more };
  }
  function scopeAnswer(p, api, state, I) {
    var hits = p.scope, say = hits.map(function (k) { return SCOPE_SAY[k]; }), reasons = [];
    if (hits.indexOf('salts') >= 0) reasons.push('No run holds salts: every run is flow only.');
    if (hits.indexOf('crops') >= 0) reasons.push('No run applies water to a crop: in the stop-pumping runs (S) the wells just pump less, and in the irrigation runs (I) only the water applied and the water table are reported.');
    if (hits.indexOf('eco') >= 0) reasons.push('The model does not compute this.');
    var head = '<b>Not run: ' + say.join('; ') + '.</b> ' + reasons.join(' ') + ' ' + I('No flow figure stands in for it.');
    var ALLOW = ['aquifer', 'fate', 'reach', 'anywhere', 'mix', 'compare', 'drydays', 'months', 'eras'], inner = null;
    if (ALLOW.indexOf(p.intent) >= 0 || (p.intent === 'release' && p.sites.length && p.volume_mgd != null && !p.missing.length)) {
      var p2 = {}; Object.keys(p).forEach(function (k) { p2[k] = p[k]; }); p2.scope = [];
      inner = answer(p2, api, state);
    }
    var why = state && state.eq === false ? '' : '<details class="pe-why"><summary>Why this reply?</summary><p><b>E5</b>: what has been run, and what has not.</p>' + ledgerHtml() +
      '<p><b>E1</b>: your words name ' + esc(say.join(' and ')) + '. No run holds that quantity, so “none of the known” takes the probability and no run is chosen. <b>E3</b>: saying that it was not run costs less than a wrong figure that looks like an answer, so the page says it and shows what the runs do say about the water.</p>' +
      '<p class="muted">The reading of the words is by phrases, and the table is written by hand: a proposed use, not a registered result.</p></details>';
    var wq = wqLines(hits, p, I), tail = wq.line;
    var chips = (inner && inner.ask) || ['Release 4.2 MGD at site A', 'What if 4.2 MGD replaces pumping at site A?', 'What can I ask?'];
    if (inner) {
      var long = !!tail || head.length + inner.html.length > 520;
      return { html: head + (long ? '' : '<br>' + inner.html) + (tail ? '<br>' + tail : ''), more: (long ? inner.html + '<br>' : '') + (inner.more || '') + wq.more + why, links: inner.links, map: inner.map, ask: chips };
    }
    return { html: head + (tail ? '<br>' + tail : '') + '<br>' + I('What the runs do hold: flow, the water table with stop pumping and irrigation, and where a discharge goes.'), more: wq.more + why, ask: chips };
  }

  function answer(p, api, state) {
    var I = function (s) { return '<span class="muted">' + s + '</span>'; };
    if (p.scope && p.scope.length && ['units', 'ask', 'limits', 'permits', 'runs'].indexOf(p.intent) < 0) return scopeAnswer(p, api, state, I);
    if (p.intent === 'units') return unitsAnswer(p.units[0], p.units[1]);
    if (p.intent === 'ask') return askAnswer();
    if (p.intent === 'limits') return limitsAnswer();
    if (p.intent === 'permits') return permitsAnswer(p);
    if (p.intent === 'aquifer') return aquiferAnswer(p, api, I);
    if (p.intent === 'fate') return fateAnswer(p, api, I);
    if (p.intent === 'eras') return erasAnswer(p, api);
    if (p.intent === 'drydays') return dryDaysAnswer(p, api, I);
    if (p.intent === 'months') return monthsAnswer(p, api, I);
    if (p.intent === 'reach') return reachAnswer(p, api, I);
    if (p.intent === 'anywhere') return anywhereAnswer(p, api, I);
    if (p.intent === 'mix') return mixAnswer(p, api, I);
    if (p.intent === 'inverse') return inverseAnswer(p, api, I);
    if (p.intent === 'where') {
      var s = siteBy(api, p.site); if (!s) return { html: 'I could not find that place.' };
      api.site(api.sites.indexOf(s));
      return { html: '<b>' + esc(s.name) + '</b>: model channel ' + s.channel + ', about ' + s.km + ' km along the river from the dam (' + s.lat.toFixed(4) + ', ' + s.lon.toFixed(4) + '). ' + I('Centre of the channel segment, not a permit point.') };
    }
    if (p.intent === 'landuse') {
      var sub = null, note = '';
      if (p.subbasin != null) sub = api.subbasinById(p.subbasin);
      else if (p.site) { var s2 = siteBy(api, p.site); if (s2) { sub = api.subbasinAt(s2.lon, s2.lat); note = ' around ' + esc(s2.name); } }
      api.base(p.layer || 'landuse');                                                     // the map shows the layer asked about
      var what = { slope: 'slope', soil: 'soil', terrain: 'elevation' }[p.layer] || 'land use';
      if (!sub) return { html: p.subbasin != null ? 'There is no subbasin ' + p.subbasin + ' in this model (numbers go from 1 to 309).' : 'The map now shows the ' + what + ' of the model. For the numbers, which subbasin number, or which site? For example: "slope and soil at Girvin".', ask: p.subbasin != null ? [] : ['Slope and soil at Girvin', 'Land use of subbasin 95', 'Elevation at site A'] };
      api.subbasin(sub.id);
      var rows = api.classes.map(function (c, i) { return [c, sub.pct[i]]; }).filter(function (r) { return r[1] >= 0.05; }).sort(function (a, b) { return b[1] - a[1]; }), tx = '';
      if (sub.el) {
        var gn = ['A', 'B', 'C', 'D'], gt = (sub.hg || []).map(function (x, i) { return gn[i] + ' ' + Math.round(x) + ' %'; }).filter(function (x, i) { return sub.hg[i] >= 0.5; }).join(', ');
        tx = '<br>Elevation <b>' + sub.el[0] + ' m</b> on average (' + sub.el[1] + ' to ' + sub.el[2] + ' m); mean slope <b>' + sub.sl + ' %</b>; soil runoff group ' + gt + ' ' + I('(A: water soaks in fast, D: slowly)') + (sub.hru ? '; ' + sub.hru + ' HRUs.' : '.');
      }
      var top3 = rows.slice(0, 3).map(function (r) { return r[0] + ' ' + r[1].toFixed(0) + ' %'; }).join(', '), dom = '', hg = sub.hg || [], gi2 = hg.length ? hg.indexOf(Math.max.apply(null, hg)) : -1;
      if (sub.el) dom = '; elevation <b>' + sub.el[0] + ' m</b>, slope <b>' + sub.sl + ' %</b>' + (gi2 >= 0 ? ', soil group <b>' + 'ABCD'.charAt(gi2) + '</b> (' + Math.round(hg[gi2]) + ' %)' : '');
      return { html: '<b>Subbasin ' + sub.id + '</b>' + note + ': ' + top3 + dom + '.', more: 'Land use of the model (from the model\u2019s own files): ' + rows.map(function (r) { return r[0] + ' ' + r[1].toFixed(1) + '%'; }).join(', ') + '.' + tx,
        links: [mapLink()], map: function () { api.base(p.layer || 'landuse'); api.subbasin(sub.id); } };
    }
    if (p.intent === 'runs') {
      if (!RUNS().length) return { html: 'No run results are loaded in this page.' };
      var perEra = ['recent', 'early'].map(function (e) {
        return '<tr class="muted"><td colspan="4"><b>' + ERA_LABEL[e] + '</b>' + (e === 'recent' ? ' (the default: the effect of a release today)' : ' (the earlier set; say \u201c2003\u20132009\u201d)') + '</td></tr>' + RUNS().filter(function (r) { return r.era === e; }).map(function (r) {
          return '<tr><td>' + Object.keys(r.mgd).join('+') + '</td><td>' + Object.keys(r.mgd).map(function (k) { return r.mgd[k]; }).join(' + ') + ' MGD</td><td>' + (r.schedule === 'all' ? 'all year' : periodText(r.schedule, r.era)) + '</td><td class="muted">' + esc(r.basis) + '</td></tr>'; }).join('');
      }).join('');
      return { html: '<b>28 runs</b>: the same 14 scenarios for 2022\u20132025 and for 2003\u20132009 (flow only), released at A, B or C, from 0.84 to 25 MGD.', more: '<table>' + perEra + '</table>' +
        I('Ask, for example: \u201cRelease 10 MGD at site A\u201d, or \u201cCompare sites A, B and C at 25 MGD\u201d. With no years named you get 2022\u20132025.'), ask: ['Release 4.2 MGD at A, B and C', 'Release 10 MGD at site A in June to September', 'Release 10 MGD at site A in the earlier years 2003-2009'] };
    }
    if (p.intent === 'release' && !(state && state.eq === false)) return decideRelease(p, api, I);       // equations off: the plain path below
    if (p.intent === 'release' || p.intent === 'compare') {
      var multi = p.intent === 'release' && p.sites.length > 1, rs = p.intent === 'compare' ? p.compare : (p.sites.length ? p.sites : [p.site]);
      if (p.missing.indexOf('site') >= 0) return { html: 'Which site? A (Orla), B (Pecos / Barstow) or C (Girvin).', ask: ['Site A', 'Site B', 'Site C'], keep: true };
      if (p.missing.indexOf('volume') >= 0) {
        var av = p.intent === 'compare' ? volumesFor(['B'], 'all', p.era) : volumesFor(rs, p.period, p.era);
        return { html: 'How much water? For example 4.2 MGD (0.184 m\u00b3/s).' + (av.length ? ' Runs exist for ' + av.join(', ') + ' MGD' + (multi ? ' at each of these sites' : '') + '.' : ''), ask: av.map(function (x) { return x + ' MGD'; }), keep: true };
      }
      var nm = function (g) { var x = siteBy(api, g); return x ? esc(x.name.replace(/^[A-C]\. /, '').replace(/ \(.*$/, '')) : g; };
      var head = (p.intent === 'compare' ? 'Compare sites ' + rs.join(', ') : (multi ? 'Sites ' + rs.join(', ') + ' (each)' : 'Site ' + p.site + ' (' + nm(p.site) + ')')) + ', ' + fmtVol(p.volume_mgd) + ', ' + periodText(p.period, p.era) + ', years ' + ERA_LABEL[p.era || 'recent'] + (p.reads.length && p.intent !== 'compare' ? ', reading at ' + p.reads.map(nm).join(' and ') : '');
      var said = '<b>I understood:</b> ' + head + '.' + (p.assumed.length ? ' ' + I('Assumed: ' + p.assumed.join('; ') + '.') : '');
      if (!RUNS().length) return { html: said + '<br>No run results are loaded in this page.' };
      api.whole();
      if (p.intent === 'compare') return compareAnswer(p, rs, said, api, I);
      var run = findRun(rs, p.volume_mgd, p.period, p.era);
      if (!run) {
        var vols = volumesFor(rs, p.period, p.era), dryTxt2 = 'the dry year ' + DRY_YEAR[p.era || 'recent'];
        var msg = vols.length ? 'There is no run at that volume. For ' + (multi ? 'these sites together' : 'site ' + rs[0]) + (p.period === 'all' ? '' : ' with this schedule') + ', runs exist for ' + vols.join(', ') + ' MGD.'
          : (p.period === 'all' ? 'There is no run for that combination of sites.' : 'A release ' + { dry: 'only in ' + dryTxt2, summer: 'only from June to September' }[p.period] + ' was run only for site A at 10 MGD.');
        return { html: said + '<br>' + msg + ' ' + I('I will not make up a number for a run that does not exist.'), ask: vols.length ? vols.map(function (x) { return x + ' MGD'; }) : (p.period === 'all' ? [] : ['Release 10 MGD at site A in June to September', 'Release 10 MGD at site A in ' + dryTxt2]), keep: vols.length > 0 };
      }
      var rt0 = releaseTables(run, p, api, I);
      return { html: said + '<br>' + rt0.head, more: rt0.more, links: rt0.links, map: rt0.map };
    }
    var ak = askAnswer(); return { html: 'I did not find a question I can answer in that. ' + ak.html, ask: ak.ask };
  }

  /* ---- HOW TO ANSWER: what the person chooses under the question box. Rules and finished runs are always on: every figure comes from a run.
   * Equations can be switched off (then the page asks for anything missing and gives only the exact run). Written sources (retrieval) and the wording by a local model are borrowed
   * from the Ask page (HDA.borrow); they are shown under the answer and never change a figure or the decision. */
  var HOW = { eq: true, src: false, ai: false }, LAST = null;                        // LAST: what the equations did in the reply being written
  function loadHow() { try { var s = JSON.parse(localStorage.getItem('pecosHow') || '{}'); ['eq', 'src', 'ai'].forEach(function (k) { if (typeof s[k] === 'boolean') HOW[k] = s[k]; }); } catch (e) {} }
  function saveHow() { try { localStorage.setItem('pecosHow', JSON.stringify(HOW)); } catch (e) {} }
  var NOTES = [                                                                       // what is written about these runs, searched together with the sources of the Ask page
    { title: 'Note on this page: correction of 28 December 2026', text: 'With groundwater flow on, the program removed channel-bed seepage from the river without giving it to the aquifer. Every run of this page was made again with the fault corrected.' },
    { title: 'Note on this page: limits of the runs', text: 'The model is not calibrated and its simulated flow is far above the flow measured at the gauges. Release sites are channel centres, not permit points. The runs are flow only: no salts, no crops, no fish.' },
    { title: 'Note on this page: where the water is lost', text: 'Most of what a release from site A or B loses is evaporation from four channels that are about 1,000 m wide in the model, a width still to be confirmed with the model owner.' },
    { title: 'Permit application WQ0005495000 (TCEQ), Select Water Solutions', text: 'Discharge of treated produced water to Salt Creek, towards the Pecos River, in phases of 0.42, 0.84 and 4.2 MGD.' },
    { title: 'TxPWC pilot water quality report, April 2026 (pilot plants, not the runs)', text: 'Desalinated produced water averaged 317 mg/L of dissolved salts (raw water 131,117), chloride 38 to 81 mg/L and boron about 5.3 mg/L.' }
  ];
  /* documents a person can add: links only, the page holds none of them. Links checked on 2026-12-28. */
  var SUGGESTED = [
    { url: 'https://www.depts.ttu.edu/research/tx-water-consortium/downloads/TxPWCPilotTestingWaterQualityReportFINALweb.pdf', title: 'TxPWC, Produced water treatment pilot testing: water quality report (April 2026)', use: 'what the treated water holds', kind: 'PDF' },
    { url: 'https://www.tceq.texas.gov/downloads/permitting/wastewater/title-iv/tpdes/wq0005495000-selectwatersolutionsllc-orlakesslerswd1-reeves-tpdes-adminpackage.pdf', title: 'TCEQ, package of application WQ0005495000 (Select Water Solutions)', use: 'the volume asked for and where it would go', kind: 'PDF' },
    { url: 'https://www.fao.org/4/t0234e/t0234e05.htm', title: 'FAO Irrigation and Drainage Paper 29, chapter 4: toxicity problems (Ayers and Westcot)', use: 'boron and chloride limits by crop', kind: 'web page: print it to PDF' },
    { url: 'https://www.tceq.texas.gov/waterquality/standards/eq_swqs.html', title: 'TCEQ, Texas Surface Water Quality Standards (30 TAC chapter 307)', use: 'what the river is allowed to carry', kind: 'web page with the PDFs' },
    { url: 'https://swat.tamu.edu/software/plus/gwflow/', title: 'SWAT+ gwflow module: description, paper and tutorials', use: 'how the model exchanges water between river and aquifer', kind: 'web page with the files' }
  ];
  function suggestedHtml() {
    return '<details class="pe-sug"><summary>Suggested documents</summary><p class="muted">Open one, save it as PDF and add it above. They are not part of this page.</p><ul>' +
      SUGGESTED.map(function (d) { return '<li><a href="' + d.url + '" target="_blank" rel="noopener">' + esc(d.title) + '</a><br><span class="muted">For: ' + esc(d.use) + ' · ' + esc(d.kind) + '</span></li>'; }).join('') + '</ul></details>';
  }
  /* local models: what was seen when they were tried on nine questions of this page, one try each (28 December 2026; record in bench/pecos_model_trial_2026-12-28.json). The page holds no model. */
  var MODELS = [
    { name: 'mistral:7b', gb: '4.4', tried: '8 of 9 kept the meaning; on crops it drew a conclusion the runs do not hold' },
    { name: 'gemma3:4b', gb: '3.4', tried: '7 of 9 shown, none changed the meaning; the other 2 were held back by the number check' },
    { name: 'llama3.1:8b', gb: '4.9', tried: '7 of 9 kept the meaning; it mixed up sites and shares once and drew a conclusion on crops' },
    { name: 'qwen2.5:7b', gb: '4.7', tried: '6 of 9 kept the meaning; it gave the wrong place twice and the figures of one site for all three' }
  ];
  var FAILED = [{ name: 'qwen2.5:3b', tried: 'tried: reversed or changed the meaning in 4 of 9; do not rely on it' }, { name: 'llama3', tried: 'tried: right figures with wrong meanings; do not rely on it' },
    { name: 'deepseek-r1', tried: 'tried: gave no reply, it spends the room on reasoning' }];                                 // not offered, but said if one is installed
  function modelNote(name) { var m = MODELS.concat(FAILED).filter(function (x) { return name === x.name || name === x.name + ':latest'; })[0]; return m ? m.tried : 'not tried on this page'; }
  function modelsHtml() {
    return '<details class="pe-sug"><summary>Which models can I use?</summary><p class="muted">Any model that <a href="https://ollama.com/download" target="_blank" rel="noopener">Ollama</a> runs on your computer. Install Ollama, then type the command in a terminal; the model is downloaded from Ollama, not from this page. No model was right every time, and which one did best changed when the text given to it changed: nine questions, one try each, is a small trial and not a benchmark. Trust the reply above the wording.</p><ul>' +
      MODELS.map(function (m) { return '<li><a href="https://ollama.com/library/' + m.name + '" target="_blank" rel="noopener">' + esc(m.name) + '</a> <span class="muted">' + m.gb + ' GB · ' + esc(m.tried) + '</span><br><code>ollama pull ' + esc(m.name) + '</code></li>'; }).join('') + '</ul></details>';
  }
  function numbersIn(s) { return (String(s).replace(/\[\d+\]/g, ' ').replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/(\d),(\d)/g, '$1.$2').match(/\d+(\.\d+)?/g) || []).map(Number); }
  var WORDNUM = /\b(zero|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|half)\b/gi;
  function newNumbers(text, from) {
    var have = numbersIn(from), words = (String(from).match(WORDNUM) || []).map(function (w) { return w.toLowerCase(); });
    return numbersIn(text).filter(function (n) { return have.indexOf(n) < 0; })
      .concat((String(text).match(WORDNUM) || []).map(function (w) { return w.toLowerCase(); }).filter(function (w) { return words.indexOf(w) < 0 && !(w === 'zero' && have.indexOf(0) >= 0); }));
  }   // numbers the wording brought in by itself
  function plain(html) {                                                               // what a model is given: the reply alone, without the folded explanations, cells and lines kept apart
    var t = document.createElement('div'); t.innerHTML = String(html).replace(/<br\s*\/?>/g, ' ');
    [].forEach.call(t.querySelectorAll('details'), function (e) { e.remove(); });
    [].forEach.call(t.querySelectorAll('td, th'), function (e) { e.appendChild(document.createTextNode('; ')); });
    [].forEach.call(t.querySelectorAll('p, li, tr, div'), function (e) { e.appendChild(document.createTextNode(' ')); });
    return t.textContent.replace(/→/g, ' becomes ').replace(/\s+/g, ' ').trim();
  }
  function forModel(html) {                                                            // the figures first: a model that stops early must not stop at the echo of the question
    var s = String(html), i = s.indexOf('<br>'), head = i > 0 ? plain(s.slice(0, i)) : '';
    var m = /^(Release|I understood):\s*/.exec(head);                                   // the second form is the one with the equations off
    return m ? plain(s.slice(i + 4)) + ' This was asked: ' + head.slice(m[0].length).split(' Assumed:')[0] : plain(s);
  }
  function madeSteps(p, how, last) {                                                  // the line under a reply that says what made it
    var run = last && last.run && (last.action === 'answer' || last.action === 'assume') ? last.run : null;
    if (!run && how.eq === false && p.intent === 'release' && !p.missing.length && p.sites.length) run = findRun(p.sites, p.volume_mgd, p.period, p.era);
    var from = p.intent === 'units' ? 'unit conversion, no run' : p.intent === 'where' || p.intent === 'landuse' ? 'input files of the model' : run ? 'finished run: ' + (Object.keys(run.mgd).length > 1 ? 'sites ' + Object.keys(run.mgd).join(', ') : 'site ' + Object.keys(run.mgd)[0]) + ', ' + run.total_mgd + ' MGD, ' + ERA_LABEL[run.era || 'recent'] : 'finished runs';
    var eq = how.eq === false ? 'off' : !last ? 'not needed' : last.action === 'answer' ? 'answered' : last.action === 'assume' ? 'answered on an assumption' : last.action === 'ask' ? 'asked you'
      : last.action === 'none' ? (last.bracket ? 'range of two runs' : 'no run matches') : 'declined';
    return ['Rules', from, 'Equations: ' + eq];
  }
  function addSourcesAndWording(d, question, answerText, how) {                        // retrieval and the local model, after the reply is on screen
    var B = root.HDA && root.HDA.borrow, sEl = d.querySelector('.pe-made-src'), aEl = d.querySelector('.pe-made-ai'), found = Promise.resolve([]);
    if (how.src) {
      if (!B) sEl.textContent = 'RAG: not available in this copy of the page';
      else {
        sEl.textContent = 'RAG: searching…';
        found = B.passages(question, NOTES).then(function (list) {
          sEl.textContent = 'RAG: ' + (list.length ? list.length + ' passage' + (list.length > 1 ? 's' : '') + ' below' : 'no passage close enough');
          if (list.length) {
            var dt = document.createElement('details'); dt.className = 'pe-more pe-src';
            dt.innerHTML = '<summary>Written sources close to your question (not used for the figures)</summary><div>' + list.map(function (x, i) { return '<p><b>[' + (i + 1) + '] ' + esc(x.title) + '</b><br>' + esc(x.text.length > 420 ? x.text.slice(0, 420) + '…' : x.text) + '</p>'; }).join('') + '</div>';
            d.appendChild(dt);
          }
          return list;
        }, function () { sEl.textContent = 'RAG: the search model could not be loaded (about 25 MB, needs a connection the first time)'; return []; });
      }
    }
    if (how.asked) { aEl.textContent = 'AI: not used, the page is asking you for something'; return; }
    if (!how.ai) return;
    var none = 'AI: no local model found (start Ollama and ask again)', model = null;
    if (!B) { aEl.textContent = none; return; }
    aEl.textContent = 'AI: looking for a local model…';
    found.then(function (list) {
      return B.find().then(function (name) {
      if (!name) { aEl.textContent = none; return; }
      model = name; aEl.textContent = 'AI: ' + model + ' is writing…';
      var ctx = list.map(function (x, i) { return '[' + (i + 1) + '] ' + x.title + ': ' + x.text; }).join('\n');
      var prompt = 'You explain a result of a river model to a person. Reply to the QUESTION in two or three short plain sentences, in English even if the question is in another language, using only the RESULT' + (ctx ? ' and the PASSAGES' : '') +
        '. Do not write a question. Write numbers with digits. Do not add, compute or round any number, and take no number from a PASSAGE that is a document. Keep what each number is a share or a part of: copy the words around it from the RESULT. Do not give advice. If the RESULT says something was not run, say that and draw no conclusion about it.\n\nQUESTION: ' + question + '\n\nRESULT: ' + answerText + (ctx ? '\n\nPASSAGES:\n' + ctx : '');
      return B.write(prompt).then(function (text) {
        if (!text) { aEl.textContent = 'AI: ' + model + ' did not reply'; return; }
        var own = list.filter(function (x) { return !x.doc; }).map(function (x) { return x.title + ' ' + x.text; }).join(' ');      // a figure of a document is read in the passage, never in the wording
        if (newNumbers(text, question + ' ' + answerText + ' ' + own).length) { aEl.textContent = 'AI: not shown, ' + model + ' wrote a number that is not in the result'; return; }
        aEl.textContent = 'AI: wording by ' + model + ' below';
        var box = document.createElement('div'); box.className = 'pe-ai'; box.innerHTML = '<div class="muted">Written on this computer by ' + esc(model) + '. It can mix up what a number refers to: the reply above is the one from the runs.</div>' + esc(text); d.appendChild(box);
      });
      });
    }, function () {}).then(null, function () { aEl.textContent = 'AI: the local model could not be reached'; });
  }

  function mount(el, api) {
    el.innerHTML = '<div class="pe-chat"><div><b>Ask about the example</b> <span class="muted">the figures come from the finished runs; choose below the box how the answer is made</span></div>' +
      '<div id="peLog" class="pe-log" aria-live="polite"></div>' +
      '<form id="peForm" class="pe-form"><input id="peQ" type="text" maxlength="300" autocomplete="off" placeholder="e.g. Release 4.2 MGD at site A" aria-label="Your question"><button type="button" id="peMic" class="pe-mic" aria-label="Speak your question" title="Speak (optional)">&#127908;</button><button class="reveal" type="submit">Ask</button></form>' +
      '<div class="pe-how" role="group" aria-label="How to answer"><span class="pe-how-t">Answer with</span>' +
      '<label class="fix" title="Always on: a fixed grammar reads your question."><input type="checkbox" checked disabled> Rules</label>' +
      '<label class="fix" title="Always on: every figure comes from a run that was already made."><input type="checkbox" checked disabled> Finished runs</label>' +
      '<label><input type="checkbox" id="peHowEq"> Equations</label><label><input type="checkbox" id="peSrc"> Written sources (RAG)</label><label><input type="checkbox" id="peAi"> AI wording (local LLM)</label></div>' +
      '<div class="pe-docs" id="peDocs" hidden><label class="pe-add">+ Add PDF documents<input type="file" id="peFile" accept="application/pdf" multiple hidden></label> <span class="muted">or drop them here. They are read on this computer, are not sent anywhere and stay until you reload the page.</span><ul id="peDocList"></ul>' + suggestedHtml() + '</div>' +
      '<div class="pe-docs" id="peModels" hidden><label class="pe-model">Model in use <select id="peModel" aria-label="Local model"></select></label><div class="muted" id="peModelInfo"></div>' + modelsHtml() + '</div>' +
      '<details class="pe-how-what"><summary>What does each one do?</summary><ul><li><b>Rules</b> read your words: site, volume, years, what you ask about.</li><li><b>Finished runs</b> give every figure. The page does not run the model.</li>' +
      '<li><b>Equations</b> decide whether to answer, ask for what is missing, or say that no run matches. Off: it asks for anything missing and gives only an exact run.</li>' +
      '<li><b>Written sources (RAG)</b> look for passages close to your question: notes on these runs, forum findings, known errors and the PDF documents you add here or in the Ask page. They are shown under the answer; the figures of a reply never come from them.</li>' +
      '<li><b>AI wording</b> is a model on your computer (Ollama) that says the result in other words. It is not shown if it writes a number of its own. Nothing is sent to a server.</li></ul></details>' +
      '<details class="pe-exbox" id="peExBox" open><summary>Example questions</summary><div class="pe-chips" id="peChips"></div></details>' +
      '<div id="peVoiceBox" class="pe-voice" hidden></div>' +
      '<details class="pe-set"><summary>Voice and settings</summary><label class="pe-kap">κ = cost of asking ÷ cost of a wrong answer <output id="peKo">0.30</output><input type="range" id="peK" min="0.05" max="0.5" step="0.05" value="0.3" aria-label="kappa"></label><p class="muted" style="margin:6px 0 0;font-size:12.5px">Voice is optional and works on this computer: the audio is turned into text by a small speech model (Whisper) inside your browser and is never sent anywhere. Typed questions never leave the page either. <label>Voice language <select id="peVL" aria-label="Voice language"><option value="en">English</option><option value="es">Espa\u00f1ol</option></select></label> <label>Voice model <select id="peVM" aria-label="Voice model"><option value="tiny">Fast (tiny)</option><option value="base" selected>Better (base)</option><option value="small">Best for accents (small)</option></select></label></p></details></div>';
    var log = document.getElementById('peLog'), q = document.getElementById('peQ'), pend = null, lastVol = 10;
    if (api.onPick) api.onPick(function (ch) { go('Release ' + lastVol + ' MGD at channel ' + ch); });
    loadHow();
    var docBox = document.getElementById('peDocs'), docList = document.getElementById('peDocList'), docFile = document.getElementById('peFile');
    function showDocs(problem) {                                                     // the documents the written sources search, with how far each one has been read
      var B = root.HDA && root.HDA.borrow;
      docBox.hidden = !HOW.src;
      if (!B) { docList.innerHTML = '<li>Adding documents is not available in this copy of the page.</li>'; return; }
      docList.innerHTML = B.docs().map(function (d) {
        return '<li><b>' + esc(d.name) + '</b> ' + (d.status === 'done' ? d.pages + ' page(s), ready' : d.status === 'error' ? esc(d.error) : 'reading page ' + d.done + ' of ' + (d.pages || '…')) + '</li>';
      }).join('') + (problem ? '<li>' + esc(problem) + '</li>' : '');
    }
    function addDocs(files) {
      var B = root.HDA && root.HDA.borrow; if (!B || !files.length) return;
      if (!files.some(function (f) { return /\.pdf$/i.test(f.name); })) { showDocs('Only PDF files can be read. Save a Word or text file as PDF first.'); return; }
      var tick = setInterval(showDocs, 700);
      showDocs('Preparing the search model (about 25 MB the first time)…');
      B.add(files).then(function () { clearInterval(tick); showDocs(); }, function () { clearInterval(tick); showDocs('The document could not be read: the search model or the PDF reader did not load (they need a connection the first time).'); });
    }
    docFile.onchange = function () { var f = [].slice.call(docFile.files); docFile.value = ''; addDocs(f); };
    docBox.ondragover = function (e) { e.preventDefault(); };
    docBox.ondrop = function (e) { e.preventDefault(); addDocs([].slice.call(e.dataTransfer.files)); };
    var mBox = document.getElementById('peModels'), mSel = document.getElementById('peModel'), mInfo = document.getElementById('peModelInfo');
    function showModels() {                                                          // which local model writes, with its exact version
      var B = root.HDA && root.HDA.borrow;
      mBox.hidden = !HOW.ai;
      if (!HOW.ai) return;
      if (!B) { mSel.parentNode.hidden = true; mInfo.textContent = 'Local models are not available in this copy of the page.'; return; }
      mInfo.textContent = 'Looking for the models on this computer…';
      B.models().then(function (r) {
        mSel.parentNode.hidden = !r.list.length;
        if (!r.list.length) { mBox.querySelector('.pe-sug').open = true; mInfo.textContent = 'No local model found. Start Ollama and pull a model (see below)' + (/^https?:/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? '; Ollama must also allow this page: set OLLAMA_ORIGINS to ' + location.origin + ' and restart it.' : '.'); return; }
        mSel.innerHTML = r.list.map(function (m) { return '<option value="' + esc(m.name) + '"' + (m.name === r.current ? ' selected' : '') + '>' + esc(m.name) + '</option>'; }).join('');
        var info = function () { var m = r.list.filter(function (x) { return x.name === mSel.value; })[0]; mInfo.textContent = [m.params, m.quant, m.gb + ' GB', 'version id ' + m.digest].filter(Boolean).join(' · ') + ' — ' + modelNote(m.name); };
        mSel.onchange = function () { B.use(mSel.value); info(); };
        info();
      }, function () { mSel.parentNode.hidden = true; mInfo.textContent = 'The local models could not be listed: is Ollama running?'; });
    }
    [['peHowEq', 'eq'], ['peSrc', 'src'], ['peAi', 'ai']].forEach(function (x) { var c = document.getElementById(x[0]); c.checked = HOW[x[1]]; c.onchange = function () { HOW[x[1]] = c.checked; saveHow(); if (x[1] === 'src') showDocs(); if (x[1] === 'ai') showModels(); }; });
    showModels();
    showDocs();
    function add(cls, html, isText) { var d = document.createElement('div'); d.className = 'pe-msg ' + cls; if (isText) d.textContent = html; else d.innerHTML = html; log.appendChild(d); log.scrollTop = log.scrollHeight; return d; }
    function chips(list, into, ctx) { into.innerHTML = ''; list.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.textContent = x; b.onclick = function () { if (ctx) pend = ctx; go(x); }; into.appendChild(b); }); }
    function go(text) {
      text = String(text).trim(); if (!text) return;
      var exBox = document.getElementById('peExBox'); if (exBox) exBox.open = false;
      add('me', looksSpanish(text) ? text + '  \u2192  ' + esToEn(text) : text, true); q.value = '';
      var p = parse(text), lone = /^(site\s*)?([abc])$/i.exec(text), vonly = /^\s*(\d+(?:\.\d+)?)\s*(mgd)?\s*$/i.exec(text), sonly = /^(all years|the dry year( 20\d\d)?|june to september)$/i.test(text.trim());
      if (pend && (lone || vonly || sonly || (p.intent === 'help' && (p.site || p.volume_mgd != null)))) {
        var m = { intent: pend.intent, at: pend.at, site: pend.site, sites: pend.sites, compare: pend.compare, volume_mgd: pend.volume_mgd, period: pend.period, era: pend.era };
        if (lone) { m.site = lone[2].toUpperCase(); m.sites = [m.site]; }
        if (p.site) { m.site = p.site; m.sites = p.sites; }
        if (vonly) m.volume_mgd = parseFloat(vonly[1]);
        if (p.volume_mgd != null) m.volume_mgd = p.volume_mgd;
        if (p.period) m.period = p.period;
        if (p.era_said && p.era) m.era = p.era;
        p = parse(buildText(m));
      } else if (vonly && vonly[2]) p = parse('release ' + text);
      else if (lone && lone[1]) p = parse('release at ' + text);
      if (p.volume_mgd != null && p.units && p.units[1] === 'mgd') lastVol = p.volume_mgd;
      LAST = null;
      var how = { eq: HOW.eq, src: HOW.src, ai: HOW.ai }, a = answer(p, api, how); pend = a.keep ? { at: p.at && p.at.ch, site: p.site, sites: p.sites, volume_mgd: p.volume_mgd, period: p.assumed.some(function (a) { return /schedule/.test(a); }) ? null : p.period, era: p.era_said ? p.era : null, intent: ['compare', 'drydays', 'months', 'anywhere'].indexOf(p.intent) >= 0 ? p.intent : 'release', compare: p.compare } : null;
      var d = add('bot', a.html), act = a.map;
      var charts = (a.links || []).filter(function (l) { return l.k !== 'map'; });
      if (root.PecosFold) {                                                          // open the chart this answer is about, without leaving the chat
        root.PecosFold.show(charts.map(function (l) { return (l.n >= 6 ? 'aqS' : 'efS') + l.n; }));
        charts.slice().reverse().forEach(function (l) { var card = l.n >= 6 ? root.PecosAquiferCard : root.PecosEffects; if (card) card.focus(l.n, l, true); });
      }
      if (a.links && a.links.length) {
        var lr = document.createElement('div'); lr.className = 'pe-links';
        a.links.forEach(function (l) {
          var b = document.createElement('button'); b.type = 'button';
          b.textContent = l.k === 'map' ? 'Show on the map' : CHART_LABEL[l.n] + (l.t ? ' (' + l.t + ')' : '') + ' \u2193';
          b.onclick = function () { if (l.k === 'map') { if (act) act(); if (api.focus) api.focus(); } else if (l.n >= 6) { if (root.PecosAquiferCard) root.PecosAquiferCard.focus(l.n, l); } else if (root.PecosEffects) root.PecosEffects.focus(l.n, l); };
          lr.appendChild(b);
        });
        d.appendChild(lr);
      }
      if (a.more) { var dt = document.createElement('details'); dt.className = 'pe-more'; dt.innerHTML = '<summary>Details and caveats</summary><div>' + a.more + '</div>'; d.appendChild(dt); }
      if (p.intent !== 'ask') {
        var md = document.createElement('div'); md.className = 'pe-made';
        md.innerHTML = '<b>Made with</b> ' + madeSteps(p, how, LAST).map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '<span class="pe-made-src">RAG: off</span><span class="pe-made-ai">AI: off</span>';
        d.appendChild(md);
      }
      if (a.ask && a.ask.length) { var c = document.createElement('div'); c.className = 'pe-chips'; d.appendChild(c); chips(a.ask, c, a.keep ? pend : null); }
      var waits = a.keep || (LAST && (LAST.action === 'ask' || LAST.action === 'decline'));     // a question back to the person: a model would answer it by itself
      if (p.intent !== 'ask') addSourcesAndWording(d, text, forModel(a.html), waits && how.ai ? { eq: how.eq, src: how.src, ai: false, asked: true } : how);
      var prev = d.previousSibling; log.scrollTop = prev ? Math.max(0, prev.offsetTop - log.offsetTop - 6) : log.scrollHeight;       // the question stays on top, with the start of its answer below
    }
    function buildText(m) {
      if (m.intent === 'anywhere' && m.at) return 'release at channel ' + m.at + (m.volume_mgd != null ? ' ' + m.volume_mgd + ' mgd' : '') + (m.era === 'early' ? ' earlier years' : m.era === 'recent' ? ' recent years' : '');
      var s = (m.intent === 'drydays' ? 'how many dry days ' : m.intent === 'months' ? 'which months ' : '') + (m.intent === 'compare' || m.compare ? 'compare sites ' + (m.compare || ['A', 'B', 'C']).join(' and ') : (m.sites && m.sites.length > 1 ? 'release at sites ' + m.sites.join(', ') : 'release at site ' + (m.site || '')));
      if (m.volume_mgd != null) s += ' ' + m.volume_mgd + ' mgd';
      if (m.period === 'dry') s += ' dry year' + (m.era === 'early' ? ' 2003' : m.era === 'recent' ? ' 2024' : ''); else if (m.period === 'summer') s += ' june to september'; else if (m.period === 'all') s += ' all years';
      if (m.era === 'early' && m.period !== 'dry') s += ' earlier years'; else if (m.era === 'recent' && m.period !== 'dry') s += ' recent years';
      return s;
    }
    (function () {                                                                  // κ below 1 - (highest reachable p) would decline every request: the slider starts above it
      var kmin = Math.ceil((1 - ceilP(3)) * 20 - 1e-9) / 20, s = document.getElementById('peK');
      if (kmin > parseFloat(s.min)) { s.min = String(kmin); if (parseFloat(s.value) < kmin) s.value = String(kmin); }
      s.parentNode.insertAdjacentHTML('afterend', '<label class="pe-kap" style="margin-top:6px">What counts as a wrong reply (E3, E4) <select id="peRule" aria-label="What counts as wrong"><option value="run" selected>A different run (as registered)</option><option value="answer">A different number</option></select></label><p class="muted" style="margin:0 0 6px;font-size:12px">“A different number” does not tell apart runs that give the same figures; on the test below (“Do the equations help?”) it decides exactly as the registered rule. The slider starts at ' + kmin.toFixed(2) + (kmin > 0.05 ? ': with these constants three matching words reach p = ' + (ceilP(3) * 100).toFixed(1) + ' %' : '') + '.</p>');
    })();
    document.getElementById('peK').oninput = function () { document.getElementById('peKo').textContent = parseFloat(this.value).toFixed(2); };
    document.getElementById('peForm').onsubmit = function (e) { e.preventDefault(); go(q.value); };
    /* VOICE, ALL LOCAL. The page captures the microphone itself (an AudioWorklet) and keeps the samples in memory. Whisper (tiny, base or small) runs in a WEB WORKER, so the
       page never freezes, through transformers.js 3: on the graphics card (WebGPU) when the browser has one, and on the processor otherwise. Nothing is sent to a speech service.
       The first time, the model files are downloaded from Hugging Face and kept by the browser. While you speak, the page shows the input level and, whenever the worker is free
       and there is new sound, reads the last seconds and writes the words into the question box; when you stop, it reads everything once more and asks. The English words go
       through fixSpeech; Spanish goes through the phrase map (esToEn) in parse(). */
    var mic = document.getElementById('peMic'), box = document.getElementById('peVoiceBox'), agreed = false, cap = null, busy = false;
    var vlSel = document.getElementById('peVL'), vmSel = document.getElementById('peVM');
    try { var sl = localStorage.getItem('pecosVoiceLang'); vlSel.value = sl === 'es' || sl === 'en' ? sl : (/^es/i.test(navigator.language || '') ? 'es' : 'en'); } catch (e) {}
    vlSel.onchange = function () { try { localStorage.setItem('pecosVoiceLang', vlSel.value); } catch (e) {} };
    var heardAs = function (s) { return vlSel.value === 'es' ? String(s).trim() : fixSpeech(s); };
    /* repo name, and download size in MB on the processor (8-bit) and on the graphics card (the encoder in 32 bits is larger) */
    var VM = { tiny: ['whisper-tiny', 41, 120], base: ['whisper-base', 77, 206], small: ['whisper-small', 249, 586] };
    try { var sv = localStorage.getItem('pecosVoiceModel'); if (sv && VM[sv]) vmSel.value = sv; } catch (e) {}
    vmSel.onchange = function () { try { localStorage.setItem('pecosVoiceModel', vmSel.value); } catch (e) {} };
    var CAN = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && (root.AudioContext || root.webkitAudioContext) && root.AudioWorkletNode && root.Worker);
    if (!CAN) { mic.disabled = true; mic.title = 'Voice needs a browser with microphone capture and web workers (a recent Chrome, Edge, Firefox or Safari)'; }
    function say(msg) { box.hidden = false; box.textContent = msg; }
    function reset() { mic.classList.remove('on'); mic.setAttribute('aria-pressed', 'false'); mic.disabled = !CAN; busy = false; }
    var gpuP = null, gpuKnown = false;
    function gpuProbe() { if (!gpuP) gpuP = (navigator.gpu ? navigator.gpu.requestAdapter().then(function (a) { return !!a; }, function () { return false; }) : Promise.resolve(false)).then(function (g) { gpuKnown = g; return g; }); return gpuP; }
    if (CAN) gpuProbe();
    var WCODE = [
      "import { pipeline, env } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.5.0';",
      "env.allowLocalModels = false;",
      "var asr = null, gpu = false;",
      "async function load(m) {",
      "  var files = {}, last = 0;",
      "  function cb(p) { if (p && p.status === 'progress' && p.total) { files[p.file] = [p.loaded, p.total]; var l = 0; for (var k in files) l += files[k][0]; var pc = Math.min(99, Math.round(100 * l / (m.expect * 1e6))); if (pc > last) { last = pc; postMessage({ type: 'progress', pct: pc }); } } }",
      "  gpu = false;",
      "  if (m.wantGpu) { try { asr = await pipeline('automatic-speech-recognition', m.repo, { device: 'webgpu', dtype: { encoder_model: 'fp32', decoder_model_merged: 'q4' }, progress_callback: cb }); gpu = true; } catch (e) { asr = null; files = {}; } }",
      "  if (!asr) asr = await pipeline('automatic-speech-recognition', m.repo, { dtype: 'q8', progress_callback: cb });",
      "  try { await asr(new Float32Array(16000), m.multi ? { language: m.language, task: 'transcribe' } : {}); } catch (e) {}",
      "  postMessage({ type: 'ready', gpu: gpu });",
      "}",
      "onmessage = async function (e) {",
      "  var m = e.data;",
      "  try {",
      "    if (m.type === 'load') await load(m);",
      "    else if (m.type === 'read') { var t0 = performance.now(); var r = await asr(m.audio, m.multi ? { chunk_length_s: 30, language: m.language, task: 'transcribe' } : { chunk_length_s: 30 }); postMessage({ type: 'text', id: m.id, text: r.text, ms: performance.now() - t0 }); }",
      "  } catch (err) { postMessage({ type: 'error', id: m.id, message: String((err && err.message) || err) }); }",
      "};"
    ].join('\n');
    var worker = null, wkey = '', wready = null, rcb = {}, rid = 0, gpuOn = false, lastMs = 800;
    function repoNow() { return 'onnx-community/' + VM[vmSel.value][0] + (vlSel.value === 'es' ? '' : '.en'); }
    function sizeNow(g) { return VM[vmSel.value][g ? 2 : 1] + ' MB'; }
    function loadModel() {
      var key = vmSel.value + vlSel.value;
      if (worker && wkey === key && wready) return wready;
      if (worker) { worker.terminate(); worker = null; }
      wkey = key;
      var p = new Promise(function (ok, no) {
        var w;
        try { w = new Worker(URL.createObjectURL(new Blob([WCODE], { type: 'text/javascript' })), { type: 'module' }); } catch (e) { no(e); return; }
        worker = w;
        w.onmessage = function (e) {
          var m = e.data;
          if (m.type === 'progress') say('Downloading the voice model, once: ' + m.pct + ' %');
          else if (m.type === 'ready') { gpuOn = m.gpu; ok(w); }
          else if (m.type === 'text') { var c = rcb[m.id]; if (c) { delete rcb[m.id]; c.ok(m); } }
          else if (m.type === 'error') { if (m.id != null && rcb[m.id]) { rcb[m.id].no(new Error(m.message)); delete rcb[m.id]; } else no(new Error(m.message)); }
        };
        w.onerror = function (e) { no(new Error(e && e.message ? e.message : 'the voice worker could not start')); };
        gpuProbe().then(function (g) {
          say('Loading the voice model on this computer (' + sizeNow(g) + ', only the first time; ' + (g ? 'using the graphics card' : 'using the processor') + ')…');
          w.postMessage({ type: 'load', repo: repoNow(), wantGpu: g, expect: VM[vmSel.value][g ? 2 : 1], multi: vlSel.value === 'es', language: 'spanish' });
        });
      });
      wready = p; p.catch(function () { if (wready === p) { wready = null; if (worker) { worker.terminate(); worker = null; } } });
      return p;
    }
    /* the blocks of samples (at the sound card's own rate) -> 16 kHz mono (linear interpolation) */
    function to16k(blocks, sr) {
      var n = 0, i; blocks.forEach(function (b) { n += b.length; });
      var x = new Float32Array(n), o = 0; blocks.forEach(function (b) { x.set(b, o); o += b.length; });
      if (sr === 16000) return x;
      var r = sr / 16000, m = Math.floor(n / r), y = new Float32Array(m);
      for (i = 0; i < m; i++) { var pos = i * r, k = Math.floor(pos), f = pos - k; y[i] = x[k] * (1 - f) + (k + 1 < n ? x[k + 1] : x[k]) * f; }
      return y;
    }
    function tailBlocks(blocks, sr, secs) { var out = [], n = 0; for (var i = blocks.length - 1; i >= 0 && n < sr * secs; i--) { out.unshift(blocks[i]); n += blocks[i].length; } return out; }
    function read(x) {
      var peak = 0; for (var i = 0; i < x.length; i += 8) { var v = Math.abs(x[i]); if (v > peak) peak = v; }
      if (x.length < 8000 || peak < 0.02) return Promise.resolve('');
      return loadModel().then(function (w) {
        return new Promise(function (ok, no) { var id = ++rid; rcb[id] = { ok: ok, no: no }; w.postMessage({ type: 'read', id: id, audio: x, multi: vlSel.value === 'es', language: 'spanish' }, [x.buffer]); });
      }).then(function (m) { lastMs = m.ms; return String(m.text || '').replace(/[\[(][^\])]*[\])]/g, ' ').replace(/\s+/g, ' ').trim(); });
    }
    function meter(v) { var n = Math.min(12, Math.round(Math.sqrt(v) * 28)), s = ''; for (var i = 0; i < 12; i++) s += i < n ? '▮' : '▯'; return s; }
    function showLive() {
      if (!cap) return;
      var txt = cap.heard ? '“' + cap.heard + '”' : (cap.reading ? '(reading…)' : '(nothing written yet)');
      box.hidden = false; box.textContent = 'Listening  ' + meter(cap.level) + '   ' + (cap.loud ? 'sound is arriving' : 'no sound yet: check the microphone') + '.  I hear: ' + txt + (cap.reading && cap.heard ? '  …' : '') + '   — press the microphone again to stop.';
    }
    function schedule(c) { c.timer = setTimeout(function () { tick(c); }, Math.max(600, Math.min(3000, lastMs * 0.8))); }
    function tick(c) {
      if (cap !== c) return;
      if (c.reading || c.n - c.readN < c.sr * 0.5 || c.n < c.sr * 0.8) { schedule(c); return; }
      c.reading = true; c.readN = c.n; showLive();
      read(to16k(tailBlocks(c.blocks, c.sr, 12), c.sr)).then(function (s) { if (cap === c) { c.heard = heardAs(s); if (c.heard) q.value = c.heard; } }, function () {}).then(function () { c.reading = false; if (cap === c) { showLive(); schedule(c); } });
    }
    function finish(text) {
      reset();
      if (!text) { say('I did not hear any words. Press the microphone, speak, and press it again to stop. Or type the question.'); return; }
      q.value = heardAs(text); box.hidden = true; go(q.value);
    }
    function stopRec() {
      if (!cap) return;
      var c = cap; cap = null; clearTimeout(c.timer);
      try { c.stream.getTracks().forEach(function (t) { t.stop(); }); c.ctx.close(); } catch (e) {}
      mic.classList.remove('on'); mic.setAttribute('aria-pressed', 'false'); mic.disabled = true;
      say('Turning your voice into text on this computer…');
      var wait = function () { return c.reading ? new Promise(function (ok) { setTimeout(ok, 120); }).then(wait) : null; };
      Promise.resolve(wait()).then(function () { return read(to16k(c.blocks, c.sr)); }).then(finish, function (err) { reset(); say('Voice did not work (' + (err && err.message ? err.message : err) + '). You can type the question.'); });
    }
    var WORKLET = 'class P extends AudioWorkletProcessor{constructor(){super();this.b=[];this.n=0;}process(i){var c=i[0]&&i[0][0];if(c){this.b.push(c.slice(0));this.n+=c.length;if(this.n>=2048){var o=new Float32Array(this.n),k=0;for(var j=0;j<this.b.length;j++){o.set(this.b[j],k);k+=this.b[j].length;}this.port.postMessage(o,[o.buffer]);this.b=[];this.n=0;}}return true;}}registerProcessor("pe-rec",P);';
    function listen() {
      busy = true; mic.disabled = true;
      var stream = null, ctx = null;
      loadModel().then(function () {
        say('Asking the browser for the microphone…');
        return navigator.mediaDevices.getUserMedia({ audio: true });
      }).then(function (s) {
        stream = s; var AC = root.AudioContext || root.webkitAudioContext; ctx = new AC();
        var url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
        return ctx.audioWorklet.addModule(url).then(function () { URL.revokeObjectURL(url); });
      }).then(function () {
        var src = ctx.createMediaStreamSource(stream), node = new root.AudioWorkletNode(ctx, 'pe-rec'), mute = ctx.createGain();
        mute.gain.value = 0; src.connect(node); node.connect(mute); mute.connect(ctx.destination);
        if (ctx.state === 'suspended') ctx.resume();
        cap = { stream: stream, ctx: ctx, sr: ctx.sampleRate, blocks: [], n: 0, readN: 0, level: 0, loud: false, heard: '', reading: false, timer: null, t0: Date.now() };
        node.port.onmessage = function (e) {
          if (!cap) return; var b = e.data, s = 0, i; for (i = 0; i < b.length; i++) s += b[i] * b[i];
          var rms = Math.sqrt(s / b.length); cap.level = rms; if (rms > 0.01) cap.loud = true;
          cap.blocks.push(b); cap.n += b.length; showLive();
          if (Date.now() - cap.t0 > 20000) stopRec();
        };
        schedule(cap);
        mic.disabled = false; mic.classList.add('on'); mic.setAttribute('aria-pressed', 'true'); showLive();
      }).catch(function (err) {
        try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); if (ctx) ctx.close(); } catch (e) {}
        cap = null; reset();
        var n = err && err.name;
        say(n === 'NotAllowedError' || n === 'SecurityError' ? 'The microphone is blocked. Allow it for this page in the browser, or type the question.' : n === 'NotFoundError' ? 'No microphone was found. You can type the question.' : 'Voice did not start (' + (err && err.message ? err.message : err) + '). If the voice model could not be downloaded, check the connection and try again, or type the question.');
      });
    }
    mic.onclick = function () {
      if (cap) { stopRec(); return; }
      if (busy) return;
      if (agreed) { listen(); return; }
      box.hidden = false;
      box.innerHTML = 'Voice runs on this computer. Your audio is not sent to any service. The first time, the page downloads the speech model you chose (Whisper, about ' + sizeNow(gpuKnown) + ', from Hugging Face) and keeps it in your browser. ';
      var ok = document.createElement('button'), no = document.createElement('button');
      ok.type = no.type = 'button'; ok.textContent = 'Download and use voice'; no.textContent = 'Cancel'; box.appendChild(ok); box.appendChild(no);
      ok.onclick = function () { agreed = true; box.hidden = true; listen(); }; no.onclick = function () { box.hidden = true; };
    };
    chips(EXAMPLES, document.getElementById('peChips'));
    add('bot', 'Hi. Tell me where to release the PDPW (treated produced water) and how much. The answer is short; the map shows where the water goes and a button takes you to the chart. Try a question below, or click the river.');
  }

  root.PecosChat = { newNumbers: newNumbers, core: { ledger: LEDGER, scopeOf: scopeOf,  decide: decideCore, headline: headline, loss: lossFor, slotOf: slotOf, DP: DP, LOSS: LOSS, RULE: RULE, ceilP: ceilP }, parse: parse, mount: mount, fixSpeech: fixSpeech, esToEn: esToEn, looksSpanish: looksSpanish, MGD: MGD };
})(typeof window !== 'undefined' ? window : this);
