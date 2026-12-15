/**
 * Automated Routing, State Isolation, Permission & Firestore Listener Tests
 * Covers all 18 Phase-15 scenarios against the actual React components + React Router.
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

// ─── 1. Build an in-memory DOM + History + Storage + Mock Firestore environment ──
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-routing-test-'));
const mockFirebasePath = path.join(tmpDir, 'mock-firebase.mjs');

const mockFirebaseCode = `
export const __mockDb = {
  collections: {
    exams: new Map(),
    examParticipants: new Map(),
    results: new Map(),
    schoolData: new Map(),
    users: new Map(),
    groupSubjects: new Map(),
    schools: new Map(),
  },
  listeners: new Set(),
  nextListenerId: 1,
  delayMs: 0,
  simulateError: null,
  reset() {
    Object.values(this.collections).forEach((m) => m.clear());
    this.listeners.clear();
    this.nextListenerId = 1;
    this.delayMs = 0;
    this.simulateError = null;
  },
  getActiveListenerCount(collectionName) {
    let count = 0;
    for (const l of this.listeners) {
      if (!collectionName || l.collection === collectionName) count += 1;
    }
    return count;
  },
  emitCollection(collectionName) {
    for (const l of [...this.listeners]) {
      if (l.collection === collectionName) {
        l.push();
      }
    }
  },
};

export const initializeApp = () => ({ options: { projectId: 'mock-project' } });
export const getApps = () => [{ options: { projectId: 'mock-project' } }];
export const getApp = () => ({ options: { projectId: 'mock-project' } });
export const isSupported = async () => false;
export const getAnalytics = () => null;
export const getAuth = () => ({ currentUser: { uid: 'mock-uid', isAnonymous: true } });
export const signInAnonymously = async () => ({ user: { uid: 'mock-uid', isAnonymous: true } });
export const getStorage = () => ({});
export const ref = () => ({});
export const uploadBytes = async () => ({});
export const getDownloadURL = async () => '';
export const memoryLocalCache = () => ({});
export const initializeFirestore = () => ({ app: { options: { projectId: 'mock-project' } } });
export const getFirestore = () => ({ app: { options: { projectId: 'mock-project' } } });

export const collection = (_db, name) => ({ _type: 'collection', name });
export const doc = (_db, colName, id) => ({ _type: 'doc', collection: colName, id: String(id) });
export const where = (field, op, value) => ({ _type: 'where', field, op, value });
export const query = (colRef, ...clauses) => ({ _type: 'query', name: colRef.name, clauses });

function matchesClauses(item, clauses = []) {
  return clauses.every((c) => {
    if (!c || c._type !== 'where') return true;
    const val = item?.[c.field];
    if (c.op === '==') return val === c.value;
    if (c.op === 'in' && Array.isArray(c.value)) return c.value.includes(val);
    return true;
  });
}

function makeDocSnap(id, data) {
  return {
    id,
    exists: () => data != null,
    data: () => (data ? { ...data } : undefined),
    metadata: { fromCache: false },
  };
}

function makeQuerySnap(entries) {
  const docs = entries.map(([id, data]) => makeDocSnap(id, data));
  return {
    docs,
    empty: docs.length === 0,
    size: docs.length,
    metadata: { fromCache: false },
    forEach: (cb) => docs.forEach(cb),
  };
}

export const getDoc = async (docRef) => {
  const map = __mockDb.collections[docRef.collection] || new Map();
  return makeDocSnap(docRef.id, map.get(docRef.id) || null);
};
export const getDocFromServer = getDoc;

export const getDocs = async (target) => {
  const colName = target.name;
  const clauses = target.clauses || [];
  const map = __mockDb.collections[colName] || new Map();
  const entries = [...map.entries()].filter(([, v]) => matchesClauses(v, clauses));
  return makeQuerySnap(entries);
};
export const getDocsFromServer = getDocs;

export const setDoc = async (docRef, payload) => {
  if (!__mockDb.collections[docRef.collection]) {
    __mockDb.collections[docRef.collection] = new Map();
  }
  const prev = __mockDb.collections[docRef.collection].get(docRef.id) || {};
  __mockDb.collections[docRef.collection].set(docRef.id, { ...prev, ...payload });
  __mockDb.emitCollection(docRef.collection);
};

export const deleteDoc = async (docRef) => {
  const map = __mockDb.collections[docRef.collection];
  if (map) {
    map.delete(docRef.id);
    __mockDb.emitCollection(docRef.collection);
  }
};

export const writeBatch = () => {
  const ops = [];
  return {
    set: (docRef, payload) => ops.push({ type: 'set', docRef, payload }),
    delete: (docRef) => ops.push({ type: 'delete', docRef }),
    commit: async () => {
      const touched = new Set();
      for (const op of ops) {
        if (!__mockDb.collections[op.docRef.collection]) {
          __mockDb.collections[op.docRef.collection] = new Map();
        }
        if (op.type === 'set') {
          const prev = __mockDb.collections[op.docRef.collection].get(op.docRef.id) || {};
          __mockDb.collections[op.docRef.collection].set(op.docRef.id, { ...prev, ...op.payload });
        } else {
          __mockDb.collections[op.docRef.collection].delete(op.docRef.id);
        }
        touched.add(op.docRef.collection);
      }
      for (const col of touched) __mockDb.emitCollection(col);
    },
  };
};

export const onSnapshot = (target, onNext, onError) => {
  const isDoc = target._type === 'doc';
  const colName = isDoc ? target.collection : target.name;
  const clauses = target.clauses || [];
  let active = true;

  const listener = {
    id: __mockDb.nextListenerId++,
    collection: colName,
    clauses,
    push: () => {
      const delay = __mockDb.delayMs;
      const run = () => {
        if (!active) return;
        if (__mockDb.simulateError) {
          onError?.(__mockDb.simulateError);
          return;
        }
        const map = __mockDb.collections[colName] || new Map();
        if (isDoc) {
          onNext?.(makeDocSnap(target.id, map.get(target.id) || null));
        } else {
          const entries = [...map.entries()].filter(([, v]) => matchesClauses(v, clauses));
          onNext?.(makeQuerySnap(entries));
        }
      };
      if (delay > 0) setTimeout(run, delay);
      else queueMicrotask(run);
    },
  };

  __mockDb.listeners.add(listener);
  listener.push();

  return () => {
    active = false;
    __mockDb.listeners.delete(listener);
  };
};
`;

fs.writeFileSync(mockFirebasePath, mockFirebaseCode, 'utf8');

const harnessEntryPath = path.join(tmpDir, 'harness.jsx');
const harnessEntryCode = `
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, MemoryRouter, useLocation, useNavigate } from 'react-router-dom';
import App from ${JSON.stringify(path.resolve('src/App.jsx'))};
import { __mockDb } from ${JSON.stringify(mockFirebasePath)};
import * as firebaseDb from ${JSON.stringify(path.resolve('src/api/firebaseDb.js'))};

export { React, act, createRoot, BrowserRouter, MemoryRouter, useLocation, useNavigate, App, __mockDb, firebaseDb };
`;
fs.writeFileSync(harnessEntryPath, harnessEntryCode, 'utf8');

const bundleOutPath = path.join(tmpDir, 'bundle.mjs');
await esbuild.build({
  entryPoints: [harnessEntryPath],
  bundle: true,
  platform: 'node',
  format: 'esm',
  nodePaths: [path.resolve('node_modules')],
  outfile: bundleOutPath,
  jsx: 'automatic',
  loader: {
    '.css': 'empty',
    '.webp': 'dataurl',
    '.png': 'dataurl',
    '.jpg': 'dataurl',
    '.svg': 'dataurl',
  },
  plugins: [
    {
      name: 'mock-firebase',
      setup(build) {
        build.onResolve({ filter: /^firebase\/(app|analytics|firestore|auth|storage)$/ }, () => ({
          path: mockFirebasePath,
        }));
      },
    },
  ],
});

// ─── 2. Minimal DOM Shim for React 18 createRoot + React Router ───────────────
function createStorageShim() {
  const store = new Map();
  return {
    get length() { return store.size; },
    key: (idx) => [...store.keys()][idx] ?? null,
    getItem: (k) => (store.has(String(k)) ? store.get(String(k)) : null),
    setItem: (k, v) => store.set(String(k), String(v)),
    removeItem: (k) => store.delete(String(k)),
    clear: () => store.clear(),
  };
}

class DomEvent {
  constructor(type, init = {}) {
    this.type = type;
    this.bubbles = Boolean(init.bubbles ?? true);
    this.cancelable = Boolean(init.cancelable ?? true);
    this.defaultPrevented = false;
    this.propagationStopped = false;
    this.detail = init.detail;
    this.target = null;
    this.currentTarget = null;
  }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this.propagationStopped = true; }
}

class DomNode {
  constructor(nodeType, nodeName, ownerDocument) {
    this.nodeType = nodeType;
    this.nodeName = nodeName;
    this.ownerDocument = ownerDocument;
    this.parentNode = null;
    this.childNodes = [];
    this._listeners = new Map();
  }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get nextSibling() {
    if (!this.parentNode) return null;
    const idx = this.parentNode.childNodes.indexOf(this);
    return idx >= 0 ? this.parentNode.childNodes[idx + 1] || null : null;
  }
  get previousSibling() {
    if (!this.parentNode) return null;
    const idx = this.parentNode.childNodes.indexOf(this);
    return idx > 0 ? this.parentNode.childNodes[idx - 1] || null : null;
  }
  appendChild(child) {
    if (child.nodeType === 11) {
      [...child.childNodes].forEach((c) => this.appendChild(c));
      return child;
    }
    if (child.parentNode) child.parentNode.removeChild(child);
    child.parentNode = this;
    this.childNodes.push(child);
    return child;
  }
  insertBefore(newChild, refChild) {
    if (!refChild) return this.appendChild(newChild);
    if (newChild.nodeType === 11) {
      [...newChild.childNodes].forEach((c) => this.insertBefore(c, refChild));
      return newChild;
    }
    if (newChild.parentNode) newChild.parentNode.removeChild(newChild);
    const idx = this.childNodes.indexOf(refChild);
    if (idx === -1) return this.appendChild(newChild);
    newChild.parentNode = this;
    this.childNodes.splice(idx, 0, newChild);
    return newChild;
  }
  removeChild(child) {
    const idx = this.childNodes.indexOf(child);
    if (idx !== -1) {
      this.childNodes.splice(idx, 1);
      child.parentNode = null;
    }
    return child;
  }
  addEventListener(type, fn) {
    if (!this._listeners.has(type)) this._listeners.set(type, new Set());
    this._listeners.get(type).add(fn);
  }
  removeEventListener(type, fn) {
    this._listeners.get(type)?.delete(fn);
  }
  dispatchEvent(ev) {
    if (!ev.target) ev.target = this;
    let curr = this;
    while (curr) {
      ev.currentTarget = curr;
      const set = curr._listeners.get(ev.type);
      if (set) {
        for (const fn of [...set]) {
          fn.call(curr, ev);
        }
      }
      if (ev.propagationStopped || !ev.bubbles) break;
      curr = curr.parentNode;
    }
    return !ev.defaultPrevented;
  }
}

class DomText extends DomNode {
  constructor(text, ownerDocument) {
    super(3, '#text', ownerDocument);
    this._data = String(text ?? '');
  }
  get nodeValue() { return this._data; }
  set nodeValue(v) { this._data = String(v ?? ''); }
  get textContent() { return this._data; }
  set textContent(v) { this._data = String(v ?? ''); }
}

class DomComment extends DomNode {
  constructor(text, ownerDocument) {
    super(8, '#comment', ownerDocument);
    this.data = String(text ?? '');
  }
}

class DomStyle {
  constructor() {
    this._props = new Map();
  }
  setProperty(k, v) { this._props.set(String(k), String(v ?? '')); this[k] = String(v ?? ''); }
  removeProperty(k) { this._props.delete(String(k)); delete this[k]; }
  getPropertyValue(k) { return this._props.get(String(k)) || this[k] || ''; }
}

class DomElement extends DomNode {
  constructor(tagName, ownerDocument) {
    super(1, String(tagName).toUpperCase(), ownerDocument);
    this.tagName = this.nodeName;
    this.attributes = new Map();
    this.style = new DomStyle();
    this._value = '';
    this.className = '';
    this.disabled = false;
    this.checked = false;
    this.type = '';
  }
  get value() { return this._value; }
  set value(v) { this._value = String(v ?? ''); }
  get options() { return this.querySelectorAll('option'); }
  get selectedOptions() { return this.options.filter((o) => o.selected); }
  get classList() {
    const el = this;
    return {
      contains: (c) => String(el.className || '').split(/\s+/).includes(c),
      add: (...cs) => { el.className = [...new Set([...String(el.className || '').split(/\s+/).filter(Boolean), ...cs])].join(' '); },
      remove: (...cs) => { el.className = String(el.className || '').split(/\s+/).filter((x) => x && !cs.includes(x)).join(' '); },
    };
  }
  get textContent() {
    return this.childNodes.map((c) => c.textContent || '').join('');
  }
  set textContent(v) {
    this.childNodes = [];
    if (v !== '' && v !== null && v !== undefined) {
      this.appendChild(new DomText(String(v), this.ownerDocument));
    }
  }
  set innerHTML(v) {
    this.childNodes = [];
    if (v) this.appendChild(new DomText(String(v), this.ownerDocument));
  }
  get innerHTML() { return this.textContent; }
  setAttribute(k, v) {
    const str = String(v);
    this.attributes.set(k, str);
    if (k === 'class') this.className = str;
    if (k === 'disabled') this.disabled = true;
    if (k === 'type') this.type = str;
    if (k === 'value') this._value = str;
  }
  getAttribute(k) {
    if (k === 'class') return this.className || this.attributes.get('class') || null;
    return this.attributes.has(k) ? this.attributes.get(k) : null;
  }
  removeAttribute(k) {
    this.attributes.delete(k);
    if (k === 'disabled') this.disabled = false;
    if (k === 'class') this.className = '';
  }
  hasAttribute(k) { return this.attributes.has(k); }
  focus() { this.ownerDocument.activeElement = this; }
  blur() {}
  scrollIntoView() {}
  closest(sel) {
    let curr = this;
    while (curr && curr.nodeType === 1) {
      if (matchesSelector(curr, sel)) return curr;
      curr = curr.parentNode;
    }
    return null;
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 1) {
          if (matchesSelector(c, sel)) out.push(c);
          walk(c);
        }
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  click() {
    this.dispatchEvent(new DomEvent('click', { bubbles: true, cancelable: true }));
  }
}

function matchesSelector(el, sel) {
  if (!sel) return false;
  if (sel.startsWith('.')) {
    const cls = sel.slice(1);
    return String(el.className || '').split(/\s+/).includes(cls);
  }
  if (sel.startsWith('#')) return el.getAttribute('id') === sel.slice(1);
  return el.tagName.toLowerCase() === sel.toLowerCase();
}

function createDomEnvironment(initialUrl = 'http://localhost/teacher') {
  const localStorage = createStorageShim();
  const sessionStorage = createStorageShim();

  let currentUrl = new URL(initialUrl);
  const historyStack = [{ state: null, url: currentUrl.pathname + currentUrl.search + currentUrl.hash }];
  let historyIdx = 0;

  const doc = {
    nodeType: 9,
    nodeName: '#document',
    _listeners: new Map(),
    activeElement: null,
    createElement: (tag) => new DomElement(tag, doc),
    createElementNS: (_ns, tag) => new DomElement(tag, doc),
    createTextNode: (t) => new DomText(t, doc),
    createComment: (t) => new DomComment(t, doc),
    createDocumentFragment: () => new DomNode(11, '#document-fragment', doc),
    addEventListener(type, fn) {
      if (!this._listeners.has(type)) this._listeners.set(type, new Set());
      this._listeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { this._listeners.get(type)?.delete(fn); },
    dispatchEvent(ev) {
      const set = this._listeners.get(ev.type);
      if (set) for (const fn of [...set]) fn.call(this, ev);
      return true;
    },
    getElementById: (id) => doc.body.querySelector(`#${id}`),
    querySelector: (sel) => doc.body.querySelector(sel),
    querySelectorAll: (sel) => doc.body.querySelectorAll(sel),
  };
  doc.documentElement = new DomElement('html', doc);
  doc.head = new DomElement('head', doc);
  doc.body = new DomElement('body', doc);
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);
  const rootDiv = new DomElement('div', doc);
  rootDiv.setAttribute('id', 'root');
  doc.body.appendChild(rootDiv);

  const windowListeners = new Map();
  const win = {
    document: doc,
    localStorage,
    sessionStorage,
    innerWidth: 1280,
    innerHeight: 800,
    navigator: { userAgent: 'Mozilla/5.0 (TestRunner)', onLine: true },
    CustomEvent: DomEvent,
    Event: DomEvent,
    HTMLElement: DomElement,
    HTMLIFrameElement: class HTMLIFrameElement extends DomElement {},
    HTMLInputElement: class HTMLInputElement extends DomElement {},
    HTMLTextAreaElement: class HTMLTextAreaElement extends DomElement {},
    HTMLSelectElement: class HTMLSelectElement extends DomElement {},
    HTMLButtonElement: class HTMLButtonElement extends DomElement {},
    SVGElement: class SVGElement extends DomElement {},
    Node: DomNode,
    BroadcastChannel: undefined,
    matchMedia: () => ({ matches: false, addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {} }),
    requestAnimationFrame: (cb) => setTimeout(cb, 0),
    cancelAnimationFrame: (id) => clearTimeout(id),
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set());
      windowListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) { windowListeners.get(type)?.delete(fn); },
    dispatchEvent(ev) {
      const set = windowListeners.get(ev.type);
      if (set) for (const fn of [...set]) fn.call(win, ev);
      return true;
    },
    location: {
      get protocol() { return currentUrl.protocol; },
      get hostname() { return currentUrl.hostname; },
      get origin() { return currentUrl.origin; },
      get href() { return currentUrl.href; },
      set href(v) { currentUrl = new URL(v, currentUrl.origin); },
      get pathname() { return currentUrl.pathname; },
      get search() { return currentUrl.search; },
      get hash() { return currentUrl.hash; },
      assign(v) { currentUrl = new URL(v, currentUrl.origin); },
      replace(v) { currentUrl = new URL(v, currentUrl.origin); },
    },
    history: {
      get length() { return historyStack.length; },
      get state() { return historyStack[historyIdx]?.state ?? null; },
      pushState(state, _title, url) {
        const nextUrl = url != null ? new URL(String(url), currentUrl.origin) : currentUrl;
        historyStack.splice(historyIdx + 1);
        historyStack.push({ state, url: nextUrl.pathname + nextUrl.search + nextUrl.hash });
        historyIdx = historyStack.length - 1;
        currentUrl = nextUrl;
      },
      replaceState(state, _title, url) {
        const nextUrl = url != null ? new URL(String(url), currentUrl.origin) : currentUrl;
        historyStack[historyIdx] = { state, url: nextUrl.pathname + nextUrl.search + nextUrl.hash };
        currentUrl = nextUrl;
      },
      go(delta) {
        const targetIdx = historyIdx + delta;
        if (targetIdx < 0 || targetIdx >= historyStack.length) return;
        historyIdx = targetIdx;
        currentUrl = new URL(historyStack[historyIdx].url, currentUrl.origin);
        const ev = new DomEvent('popstate', { bubbles: false });
        ev.state = historyStack[historyIdx].state;
        win.dispatchEvent(ev);
      },
      back() { this.go(-1); },
      forward() { this.go(1); },
    },
  };
  doc.defaultView = win;
  // React 18 uses global Event / window / document / navigator
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.localStorage = localStorage;
  globalThis.sessionStorage = sessionStorage;
  globalThis.CustomEvent = DomEvent;
  globalThis.Event = DomEvent;
  globalThis.HTMLElement = DomElement;
  globalThis.HTMLIFrameElement = win.HTMLIFrameElement;
  globalThis.Node = DomNode;
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;

  return { win, doc, rootDiv };
}

function findButtonsByText(root, textMatch) {
  const buttons = root.querySelectorAll('button');
  return buttons.filter((b) => {
    const txt = b.textContent || '';
    return typeof textMatch === 'string' ? txt.includes(textMatch) : textMatch.test(txt);
  });
}

function findElementsContaining(root, text) {
  const out = [];
  const walk = (n) => {
    if (n.nodeType === 1 && (n.textContent || '').includes(text)) {
      out.push(n);
    }
    for (const c of n.childNodes) walk(c);
  };
  walk(root);
  return out;
}

const flush = async (ms = 25) => {
  await new Promise((r) => setTimeout(r, ms));
};

// Setup global DOM BEFORE importing bundled React modules
const dom = createDomEnvironment('http://localhost/teacher');
const { React, act, createRoot, BrowserRouter, App, __mockDb, firebaseDb } = await import(pathToFileURL(bundleOutPath).href);

function seedSchoolData({ role = 'admin', userId = 'admin', assignments = [] } = {}) {
  __mockDb.reset();
  firebaseDb.invalidateApiCache();
  dom.win.localStorage.clear();
  dom.win.sessionStorage.clear();

  const schoolId = 'TEST_SCHOOL_01';
  const profile = {
    schoolId,
    schoolCode: schoolId,
    eiinNumber: '999001',
    schoolName: 'Test Academy',
    branchNames: { primary: 'Primary Branch', secondary: 'Secondary Branch', college: 'College Branch' },
    activeBranches: { primary: true, secondary: true, college: true },
  };
  dom.win.localStorage.setItem('schoolAppProfile', JSON.stringify(profile));
  dom.win.localStorage.setItem('schoolId', schoolId);

  const userObj = {
    userId,
    id: userId,
    name: role === 'admin' ? 'Admin User' : role === 'teacher' ? 'Teacher One' : role === 'principal' ? 'Principal User' : 'Student One',
    role,
    isSuperAdmin: role === 'admin',
    accessMode: role === 'teacher' ? 'classTeacher' : undefined,
    classTeacherClassIdxList: role === 'teacher' && assignments.length > 0 ? [0] : undefined,
    classTeacherClassNames: role === 'teacher' && assignments.length > 0 ? ['Class 10'] : undefined,
    schoolId,
  };
  dom.win.localStorage.setItem('schoolAppCurrentUser', JSON.stringify(userObj));
  __mockDb.collections.users.set(userId, userObj);

  const classes = [
    {
      classId: 'class-10',
      className: 'Class 10',
      classNum: 10,
      branchId: 'secondary',
      groups: [{ id: 'grp-sci', name: 'Science' }, { id: 'grp-hum', name: 'Humanities' }],
      groupSubjects: { Science: ['Physics', 'Chemistry'], Humanities: ['History', 'Civics'] },
      students: [
        { id: 'stu-1', studentId: 'stu-1', name: 'Rahim Uddin', roll: '01', group: 'Science', groupId: 'grp-sci' },
        { id: 'stu-2', studentId: 'stu-2', name: 'Karim Mia', roll: '02', group: 'Humanities', groupId: 'grp-hum' },
      ],
    },
    {
      classId: 'class-9',
      className: 'Class 9',
      classNum: 9,
      branchId: 'secondary',
      groups: [{ id: 'grp-9-sci', name: 'Science' }],
      groupSubjects: { Science: ['Mathematics', 'Bangla'] },
      students: [
        { id: 'stu-3', studentId: 'stu-3', name: 'Salma Khatun', roll: '01', group: 'Science', groupId: 'grp-9-sci' },
      ],
    },
  ];

  const teachers = [
    {
      id: 'teacher-1',
      name: 'Teacher One',
      email: 'teacher1@test.edu',
      userId: 'teacher1',
      subject: 'Physics',
      assignments,
    },
  ];

  __mockDb.collections.schoolData.set('schoolProfile', profile);
  __mockDb.collections.schoolData.set(`teacherPanel_${schoolId}`, {
    schoolId,
    classes,
    teachers,
    teacherRoutines: {},
    timeSlots: ['9:00-9:45'],
  });

  const examA = {
    id: 'exam-alpha',
    examId: 'exam-alpha',
    name: 'Alpha Term Exam 2026',
    targetClass: 'Class 10',
    classId: 'class-10',
    branchKey: 'secondary',
    branchId: 'secondary',
    examScope: 'GROUP',
    targetGroup: 'Science',
    groupId: 'grp-sci',
    schoolId,
    subjectRules: { Physics: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true } },
    participantsInitialized: true,
    participantCount: 1,
  };
  const examB = {
    id: 'exam-beta',
    examId: 'exam-beta',
    name: 'Beta Final Exam 2026',
    targetClass: 'Class 9',
    classId: 'class-9',
    branchKey: 'secondary',
    branchId: 'secondary',
    examScope: 'GROUP',
    targetGroup: 'Science',
    groupId: 'grp-9-sci',
    schoolId,
    subjectRules: { Mathematics: { cqTotal: 70, cqPass: 23, mcqTotal: 30, mcqPass: 10, hasMcq: true } },
    participantsInitialized: true,
    participantCount: 1,
  };

  __mockDb.collections.exams.set('exam-alpha', examA);
  __mockDb.collections.exams.set('exam-beta', examB);

  __mockDb.collections.examParticipants.set('exam-alpha__stu-1', {
    id: 'exam-alpha__stu-1',
    participantId: 'exam-alpha__stu-1',
    examId: 'exam-alpha',
    studentId: 'stu-1',
    name: 'Rahim Uddin',
    roll: '01',
    class: 'Class 10',
    classId: 'class-10',
    group: 'Science',
    groupId: 'grp-sci',
    schoolId,
    enrollmentStatus: 'enrolled',
  });
  __mockDb.collections.examParticipants.set('exam-beta__stu-3', {
    id: 'exam-beta__stu-3',
    participantId: 'exam-beta__stu-3',
    examId: 'exam-beta',
    studentId: 'stu-3',
    name: 'Salma Khatun',
    roll: '01',
    class: 'Class 9',
    classId: 'class-9',
    group: 'Science',
    groupId: 'grp-9-sci',
    schoolId,
    enrollmentStatus: 'enrolled',
  });

  __mockDb.collections.results.set('stu-1-exam-alpha-physics', {
    id: 'stu-1-exam-alpha-physics',
    resultId: 'stu-1-exam-alpha-physics',
    examId: 'exam-alpha',
    studentId: 'stu-1',
    name: 'Rahim Uddin',
    studentName: 'Rahim Uddin',
    roll: '01',
    class: 'Class 10',
    classId: 'class-10',
    group: 'Science',
    groupId: 'grp-sci',
    subject: 'Physics',
    cqMarks: 60,
    mcqMarks: 25,
    marks: 85,
    grade: 'A+',
    gradePoint: 5,
    status: 'Pass',
    schoolId,
  });
  __mockDb.collections.results.set('stu-3-exam-beta-mathematics', {
    id: 'stu-3-exam-beta-mathematics',
    resultId: 'stu-3-exam-beta-mathematics',
    examId: 'exam-beta',
    studentId: 'stu-3',
    name: 'Salma Khatun',
    studentName: 'Salma Khatun',
    roll: '01',
    class: 'Class 9',
    classId: 'class-9',
    group: 'Science',
    groupId: 'grp-9-sci',
    subject: 'Mathematics',
    cqMarks: 55,
    mcqMarks: 22,
    marks: 77,
    grade: 'A',
    gradePoint: 4,
    status: 'Pass',
    schoolId,
  });

  return { schoolId, examA, examB };
}

async function mountAppAt(urlPath, seedOpts = {}) {
  seedSchoolData(seedOpts);
  dom.win.history.replaceState(null, '', urlPath);
  const container = dom.doc.createElement('div');
  dom.rootDiv.childNodes = [];
  dom.rootDiv.appendChild(container);
  const root = createRoot(container);
  root.render(
    React.createElement(
      BrowserRouter,
      { future: { v7_startTransition: true, v7_relativeSplatPath: true } },
      React.createElement(App)
    )
  );
  // Wait for lazy-loaded portal + initial microtask snapshots to settle
  for (let i = 0; i < 15; i += 1) {
    await flush(30);
    if (!container.textContent.includes('Loading panel...')) break;
  }
  await flush(60);
  return {
    container,
    unmount: async () => {
      root.unmount();
      await flush(20);
    },
  };
}

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS: ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`FAIL: ${name}`);
    console.error(err);
    process.exitCode = 1;
  }
}

// ─── TESTS 1–18 ───────────────────────────────────────────────────────────────

await test('TEST 1, 2, 3: Open Exam Directory -> Open Exam -> Click Back to Exam Directory (immediate, no refresh)', async () => {
  const app = await mountAppAt('/teacher/results');
  try {
    assert.ok(app.container.textContent.includes('Alpha Term Exam 2026'), 'Exam Directory should render Alpha Exam');
    assert.ok(app.container.textContent.includes('Beta Final Exam 2026'), 'Exam Directory should render Beta Exam');
    assert.equal(dom.win.location.pathname, '/teacher/results');

    // Click Alpha Term Exam card
    const cards = app.container.querySelectorAll('.erv-exam-card');
    const alphaCard = cards.find((c) => c.textContent.includes('Alpha Term Exam 2026'));
    assert.ok(alphaCard, 'Alpha exam card must exist');
    alphaCard.click();
    await flush(60);

    assert.equal(dom.win.location.pathname, '/teacher/results/exam-alpha');
    assert.ok(app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'));
    assert.ok(app.container.textContent.includes('Rahim Uddin'));

    // Click Back to Exam Directory
    const backBtn = findButtonsByText(app.container, 'Back to Exam Directory')[0];
    assert.ok(backBtn, 'Back to Exam Directory button must exist');
    backBtn.click();
    await flush(60);

    assert.equal(dom.win.location.pathname, '/teacher/results');
    assert.ok(!app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'), 'Exam detail view must close immediately');
    assert.ok(app.container.textContent.includes('Beta Final Exam 2026'), 'Exam Directory must appear immediately without refresh');
  } finally {
    await app.unmount();
  }
});

await test('TEST 4 & 5: Open Exam -> Navigate to Student Info -> Click Results -> Opens Exam Directory, NOT previous exam', async () => {
  const app = await mountAppAt('/teacher/results/exam-alpha');
  try {
    assert.ok(app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'));
    assert.equal(__mockDb.getActiveListenerCount('examParticipants') > 0, true);

    // Click Student Info in sidebar
    const studentInfoBtn = findButtonsByText(app.container, 'Student Info')[0];
    studentInfoBtn.click();
    await flush(60);

    assert.equal(dom.win.location.pathname, '/teacher/student-info');
    assert.ok(app.container.textContent.includes('Institutional School Branches'));
    // Exam-scoped listeners must be unsubscribed after leaving Exam Details
    assert.equal(__mockDb.getActiveListenerCount('examParticipants'), 0, 'examParticipants listener must unsubscribe on route leave');

    // Click Results in sidebar
    const resultsBtn = findButtonsByText(app.container, 'Results')[0];
    resultsBtn.click();
    await flush(60);

    assert.equal(dom.win.location.pathname, '/teacher/results');
    assert.ok(!app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'), 'Previous exam must NOT reopen');
    assert.ok(app.container.textContent.includes('Beta Final Exam 2026'), 'Exam Directory must open');
  } finally {
    await app.unmount();
  }
});

await test('TEST 6 & 7: Open Exam -> Navigate to Result Entry -> Navigate back to Results -> Exam Directory opens', async () => {
  const app = await mountAppAt('/teacher/results/exam-alpha');
  try {
    assert.ok(app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'));

    const resultEntryBtn = findButtonsByText(app.container, 'Result Entry')[0];
    resultEntryBtn.click();
    await flush(60);

    assert.equal(dom.win.location.pathname, '/teacher/result-entry');
    assert.equal(dom.win.location.search, '', 'ResultEntry must not pollute URL with ?examId=');

    const resultsBtn = findButtonsByText(app.container, 'Results')[0];
    resultsBtn.click();
    await flush(60);

    assert.equal(dom.win.location.pathname, '/teacher/results');
    assert.ok(!app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'));
    assert.ok(app.container.textContent.includes('Alpha Term Exam 2026'));
  } finally {
    await app.unmount();
  }
});

await test('TEST 8: Navigate repeatedly between all Teacher sidebar sections -> Every section renders its canonical default page', async () => {
  const app = await mountAppAt('/teacher');
  try {
    const checks = [
      { label: 'Student Info', path: '/teacher/student-info', expectText: 'Institutional School Branches' },
      { label: 'Teachers Directory', path: '/teacher/teachers', expectText: 'Teacher One' },
      { label: 'Results', path: '/teacher/results', expectText: 'Academic Results' },
      { label: 'Result Entry', path: '/teacher/result-entry', expectText: 'Progress' },
      { label: 'Class & Routine', path: '/teacher/class-routine', expectText: 'Class' },
      { label: 'Fee Management', path: '/teacher/fees', expectText: 'Fee' },
      { label: 'Notice Board', path: '/teacher/notices', expectText: 'Notice Board' },
      { label: 'Profile', path: '/teacher/profile', expectText: 'Account ID' },
      { label: 'Home', path: '/teacher', expectText: 'Quick Access Modules' },
    ];
    for (let pass = 0; pass < 2; pass += 1) {
      for (const item of checks) {
        const btn = findButtonsByText(app.container, item.label)[0];
        assert.ok(btn, `Sidebar button "${item.label}" must exist`);
        btn.click();
        await flush(45);
        assert.equal(dom.win.location.pathname, item.path);
        assert.ok(app.container.textContent.includes(item.expectText), `Expected "${item.expectText}" on ${item.path}`);
      }
    }
  } finally {
    await app.unmount();
  }
});

await test('TEST 9, 10, 11: Direct URL & Simulated Refresh on Individual Exam, Exam Directory, and other sections', async () => {
  // Direct / refresh individual exam URL
  let app = await mountAppAt('/teacher/results/exam-beta');
  assert.ok(app.container.textContent.includes('Viewing Results: Beta Final Exam 2026'));
  assert.ok(app.container.textContent.includes('Salma Khatun'));
  await app.unmount();

  // Direct / refresh Exam Directory URL
  app = await mountAppAt('/teacher/results');
  assert.ok(app.container.textContent.includes('Alpha Term Exam 2026'));
  assert.ok(!app.container.textContent.includes('Viewing Results:'));
  await app.unmount();

  // Direct / refresh Student Info & Admin & Principal & Student routes
  app = await mountAppAt('/teacher/student-info');
  assert.ok(app.container.textContent.includes('Institutional School Branches'));
  await app.unmount();

  app = await mountAppAt('/admin/exams', { role: 'admin', userId: 'admin' });
  assert.ok(app.container.textContent.includes('Schedule Exam'));
  await app.unmount();

  app = await mountAppAt('/principal/results/exam-alpha', { role: 'principal', userId: 'principal1' });
  assert.ok(app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'));
  await app.unmount();

  app = await mountAppAt('/student/results', { role: 'student', userId: 'stu-1' });
  assert.equal(dom.win.location.pathname, '/student/results');
  await app.unmount();
});

await test('TEST 12: Browser Back and Forward restore accurate navigation history', async () => {
  const app = await mountAppAt('/teacher/results');
  try {
    const alphaCard = app.container.querySelectorAll('.erv-exam-card').find((c) => c.textContent.includes('Alpha Term Exam 2026'));
    alphaCard.click();
    await flush(50);
    assert.equal(dom.win.location.pathname, '/teacher/results/exam-alpha');

    const backBtn = findButtonsByText(app.container, 'Back to Exam Directory')[0];
    backBtn.click();
    await flush(50);
    assert.equal(dom.win.location.pathname, '/teacher/results');

    // Browser Back -> /teacher/results/exam-alpha
    dom.win.history.back();
    await flush(60);
    assert.equal(dom.win.location.pathname, '/teacher/results/exam-alpha');
    assert.ok(app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'));

    // Browser Forward -> /teacher/results
    dom.win.history.forward();
    await flush(60);
    assert.equal(dom.win.location.pathname, '/teacher/results');
    assert.ok(!app.container.textContent.includes('Viewing Results:'));
  } finally {
    await app.unmount();
  }
});

await test('TEST 13 & 14: Open Exam A then Exam B & Navigate away while slow query is loading (stale response ignored)', async () => {
  const app = await mountAppAt('/teacher/results');
  try {
    __mockDb.delayMs = 80;

    // Open Exam A
    const alphaCard = app.container.querySelectorAll('.erv-exam-card').find((c) => c.textContent.includes('Alpha Term Exam 2026'));
    alphaCard.click();
    await flush(20); // Still in-flight!

    // Back and open Exam B before Exam A finishes loading
    findButtonsByText(app.container, 'Back to Exam Directory')[0].click();
    await flush(50);
    const betaCard = app.container.querySelectorAll('.erv-exam-card').find((c) => c.textContent.includes('Beta Final Exam 2026'));
    betaCard.click();
    await flush(150);

    assert.equal(dom.win.location.pathname, '/teacher/results/exam-beta');
    assert.ok(app.container.textContent.includes('Viewing Results: Beta Final Exam 2026'));
    assert.ok(app.container.textContent.includes('Salma Khatun'));
    assert.ok(!app.container.textContent.includes('Rahim Uddin'), 'Exam A data must NEVER leak onto Exam B');

    // Navigate away while slow query is loading -> no crash and listeners cleaned up
    findButtonsByText(app.container, 'Student Info')[0].click();
    await flush(120);
    assert.equal(dom.win.location.pathname, '/teacher/student-info');
    assert.equal(__mockDb.getActiveListenerCount('examParticipants'), 0);
  } finally {
    await app.unmount();
  }
});

await test('TEST 15: Deleted examination URL displays Not Found / Unavailable state without crashing', async () => {
  const app = await mountAppAt('/teacher/results/exam-deleted-999');
  try {
    assert.ok(app.container.textContent.includes('Examination Not Found or Unavailable'));
    const backBtn = findButtonsByText(app.container, 'Back to Exam Directory')[0];
    assert.ok(backBtn);
    backBtn.click();
    await flush(50);
    assert.equal(dom.win.location.pathname, '/teacher/results');
    assert.ok(app.container.textContent.includes('Alpha Term Exam 2026'));
  } finally {
    await app.unmount();
  }
});

await test('TEST 16: Role & Permission safety — Teacher restricted to Class 10 cannot view Class 9 exam via direct URL; Student cannot access /teacher', async () => {
  // Teacher only assigned to Class 10 Science
  let app = await mountAppAt('/teacher/results/exam-beta', {
    role: 'teacher',
    userId: 'teacher1',
    assignments: [{ className: 'Class 10', groupName: 'Science', subject: 'Physics' }],
  });
  try {
    assert.ok(app.container.textContent.includes('Access Denied to Examination'), 'Restricted teacher must see Access Denied on unauthorized exam URL');
    assert.ok(!app.container.textContent.includes('Salma Khatun'), 'Unauthorized student marks must NOT be exposed');
    assert.equal(__mockDb.getActiveListenerCount('examParticipants'), 0, 'Must not subscribe to unauthorized exam participants');
  } finally {
    await app.unmount();
  }

  // Student attempting /teacher direct URL is blocked by ProtectedRoute
  app = await mountAppAt('/teacher/results', { role: 'student', userId: 'stu-1' });
  try {
    assert.ok(app.container.textContent.includes('must be signed in with the correct role'));
    assert.ok(!app.container.textContent.includes('Alpha Term Exam 2026'));
  } finally {
    await app.unmount();
  }
});

await test('TEST 17: Multi-device Firestore sync updates active view without cross-user navigation leak', async () => {
  const app = await mountAppAt('/teacher/results/exam-alpha');
  try {
    assert.ok(app.container.textContent.includes('Rahim Uddin'));
    // Simulate remote device updating score in Firestore
    const prev = __mockDb.collections.results.get('stu-1-exam-alpha-physics');
    __mockDb.collections.results.set('stu-1-exam-alpha-physics', { ...prev, cqMarks: 68, mcqMarks: 28, marks: 96 });
    __mockDb.emitCollection('results');
    await flush(60);

    assert.equal(dom.win.location.pathname, '/teacher/results/exam-alpha');
    assert.ok(app.container.textContent.includes('96'), 'Remote score update must sync in real time');
  } finally {
    await app.unmount();
  }
});

await test('TEST 18: Firestore error / temporary disconnection does not hang or overwrite route', async () => {
  const app = await mountAppAt('/teacher/results/exam-alpha');
  try {
    __mockDb.simulateError = Object.assign(new Error('Simulated network unavailable'), { code: 'unavailable' });
    __mockDb.emitCollection('results');
    await flush(60);

    assert.equal(dom.win.location.pathname, '/teacher/results/exam-alpha');
    assert.ok(app.container.textContent.includes('Unable to reach Firestore right now'), 'Error banner should appear gracefully');

    // Back to directory still works immediately during disconnection
    findButtonsByText(app.container, 'Back to Exam Directory')[0].click();
    await flush(50);
    assert.equal(dom.win.location.pathname, '/teacher/results');
  } finally {
    await app.unmount();
  }
});

await test('BONUS: Legacy ?section=exam&examId=exam-alpha redirects cleanly to canonical route', async () => {
  const app = await mountAppAt('/teacher?section=exam&examId=exam-alpha');
  try {
    assert.equal(dom.win.location.pathname, '/teacher/results/exam-alpha');
    assert.ok(app.container.textContent.includes('Viewing Results: Alpha Term Exam 2026'));
  } finally {
    await app.unmount();
  }
});

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log(`\nAll ${passed} automated routing & Firebase sync test suites passed!`);
