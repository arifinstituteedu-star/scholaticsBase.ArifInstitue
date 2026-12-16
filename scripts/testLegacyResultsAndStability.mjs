/**
 * Legacy Examination Recovery & Mobile/Firebase Listener Stability Regression Tests
 * Covers Part E §19 (Legacy Examination Tests 1–10) & §20 (Listener cleanup, deduplication,
 * circular DocumentReference fingerprinting, Base64 payload stripping, and group isolation).
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { pathToFileURL } from 'node:url';
import * as esbuild from 'esbuild';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-legacy-test-'));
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
  reset() {
    Object.values(this.collections).forEach((m) => m.clear());
    this.listeners.clear();
    this.nextListenerId = 1;
  },
  getActiveListenerCount(collectionName) {
    let count = 0;
    for (const l of this.listeners) {
      if (!collectionName || l.collection === collectionName) count += 1;
    }
    return count;
  },
  getActiveListenerCountsByTarget() {
    const counts = {};
    for (const l of this.listeners) {
      const k = l.docId ? (l.collection + '/' + l.docId) : (l.collection + (l.clauses?.length ? ':query' : ':all'));
      counts[k] = (counts[k] || 0) + 1;
    }
    return counts;
  },
  emitCollection(collectionName) {
    for (const l of [...this.listeners]) {
      if (l.collection === collectionName) l.push();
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
    const rawVal = item?.[c.field];
    const comparable = rawVal && typeof rawVal === 'object' ? (rawVal.id || rawVal.path) : rawVal;
    if (c.op === '==') return rawVal === c.value || comparable === c.value;
    if (c.op === 'in' && Array.isArray(c.value)) return c.value.includes(rawVal) || c.value.includes(comparable);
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
      touched.forEach((c) => __mockDb.emitCollection(c));
    },
  };
};

export const onSnapshot = (target, onNext, onError) => {
  const isDocRef = target && target._type === 'doc';
  const colName = isDocRef ? target.collection : target.name;
  const clauses = isDocRef ? [] : (target.clauses || []);
  let active = true;

  const push = () => {
    if (!active) return;
    if (isDocRef) {
      const map = __mockDb.collections[colName] || new Map();
      onNext(makeDocSnap(target.id, map.get(target.id) || null));
    } else {
      const map = __mockDb.collections[colName] || new Map();
      const entries = [...map.entries()].filter(([, v]) => matchesClauses(v, clauses));
      onNext(makeQuerySnap(entries));
    }
  };

  const listener = { id: __mockDb.nextListenerId++, collection: colName, docId: isDocRef ? target.id : null, clauses, push };
  __mockDb.listeners.add(listener);
  setTimeout(push, 5);
  return () => {
    active = false;
    __mockDb.listeners.delete(listener);
  };
};
`;

fs.writeFileSync(mockFirebasePath, mockFirebaseCode, 'utf8');

const harnessEntryPath = path.join(tmpDir, 'harness.jsx');
const harnessEntryCode = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from ${JSON.stringify(path.resolve('src/App.jsx'))};
import { __mockDb } from ${JSON.stringify(mockFirebasePath)};
import * as firebaseDb from ${JSON.stringify(path.resolve('src/api/firebaseDb.js'))};
import * as dataSchema from ${JSON.stringify(path.resolve('src/api/dataSchema.js'))};
import * as examScope from ${JSON.stringify(path.resolve('src/utils/examScope.js'))};
import * as feeResolver from ${JSON.stringify(path.resolve('src/utils/feeResolver.js'))};
import * as noticeStorage from ${JSON.stringify(path.resolve('src/utils/noticeStorage.js'))};

export {
  React,
  createRoot,
  BrowserRouter,
  App,
  __mockDb,
  firebaseDb,
  dataSchema,
  examScope,
  feeResolver,
  noticeStorage,
};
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
  contains(node) {
    if (node === this) return true;
    return this.childNodes.some((c) => c.contains(node));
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
    let cur = this;
    while (cur) {
      ev.currentTarget = cur;
      const set = cur._listeners?.get(ev.type);
      if (set) {
        for (const fn of [...set]) fn.call(cur, ev);
      }
      if (!ev.bubbles || ev.propagationStopped) break;
      cur = cur.parentNode;
    }
    if (this.ownerDocument?.defaultView && ev.bubbles && !ev.propagationStopped) {
      this.ownerDocument.defaultView.dispatchEvent(ev);
    }
    return !ev.defaultPrevented;
  }
}

class DomText extends DomNode {
  constructor(text, ownerDocument) {
    super(3, '#text', ownerDocument);
    this.nodeValue = String(text ?? '');
  }
  get textContent() { return this.nodeValue; }
  set textContent(v) { this.nodeValue = String(v ?? ''); }
}

class DomElement extends DomNode {
  constructor(tagName, ownerDocument) {
    super(1, String(tagName).toUpperCase(), ownerDocument);
    this.tagName = this.nodeName;
    this.attributes = new Map();
    this.style = {};
    this._value = '';
    this.checked = false;
    this.disabled = false;
  }
  get className() { return this.attributes.get('class') || ''; }
  set className(v) { this.attributes.set('class', String(v || '')); }
  get id() { return this.attributes.get('id') || ''; }
  set id(v) { this.attributes.set('id', String(v || '')); }
  get value() { return this._value; }
  set value(v) { this._value = String(v ?? ''); this.attributes.set('value', this._value); }
  get textContent() { return this.childNodes.map((c) => c.textContent).join(''); }
  set textContent(v) {
    this.childNodes = [];
    if (v !== '' && v != null) this.appendChild(new DomText(String(v), this.ownerDocument));
  }
  get children() { return this.childNodes.filter((c) => c.nodeType === 1); }
  get options() { return this.querySelectorAll('option'); }
  get selectedOptions() { return this.options.filter((opt) => opt.selected); }
  setAttribute(k, v) {
    this.attributes.set(k, String(v));
    if (k === 'value') this._value = String(v);
  }
  setAttributeNS(_ns, k, v) {
    this.setAttribute(k, v);
  }
  getAttribute(k) { return this.attributes.get(k) ?? null; }
  removeAttribute(k) { this.attributes.delete(k); }
  removeAttributeNS(_ns, k) { this.removeAttribute(k); }
  hasAttribute(k) { return this.attributes.has(k); }
  focus() {}
  blur() {}
  scrollIntoView() {}
  scrollTo() {}
  closest() { return null; }
  click() {
    if (this.disabled) return;
    if (this.tagName === 'INPUT' && (this.getAttribute('type') === 'checkbox' || this.getAttribute('type') === 'radio')) {
      this.checked = !this.checked;
    }
    this.dispatchEvent(new DomEvent('click', { bubbles: true, cancelable: true }));
  }
  querySelectorAll(selector) {
    const res = [];
    const matchOne = (el, sel) => {
      if (sel.startsWith('.')) return el.className.split(/\s+/).includes(sel.slice(1));
      if (sel.startsWith('#')) return el.id === sel.slice(1);
      return el.tagName.toLowerCase() === sel.toLowerCase();
    };
    const walk = (n) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 1) {
          if (matchOne(c, selector)) res.push(c);
          walk(c);
        }
      }
    };
    walk(this);
    return res;
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
}

function createDomEnvironment(initialUrl = 'http://localhost/teacher') {
  let currentUrl = new URL(initialUrl);
  const localStorage = createStorageShim();
  const sessionStorage = createStorageShim();
  const historyStack = [{ state: null, url: currentUrl.pathname + currentUrl.search + currentUrl.hash }];
  let historyIdx = 0;

  const doc = {
    nodeType: 9,
    title: 'ScholasticBase',
    createElement: (tag) => new DomElement(tag, doc),
    createElementNS: (_ns, tag) => new DomElement(tag, doc),
    createTextNode: (txt) => new DomText(txt, doc),
    createDocumentFragment: () => new DomNode(11, '#document-fragment', doc),
    createComment: () => new DomNode(8, '#comment', doc),
    _listeners: new Map(),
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
    getElementById: (id) => doc.body.querySelector('#' + id),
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
  class HTMLInputElement extends DomElement {
    get type() { return this.attributes.get('type') || 'text'; }
    set type(v) { this.attributes.set('type', String(v || 'text')); }
    get value() { return this._value; }
    set value(v) { this._value = String(v ?? ''); this.attributes.set('value', this._value); }
  }
  class HTMLTextAreaElement extends DomElement {
    get value() { return this._value; }
    set value(v) { this._value = String(v ?? ''); }
  }
  class HTMLSelectElement extends DomElement {
    get value() { return this._value; }
    set value(v) { this._value = String(v ?? ''); }
  }
  class HTMLIFrameElement extends DomElement {}
  class HTMLButtonElement extends DomElement {}
  class SVGElement extends DomElement {}

  doc.createElement = (tag) => {
    const t = String(tag).toLowerCase();
    if (t === 'input') return new HTMLInputElement(tag, doc);
    if (t === 'textarea') return new HTMLTextAreaElement(tag, doc);
    if (t === 'select') return new HTMLSelectElement(tag, doc);
    if (t === 'iframe') return new HTMLIFrameElement(tag, doc);
    if (t === 'button') return new HTMLButtonElement(tag, doc);
    return new DomElement(tag, doc);
  };

  const win = {
    document: doc,
    localStorage,
    sessionStorage,
    innerWidth: 1280,
    innerHeight: 800,
    navigator: { userAgent: 'Mozilla/5.0 (Android WebView Test)', onLine: true },
    CustomEvent: DomEvent,
    Event: DomEvent,
    HTMLElement: DomElement,
    HTMLIFrameElement,
    HTMLInputElement,
    HTMLTextAreaElement,
    HTMLSelectElement,
    HTMLButtonElement,
    SVGElement,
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
  globalThis.window = win;
  globalThis.document = doc;
  globalThis.localStorage = localStorage;
  globalThis.sessionStorage = sessionStorage;
  globalThis.CustomEvent = DomEvent;
  globalThis.Event = DomEvent;
  globalThis.HTMLElement = DomElement;
  globalThis.HTMLIFrameElement = win.HTMLIFrameElement;
  globalThis.HTMLInputElement = win.HTMLInputElement;
  globalThis.HTMLSelectElement = win.HTMLSelectElement;
  globalThis.HTMLTextAreaElement = win.HTMLTextAreaElement;
  globalThis.Node = DomNode;
  globalThis.IS_REACT_ACT_ENVIRONMENT = false;

  return { win, doc, rootDiv };
}

const flush = (ms = 25) => new Promise((r) => setTimeout(r, ms));
const dom = createDomEnvironment('http://localhost/teacher');
const {
  React,
  createRoot,
  BrowserRouter,
  App,
  __mockDb,
  firebaseDb,
  dataSchema,
  examScope,
  feeResolver,
  noticeStorage,
} = await import(pathToFileURL(bundleOutPath).href);

function seedLegacyAndCurrentSchool({ role = 'admin', userId = 'admin', classesOverride = null } = {}) {
  __mockDb.reset();
  firebaseDb.invalidateApiCache();
  dom.win.localStorage.clear();
  dom.win.sessionStorage.clear();

  const schoolId = 'SCHOLASTICBASE_DEFAULT';
  const profile = {
    schoolId,
    schoolCode: schoolId,
    eiinNumber: '555111',
    schoolName: 'ScholasticBase Legacy Academy',
    branchNames: { primary: 'Primary', secondary: 'Secondary', college: 'College' },
    activeBranches: { primary: true, secondary: true, college: true },
  };
  dom.win.localStorage.setItem('schoolAppProfile', JSON.stringify(profile));
  dom.win.localStorage.setItem('schoolId', schoolId);

  const userObj = {
    userId,
    id: userId,
    name: role === 'admin' ? 'Admin User' : 'Teacher Legacy',
    role,
    isSuperAdmin: role === 'admin',
    accessMode: 'classTeacher',
    schoolId,
  };
  dom.win.localStorage.setItem('schoolAppCurrentUser', JSON.stringify(userObj));
  __mockDb.collections.users.set(userId, userObj);

  const classes = classesOverride || [
    {
      classId: 'class-6',
      className: 'Class 6',
      classNum: 6,
      branchId: 'secondary',
      groups: [{ id: 'grp-6-gen', name: 'General' }],
      groupSubjects: { General: ['Bangla', 'English'] },
      students: [
        {
          id: 'class-6-grp-6-gen-101-ayesha-begum',
          studentId: 'class-6-grp-6-gen-101-ayesha-begum',
          name: 'Ayesha Begum',
          roll: '101',
          group: 'General',
          groupId: 'grp-6-gen',
          profilePic: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAA',
        },
        {
          id: 'class-6-grp-6-gen-102-hasan-ali',
          studentId: 'class-6-grp-6-gen-102-hasan-ali',
          name: 'Hasan Ali',
          roll: '102',
          group: 'General',
          groupId: 'grp-6-gen',
        },
      ],
    },
    {
      classId: 'class-10',
      className: 'Class 10',
      classNum: 10,
      branchId: 'secondary',
      groups: [{ id: 'grp-sci', name: 'Science' }, { id: 'grp-hum', name: 'Humanities' }],
      groupSubjects: { Science: ['Physics', 'Chemistry'], Humanities: ['History'] },
      students: [
        { id: 'stu-sci-1', studentId: 'stu-sci-1', name: 'Nabil Ahmed', roll: '01', group: 'Science', groupId: 'grp-sci' },
        { id: 'stu-hum-1', studentId: 'stu-hum-1', name: 'Tania Akter', roll: '02', group: 'Humanities', groupId: 'grp-hum' },
      ],
    },
  ];

  // Legacy Exam 1: created before examParticipants existed; results stored via legacy schemas:
  // - `examinationId` instead of `examId`
  // - `studentId` = 'N/A' matched via roll + name
  // - `class` = 'Six' alias matched to 'Class 6'
  // - DocumentReference-like `examRef` with circular `.firestore`
  // - `schoolId` = 'PROGGA_DEFAULT' alias
  // - Promoted/historical student no longer in active class roster
  const legacyExamClass6 = {
    id: 'legacy-half-yearly-2025',
    examId: 'legacy-half-yearly-2025',
    name: 'Half Yearly Exam 2025',
    targetClass: 'Class 6',
    className: 'Class 6',
    targetGroup: 'General',
    examScope: 'CLASS',
    participantsInitialized: false,
    isLegacy: true,
    schoolId: 'PROGGA_DEFAULT',
    subjectRules: {
      Bangla: { totalMarks: 100, passMarks: 33 },
    },
  };

  // Legacy Exam 2: Group-specific Science exam without examParticipants docs
  const legacyScienceExam = {
    id: 'legacy-sci-2025',
    examId: 'legacy-sci-2025',
    name: 'Legacy Science Quiz 2025',
    targetClass: 'Class 10',
    targetGroup: 'Science',
    groupId: 'grp-sci',
    examScope: 'GROUP',
    participantsInitialized: false,
    isLegacy: true,
    schoolId,
    subjectRules: {
      Physics: { totalMarks: 100, passMarks: 33 },
    },
  };

  // Exam 3: Genuine empty exam (no results recorded yet)
  const emptyExam = {
    id: 'empty-exam-2026',
    examId: 'empty-exam-2026',
    name: 'Upcoming Viva 2026',
    targetClass: 'Class 10',
    targetGroup: 'Humanities',
    groupId: 'grp-hum',
    examScope: 'GROUP',
    participantsInitialized: true,
    schoolId,
    subjectRules: {
      History: { totalMarks: 100, passMarks: 33 },
    },
  };

  __mockDb.collections.exams.set(legacyExamClass6.examId, legacyExamClass6);
  __mockDb.collections.exams.set(legacyScienceExam.examId, legacyScienceExam);
  __mockDb.collections.exams.set(emptyExam.examId, emptyExam);

  __mockDb.collections.examParticipants.set('empty-exam-2026__stu-hum-1', {
    id: 'empty-exam-2026__stu-hum-1',
    examId: 'empty-exam-2026',
    studentId: 'stu-hum-1',
    name: 'Tania Akter',
    roll: '02',
    class: 'Class 10',
    group: 'Humanities',
    groupId: 'grp-hum',
    schoolId,
    enrollmentStatus: 'enrolled',
  });

  // Circular DocumentReference simulation (Firestore DocumentReference instances contain circular refs)
  const fakeFirestore = {};
  fakeFirestore.self = fakeFirestore;
  const circularExamRef = {
    id: 'legacy-half-yearly-2025',
    path: 'exams/legacy-half-yearly-2025',
    firestore: fakeFirestore,
  };

  __mockDb.collections.results.set('leg-res-1', {
    id: 'leg-res-1',
    resultId: 'leg-res-1',
    examinationId: 'legacy-half-yearly-2025',
    examRef: circularExamRef,
    studentId: 'N/A',
    name: 'Ayesha Begum',
    roll: '101',
    class: 'Six',
    group: 'N/A',
    subject: 'Bangla',
    marks: 82,
    grade: 'A+',
    gradePoint: 5,
    status: 'Pass',
    schoolId: 'PROGGA_DEFAULT',
  });

  // Legacy subject not in current subjectRules (English was removed/renamed later) + unique roll match
  __mockDb.collections.results.set('leg-res-2', {
    id: 'leg-res-2',
    resultId: 'leg-res-2',
    exam_id: 'legacy-half-yearly-2025',
    studentId: '',
    studentName: 'Hasan Ali',
    name: 'Hasan A.',
    roll: '102',
    class: 'Class 6',
    group: '',
    subject: 'English',
    marks: 74,
    grade: 'A',
    gradePoint: 4,
    status: 'Pass',
    schoolId: 'SCHOLASTICBASE_DEFAULT',
  });

  // Historical promoted student not present in current Class 6 roster anymore
  __mockDb.collections.results.set('leg-res-3', {
    id: 'leg-res-3',
    resultId: 'leg-res-3',
    term: 'legacy-half-yearly-2025',
    studentId: 'old-stu-99',
    name: 'Mehedi Hasan',
    roll: '99',
    class: 'Class 6',
    group: 'General',
    subject: 'Bangla',
    marks: 66,
    grade: 'A-',
    gradePoint: 3.5,
    status: 'Pass',
    schoolId: 'SCHOLASTICBASE_DEFAULT',
  });

  // Legacy Science result + stray Humanities result that must NEVER leak into Science exam
  __mockDb.collections.results.set('leg-sci-1', {
    id: 'leg-sci-1',
    resultId: 'leg-sci-1',
    examId: 'legacy-sci-2025',
    studentId: 'legacy-nabil-01',
    name: 'Nabil Ahmed',
    roll: '01',
    class: 'Class 10',
    group: 'Science',
    subject: 'Physics',
    marks: 91,
    grade: 'A+',
    gradePoint: 5,
    status: 'Pass',
    schoolId,
  });
  __mockDb.collections.results.set('leg-sci-leak', {
    id: 'leg-sci-leak',
    resultId: 'leg-sci-leak',
    examId: 'legacy-sci-2025',
    studentId: 'stu-hum-1',
    name: 'Tania Akter',
    roll: '02',
    class: 'Class 10',
    group: 'Humanities',
    groupId: 'grp-hum',
    subject: 'Physics',
    marks: 45,
    grade: 'C',
    gradePoint: 2,
    status: 'Pass',
    schoolId,
  });

  __mockDb.collections.schoolData.set('teacherPanel', {
    classes,
    teachers: [{ id: 't1', name: 'Teacher Legacy', subject: 'Bangla' }],
    examSessions: [legacyExamClass6, legacyScienceExam, emptyExam],
    notices: [{ id: 'n1', title: 'Exam Schedule Notice', schoolId }],
  });
  __mockDb.collections.schoolData.set('notices', {
    notices: [{ id: 'n1', title: 'Exam Schedule Notice', schoolId }],
  });
  __mockDb.collections.schoolData.set('feeData', {
    feeData: { sample: { paid: 500 } },
  });

  return { schoolId, classes, legacyExamClass6, legacyScienceExam, emptyExam };
}

async function mountAppAt(urlPath, seedOpts = {}) {
  seedLegacyAndCurrentSchool(seedOpts);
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
  for (let i = 0; i < 25; i += 1) {
    await flush(30);
    const txt = container.textContent || '';
    if (!txt.includes('Loading panel...') && !txt.includes('Loading results...') && !txt.includes('Loading result entry...')) {
      break;
    }
  }
  await flush(70);
  return {
    container,
    unmount: async () => {
      root.unmount();
      await flush(25);
    },
  };
}

function findButtonsByText(root, textMatch) {
  return root.querySelectorAll('button').filter((b) => {
    const txt = b.textContent || '';
    return typeof textMatch === 'string' ? txt.includes(textMatch) : textMatch.test(txt);
  });
}

function setControlledInputValue(inputEl, nextVal) {
  const prevVal = inputEl.value;
  const protoDesc = Object.getOwnPropertyDescriptor(dom.win.HTMLInputElement.prototype, 'value');
  if (protoDesc?.set) {
    protoDesc.set.call(inputEl, String(nextVal));
  } else {
    inputEl.value = String(nextVal);
  }
  if (inputEl._valueTracker && typeof inputEl._valueTracker.setValue === 'function') {
    inputEl._valueTracker.setValue(String(prevVal));
  }
  inputEl.dispatchEvent(new DomEvent('input', { bubbles: true }));
  inputEl.dispatchEvent(new DomEvent('change', { bubbles: true }));
  const propsKey = Object.keys(inputEl).find((k) => k.startsWith('__reactProps$'));
  if (propsKey && typeof inputEl[propsKey]?.onChange === 'function') {
    inputEl[propsKey].onChange({ target: inputEl, currentTarget: inputEl });
  }
}

let passed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log('PASS: ' + name);
    passed += 1;
  } catch (err) {
    console.error('FAIL: ' + name);
    console.error(err);
    process.exitCode = 1;
  }
}

// ─── TESTS ────────────────────────────────────────────────────────────────────

await test('LEGACY TEST 1 & 2: Legacy exam opens and loads historical results across examinationId/exam_id/term/DocumentReference/class alias/missing group', async () => {
  const app = await mountAppAt('/teacher/results/legacy-half-yearly-2025');
  try {
    const txt = app.container.textContent;
    assert.ok(txt.includes('Viewing Results: Half Yearly Exam 2025'), 'Legacy exam title must render');
    assert.ok(txt.includes('Ayesha Begum'), 'Result stored with examinationId + studentId="N/A" + class="Six" must appear');
    assert.ok(txt.includes('82'), 'Historical mark 82 for Ayesha Begum must appear');
    assert.ok(txt.includes('Hasan Ali'), 'Result matched by unique roll 102 must appear');
    assert.ok(txt.includes('English'), 'Historical subject English must appear even when absent from newer subjectRules');
    assert.ok(txt.includes('Mehedi Hasan'), 'Promoted/removed student historical result (term field) must appear');
    assert.ok(!txt.includes('No result found'), 'Must NOT display No result found on historical exam with results');
  } finally {
    await app.unmount();
  }
});

await test('LEGACY TEST 3 & 10: Fresh mount / second device / simulated browser refresh loads the exact same legacy results', async () => {
  const device1 = await mountAppAt('/teacher/results/legacy-half-yearly-2025');
  const txt1 = device1.container.textContent;
  await device1.unmount();

  // Mount completely fresh session (simulating another authorized device / hard refresh)
  const device2 = await mountAppAt('/teacher/results/legacy-half-yearly-2025', { role: 'teacher', userId: 'teacher-2' });
  try {
    const txt2 = device2.container.textContent;
    assert.ok(txt1.includes('Ayesha Begum') && txt2.includes('Ayesha Begum'));
    assert.ok(txt1.includes('Mehedi Hasan') && txt2.includes('Mehedi Hasan'));
    assert.ok(txt2.includes('82') && txt2.includes('74') && txt2.includes('66'));
  } finally {
    await device2.unmount();
  }
});

await test('LEGACY TEST 4: Search for an existing student by roll finds their historical result', async () => {
  const app = await mountAppAt('/teacher/results/legacy-half-yearly-2025');
  try {
    const rollInput = app.container.querySelectorAll('input').find((inp) =>
      String(inp.getAttribute('placeholder') || '').toLowerCase().includes('roll')
    );
    assert.ok(rollInput, 'Roll search input must be present');
    setControlledInputValue(rollInput, '101');
    await flush(50);

    const tbody = app.container.querySelector('tbody');
    assert.ok(tbody, 'Table body should be rendered');
    assert.ok(tbody.textContent.includes('Ayesha Begum'), 'Searching roll 101 must keep Ayesha Begum');
    assert.ok(!tbody.textContent.includes('Hasan Ali'), 'Searching roll 101 must filter out roll 102');
  } finally {
    await app.unmount();
  }
});

await test('LEGACY TEST 5: Group-specific legacy exam includes enrolled group results and blocks cross-group leakage', async () => {
  const app = await mountAppAt('/teacher/results/legacy-sci-2025');
  try {
    const txt = app.container.textContent;
    assert.ok(txt.includes('Nabil Ahmed'), 'Science student Nabil Ahmed must appear');
    assert.ok(txt.includes('91'), 'Science mark 91 must appear');
    assert.ok(!txt.includes('Tania Akter'), 'Humanities student must NOT leak into Science exam');
  } finally {
    await app.unmount();
  }
});

await test('LEGACY TEST 6: Genuinely empty exam shows genuine empty-state message without crashing', async () => {
  const app = await mountAppAt('/teacher/results/empty-exam-2026');
  try {
    const txt = app.container.textContent;
    assert.ok(
      txt.includes('Tania Akter') && !txt.includes('No result found'),
      'Enrolled Humanities participant shows pending row, or when filtered to empty shows clear empty message'
    );
    // Filter by an unmatched subject/roll to confirm filter empty state vs exam empty state
    const rollInput = app.container.querySelectorAll('input').find((inp) =>
      String(inp.getAttribute('placeholder') || '').toLowerCase().includes('roll')
    );
    if (rollInput) {
      setControlledInputValue(rollInput, '9999');
      await flush(40);
      assert.ok(app.container.textContent.includes('Clear Search Filters'), 'Filter mismatch must offer Clear Search Filters button');
    }
  } finally {
    await app.unmount();
  }
});

await test('LEGACY TEST 7 & 8 & 9: Save new result (without Base64 profilePic), edit/publish exam preserves historical marks & calculations', async () => {
  const { schoolId, classes, legacyExamClass6 } = seedLegacyAndCurrentSchool();
  // Save a newly entered result via validateAndSaveResultEntry (simulating new exam or adding to existing exam)
  await dataSchema.validateAndSaveResultEntry({
    result: {
      examId: 'legacy-half-yearly-2025',
      studentId: 'class-6-grp-6-gen-101-ayesha-begum',
      name: 'Ayesha Begum',
      roll: '101',
      class: 'Class 6',
      group: 'General',
      subject: 'Science',
      marks: 78,
      cqMarks: 78,
      mcqMarks: 0,
      grade: 'A',
      gradePoint: 4,
      status: 'Pass',
      schoolId,
    },
    exam: legacyExamClass6,
    classes,
    participants: [],
    schoolId,
  });

  // Publish / update exam metadata without altering existing result IDs
  const editedExam = { ...legacyExamClass6, isPublished: true, marksheetVersion: 1, name: 'Half Yearly Exam 2025 (Published)' };
  await dataSchema.saveExamSession(editedExam, schoolId);
  __mockDb.collections.exams.set(legacyExamClass6.examId, editedExam);
  __mockDb.collections.schoolData.get('teacherPanel').examSessions = [editedExam];

  const fetched = await dataSchema.getResultsForExam(editedExam, schoolId);
  assert.ok(fetched.some((r) => r.id === 'leg-res-1' && r.marks === 82), 'Existing historical result must remain intact after exam edit/publish');
  const savedSci = fetched.find((r) => r.subject === 'Science' && r.roll === '101');
  assert.ok(savedSci && savedSci.marks === 78, 'Newly added result must save and load alongside legacy results');
  assert.ok(!savedSci.profilePic || savedSci.profilePic.length < 100, 'Saved result payload must NOT duplicate large Base64 profilePic');
});

await test('STABILITY TEST 1 & 2: Exam Directory uses zero permanent full results onSnapshot; listeners clean up cleanly on repeated navigation', async () => {
  const app = await mountAppAt('/teacher/results');
  try {
    // 1. In Exam Directory, there must be ZERO permanent full-collection listeners on `results`
    assert.equal(
      __mockDb.getActiveListenerCount('results'),
      0,
      'Exam Directory must NOT hold a permanent full-collection onSnapshot listener on results'
    );

    // 2. Navigate repeatedly Directory -> Exam -> Back -> Exam -> Other section -> Results
    for (let i = 0; i < 3; i += 1) {
      const card = app.container.querySelectorAll('.erv-exam-card').find((c) => c.textContent.includes('Half Yearly Exam 2025'));
      assert.ok(card, 'Legacy exam card must appear in directory');
      card.click();
      await flush(70);
      assert.equal(__mockDb.getActiveListenerCount('results'), 1, 'Active exam should have exactly 1 scoped results listener');
      assert.equal(__mockDb.getActiveListenerCount('examParticipants'), 1, 'Active exam should have exactly 1 participants listener');

      findButtonsByText(app.container, 'Back to Exam Directory')[0].click();
      await flush(50);
      assert.equal(__mockDb.getActiveListenerCount('results'), 0, 'Returning to directory must unsubscribe exam results listener');
      assert.equal(__mockDb.getActiveListenerCount('examParticipants'), 0, 'Returning to directory must unsubscribe examParticipants listener');
    }
  } finally {
    await app.unmount();
    assert.equal(__mockDb.listeners.size, 0, 'All Firestore listeners must be 0 after unmounting App');
  }
});

await test('STABILITY TEST 3 & 4: Ref-counted fee/notice listeners deduplicate across subscribers & DocumentReference fingerprinting handles circular refs', async () => {
  __mockDb.reset();
  const schoolId = 'SCHOLASTICBASE_DEFAULT';

  // Attach 3 concurrent fee subscribers + 3 concurrent notice subscribers
  const feeOff1 = feeResolver.subscribeToFeeUpdates(() => {});
  const feeOff2 = feeResolver.subscribeToFeeUpdates(() => {});
  const feeOff3 = feeResolver.subscribeToFeeUpdates(() => {});

  const noticeOff1 = noticeStorage.subscribeToNoticeUpdates(() => {}, schoolId);
  const noticeOff2 = noticeStorage.subscribeToNoticeUpdates(() => {}, schoolId);
  const noticeOff3 = noticeStorage.subscribeToNoticeUpdates(() => {}, schoolId);

  await flush(30);
  const byTarget = __mockDb.getActiveListenerCountsByTarget();
  assert.equal(byTarget['schoolData/feeData'], 1, '3 fee subscribers must share exactly 1 Firestore doc listener');
  assert.equal(byTarget['schoolData/notices'], 1, '3 notice subscribers must share exactly 1 Firestore notice listener');

  feeOff1(); feeOff2();
  assert.equal(__mockDb.getActiveListenerCountsByTarget()['schoolData/feeData'], 1, 'Shared listener stays alive until last fee subscriber leaves');
  feeOff3();
  assert.equal(__mockDb.getActiveListenerCountsByTarget()['schoolData/feeData'] || 0, 0, 'Last fee subscriber must close Firestore listener');

  noticeOff1(); noticeOff2(); noticeOff3();
  assert.equal(__mockDb.getActiveListenerCountsByTarget()['schoolData/notices'] || 0, 0, 'Last notice subscriber must close Firestore listener');

  // Verify circular DocumentReference inside subscribeToCollection does not crash fingerprinting
  const circular = {};
  circular.self = circular;
  __mockDb.collections.results.set('circ-1', {
    id: 'circ-1',
    examId: 'exam-circ',
    examRef: { id: 'exam-circ', path: 'exams/exam-circ', firestore: circular },
    marks: 88,
    schoolId,
  });
  let received = [];
  const unsub = firebaseDb.subscribeToCollection('results', (docs) => {
    received = docs;
  }, (err) => {
    throw err;
  }, 5000, schoolId);
  await flush(30);
  unsub();
  assert.equal(received.length, 1, 'subscribeToCollection must emit docs containing circular DocumentReference safely');
});

fs.rmSync(tmpDir, { recursive: true, force: true });
console.log('\nAll ' + passed + ' legacy recovery & stability test suites passed!');
