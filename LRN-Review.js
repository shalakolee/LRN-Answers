// LRN Review 5.3 • Standalone DevTools snippet
// Run once in the LRN launcher. Use lrnPanelClose() to stop and remove it.
// lrnAnswers({watch:true}) restarts. lrnAnswers(courseData, options) uses supplied data.
(() => {
  'use strict';
  const ID = '__lrn_answers_panel__';
  const PREFS = '__lrn_answers_ui_prefs__',
    POSITION = '__lrn_answers_panel_state__';
  const VERSION = '5.3';
  const list = (v) => (v == null ? [] : Array.isArray(v) ? v : [v]);
  const object = (v) => v !== null && typeof v === 'object';
  const tidy = (v) =>
    String(v ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  const key = (v) =>
    tidy(v)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[’']/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim();
  const uniq = (values) => [...new Set(values.filter(Boolean))];
  const attr = (node, ...names) => {
    for (const name of names) {
      const v = node?.$?.[name] ?? node?.[name];
      const item = Array.isArray(v) ? v[0] : v;
      const value = object(item) ? (item._ ?? item['#text']) : item;
      if (value != null && !object(value) && tidy(value)) return tidy(value);
    }
    return '';
  };
  const storage = {
    get(k) {
      try {
        const x = JSON.parse(localStorage.getItem(k));
        return object(x) && !Array.isArray(x) ? x : {};
      } catch {
        return {};
      }
    },
    set(k, data) {
      try {
        localStorage.setItem(k, JSON.stringify(data));
      } catch {
        /* UI works without preferences. */
      }
    },
  };
  const arrayTextKeys = [
    '_',
    '#text',
    'text',
    'label',
    'choiceText',
    'answerText',
    'title',
    'value',
    'body',
    'html',
    'description',
  ];
  const entityDecoder = document.createElement('textarea');
  // Course authors can paste HTML with invisible clipboard comments around
  // a statement or inside a word. Remove comments before stripping tags.
  function stripMarkup(s) {
    return s
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/<\/?(?:b|i|u|em|strong|span|a|sup|sub)\b[^>]*>/gi, '')
      .replace(/<\/?[a-z][^>]*>/gi, ' ');
  }
  function text(v, depth = 0) {
    if (depth > 6 || v == null) return '';
    if (Array.isArray(v)) return uniq(v.map((x) => text(x, depth + 1))).join(' ');
    if (object(v)) {
      for (const name of arrayTextKeys) {
        const s = text(v[name], depth + 1);
        if (s) return s;
      }
      return '';
    }
    let s = stripMarkup(String(v));
    if (s.includes('&')) {
      // Decode entities without parsing course markup as elements.
      try {
        entityDecoder.innerHTML = s.replace(/</g, '&lt;');
        s = entityDecoder.value;
      } catch {
        s = s.replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&');
      }
      // XML/JSON may also encode the clipboard delimiters as character references.
      if (s.includes('<!--')) s = stripMarkup(s);
      s = s.replace(/&lt;!--\s*(?:start|end)fragment\s*--&gt;/gi, '');
    }
    return tidy(s);
  }
  function pick(...values) {
    for (const v of values) {
      const s = text(v);
      if (s) return s;
    }
    return '';
  }
  function flag(value) {
    const v = tidy(Array.isArray(value) ? value[0] : value).toLowerCase();
    if (['true', '1', 'yes', 'y'].includes(v)) return true;
    if (['false', '0', 'no', 'n'].includes(v)) return false;
    return null;
  }

  // Normalize the XML and JSON player shapes into the same tree.
  function fromXML(xml) {
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) return null;
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.querySelector('parsererror')) return null;
    const root = [...doc.getElementsByTagName('*')].find((n) => n.localName.toLowerCase() === 'course');
    if (!root) return null;
    function read(el, depth) {
      const obj = Object.create(null);
      obj.$ = Object.fromEntries([...el.attributes].map((a) => [a.localName, a.value]));
      if (depth > 60) return obj;
      const raw = [];
      for (const n of el.childNodes) {
        if (n.nodeType === 3 || n.nodeType === 4) raw.push(n.nodeValue);
        if (n.nodeType !== 1) continue;
        if (/^(?:strong|b|em|i|a|p|br|div|span|u|sup|sub)$/i.test(n.localName)) raw.push(n.textContent);
        else (obj[n.localName] ??= []).push(read(n, depth + 1));
      }
      if (raw.length && tidy(raw.join(' '))) obj._ = tidy(raw.join(' '));
      return obj;
    }
    return read(root, 0);
  }
  function courseRoot(input, depth = 0) {
    if (depth > 5 || !input) return null;
    if (typeof input === 'string') {
      const s = input.trim();
      if (s.startsWith('<')) return fromXML(s);
      if (!s.startsWith('{') && !s.startsWith('[')) return null;
      try {
        return courseRoot(JSON.parse(s), depth + 1);
      } catch {
        return null;
      }
    }
    if (Array.isArray(input)) return courseRoot(input[0], depth + 1);
    if (!object(input)) return null;
    if (input.course) {
      const nested = courseRoot(input.course, depth + 1);
      if (nested) return nested;
    }
    if (
      [
        'topic',
        'topics',
        'lesson',
        'lessons',
        'assessment',
        'assessments',
        'page',
        'pages',
        'quiz',
        'questions',
        'question',
        'adaptive',
        'module',
        'modules',
        'section',
        'sections',
        'quizzes',
        'quizQuestion',
        'quizQuestions',
        'assessmentQuestion',
        'assessmentQuestions',
        'screens',
        'slides',
        'questionBank',
        'questionPool',
        'content',
        'contents',
        'blocks',
        'interactions',
      ].some((k) => object(input[k]))
    )
      return input;
    for (const k of [
      'data',
      'playerData',
      'jsonData',
      'courseData',
      'courseXml',
      'courseXML',
      'course_xml',
      'payload',
      'result',
    ]) {
      const root = courseRoot(input[k], depth + 1);
      if (root) return root;
    }
    return null;
  }
  const choiceKeys = [
    'choice',
    'choices',
    'option',
    'options',
    'answerOption',
    'answerOptions',
    'answer',
    'answers',
    'response',
    'responses',
  ];
  const questionKeys = [
    'question',
    'questions',
    'quizQuestion',
    'quizQuestions',
    'assessmentQuestion',
    'assessmentQuestions',
  ];
  function unwrap(node, keys, fields, depth = 0) {
    if (depth > 8) return [];
    const results = [];
    for (const k of keys)
      for (const x of list(node?.[k])) {
        if (object(x) && !fields.some((f) => x[f] != null) && keys.some((f) => object(x[f])))
          results.push(...unwrap(x, keys, fields, depth + 1));
        else if (x != null) results.push(x);
      }
    return results;
  }
  function choicesOf(q) {
    const result = new Map();
    const values = unwrap(q, choiceKeys, arrayTextKeys);
    for (const v of values) {
      const label = text(v) || attr(v, 'text', 'label', 'choiceText', 'answerText', 'title');
      if (!label) continue;
      const correct = flag(attr(v, 'isCorrect', 'correct', 'isCorrectAnswer', 'isTrue'));
      const prior = result.get(label);
      if (!prior) result.set(label, { text: label, isCorrect: correct });
      else if (correct !== null && prior.isCorrect !== correct) {
        prior.isCorrect = null;
        prior.conflict = true;
      }
    }
    return [...result.values()];
  }
  const branches = [
    'topic',
    'topics',
    'lesson',
    'lessons',
    'module',
    'modules',
    'assessment',
    'assessments',
    'page',
    'pages',
    'adaptive',
    'quiz',
    'quizzes',
    'section',
    'sections',
    'block',
    'blocks',
    'content',
    'contents',
    'slide',
    'slides',
    'screen',
    'screens',
    'item',
    'items',
    'panel',
    'panels',
    'step',
    'steps',
    'group',
    'groups',
    'intro',
    'parts',
    'part',
    'interaction',
    'interactions',
    'questionBank',
    'questionPool',
  ];
  const contextKeys = [
    'description',
    'body',
    'text',
    'contentText',
    'copy',
    'html',
    'introText',
    'instructions',
    'instruction',
    'scenario',
    'summary',
    'narrative',
    'statement',
    'paragraph',
    'caption',
    '_',
  ];
  function buildSheet(course) {
    const rows = [],
      seen = new Set(),
      path = new WeakSet();
    function addQuestion(q, m) {
      if (!object(q)) return;
      const question = pick(
        q.questionText,
        q.prompt,
        q.stem,
        typeof q.question === 'string' ? q.question : null,
        q.questionDescription,
        q.text,
        q.title,
        q._,
        q.body,
        attr(q, 'questionText', 'prompt', 'stem'),
      );
      const choices = choicesOf(q);
      const { pairs, sorting } = readPairs(q);
      if (!question && !choices.length && !pairs.length) return;
      const lessonId = attr(q, 'lessonId', 'lessonid') || m.lessonId || null;
      const pageId = attr(q, 'pageid', 'pageId', 'screenId') || m.pageId || null;
      const questionId = attr(q, 'id', 'questionId', 'questionid', 'qId', 'interactionId') || null;
      const excluded = new Set([question, m.page, m.lesson, ...choices.map((c) => c.text)].map(key));
      const context = uniq([
        ...m.context,
        pick(q.questionDescription, q.description, q.details, q.intro, q.instructions),
      ])
        .filter((t) => !excluded.has(key(t)))
        .join('\n\n');
      const row = {
        lesson: m.lesson || 'Course',
        lessonId,
        page: m.page || m.lesson || 'Question',
        pageId,
        questionId,
        type:
          attr(q, 'type', 'questionType') ||
          (sorting ? 'sorting' : pairs.length ? 'matching' : 'multipleChoice'),
        pairs,
        sorting,
        context,
        question: question || 'Untitled question',
        choices,
        correct: choices.filter((c) => c.isCorrect === true).map((c) => c.text),
        raw: q,
      };
      const signature = JSON.stringify([
        row.lesson,
        lessonId,
        row.page,
        pageId,
        questionId,
        row.question,
        row.context,
        choices,
        pairs,
        sorting,
      ]);
      if (!seen.has(signature)) {
        seen.add(signature);
        rows.push(row);
      }
    }
    function walk(n, m, kind, depth = 0) {
      if (!object(n) || depth > 60 || path.has(n)) return;
      path.add(n);
      const title = pick(n.title, n.name, n.label, attr(n, 'title', 'name'));
      const lessonNode = /^(topic|lesson|module|assessment)s?$/.test(kind);
      const pageNode = /^(page|screen|slide|adaptive|quiz|quizzes|assessment|section)s?$/.test(kind);
      const next = {
        lesson: lessonNode && title ? title : m.lesson,
        lessonId: attr(n, 'lessonId', 'lessonid') || (lessonNode ? attr(n, 'id') : '') || m.lessonId,
        page: pageNode && title ? title : m.page || (kind === 'course' ? '' : title),
        pageId:
          attr(n, 'pageId', 'pageid', 'screenid', 'screenId') ||
          (pageNode ? attr(n, 'id') : '') ||
          m.pageId,
        context: pageNode && title && m.pageId ? [] : m.context,
      };
      if (kind !== 'course' && !lessonNode) {
        next.context = uniq([
          ...next.context,
          ...contextKeys
            .flatMap((k) =>
              list(n[k]).map((v) => (object(v) && branches.some((b) => v[b]) ? '' : text(v))),
            )
            .filter((t) => t.length >= 12 && t.length <= 1600),
        ]).slice(-6);
      }
      const direct =
        [...choiceKeys, ...pairKeys, ...destinationKeys, ...sourceKeys].some((k) => n[k] != null) &&
        (n.questionText || n.stem || n.prompt || typeof n.question === 'string');
      if (direct) addQuestion(n, next);
      for (const q of unwrap(n, questionKeys, [
        'questionText',
        'questionDescription',
        'stem',
        'prompt',
        ...choiceKeys,
      ]))
        addQuestion(q, next);
      for (const k of branches) for (const child of list(n[k])) walk(child, next, k, depth + 1);
      path.delete(n);
    }
    walk(course, { context: [], page: '', lesson: '' }, 'course');
    return rows;
  }
  // Only use explicit source-to-target mappings. The order of the screen tiles
  // is independent of the order of the course data.
  const pairKeys = [
    'pair',
    'pairs',
    'matchingPair',
    'matchingPairs',
    'matchPair',
    'matchPairs',
    'matches',
    'match',
    'mapping',
    'mappings',
  ];
  const destinationKeys = [
    'target',
    'targets',
    'dropTarget',
    'dropTargets',
    'category',
    'categories',
    'bucket',
    'buckets',
    'rightItems',
    'rightItem',
  ];
  const sourceKeys = [
    'dragItems',
    'dragItem',
    'draggables',
    'draggable',
    'cards',
    'card',
    'leftItems',
    'leftItem',
    'items',
    'item',
  ];
  const valueFields = [
    'source',
    'left',
    'term',
    'target',
    'right',
    'definition',
    'label',
    'text',
    '_',
    'name',
    'title',
    'choiceText',
  ];
  const tileLabel = (v) => pick(v, v?.name, attr(v, 'label', 'name', 'text', 'title'));
  function readPairs(q) {
    const byId = new Map(),
      mappings = new Map();
    let sorting = /sort|categoriz|classif|bucket/i.test(attr(q, 'type', 'questionType'));
    function add(a, b) {
      const left = tileLabel(a),
        right = tileLabel(b);
      if (!left || !right || left === right) return;
      if (!mappings.has(left)) mappings.set(left, right);
      else if (mappings.get(left) !== right) mappings.set(left, null);
    }
    function register(item, isSource = false) {
      const id = isSource
          ? attr(item, 'id', 'itemId', 'sourceId')
          : attr(item, 'id', 'targetId', 'categoryId', 'itemId'),
        label = tileLabel(item);
      if (id && label) byId.set(id, byId.has(id) && byId.get(id) !== label ? null : label);
    }
    const targets = unwrap(q, destinationKeys, valueFields);
    const sources = unwrap(q, sourceKeys, valueFields);
    for (const dst of targets) {
      register(dst);
      const members = unwrap(dst, sourceKeys, valueFields);
      if (members.length) sorting = true;
      for (const member of members) add(member, dst);
    }
    for (const src of sources) register(src, true);
    const resolve = (id) => (byId.has(id) ? byId.get(id) : null);
    function mapping(p, explicit) {
      if (!object(p)) return;
      const category = attr(p, 'categoryId', 'bucketId');
      const to =
        category || attr(p, 'correctTargetId', 'matchId', 'targetId', 'rightId', 'dropTargetId');
      const from = attr(p, 'sourceId', 'leftId', 'dragItemId');
      if (category || p.category || p.bucket) sorting = true;
      const left = from
        ? resolve(from)
        : (p.$?.left ??
          p.$?.source ??
          p.$?.term ??
          p.left ??
          p.source ??
          p.term ??
          p.dragItem ??
          p.card ??
          p.item ??
          p.choice ??
          p);
      const right = to
        ? resolve(to)
        : (p.$?.right ??
          p.$?.target ??
          p.$?.definition ??
          p.$?.category ??
          p.$?.match ??
          p.right ??
          p.target ??
          p.matchText ??
          p.correctMatch ??
          p.definition ??
          p.dropTarget ??
          p.category ??
          p.bucket ??
          p.match ??
          (explicit ? p.value : null));
      if (right != null && typeof right !== 'boolean') add(left, right);
    }
    for (const p of unwrap(q, pairKeys, valueFields)) mapping(p, true);
    for (const p of [...sources, ...unwrap(q, choiceKeys, arrayTextKeys)]) mapping(p, false);
    const pairs = [...mappings].filter(([, b]) => b).map(([left, right]) => ({ left, right }));
    if (new Set(pairs.map((p) => p.right)).size < pairs.length) sorting = true;
    return { pairs, sorting: pairs.length > 0 && sorting };
  }
  // Read only same-origin documents. Frame contents can be replaced during navigation.
  function documents() {
    const found = new Set();
    function visit(d) {
      if (!d || found.has(d)) return;
      found.add(d);
      for (const frame of d.querySelectorAll('iframe,frame')) {
        try {
          if (visible(frame)) visit(frame.contentDocument);
        } catch {
          /* Different origin. */
        }
      }
    }
    visit(document);
    return [...found];
  }
  function visible(el) {
    if (
      !el?.isConnected ||
      el.closest(
        '#' + ID + ', [hidden], [inert], [aria-hidden="true"], #debuggerLitePanel, .debuggerBody',
      )
    )
      return false;
    const w = el.ownerDocument.defaultView;
    if (!w) return false;
    const r = el.getBoundingClientRect();
    if (
      r.width <= 0 ||
      r.height <= 0 ||
      r.bottom <= 0 ||
      r.right <= 0 ||
      r.top >= w.innerHeight ||
      r.left >= w.innerWidth
    )
      return false;
    if (el.checkVisibility && !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }))
      return false;
    const style = w.getComputedStyle(el);
    return style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0';
  }
  const rendered = (el) => tidy(el?.innerText ?? el?.textContent);
  function debuggerNode(docs) {
    for (const d of [...docs].reverse()) {
      const el = d.querySelector('#debuggerLitePanel, .debuggerBody');
      if (el) return el.closest('#debuggerLitePanel, .ui-draggable, .cgComponent') || el;
    }
    return null;
  }
  function readDebug(panel) {
    if (!panel) return null;
    const fields = {
      'lesson title': 'lessonTitle',
      'lesson id': 'lessonId',
      'page title': 'pageTitle',
      'page id': 'pageId',
      template: 'template',
      'page number (pageidx)': 'pageIdx',
      'page number': 'pageIdx',
      position: 'position',
      completed: 'completed',
    };
    const info = {};
    function save(k, v) {
      const field = fields[tidy(k).replace(/:$/, '').trim().toLowerCase()];
      if (field && tidy(v) && !info[field]) info[field] = tidy(v);
    }
    for (const row of panel.querySelectorAll('.row,tr,dt')) {
      if (row.matches('dt')) save(row.textContent, row.nextElementSibling?.textContent);
      else
        save(
          row.querySelector('.CP_name, th, td')?.textContent,
          row.querySelector('.CP_info, :scope > td:nth-child(2)')?.textContent,
        );
    }
    const s = tidy(panel.textContent);
    const matches = [
      ...s.matchAll(
        /(Lesson Title|Lesson ID|Page Title|Page ID|Template|Page Number(?: \(pageIdx\))?|Position|Completed)\s*:?\s*/gi,
      ),
    ];
    for (const [i, m] of matches.entries())
      save(m[1], s.slice(m.index + m[0].length, matches[i + 1]?.index ?? s.length));
    return {
      ...info,
      hidden: panel.classList.contains('invisible') || panel.getAttribute('aria-hidden') === 'true',
    };
  }
  function launcher() {
    let w = window;
    for (let depth = 0; depth < 10; depth++) {
      try {
        const u = new URL(w.location.href);
        const id =
          u.searchParams.get('systemId') ||
          u.searchParams.get('system_id') ||
          u.searchParams.get('courseId') ||
          u.pathname.match(/\/(\d{5,})(?:\/|$)/)?.[1];
        if (id && /^[0-9]+$/.test(id)) return { id, origin: u.origin, key: u.origin + '|' + id };
        if (w === w.parent) break;
        w = w.parent;
      } catch {
        break;
      }
    }
    return { id: null, origin: location.origin, key: location.origin + location.pathname };
  }
  // Avoid carrying an old embedded lesson through same-tab launcher changes.
  const ownerKeys = new WeakMap();
  const jsonCache = new WeakMap();
  function embedded(docs, info) {
    let best = null;
    const seen = new Set();
    function consider(course, label) {
      if (!course || seen.has(course)) return;
      seen.add(course);
      const declared = attr(course, 'systemId', 'system_id');
      if (info.id && declared && declared !== info.id) return;
      if (info.id && ownerKeys.has(course) && ownerKeys.get(course) !== info.key && !declared) return;
      const items = buildSheet(course);
      if (!items.length) return;
      if (info.id) ownerKeys.set(course, info.key);
      if (!best || items.length > best.items.length) best = { course, source: label, items };
    }
    for (const d of [...docs].reverse()) {
      for (const name of [
        'jsonData',
        'courseData',
        'lrnData',
        'playerData',
        'appData',
        'lrn',
        '__INITIAL_STATE__',
        '__NEXT_DATA__',
        '__data__',
        '_data',
        'data',
        'answers',
        'pageData',
      ]) {
        try {
          const x = Object.getOwnPropertyDescriptor(d.defaultView, name)?.value;
          if (object(x)) consider(courseRoot(x), 'player.' + name);
        } catch {
          /* Skip unsupported player objects. */
        }
      }
      for (const script of d.querySelectorAll('script[type="application/json"]:not([src])')) {
        const raw = script.textContent;
        if (!/"course"\s*:/.test(raw)) continue;
        let parsed = jsonCache.get(script);
        if (parsed?.raw !== raw) {
          parsed = { raw, course: courseRoot(raw) };
          jsonCache.set(script, parsed);
        }
        consider(parsed.course, 'embedded JSON');
      }
    }
    return best;
  }
  function supportsPlayer(info) {
    return (
      info.id &&
      info.origin === location.origin &&
      location.protocol === 'https:' &&
      /(^|\.)course\.lrn\.com$/i.test(location.hostname)
    );
  }
  class PlayerError extends Error {}
  async function readCourse(info, signal) {
    if (!supportsPlayer(info)) throw Error('Open the signed-in LRN launcher or supply course data.');
    const request = {
      credentials: 'same-origin',
      mode: 'same-origin',
      redirect: 'error',
      signal,
      cache: 'no-store',
    };
    const url = new URL('/course-player/api/coursexml/course_xml/' + info.id, info.origin);
    const headers = { Accept: 'application/json, application/xml, text/xml' };
    // Use the signed-in player's normal API only for this launcher's course.
    // Authentication stays within this request. Do not log or persist response bodies.
    const session = await fetch(new URL('/api/auth/jwt/verify', info.origin), {
      ...request,
      headers: { Accept: 'application/json' },
    });
    if (session.ok) {
      const body = await session.json().catch(() => null);
      const access =
        typeof body === 'string'
          ? body
          : (body?.token ??
            body?.access_token ??
            body?.accessToken ??
            body?.jwt ??
            body?.id_token ??
            body?.bearerToken);
      if (typeof access === 'string' && access && !/\s/.test(access))
        headers.Authorization = 'Bearer ' + access;
    }
    if (signal.aborted || launcher().key !== info.key) throw Error('Course changed.');
    const res = await fetch(url, { ...request, headers });
    if (!res.ok)
      throw new PlayerError(
        'Course request returned HTTP ' + res.status + '. Check your sign-in and try Refresh.',
      );
    const course = courseRoot(await res.text());
    if (!course) throw new PlayerError('The course response is not a supported JSON or XML document.');
    return course;
  }

  const answersSelector =
    'input[type=radio],input[type=checkbox],[role=radio],[role=checkbox],[role=option]';
  // LRN can render a single stored prompt as several independent paragraphs.
  // Build a reading order per document, excluding hidden slides and player UI.
  // Keep the nodes too, so the drawing code uses the same frame as the match.
  function readPassage(d) {
    const parts = [];
    if (d.body) {
      const walker = d.createTreeWalker(d.body, 4);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement;
        if (
          !el ||
          !n.nodeValue.trim() ||
          el.closest(
            'script,style,noscript,template,nav,textarea,select,[role=navigation],#' +
              ID +
              ',#' +
              MARKS_ID,
          )
        )
          continue;
        if (!visible(el)) continue;
        const value = key(n.nodeValue);
        if (value) parts.push({ el, value });
      }
    }
    const words = parts.map((x) => x.value).join(' ');
    return { doc: d, words: ' ' + words + ' ', parts };
  }
  function passageMatch(row, passages) {
    const q = key(row.question);
    if (!q || q === 'untitled question') return null;
    const context = key(row.context);
    let match = null;
    for (const p of passages) {
      const start = p.words.indexOf(' ' + q + ' ');
      if (start < 0) continue;
      const withContext = context.length >= 24 && p.words.includes(' ' + context + ' ' + q + ' ');
      const score = (withContext ? context.length + 1 : 0) + q.length;
      if (!match || score > match.score) match = { passage: p, score, start, withContext };
    }
    return match;
  }
  function passageAnchor(row, passages, d) {
    const m = passageMatch(
      row,
      passages.filter((p) => p.doc === d),
    );
    if (!m) return null;
    let offset = m.start;
    for (const { el, value } of m.passage.parts) {
      if (offset < value.length) return el;
      offset -= value.length + 1;
    }
    return null;
  }
  // Some custom radio widgets place an invisible input in an icon wrapper
  // and render the answer text in a sibling of that wrapper.
  function choiceContainer(control) {
    for (
      let parent = control.parentElement, depth = 0;
      parent && depth < 5;
      parent = parent.parentElement, depth++
    ) {
      if (parent.matches('body,form,fieldset,[role=radiogroup],[role=group],nav')) break;
      if (
        [...parent.querySelectorAll(answersSelector)].some(
          (other) => other !== control && !other.contains(control) && !control.contains(other),
        )
      )
        break;
      if (!visible(parent)) continue;
      const label = rendered(parent);
      if (label && label.length <= 600) return parent;
    }
    return null;
  }

  function scan(docs) {
    const dbg = readDebug(debuggerNode(docs));
    const pageIds = new Set(),
      activeIds = new Set(),
      questionIds = new Set(),
      heads = new Set(),
      snippets = new Set(),
      options = new Set(),
      groups = new Map(),
      controls = [];
    let menu = false;
    for (const d of docs) {
      if ([...d.querySelectorAll('[class*="lessons-tiles-wrapper"]')].some(visible)) menu = true;
      try {
        const url = new URL(d.location.href);
        for (const k of ['pageid', 'pageId', 'screenId', 'currentPageId', 'page', 'screen']) {
          const id = url.searchParams.get(k);
          if (id) pageIds.add(id);
        }
        if (url.hash) pageIds.add(url.hash.slice(1));
      } catch {}
      for (const name of [
        'player',
        'coursePlayer',
        'playerData',
        'lrn',
        'lrnData',
        'pageData',
        'courseData',
        'appData',
      ]) {
        try {
          const p = Object.getOwnPropertyDescriptor(d.defaultView, name)?.value;
          const id =
            attr(p, 'currentPageId', 'activePageId') ||
            attr(p?.currentPage, 'id', 'pageId') ||
            attr(p?.activePage, 'id', 'pageId');
          if (id) activeIds.add(id);
        } catch {}
      }
      const selector =
        '[data-question-id],[data-questionid],[data-pageid],[data-page-id],[data-screen-id],[data-current-pageid],h1,h2,h3,h4,h5,[role=heading],legend,p,label,fieldset,[class*="question" i],[class*="prompt" i],[class*="choice" i],[class*="option" i],' +
        answersSelector;
      for (const el of d.querySelectorAll(selector)) {
        const control = el.matches(answersSelector);
        const row = control ? choiceContainer(el) : null;
        const labels = control ? [...(el.labels || [])].filter(visible) : [];
        if (!row && !labels.length && !visible(el)) continue;
        for (const k of ['data-current-pageid', 'data-pageid', 'data-page-id', 'data-screen-id']) {
          const id = tidy(el.getAttribute(k));
          if (id)
            (k === 'data-current-pageid' ||
            el.matches('[aria-current=true],[aria-current=page],[aria-selected=true],.active,.is-active')
              ? activeIds
              : pageIds
            ).add(id);
        }
        const qid = tidy(el.getAttribute('data-question-id') || el.getAttribute('data-questionid'));
        if (qid) questionIds.add(qid);
        const t = rendered(el);
        if (el.matches('h1,h2,h3,h4,h5,[role=heading]') && t) heads.add(key(t));
        if (t && t.length <= 2500) snippets.add(key(t));
        if (!control) continue;
        const linked = (el.getAttribute('aria-labelledby') || '')
          .split(/\s+/)
          .map((id) => (id ? rendered(d.getElementById(id)) : ''))
          .join(' ');
        const rowText = rendered(row);
        const label = tidy(
          labels.map(rendered).join(' ') ||
            tidy(linked) ||
            t ||
            rowText ||
            el.getAttribute('aria-label'),
        );
        if (!label || label.length > 600) continue;
        options.add(key(label));
        const linkedEl = (el.getAttribute('aria-labelledby') || '')
          .split(/\s+/)
          .map((id) => id && d.getElementById(id))
          .find(visible);
        const target = row && key(rowText) === key(label) ? row : labels[0] || linkedEl || el;
        controls.push({ el, target, label });
        const wrap =
          el.closest(
            'fieldset,[role=radiogroup],[role=group],form,[class*="quiz-item"],[class*="question-container"]',
          ) || d.body;
        if (!groups.has(wrap)) groups.set(wrap, new Set());
        groups.get(wrap).add(label);
      }
    }
    const visibleRows = [];
    for (const [wrap, labels] of groups) {
      const prompt = [
        ...wrap.querySelectorAll(
          'legend,[class*="question-text"],[class*="prompt"],[role=heading],h2,h3,h1,p',
        ),
      ]
        .filter(visible)
        .map(rendered);
      const question =
        prompt.find((t) => /[?？]/.test(t)) || prompt[0] || dbg?.pageTitle || 'Visible choices';
      visibleRows.push({
        lesson: dbg?.lessonTitle || 'Current page',
        lessonId: dbg?.lessonId || null,
        page: dbg?.pageTitle || '',
        pageId: dbg?.pageId || null,
        questionId: null,
        context: '',
        question,
        type: 'Visible controls',
        choices: [...labels].map((text) => ({ text, isCorrect: null })),
        correct: [],
      });
    }
    return {
      dbg,
      pageIds,
      activeIds,
      questionIds,
      heads,
      menu,
      snippets: [...snippets],
      options,
      visibleRows,
      controls,
      passages: docs.map(readPassage),
    };
  }
  function detect(sheet, s) {
    const { dbg, pageIds, activeIds, questionIds, heads, options, snippets, menu } = s;
    const known = new Set(sheet.map((x) => x.pageId));
    const uniqueId = (ids) => {
      const valid = [...ids].filter((id) => known.has(id));
      return valid.length === 1 ? valid[0] : null;
    };
    const pageId = dbg?.pageId || uniqueId(activeIds) || uniqueId(pageIds);
    const none = { pageId, match: null, matchMethod: null, pageMatchCount: 0, narrowedMatchCount: 0 };
    if (menu || !sheet.length) return none;
    const lessonRows = sheet.filter((r) =>
      dbg?.lessonId && r.lessonId
        ? dbg.lessonId === r.lessonId
        : dbg?.lessonTitle && key(r.lesson) === key(dbg.lessonTitle),
    );
    const pool = lessonRows.length ? lessonRows : sheet;
    const exact = pageId ? pool.filter((r) => r.pageId === pageId) : [];
    const family = pageId?.match(/^(adapt_\d+_)\d+$/i)?.[1]?.toLowerCase();
    const related = family ? pool.filter((r) => r.pageId?.toLowerCase().startsWith(family)) : [];
    const titled = pool.filter(
      (r) =>
        r.page && (heads.has(key(r.page)) || (dbg?.pageTitle && key(r.page) === key(dbg.pageTitle))),
    );
    const narrowed = [exact, related, titled].find((g) => g.length) || [];
    const method = exact.length
      ? 'pageId'
      : related.length
        ? 'pageIdFamily'
        : titled.length
          ? 'pageTitle'
          : 'content';
    const base = { ...none, pageMatchCount: exact.length, narrowedMatchCount: narrowed.length };
    const candidates = narrowed.length ? narrowed : pool;
    // An exact visible scenario is stronger evidence than stale page metadata.
    // Never use the order of Yes/No rows to settle a tie.
    const long = sheet
      .map((row) => ({ row, hit: passageMatch(row, s.passages) }))
      .filter((x) => x.hit?.score >= 24);
    if (long.length) {
      const resolved = long.filter((x) => x.hit.withContext);
      const strong = resolved.length ? resolved : long;
      const eligible = strong.filter((x) => candidates.includes(x.row));
      const choices = eligible.length ? eligible : strong;
      if (choices.length === 1) {
        const { row, hit } = choices[0];
        return {
          ...base,
          narrowedMatchCount: 1,
          match: row,
          matchMethod: hit.withContext ? 'scenario+prompt' : 'visiblePrompt',
        };
      }
    }
    const explicit = candidates.filter((r) => r.questionId && questionIds.has(r.questionId));
    if (explicit.length === 1) return { ...base, match: explicit[0], matchMethod: 'questionId' };
    const scores = candidates
      .map((row) => {
        const q = key(row.question);
        const prompt = !!q && snippets.some((t) => t === q || (q.length >= 12 && t.includes(q)));
        const hits = row.choices.filter((c) => options.has(key(c.text))).length;
        const complete = hits >= 2 && hits === row.choices.length;
        const strength = prompt ? 100 : 0;
        return { row, score: strength + Math.min(hits, 8) * 5 + (complete ? 30 : 0), prompt, complete };
      })
      .sort((a, b) => b.score - a.score);
    const best = scores[0];
    if (!best || best.score === scores[1]?.score) return base;
    const binary =
      best.row.choices.length === 2 &&
      best.row.choices.every((c) => ['yes', 'no', 'true', 'false'].includes(key(c.text)));
    if (binary && !best.prompt && !exact.length && !titled.length && !related.length) return base;
    const titledPage =
      method === 'pageTitle' &&
      candidates.length === 1 &&
      dbg?.pageTitle &&
      key(dbg.pageTitle) === key(best.row.page);
    if (!exact.length && !titledPage && !best.prompt && !best.complete) return base;
    if (!exact.length && dbg?.pageId && !narrowed.length && !best.prompt) return base;
    if (candidates.length > 1 && !best.prompt && !best.complete) return base;
    if (options.size >= 2 && best.row.choices.length >= 2 && !best.score) return base;
    return { ...base, match: best.row, matchMethod: method + (candidates.length > 1 ? '+content' : '') };
  }
  // Control only a visible HTML video. Playback credit belongs to the course.
  function primaryVideo(docs) {
    function area(v) {
      const r = v.getBoundingClientRect(),
        w = v.ownerDocument.defaultView;
      return (
        (Math.min(w.innerWidth, r.right) - Math.max(0, r.left)) *
        (Math.min(w.innerHeight, r.bottom) - Math.max(0, r.top))
      );
    }
    const visibleVideos = docs.flatMap((d) => [...d.querySelectorAll('video')]).filter(visible);
    return (
      visibleVideos.sort((a, b) => Number(a.paused) - Number(b.paused) || area(b) - area(a))[0] || null
    );
  }
  function clockText(seconds) {
    if (!Number.isFinite(seconds)) return '–:––';
    const total = Math.floor(Math.max(0, seconds));
    return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
  }
  function videoControls(box, button, notify) {
    const card = element(box, 'div', 'video');
    card.hidden = true;
    const line = element(card, 'div', 'videoLine');
    const play = button(line, 'play', 'Play', 'Play or pause the visible video', async () => {
      if (!ready()) return;
      const v = video;
      try {
        if (v.paused) await v.play();
        else v.pause();
      } catch {
        if (v === video) notify('Use the course player to start this video.');
      }
      paint();
    });
    const timing = element(line, 'span');
    const rate = element(line, 'strong');
    const progress = element(card, 'progress');
    progress.setAttribute('aria-label', 'Playback position');
    const speeds = element(card, 'div', 'speeds');
    speeds.setAttribute('role', 'group');
    speeds.setAttribute('aria-label', 'Playback speed');
    const buttons = [1, 2, 4, 6, 10].map((value) => [
      value,
      button(speeds, 'speed-' + value, value + '×', 'Set video speed to ' + value + '×', () =>
        choose(value),
      ),
    ]);
    const reset = button(speeds, 'restore', 'Restore', 'Restore previous playback speed', () =>
      choose(null),
    );
    const detail = element(card, 'div', 'videoDetail');
    let video = null,
      prior = null,
      controller = null;
    function paint() {
      if (!video) return;
      const v = video,
        elapsed = v.currentTime || 0,
        duration = Number.isFinite(v.duration) && v.duration > 0 ? v.duration : null;
      const speed = v.playbackRate;
      play.textContent = v.ended ? 'Replay' : v.paused ? 'Play' : 'Pause';
      timing.textContent = clockText(elapsed) + ' / ' + clockText(duration);
      rate.textContent = speed + '×';
      if (duration) {
        progress.max = duration;
        progress.value = elapsed;
      } else progress.removeAttribute('value');
      const status = v.error
        ? 'Playback error'
        : v.ended
          ? 'Ended'
          : v.paused
            ? 'Paused'
            : v.readyState < 3
              ? 'Loading'
              : 'Playing';
      detail.textContent = [
        status,
        duration && speed > 0 && !v.ended
          ? clockText(Math.ceil((duration - elapsed) / speed)) + ' left at this speed'
          : '',
        speed > 4 ? 'Audio may mute' : '',
      ]
        .filter(Boolean)
        .join(' · ');
      for (const [value, b] of buttons) b.setAttribute('aria-pressed', String(speed === value));
      reset.disabled = !prior || prior.applied !== speed;
    }
    function ready() {
      if (video && visible(video) && documents().includes(video.ownerDocument)) return true;
      notify('Bring the video into view and try again.');
      schedule();
      return false;
    }
    function restore() {
      if (prior && video?.playbackRate === prior.applied) video.playbackRate = prior.original;
      prior = null;
    }
    function choose(speed) {
      if (!ready()) return;
      try {
        if (speed === null) restore();
        else {
          const original = prior?.applied === video.playbackRate ? prior.original : video.playbackRate;
          video.playbackRate = speed;
          prior = video.playbackRate === original ? null : { original, applied: video.playbackRate };
          if (video.playbackRate !== speed) notify('The player is using ' + video.playbackRate + '×.');
        }
      } catch {
        notify('This player declined the speed change.');
      }
      paint();
    }
    function sync(v) {
      if (video === v) return;
      controller?.abort();
      try {
        restore();
      } catch {
        prior = null;
      }
      video = v;
      card.hidden = !v;
      if (!v) return;
      controller = new v.ownerDocument.defaultView.AbortController();
      for (const event of [
        'timeupdate',
        'play',
        'pause',
        'playing',
        'waiting',
        'loadedmetadata',
        'durationchange',
        'ratechange',
        'ended',
        'error',
        'emptied',
      ]) {
        v.addEventListener(
          event,
          () => {
            if (prior && v.playbackRate !== prior.applied) {
              prior = null;
              notify('Player speed changed to ' + v.playbackRate + '×.');
            }
            paint();
          },
          { signal: controller.signal },
        );
      }
      paint();
    }
    return { sync, hasVideo: () => !!video };
  }
  // Page annotations live in the lesson's own viewport. Never change the lesson's
  // classes, checked state, handlers, or underlying layout.
  const MARKS_ID = '__lrn_review_marks__';
  const interactive = 'button,[role=button],label,' + answersSelector;
  const cardSelector =
    '[draggable=true],[data-dropzone],[data-target-id],[class*="drag" i],[class*="drop" i],[class*="match" i],[class*="card" i],[class*="tile" i],[class*="bucket" i],[class*="category" i]';
  const optionSelector =
    interactive +
    ',[tabindex="0"],[class*="response" i],mat-radio-button,mat-checkbox,[class*="answer" i],[class*="option" i],[class*="choice" i],[class*="radio" i],[class*="checkbox" i],[data-choice-id]';
  const labelKey = (v) =>
    tidy(v)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[\u200b\u00ad]/g, '')
      .replace(/[.。]$/, '');
  function pageTargets(q, docs, s) {
    if (!q || (!q.correct.length && !q.pairs?.length)) return [];
    const matching = !!q.pairs?.length;
    const expected = matching ? q.pairs.flatMap((p) => [p.left, p.right]) : q.choices.map((c) => c.text);
    const names = new Map();
    for (const value of expected) {
      const k = labelKey(value);
      names.set(k, names.has(k) && names.get(k) !== value ? null : value);
    }
    function lookup(label) {
      const k = labelKey(label);
      if (names.has(k)) return names.get(k);
      return names.get(k.replace(/^(?:\(?[a-z0-9]{1,2}[.)\]:]|[①-⑳])\s+/i, ''));
    }
    const candidates = [];
    for (const doc of docs) {
      if (!doc.body) continue;
      const byLabel = new Map();
      const prompt =
        passageAnchor(q, s.passages, doc) ||
        [
          ...doc.querySelectorAll(
            'legend,p,h1,h2,h3,h4,[role=heading],[class*="prompt" i],[class*="question" i]',
          ),
        ].find((el) => visible(el) && key(rendered(el)) === key(q.question));
      const scopeSelector =
        '[data-question-id],[data-questionid],fieldset,[class*="question-container" i],[class*="quiz-item" i]';
      const scope = prompt?.closest(scopeSelector);
      function record(el, label) {
        const value = lookup(label);
        if (!value || !visible(el) || el.closest('nav,[role=navigation],[role=menu],#' + ID)) return;
        const container = el.closest(scopeSelector);
        if (scope && container && scope !== container && !scope.contains(container)) return;
        const id =
          container?.getAttribute('data-question-id') || container?.getAttribute('data-questionid');
        if (id && q.questionId && id !== q.questionId) return;
        let tile = el;
        // Collapse inner text, decorative spans and their containing answer row.
        for (let p = el.parentElement; p && p !== doc.body && p !== scope; p = p.parentElement) {
          if (lookup(rendered(p)) !== value || !visible(p)) break;
          if (p.querySelectorAll(answersSelector).length > 1) break;
          if (
            p.matches((matching ? cardSelector : optionSelector) + ',li,td,button,[role=button]') ||
            p.querySelector(answersSelector)
          )
            tile = p;
        }
        if (!byLabel.has(value)) byLabel.set(value, new Set());
        byLabel.get(value).add(tile);
      }
      if (!matching)
        for (const { el, target, label } of s.controls) {
          if (el.ownerDocument === doc) record(target, label);
        }
      const selector = matching
        ? cardSelector + ',button,[role=button],li,td,span,p,div'
        : optionSelector;
      for (const el of doc.querySelectorAll(selector)) {
        if (el.matches('input')) continue;
        if (matching && el.childElementCount > 5) continue;
        const raw = el.textContent;
        if (
          !lookup(raw) &&
          !lookup(el.getAttribute('aria-label')) &&
          (!el.childElementCount || (matching && raw.length > 1800))
        )
          continue;
        if (!visible(el)) continue;
        const name = rendered(el);
        if (lookup(name)) record(el, name);
        else if (el.hasAttribute('aria-label')) record(el, el.getAttribute('aria-label'));
      }
      // Some skins use plain clickable rows without a label or radio role.
      // Require a matched prompt, an exact option name and a clickable ancestor.
      if (!matching && prompt && byLabel.size < names.size) {
        const passage = s.passages.find((p) => p.doc === doc);
        for (const { el, value } of passage?.parts || []) {
          if (!names.has(value)) continue;
          for (let parent = el; parent && parent !== doc.body; parent = parent.parentElement) {
            const label = rendered(parent);
            if (!lookup(label)) break;
            if (
              parent.matches('[onclick]') ||
              doc.defaultView.getComputedStyle(parent).cursor === 'pointer'
            )
              record(parent, label);
          }
        }
      }
      const unique = new Map();
      for (const [label, els] of byLabel) {
        const outer = [...els].filter(
          (el) => ![...els].some((other) => other !== el && other.contains(el)),
        );
        if (outer.length === 1) unique.set(label, outer[0]);
      }
      const definiteId =
        q.questionId &&
        [...doc.querySelectorAll('[data-question-id],[data-questionid]')].some(
          (e) =>
            visible(e) &&
            (e.getAttribute('data-question-id') || e.getAttribute('data-questionid')) === q.questionId,
        );
      if (!matching && s.passages.some((p) => p.doc !== doc && passageMatch(q, [p])) && !prompt)
        continue;
      if (!unique.size || (!prompt && !definiteId && unique.size < 2 && expected.length > 1)) continue;
      // Prefer the question's document over unrelated launcher controls.
      candidates.push({ unique, score: (definiteId ? 2000 : 0) + (prompt ? 1000 : 0) + unique.size });
    }
    candidates.sort((a, b) => b.score - a.score);
    if (!candidates.length || candidates[0].score === candidates[1]?.score) return [];
    const found = candidates[0].unique;
    if (!matching)
      return q.correct
        .filter((name) => found.has(name))
        .map((name) => ({ a: found.get(name), kind: 'choice' }));
    let pairs = q.pairs
      .map(({ left, right }, i) => ({
        a: found.get(left),
        b: found.get(right),
        n: i + 1,
        kind: q.sorting ? 'sort' : 'pair',
      }))
      .filter((p) => p.a && p.b && p.a !== p.b && !p.a.contains(p.b) && !p.b.contains(p.a));
    if (q.sorting && pairs.length > 1) {
      const active = pairs.filter((p) =>
        p.a.matches('[aria-grabbed=true],[data-active=true],.active,:focus-within,:hover'),
      );
      if (active.length === 1) pairs = active;
      else if (new Set(pairs.map((p) => p.b)).size !== pairs.length) return [];
    }
    return pairs;
  }

  let artwork = null;
  function removeMarks() {
    artwork?.destroy();
    artwork = null;
  }
  function syncMarks(q, docs, s) {
    const entries = state.options.renderPanel && state.options.graphics ? pageTargets(q, docs, s) : [];
    const doc = entries[0]?.a.ownerDocument;
    if (!doc || artwork?.doc !== doc || !artwork?.host.isConnected) removeMarks();
    if (doc) {
      artwork ??= makeArtwork(doc);
      artwork.set(entries);
    }
    return { markCount: entries.length, markedPairs: entries.map((e) => e.n).filter(Boolean) };
  }
  function makeArtwork(doc) {
    const w = doc.defaultView;
    doc.getElementById(MARKS_ID)?.remove();
    const host = doc.createElement('div');
    host.id = MARKS_ID;
    host.setAttribute('aria-hidden', 'true');
    host.style.cssText =
      'all:initial!important;position:fixed!important;inset:0!important;z-index:2147483646!important;pointer-events:none!important;overflow:hidden!important;user-select:none!important;';
    const root = host.attachShadow({ mode: 'open' });
    function svg(parent, tag, attrs) {
      const el = doc.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      parent.append(el);
      return el;
    }
    const layer = svg(root, 'svg', {
      width: '100%',
      height: '100%',
      style: 'display:block;pointer-events:none;overflow:hidden',
      focusable: 'false',
    });
    doc.body.append(host);
    let items = [],
      frame = 0,
      last = '',
      focus = 0;
    const green = '#008550',
      deep = '#006640';
    function rect(el) {
      if (!visible(el)) return null;
      const r = el.getBoundingClientRect();
      let l = Math.max(0, r.left),
        t = Math.max(0, r.top),
        b = Math.min(w.innerHeight, r.bottom),
        right = Math.min(w.innerWidth, r.right);
      for (let p = el.parentElement; p && p !== doc.body; p = p.parentElement) {
        const style = w.getComputedStyle(p);
        if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
        const box = p.getBoundingClientRect();
        if (/auto|scroll|clip|hidden/.test(style.overflowX)) {
          l = Math.max(l, box.left);
          right = Math.min(right, box.right);
        }
        if (/auto|scroll|clip|hidden/.test(style.overflowY)) {
          t = Math.max(t, box.top);
          b = Math.min(b, box.bottom);
        }
      }
      if (right - l < 4 || b - t < 4) return null;
      return { l, r: right, t, b, x: (l + right) / 2, y: (t + b) / 2 };
    }
    function badge(g, x, y, value) {
      x = Math.max(14, Math.min(w.innerWidth - 14, x));
      y = Math.max(14, Math.min(w.innerHeight - 14, y));
      svg(g, 'circle', { cx: x, cy: y, r: 12, fill: deep, stroke: 'white', 'stroke-width': 2 });
      svg(g, 'text', {
        x,
        y: y + 4.5,
        fill: 'white',
        'text-anchor': 'middle',
        'font-family': 'system-ui, sans-serif',
        'font-size': value === '✓' ? 15 : 12,
        'font-weight': 750,
      }).textContent = value;
    }
    function outline(g, r) {
      const box = { x: r.l - 3, y: r.t - 3, width: r.r - r.l + 6, height: r.b - r.t + 6, rx: 9 };
      svg(g, 'rect', { ...box, fill: 'none', stroke: 'white', 'stroke-width': 6 });
      svg(g, 'rect', {
        ...box,
        fill: '#20d88a',
        'fill-opacity': 0.14,
        stroke: green,
        'stroke-width': 3,
      });
    }
    function connect(g, a, b, kind, n, count) {
      const dir = b.x > a.x ? 1 : -1;
      const dx = dir === 1 ? b.l - a.r : a.l - b.r;
      const vertical = kind === 'sort' && dx < 34;
      const sign = vertical ? Math.sign(b.y - a.y) : dir;
      const gap = vertical ? (sign > 0 ? b.t - a.b : a.t - b.b) : dx;
      if (gap < 24) return;
      const stagger =
        count > 1 && Math.abs(b.y - a.y) > 38 ? Math.min(7, (a.b - a.t) / 5, (b.b - b.t) / 5) : 0;
      const start = vertical ? (sign > 0 ? a.b : a.t) : sign > 0 ? a.r : a.l;
      const end = vertical ? (sign > 0 ? b.t : b.b) : sign > 0 ? b.l : b.r;
      const x = start + sign * 5,
        y = vertical ? a.x : a.y - stagger;
      const u = end - sign * 5,
        v = vertical ? b.x : b.y + stagger;
      const lane = (x + u) / 2 + (count > 1 ? ((n % count) / (count - 1) - 0.5) * gap * 0.38 : 0);
      const d =
        'M ' +
        x +
        ' ' +
        y +
        ' C ' +
        lane +
        ' ' +
        y +
        ' ' +
        lane +
        ' ' +
        v +
        ' ' +
        (u - sign * 6) +
        ' ' +
        v;
      const tip = 'M ' + u + ' ' + v + ' l ' + -sign * 9 + ' -5 v 10 Z';
      const path = svg(g, 'g', {
        'data-arrow': '',
        transform: vertical ? 'matrix(0 1 1 0 0 0)' : 'translate(0 0)',
      });
      for (const halo of [true, false]) {
        const color = halo ? 'white' : green;
        svg(path, 'path', {
          d,
          stroke: color,
          'stroke-width': halo ? 7 : 3.2,
          'stroke-linecap': 'round',
          fill: 'none',
        });
        svg(path, 'path', {
          d: tip,
          fill: color,
          stroke: color,
          'stroke-width': halo ? 5 : 1.3,
          'stroke-linejoin': 'round',
        });
        svg(path, 'circle', { cx: x, cy: y, r: halo ? 6 : 4, fill: color });
      }
    }
    function paint() {
      const data = items.map(({ a, b, n, kind }) => ({ a: rect(a), b: b ? rect(b) : null, n, kind }));
      const stamp = JSON.stringify([w.innerWidth, w.innerHeight, focus, data]);
      if (last === stamp) return;
      last = stamp;
      layer.replaceChildren();
      data.sort((a, b) => Number(b.n !== focus) - Number(a.n !== focus));
      for (const { a, b, n, kind } of data) {
        if (!a || (kind !== 'choice' && !b)) continue;
        const g = svg(layer, 'g', {
          'data-mark': kind,
          'data-pair': n || 0,
          opacity: focus && n !== focus ? 0.17 : 1,
        });
        if (kind === 'choice') {
          outline(g, a);
          badge(g, a.r + 18 <= w.innerWidth - 14 ? a.r + 18 : a.l - 18, a.y, '✓');
          continue;
        }
        if (kind === 'sort' || n === focus) outline(g, b);
        if (n === focus) outline(g, a);
        connect(g, a, b, kind, n, data.length);
        const reversed = a.x > b.x;
        if (kind === 'sort' && data.length === 1) badge(g, b.r - 8, b.t + 3, '✓');
        else {
          badge(g, reversed ? a.r + 17 : a.l - 17, a.y, String(n));
          badge(g, reversed ? b.l - 17 : b.r + 17, b.y, String(n));
        }
      }
    }
    function queue() {
      if (!frame)
        frame = w.requestAnimationFrame(() => {
          frame = 0;
          paint();
        });
    }
    function trace(n) {
      if (n && !items.some((p) => p.n === n)) n = 0;
      if (focus === n) return;
      focus = n;
      queue();
      for (const row of panel?.host.shadowRoot.querySelectorAll('[data-link]') || [])
        row.classList.toggle('traced', Number(row.dataset.link) === n);
    }
    function pointer(e) {
      if (e.target === panel?.host) return;
      const item = items.find((p) => p.n && (p.a.contains(e.target) || p.b.contains(e.target)));
      trace(item?.n || 0);
      if (e.buttons) queue();
    }
    const ctl = new w.AbortController();
    const opts = { passive: true, capture: true, signal: ctl.signal };
    for (const event of [
      'scroll',
      'resize',
      'dragover',
      'dragend',
      'drop',
      'pointerup',
      'transitionend',
      'animationend',
    ])
      w.addEventListener(event, queue, opts);
    doc.addEventListener('pointermove', pointer, opts);
    doc.addEventListener('pointerleave', () => trace(0), opts);
    const observer = w.ResizeObserver && new w.ResizeObserver(queue);
    return {
      doc,
      host,
      trace,
      set(next) {
        if (
          next.length !== items.length ||
          next.some((p, i) => p.a !== items[i].a || p.b !== items[i].b || p.n !== items[i].n)
        ) {
          trace(0);
          observer?.disconnect();
          for (const p of next) {
            observer?.observe(p.a);
            if (p.b) observer?.observe(p.b);
          }
        }
        items = next;
        paint();
      },
      destroy() {
        trace(0);
        ctl.abort();
        observer?.disconnect();
        if (frame) w.cancelAnimationFrame(frame);
        host.remove();
      },
    };
  }
  function copyString(rows) {
    return rows
      .map((q, i) =>
        [
          i + 1 + '. ' + q.lesson + (q.page && q.lesson !== q.page ? ' / ' + q.page : ''),
          q.context,
          q.question,
          ...(q.pairs || []).map(({ left, right }) => left + ' → ' + right),
          ...q.choices.map(
            (c) => (c.isCorrect === true ? '[✓] ' : c.isCorrect === false ? '[×] ' : '[ ] ') + c.text,
          ),
          state.options.showIds ? [q.lessonId, q.pageId, q.questionId].filter(Boolean).join(' · ') : '',
        ]
          .filter(Boolean)
          .join('\n'),
      )
      .join('\n\n');
  }
  async function copyToClipboard(value, root) {
    try {
      await navigator.clipboard.writeText(value);
      return;
    } catch {}
    const ta = element(root, 'textarea');
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    ta.value = value;
    try {
      ta.focus();
      ta.select();
      if (!document.execCommand?.('copy')) throw Error('Copy unavailable');
    } finally {
      ta.remove();
    }
  }
  function element(parent, tag, cls = '', value = '') {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (value) el.textContent = value;
    parent.appendChild(el);
    return el;
  }
  function createPanel() {
    const host = element(document.body, 'div');
    host.id = ID;
    host.style.cssText =
      'all:initial;position:fixed;z-index:2147483647;top:18px;right:18px;color-scheme:light;';
    const root = host.attachShadow({ mode: 'open' });
    const saved = storage.get(POSITION);
    const groups = new Map();
    let currentOnly = state.options.onlyCurrent,
      rows = [],
      messageTimer,
      lastMatch;
    const originalDebug = new Map();
    element(
      root,
      'style',
      '',
      `
 *{box-sizing:border-box} [hidden]{display:none!important}
 section{width:min(392px,calc(100vw - 24px));height:min(610px,calc(100vh - 36px));max-height:calc(100vh - 24px);max-width:calc(100vw - 24px);
   min-width:min(304px,calc(100vw - 24px));min-height:min(365px,calc(100vh - 24px));resize:both;overflow:hidden;
   display:flex;flex-direction:column;background:#fff;color:#192942;border:1px solid #cad6df;border-radius:16px;
   box-shadow:0 12px 42px #081b3433,0 2px 8px #081b3422;text-align:left;font:13px/1.45 system-ui,sans-serif;overflow-wrap:anywhere}
 header,nav,footer,.tools,.choice,.bar,button{display:flex;align-items:center;gap:6px}
 header{background:#142e4b;color:white;padding:11px 12px;cursor:move;user-select:none;touch-action:none}
 header b{font-size:16px;letter-spacing:-.35px;white-space:nowrap}
 .status{font-size:11px;color:#9decd9;margin-right:auto;white-space:nowrap}
 button,input{font:inherit;color:inherit}
 button{padding:7px 9px;cursor:pointer;border:none;background:transparent;border-radius:7px;font-weight:600;justify-content:center}
 button:hover{background:#e7eff8}button:disabled{opacity:.5;cursor:default}
 button:focus-visible,input:focus-visible,summary:focus-visible{outline:2px solid #0b89b1;outline-offset:1px}
 header button{font-size:16px;min-width:28px;padding:4px;color:white}
 header button:hover{background:#ffffff20}
 @media(max-height:480px){section:not(.mini){overflow:auto}.list{flex:none;overflow:visible}.title,nav,header,footer{flex:none}}
 section.mini{width:auto!important;min-width:0;min-height:0;height:auto!important;resize:none}
 .mini>*:not(header){display:none}.mini .title{display:none}
 .title{font-weight:650;padding:12px 14px 0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:none}
 nav {margin:9px 13px 0;padding:3px;background:#edf2f7;border-radius:10px}
 nav button{flex:1;font-size:12px;color:#53647a}
 nav button[aria-pressed=true]{color:#104d69;background:white;box-shadow:0 1px 4px #1e35421a}
 .tools{padding:10px 13px 0;gap:4px}
 .tools button{font-size:11px;padding:7px 4px}
 input{flex:1;min-width:0;width:100%;background:white;border:1px solid #cbd8e4;border-radius:8px;padding:7px}
 .bar{color:#51657a;padding:9px 15px;font-size:11.5px;flex:none}
 .video{margin:0 13px 10px;border:1px solid #cddce5;background:#f2f7fb;border-radius:11px;padding:9px 11px;flex:none}
 .videoLine,.speeds{display:flex;align-items:center;gap:5px;font-size:12px;font-variant-numeric:tabular-nums}
 .videoLine span{margin-right:auto}.videoLine strong{color:#006640}
 .video button{font-size:12px;padding:5px 7px;background:white;color:#224467;border:1px solid #d5e2ec;flex:auto}
 .videoLine button{flex:none;background:#173857;color:white;min-width:58px}
 .video button[aria-pressed=true]{background:#006640;color:white;border-color:#006640}
 .video button:hover{box-shadow:0 0 0 1px #008550}.video button:disabled{box-shadow:none}
 .video progress{display:block;width:100%;height:7px;accent-color:#008550;margin:8px 0}
 .videoDetail{font-size:11px;margin-top:6px;color:#46617a}
 .speeds{flex-wrap:wrap}.marks{font-size:11.5px;color:#51657a;display:flex;align-items:center;justify-content:space-between;padding:0 14px 10px;gap:8px}
 .marks button{padding:5px 9px;flex:none;background:#edf2f7}
 .marks button[aria-pressed=true]{background:#def6ec;color:#07513b}
 .connection{display:flex;align-items:center;gap:9px;border-radius:9px;background:#f0f5f9;padding:9px;margin:6px 0}
 .connection b{border-radius:50%;background:#006640;color:white;width:23px;height:23px;line-height:23px;text-align:center;flex-shrink:0}
 .connection span{display:block;color:#006640}.connection.traced,.connection:focus-visible{background:#def6ec;outline:2px solid #008550}
 .list{overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;flex:1;padding:0 13px 12px}
 details{margin-bottom:7px}
 summary{cursor:pointer;font-weight:650;padding:8px 3px;color:#224467}
 article{border:1px solid #d8e3eb;border-radius:12px;padding:12px;margin-bottom:9px}
 article.active{border-color:#66bca7;box-shadow:inset 3px 0 #008162}
 .eyebrow{font-size:11px;color:#45647a;font-weight:650}
 h3{font-size:15px;line-height:1.35;margin:6px 0 11px;letter-spacing:-.2px}
 .choice{align-items:flex-start;background:#f1f5f9;padding:9px;border-radius:8px;gap:9px;margin-top:5px}
 .choice b{color:#64758b;font-size:12px;flex:none}
 .good{color:#07513b;background:#def6ec;font-weight:600}.good b{color:#086544}
 .small{font-size:12px;color:#4d6377;white-space:pre-wrap;margin-top:8px}
 .notice{background:#fff7e5;color:#795007;font-size:12px;padding:8px 14px;max-height:88px;overflow:auto}
 .empty{padding:14px;color:#536581;border:1px dashed #bbc9da;border-radius:10px}
 footer{padding:10px 14px;border-top:1px solid #dde5ed;background:#f8fafc;flex-wrap:wrap}
 footer button{font-size:12px;color:#334e66}
 .primary{background:#116653;color:white;flex:1}.primary:hover{background:#084f40}
 `,
    );
    const box = element(root, 'section');
    box.setAttribute('aria-label', 'LRN Review');
    function button(parent, action, label, tip, handle) {
      const b = element(parent, 'button', '', label);
      b.type = 'button';
      b.dataset.act = action;
      b.title = tip;
      b.setAttribute('aria-label', tip);
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        handle(b);
      });
      return b;
    }
    box.addEventListener('keydown', (e) => e.stopPropagation());
    const head = element(box, 'header');
    head.title = 'Drag to move';
    element(head, 'b', '', 'LRN Review');
    const status = element(head, 'span', 'status');
    button(head, 'dock', '⇄', 'Switch sides', () => {
      const r = host.getBoundingClientRect();
      move(r.left < innerWidth / 2 ? innerWidth - r.width - 14 : 14, 14);
      persist();
    });
    const mini = button(head, 'min', '−', 'Minimize', () => minimize(!box.classList.contains('mini')));
    button(head, 'close', '×', 'Close and stop watching', close);
    const title = element(box, 'div', 'title');
    const nav = element(box, 'nav');
    const current = button(nav, 'current', 'Current', 'Current question', () => setView(true));
    const all = button(nav, 'all', 'All', 'All questions', () => setView(false));
    const tools = element(box, 'div', 'tools');
    const search = element(tools, 'input');
    search.type = 'search';
    search.placeholder = 'Search lessons and answers';
    search.setAttribute('aria-label', search.placeholder);
    button(tools, 'expandall', 'Expand', 'Expand lessons', () => expandAll(true));
    button(tools, 'collapseall', 'Collapse', 'Collapse lessons', () => expandAll(false));
    const summary = element(box, 'div', 'bar');
    summary.setAttribute('role', 'status');
    const markBar = element(box, 'div', 'marks');
    const marks = button(
      markBar,
      'graphics',
      'Page marks',
      'Toggle highlights, badges and arrows on the lesson',
      () => {
        state.options.graphics = !state.options.graphics;
        storage.set(PREFS, { ...storage.get(PREFS), graphics: state.options.graphics });
        update();
      },
    );
    const markInfo = element(markBar, 'span');
    const video = videoControls(box, button, notify);
    const body = element(box, 'div', 'list');
    const note = element(box, 'div', 'notice');
    note.setAttribute('role', 'status');
    note.hidden = true;
    const foot = element(box, 'footer');
    const copy = button(foot, 'copy', 'Copy view', 'Copy filtered results', async () => {
      if (!rows.length) return;
      try {
        await copyToClipboard(copyString(rows), root);
        notify('Copied to clipboard.');
      } catch {
        notify('Copy failed. Select the text in the panel and copy it manually.');
      }
    });
    copy.className = 'primary';
    button(foot, 'refresh', 'Refresh', 'Refresh the current page', () => refresh());
    const ids = button(foot, 'ids', 'IDs', 'Toggle page and question IDs', () => {
      state.options.showIds = !state.options.showIds;
      storage.set(PREFS, { ...storage.get(PREFS), showIds: state.options.showIds });
      draw();
    });
    const debug = button(foot, 'debugger-toggle', 'Show Dbg', 'Show or hide the player debugger', () => {
      const el = debuggerNode(documents());
      if (!el) return;
      if (!originalDebug.has(el))
        originalDebug.set(el, [el.classList.contains('invisible'), el.getAttribute('aria-hidden')]);
      const hidden = !readDebug(el).hidden;
      el.classList.toggle('invisible', hidden);
      el.setAttribute('aria-hidden', String(hidden));
      syncDebug();
    });
    function syncDebug() {
      const el = debuggerNode(documents());
      debug.hidden = !el;
      debug.textContent = readDebug(el)?.hidden ? 'Show Dbg' : 'Hide Dbg';
    }
    function notify(msg) {
      clearTimeout(messageTimer);
      note.hidden = false;
      note.textContent = msg;
      messageTimer = setTimeout(() => {
        note.hidden = true;
      }, 3200);
    }
    function setView(v) {
      currentOnly = v;
      state.options.onlyCurrent = v;
      storage.set(PREFS, { ...storage.get(PREFS), onlyCurrent: v });
      draw(true);
    }
    function expandAll(open) {
      for (const group of body.querySelectorAll('details[data-group]')) {
        groups.set(group.dataset.group, open);
        group.open = open;
      }
    }
    function card(parent, q, selected) {
      const el = element(parent, 'article', selected ? 'active' : '');
      element(el, 'div', 'eyebrow', uniq([q.lesson, q.page]).join('  /  '));
      if (q.context) {
        const ctx = element(el, 'details');
        element(ctx, 'summary', '', 'Context');
        element(ctx, 'div', 'small', q.context);
      }
      element(el, 'h3', '', q.question);
      for (const [i, c] of q.choices.entries()) {
        const good = c.isCorrect === true;
        const row = element(el, 'div', 'choice' + (good ? ' good' : ''));
        element(row, 'b', '', good ? '✓' : String(i + 1));
        element(row, 'span', '', c.text);
      }
      const marked = selected ? state.result.current.markedPairs : [];
      for (const [i, pair] of (q.pairs || []).entries()) {
        if (q.sorting && currentOnly && marked?.length && !marked.includes(i + 1)) continue;
        const row = element(el, 'div', 'connection');
        element(row, 'b', '', String(i + 1));
        const names = element(row, 'div');
        element(names, 'strong', '', pair.left);
        element(names, 'span', '', (q.sorting ? 'Drag to ' : '→ ') + pair.right);
        if (selected && marked?.includes(i + 1)) {
          row.dataset.link = String(i + 1);
          row.tabIndex = 0;
          for (const ev of ['pointerenter', 'focus'])
            row.addEventListener(ev, () => artwork?.trace(i + 1));
          for (const ev of ['pointerleave', 'blur']) row.addEventListener(ev, () => artwork?.trace(0));
        }
      }
      if (!q.correct.length && !q.pairs?.length)
        element(el, 'div', 'small', 'No answer is marked in the available data.');
      if (state.options.showIds)
        element(
          el,
          'div',
          'small',
          [
            q.type,
            q.lessonId && 'Lesson ' + q.lessonId,
            q.pageId && 'Page ' + q.pageId,
            q.questionId && 'Question ' + q.questionId,
          ]
            .filter(Boolean)
            .join(' · '),
        );
    }
    function draw(reset = false) {
      const r = state.result,
        match = r?.current.match;
      const changed = lastMatch !== match;
      lastMatch = match;
      const follow = !currentOnly && match && !search.value.trim() && (changed || reset);
      const previousScroll = body.scrollTop;
      rows = currentOnly ? (match ? [match] : []) : [...(r?.sheet || [])];
      if (!currentOnly && search.value.trim()) {
        const filter = key(search.value);
        rows = rows.filter((q) =>
          key(
            [
              q.lesson,
              q.page,
              q.question,
              q.context,
              ...q.choices.map((c) => c.text),
              ...(q.pairs || []).flatMap((p) => [p.left, p.right]),
            ].join(' '),
          ).includes(filter),
        );
      }
      const count = r?.current.markCount || 0;
      marks.setAttribute('aria-pressed', String(state.options.graphics));
      marks.textContent = state.options.graphics ? '✓ Page marks on' : 'Page marks off';
      markInfo.textContent = !state.options.graphics
        ? ''
        : count
          ? count +
            (match?.pairs?.length
              ? count === 1
                ? ' link'
                : ' links'
              : count === 1
                ? ' choice'
                : ' choices') +
            ' marked'
          : match?.correct.length || match?.pairs?.length
            ? 'No unique visible target'
            : match
              ? 'No marked answer'
              : r?.sheet.length && !video.hasVideo()
                ? 'No unique question'
                : '';
      title.textContent = r?.courseTitle || document.title || 'Course';
      title.title = title.textContent;
      status.textContent = state.busy ? 'Loading' : state.watching ? '● Live' : 'Paused';
      all.textContent = 'All (' + (r?.sheet.length || 0) + ')';
      current.setAttribute('aria-pressed', String(currentOnly));
      all.setAttribute('aria-pressed', String(!currentOnly));
      tools.hidden = currentOnly;
      copy.disabled = !rows.length;
      copy.textContent = currentOnly ? 'Copy current' : 'Copy view';
      ids.setAttribute('aria-pressed', String(state.options.showIds));
      ids.textContent = state.options.showIds ? 'Hide IDs' : 'IDs';
      syncDebug();
      summary.textContent = state.busy
        ? 'Reading course…'
        : state.issue ||
          [
            currentOnly ? (match ? 'Current question' : 'Current page') : rows.length + ' shown',
            r?.dataSource,
            state.options.showIds ? r?.current.matchMethod : null,
          ]
            .filter(Boolean)
            .join(' · ');
      body.replaceChildren();
      if (!rows.length && currentOnly && video.hasVideo()) {
        element(body, 'div', 'empty', 'Use the video controls above. The course tracks completion.');
      } else if (!rows.length) {
        const empty = state.busy
          ? 'Waiting for the player…'
          : currentOnly && r?.sheet.length
            ? 'No unique match here. Open All to browse the course.'
            : search.value && !currentOnly
              ? 'No results. Try a shorter search.'
              : 'No supported questions yet. Open a lesson and choose Refresh.';
        element(body, 'div', 'empty', empty);
      } else if (currentOnly) card(body, rows[0], true);
      else {
        const byLesson = new Map();
        for (const row of rows) {
          const gid = JSON.stringify([row.lessonId, row.lesson]);
          if (!byLesson.has(gid)) byLesson.set(gid, []);
          byLesson.get(gid).push(row);
        }
        for (const [gid, items] of byLesson) {
          const g = element(body, 'details');
          g.dataset.group = gid;
          element(g, 'summary', '', items[0].lesson + ' (' + items.length + ')');
          g.open =
            follow && items.includes(match)
              ? true
              : (groups.get(gid) ?? (!!search.value || items.includes(match) || byLesson.size === 1));
          for (const item of items) card(g, item, item === match);
          g.addEventListener('toggle', () => {
            if (g.isConnected) groups.set(gid, g.open);
          });
        }
      }
      body.scrollTop = reset || (currentOnly && changed) ? 0 : previousScroll;
      if (follow) {
        const active = body.querySelector('article.active');
        if (active)
          body.scrollTop += active.getBoundingClientRect().top - body.getBoundingClientRect().top - 6;
      }
    }
    search.addEventListener('input', () => {
      groups.clear();
      draw(true);
    });
    const clamp = (x, max) => Math.max(0, Math.min(max, x));
    function move(x, y) {
      const r = box.getBoundingClientRect();
      Object.assign(host.style, {
        left: clamp(x, innerWidth - r.width) + 'px',
        top: clamp(y, innerHeight - r.height) + 'px',
        right: 'auto',
      });
    }
    function fit() {
      const r = host.getBoundingClientRect();
      move(r.left, r.top);
    }
    function persist() {
      const data = {
        left: host.style.left,
        top: host.style.top,
        minimized: box.classList.contains('mini'),
      };
      if (!data.minimized) {
        data.width = box.style.width;
        data.height = box.style.height;
      }
      storage.set(POSITION, { ...storage.get(POSITION), ...data });
    }
    function minimize(on) {
      box.classList.toggle('mini', on);
      mini.textContent = on ? '+' : '−';
      mini.title = on ? 'Expand panel' : 'Minimize';
      mini.setAttribute('aria-label', mini.title);
      fit();
      persist();
    }
    for (const k of ['width', 'height']) if (/^\d+(\.\d+)?px$/.test(saved[k])) box.style[k] = saved[k];
    if (Number.isFinite(parseFloat(saved.left)))
      move(parseFloat(saved.left), parseFloat(saved.top) || 14);
    if (saved.minimized) minimize(true);
    let drag;
    head.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return;
      const r = host.getBoundingClientRect();
      drag = [e.clientX - r.left, e.clientY - r.top];
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', (e) => {
      if (drag) move(e.clientX - drag[0], e.clientY - drag[1]);
    });
    head.addEventListener('lostpointercapture', () => {
      drag = null;
      persist();
    });
    const resize =
      window.ResizeObserver &&
      new ResizeObserver(() => {
        fit();
        persist();
      });
    resize?.observe(box);
    window.addEventListener('resize', fit);
    return {
      host,
      draw,
      video,
      reset() {
        currentOnly = state.options.onlyCurrent;
        groups.clear();
        search.value = '';
        lastMatch = null;
        draw(true);
      },
      destroy() {
        video.sync(null);
        clearTimeout(messageTimer);
        resize?.disconnect();
        window.removeEventListener('resize', fit);
        for (const [el, [invisible, aria]] of originalDebug) {
          el.classList.toggle('invisible', invisible);
          if (aria === null) el.removeAttribute('aria-hidden');
          else el.setAttribute('aria-hidden', aria);
        }
        host.remove();
      },
    };
  }

  // One lifecycle for the panel, active course, and all watched frame documents.
  if (typeof window.lrnAnswers === 'function') {
    window.lrnWatchStop?.();
    window.lrnPanelClose?.();
  }
  const previousPanel = document.getElementById(ID);
  previousPanel?.__lrnResizeObserver?.disconnect();
  previousPanel?.remove();
  document.getElementById('__lrn_answers_panel_style__')?.remove();

  const state = { watching: false, busy: false, issue: '', options: {}, result: null };
  let panel = null,
    activeKey = '',
    source = '',
    rows = [],
    courseTitle = '',
    manual = null;
  let request = null,
    tick,
    queued,
    signature = '',
    embeddedSignature = '';
  const bindings = new Map();
  function diagnostics() {
    const info = launcher();
    return {
      version: VERSION,
      watching: state.watching,
      loading: state.busy,
      hasCourseId: !!info.id,
      playerRequestAvailable: !!supportsPlayer(info),
      documents: documents().length,
      dataSource: state.result?.dataSource,
      totalQuestions: state.result?.totalQuestions,
      pageId: state.result?.current.pageId,
      matchMethod: state.result?.current.matchMethod,
      video: panel?.video.hasVideo() || false,
      markCount: state.result?.current.markCount,
      graphics: state.options.graphics,
      candidates: state.result?.current.narrowedMatchCount,
      issue: state.issue || null,
    };
  }
  function bind(docs) {
    if (!state.watching) return;
    for (const [d, dispose] of bindings)
      if (!docs.includes(d)) {
        dispose();
        bindings.delete(d);
      }
    for (const d of docs) {
      if (bindings.has(d) || !d.defaultView) continue;
      const w = d.defaultView;
      const observer = new MutationObserver((records) => {
        if (records.some((r) => r.target !== panel?.host)) schedule();
      });
      observer.observe(d, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          'class',
          'hidden',
          'aria-hidden',
          'data-pageid',
          'data-page-id',
          'data-screen-id',
          'aria-current',
          'aria-label',
          'data-current-pageid',
          'data-question-id',
          'data-questionid',
        ],
      });
      const events = [
        'load',
        'change',
        'drop',
        'dragend',
        'pointerup',
        'focusin',
        'scroll',
        'resize',
        'hashchange',
        'popstate',
        'pageshow',
      ];
      for (const name of events) w.addEventListener(name, schedule, { capture: true, passive: true });
      bindings.set(d, () => {
        observer.disconnect();
        try {
          for (const name of events) w.removeEventListener(name, schedule, true);
        } catch {
          /* A navigated frame may now belong to a different origin. */
        }
      });
    }
  }
  function schedule() {
    if (!state.watching || queued) return;
    queued = setTimeout(() => {
      queued = null;
      update();
    }, 140);
  }
  function stop() {
    removeMarks();
    panel?.video.sync(null);
    state.watching = false;
    clearInterval(tick);
    clearTimeout(queued);
    queued = null;
    for (const dispose of bindings.values()) dispose();
    bindings.clear();
  }
  function cancel() {
    request?.abort();
    request = null;
    state.busy = false;
  }
  function close() {
    stop();
    cancel();
    panel?.destroy();
    panel = null;
    manual = null;
    state.result = null;
    embeddedSignature = '';
    rows = [];
    source = '';
    signature = '';
  }
  function setCourse(course, label, items) {
    rows = items ?? (course ? buildSheet(course) : []);
    courseTitle = pick(course?.title, course?.name, course?.courseTitle, attr(course, 'title', 'name'));
    source = rows.length ? label : '';
    state.issue = source ? '' : 'No supported questions in this data. Showing visible controls only.';
    signature = '';
  }
  function loadEmbedded(docs) {
    const found = embedded(docs, launcher());
    if (!found) return false;
    const stamp = JSON.stringify([
      found.source,
      pick(found.course.title, found.course.name),
      found.items.map(({ raw, ...item }) => item),
    ]);
    if (stamp !== embeddedSignature) {
      setCourse(found.course, found.source, found.items);
      embeddedSignature = stamp;
    }
    return true;
  }
  function update(recheck = false) {
    if (launcher().key !== activeKey) return load();
    const docs = documents();
    bind(docs);
    if (recheck && manual == null && !state.busy && (!source || embeddedSignature)) {
      if (!loadEmbedded(docs) && embeddedSignature) {
        embeddedSignature = '';
        rows = [];
        source = '';
        courseTitle = '';
        state.issue = '';
      }
    }
    const s = scan(docs);
    const sheet = source ? rows : s.visibleRows;
    const current = detect(sheet, s);
    if (!source && sheet.length === 1 && !s.menu) {
      current.match = sheet[0];
      current.matchMethod = 'visible';
    }
    const result = {
      courseTitle: courseTitle || document.title || 'Course',
      totalQuestions: sheet.length,
      sheet,
      dataSource: source || 'Visible page',
      current,
      debuggerLitePanel: s.dbg,
    };
    state.result = result;
    const media = state.options.renderPanel ? primaryVideo(docs) : null;
    Object.assign(current, syncMarks(current.match, docs, s));
    const next = JSON.stringify([
      result.courseTitle,
      source,
      source ? sheet.indexOf(current.match) : sheet,
      current.pageId,
      !!media,
      current.matchMethod,
      current.markCount,
      current.markedPairs,
      state.options.graphics,
      s.dbg?.hidden,
      state.issue,
      state.busy,
      state.watching,
    ]);
    if (panel && !panel.host.isConnected) {
      panel.destroy();
      panel = null;
    }
    if (state.options.renderPanel && !panel && document.body) {
      panel = createPanel();
      signature = '';
    }
    panel?.video.sync(media);
    if (next !== signature) {
      signature = next;
      panel?.draw();
    }
    return result;
  }
  function report(result) {
    if (state.options.debug) console.info('LRN Review', diagnostics());
    if (state.options.logAll)
      console.table(
        result.sheet.map((q) => ({
          lesson: q.lesson,
          page: q.page,
          question: q.question,
          correct: q.correct.join(' / '),
        })),
      );
    return result;
  }
  async function fetchActive(info) {
    const ctl = new AbortController();
    request = ctl;
    state.busy = true;
    update();
    const timeout = setTimeout(() => ctl.abort(), 15000);
    try {
      const course = await readCourse(info, ctl.signal);
      if (request !== ctl || launcher().key !== info.key) return null;
      setCourse(course, 'api:coursexml');
    } catch (err) {
      if (request !== ctl || launcher().key !== info.key) return null;
      state.issue = ctl.signal.aborted
        ? 'Course request timed out. Try Refresh.'
        : err instanceof PlayerError
          ? err.message
          : 'Course data unavailable. Check your session and try Refresh.';
    } finally {
      clearTimeout(timeout);
      if (request === ctl) {
        request = null;
        state.busy = false;
        if (launcher().key !== info.key) load();
      }
    }
    return report(update());
  }
  function load(force = false) {
    removeMarks();
    cancel();
    const info = launcher();
    const changed = activeKey && info.key !== activeKey;
    if (changed) {
      manual = null;
      panel?.video.sync(null);
    }
    activeKey = info.key;
    embeddedSignature = '';
    signature = '';
    rows = [];
    source = '';
    courseTitle = '';
    state.issue = '';
    state.result = null;
    if (changed) panel?.reset();
    if (manual != null) setCourse(courseRoot(manual), 'Supplied data');
    else if (force || !loadEmbedded(documents())) {
      if (supportsPlayer(info)) return fetchActive(info);
      if (force) state.issue = 'No supported LRN launcher detected. Showing visible controls only.';
    }
    return report(update());
  }
  function refresh() {
    if (source === 'api:coursexml' && activeKey === launcher().key) return update();
    return load();
  }
  function run(input, options = {}, force = false) {
    const prefs = storage.get(PREFS);
    const defaults = {
      onlyCurrent: prefs.onlyCurrent !== false,
      showIds: !!prefs.showIds,
      graphics: prefs.graphics !== false,
      watch: false,
      debug: false,
      logAll: false,
      renderPanel: true,
    };
    if (
      object(input) &&
      !Array.isArray(input) &&
      (Object.keys(input).length === 0 || Object.keys(defaults).some((k) => k in input)) &&
      !courseRoot(input)
    ) {
      options = input;
      input = null;
    }
    stop();
    cancel();
    state.options = { ...defaults, ...options };
    activeKey = launcher().key;
    manual = input ?? null;
    state.result = null;
    if (!state.options.renderPanel) {
      panel?.destroy();
      panel = null;
    } else panel?.reset();
    if (state.options.watch) {
      state.watching = true;
      tick = setInterval(() => update(true), 2000);
    }
    return load(force);
  }
  Object.assign(window, {
    lrnAnswers: run,
    lrnFetch: (opts = {}) => run(null, { ...state.options, ...opts }, true),
    lrnPageDebug: diagnostics,
    lrnWatchDebug: diagnostics,
    lrnFetchDebug: diagnostics,
    lrnWatchStop() {
      stop();
      if (state.result) Object.assign(state.result.current, { markCount: 0, markedPairs: [] });
      panel?.draw();
    },
    lrnPanelClose: close,
  });
  run({ watch: true });
})();
