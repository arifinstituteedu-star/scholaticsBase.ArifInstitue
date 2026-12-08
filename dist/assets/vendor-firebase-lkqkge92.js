import{o as Gp,_ as De,R as il}from"./vendor-misc-DcBKyCV7.js";const kI=()=>{};var Md={};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Kp=function(r){const e=[];let t=0;for(let n=0;n<r.length;n++){let s=r.charCodeAt(n);s<128?e[t++]=s:s<2048?(e[t++]=s>>6|192,e[t++]=s&63|128):(s&64512)===55296&&n+1<r.length&&(r.charCodeAt(n+1)&64512)===56320?(s=65536+((s&1023)<<10)+(r.charCodeAt(++n)&1023),e[t++]=s>>18|240,e[t++]=s>>12&63|128,e[t++]=s>>6&63|128,e[t++]=s&63|128):(e[t++]=s>>12|224,e[t++]=s>>6&63|128,e[t++]=s&63|128)}return e},DI=function(r){const e=[];let t=0,n=0;for(;t<r.length;){const s=r[t++];if(s<128)e[n++]=String.fromCharCode(s);else if(s>191&&s<224){const i=r[t++];e[n++]=String.fromCharCode((s&31)<<6|i&63)}else if(s>239&&s<365){const i=r[t++],o=r[t++],c=r[t++],u=((s&7)<<18|(i&63)<<12|(o&63)<<6|c&63)-65536;e[n++]=String.fromCharCode(55296+(u>>10)),e[n++]=String.fromCharCode(56320+(u&1023))}else{const i=r[t++],o=r[t++];e[n++]=String.fromCharCode((s&15)<<12|(i&63)<<6|o&63)}}return e.join("")},Hp={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(r,e){if(!Array.isArray(r))throw Error("encodeByteArray takes an array as a parameter");this.init_();const t=e?this.byteToCharMapWebSafe_:this.byteToCharMap_,n=[];for(let s=0;s<r.length;s+=3){const i=r[s],o=s+1<r.length,c=o?r[s+1]:0,u=s+2<r.length,l=u?r[s+2]:0,f=i>>2,p=(i&3)<<4|c>>4;let _=(c&15)<<2|l>>6,P=l&63;u||(P=64,o||(_=64)),n.push(t[f],t[p],t[_],t[P])}return n.join("")},encodeString(r,e){return this.HAS_NATIVE_SUPPORT&&!e?btoa(r):this.encodeByteArray(Kp(r),e)},decodeString(r,e){return this.HAS_NATIVE_SUPPORT&&!e?atob(r):DI(this.decodeStringToByteArray(r,e))},decodeStringToByteArray(r,e){this.init_();const t=e?this.charToByteMapWebSafe_:this.charToByteMap_,n=[];for(let s=0;s<r.length;){const i=t[r.charAt(s++)],c=s<r.length?t[r.charAt(s)]:0;++s;const l=s<r.length?t[r.charAt(s)]:64;++s;const p=s<r.length?t[r.charAt(s)]:64;if(++s,i==null||c==null||l==null||p==null)throw new OI;const _=i<<2|c>>4;if(n.push(_),l!==64){const P=c<<4&240|l>>2;if(n.push(P),p!==64){const x=l<<6&192|p;n.push(x)}}}return n},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let r=0;r<this.ENCODED_VALS.length;r++)this.byteToCharMap_[r]=this.ENCODED_VALS.charAt(r),this.charToByteMap_[this.byteToCharMap_[r]]=r,this.byteToCharMapWebSafe_[r]=this.ENCODED_VALS_WEBSAFE.charAt(r),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[r]]=r,r>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(r)]=r,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(r)]=r)}}};class OI extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}}const LI=function(r){const e=Kp(r);return Hp.encodeByteArray(e,!0)},ha=function(r){return LI(r).replace(/\./g,"")},Wp=function(r){try{return Hp.decodeString(r,!0)}catch(e){console.error("base64Decode failed: ",e)}return null};/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Qp(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const MI=()=>Qp().__FIREBASE_DEFAULTS__,UI=()=>{if(typeof process>"u"||typeof Md>"u")return;const r=Md.__FIREBASE_DEFAULTS__;if(r)return JSON.parse(r)},FI=()=>{if(typeof document>"u")return;let r;try{r=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}const e=r&&Wp(r[1]);return e&&JSON.parse(e)},Ga=()=>{try{return kI()||MI()||UI()||FI()}catch(r){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${r}`);return}},Yp=r=>Ga()?.emulatorHosts?.[r],Jp=r=>{const e=Yp(r);if(!e)return;const t=e.lastIndexOf(":");if(t<=0||t+1===e.length)throw new Error(`Invalid host ${e} with no separate hostname and port!`);const n=parseInt(e.substring(t+1),10);return e[0]==="["?[e.substring(1,t-1),n]:[e.substring(0,t),n]},Xp=()=>Ga()?.config,Zp=r=>Ga()?.[`_${r}`];/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class BI{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}wrapCallback(e){return(t,n)=>{t?this.reject(t):this.resolve(n),typeof e=="function"&&(this.promise.catch(()=>{}),e.length===1?e(t):e(t,n))}}}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function em(r,e){if(r.uid)throw new Error('The "uid" field is no longer supported by mockUserToken. Please use "sub" instead for Firebase Auth User ID.');const t={alg:"none",type:"JWT"},n=e||"demo-project",s=r.iat||0,i=r.sub||r.user_id;if(!i)throw new Error("mockUserToken must contain 'sub' or 'user_id' field!");const o={iss:`https://securetoken.google.com/${n}`,aud:n,iat:s,exp:s+3600,auth_time:s,sub:i,user_id:i,firebase:{sign_in_provider:"custom",identities:{}},...r};return[ha(JSON.stringify(t)),ha(JSON.stringify(o)),""].join(".")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Re(){return typeof navigator<"u"&&typeof navigator.userAgent=="string"?navigator.userAgent:""}function qI(){return typeof window<"u"&&!!(window.cordova||window.phonegap||window.PhoneGap)&&/ios|iphone|ipod|ipad|android|blackberry|iemobile/i.test(Re())}function tm(){const r=Ga()?.forceEnvironment;if(r==="node")return!0;if(r==="browser")return!1;try{return Object.prototype.toString.call(global.process)==="[object process]"}catch{return!1}}function $I(){return typeof navigator<"u"&&navigator.userAgent==="Cloudflare-Workers"}function ol(){const r=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof r=="object"&&r.id!==void 0}function jI(){return typeof navigator=="object"&&navigator.product==="ReactNative"}function zI(){const r=Re();return r.indexOf("MSIE ")>=0||r.indexOf("Trident/")>=0}function nm(){return!tm()&&!!navigator.userAgent&&navigator.userAgent.includes("Safari")&&!navigator.userAgent.includes("Chrome")}function rm(){return!tm()&&!!navigator.userAgent&&(navigator.userAgent.includes("Safari")||navigator.userAgent.includes("WebKit"))&&!navigator.userAgent.includes("Chrome")}function Ka(){try{return typeof indexedDB=="object"}catch{return!1}}function al(){return new Promise((r,e)=>{try{let t=!0;const n="validate-browser-context-for-indexeddb-analytics-module",s=self.indexedDB.open(n);s.onsuccess=()=>{s.result.close(),t||self.indexedDB.deleteDatabase(n),r(!0)},s.onupgradeneeded=()=>{t=!1},s.onerror=()=>{e(s.error?.message||"")}}catch(t){e(t)}})}function sm(){return!(typeof navigator>"u"||!navigator.cookieEnabled)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const GI="FirebaseError";class wt extends Error{constructor(e,t,n){super(t),this.code=e,this.customData=n,this.name=GI,Object.setPrototypeOf(this,wt.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,Cr.prototype.create)}}class Cr{constructor(e,t,n){this.service=e,this.serviceName=t,this.errors=n}create(e,...t){const n=t[0]||{},s=`${this.service}/${e}`,i=this.errors[e],o=i?KI(i,n):"Error",c=`${this.serviceName}: ${o} (${s}).`;return new wt(s,c,n)}}function KI(r,e){try{let t=0,n="";for(;t<r.length;){const s=r.indexOf("{$",t);if(s===-1){n+=r.substring(t);break}const i=r.indexOf("}",s+2);if(i===-1){n+=r.substring(t);break}const o=r.substring(s+2,i),c=e[o];n+=r.substring(t,s)+(c!=null?String(c):`<${o}?>`),t=i+1}return n}catch{return r}}function HI(r){for(const e in r)if(Object.prototype.hasOwnProperty.call(r,e))return!1;return!0}function tn(r,e){if(r===e)return!0;const t=Object.keys(r),n=Object.keys(e);for(const s of t){if(!n.includes(s))return!1;const i=r[s],o=e[s];if(Ud(i)&&Ud(o)){if(!tn(i,o))return!1}else if(i!==o)return!1}for(const s of n)if(!t.includes(s))return!1;return!0}function Ud(r){return r!==null&&typeof r=="object"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ji(r){const e=[];for(const[t,n]of Object.entries(r))Array.isArray(n)?n.forEach(s=>{e.push(encodeURIComponent(t)+"="+encodeURIComponent(s))}):e.push(encodeURIComponent(t)+"="+encodeURIComponent(n));return e.length?"&"+e.join("&"):""}function WI(r,e){const t=new QI(r,e);return t.subscribe.bind(t)}class QI{constructor(e,t){this.observers=[],this.unsubscribes=[],this.observerCount=0,this.task=Promise.resolve(),this.finalized=!1,this.onNoObservers=t,this.task.then(()=>{e(this)}).catch(n=>{this.error(n)})}next(e){this.forEachObserver(t=>{t.next(e)})}error(e){this.forEachObserver(t=>{t.error(e)}),this.close(e)}complete(){this.forEachObserver(e=>{e.complete()}),this.close()}subscribe(e,t,n){let s;if(e===void 0&&t===void 0&&n===void 0)throw new Error("Missing Observer.");YI(e,["next","error","complete"])?s=e:s={next:e,error:t,complete:n},s.next===void 0&&(s.next=tu),s.error===void 0&&(s.error=tu),s.complete===void 0&&(s.complete=tu);const i=this.unsubscribeOne.bind(this,this.observers.length);return this.finalized&&this.task.then(()=>{try{this.finalError?s.error(this.finalError):s.complete()}catch{}}),this.observers.push(s),i}unsubscribeOne(e){this.observers===void 0||this.observers[e]===void 0||(delete this.observers[e],this.observerCount-=1,this.observerCount===0&&this.onNoObservers!==void 0&&this.onNoObservers(this))}forEachObserver(e){if(!this.finalized)for(let t=0;t<this.observers.length;t++)this.sendOne(t,e)}sendOne(e,t){this.task.then(()=>{if(this.observers!==void 0&&this.observers[e]!==void 0)try{t(this.observers[e])}catch(n){typeof console<"u"&&console.error&&console.error(n)}})}close(e){this.finalized||(this.finalized=!0,e!==void 0&&(this.finalError=e),this.task.then(()=>{this.observers=void 0,this.onNoObservers=void 0}))}}function YI(r,e){if(typeof r!="object"||r===null)return!1;for(const t of e)if(t in r&&typeof r[t]=="function")return!0;return!1}function tu(){}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const JI=1e3,XI=2,ZI=4*60*60*1e3,ew=.5;function Fd(r,e=JI,t=XI){const n=e*Math.pow(t,r),s=Math.round(ew*n*(Math.random()-.5)*2);return Math.min(ZI,n+s)}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function $e(r){return r&&r._delegate?r._delegate:r}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Nr(r){try{return(r.startsWith("http://")||r.startsWith("https://")?new URL(r).hostname:r).endsWith(".cloudworkstations.dev")}catch{return!1}}async function Ha(r){return(await fetch(r,{credentials:"include"})).ok}class gt{constructor(e,t,n){this.name=e,this.instanceFactory=t,this.type=n,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(e){return this.instantiationMode=e,this}setMultipleInstances(e){return this.multipleInstances=e,this}setServiceProps(e){return this.serviceProps=e,this}setInstanceCreatedCallback(e){return this.onInstanceCreated=e,this}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const nr="[DEFAULT]";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class tw{constructor(e,t){this.name=e,this.container=t,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(e){const t=this.normalizeInstanceIdentifier(e);if(!this.instancesDeferred.has(t)){const n=new BI;if(this.instancesDeferred.set(t,n),this.isInitialized(t)||this.shouldAutoInitialize())try{const s=this.getOrInitializeService({instanceIdentifier:t});s&&n.resolve(s)}catch{}}return this.instancesDeferred.get(t).promise}getImmediate(e){const t=this.normalizeInstanceIdentifier(e?.identifier),n=e?.optional??!1;if(this.isInitialized(t)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:t})}catch(s){if(n)return null;throw s}else{if(n)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(e){if(e.name!==this.name)throw Error(`Mismatching Component ${e.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=e,!!this.shouldAutoInitialize()){if(rw(e))try{this.getOrInitializeService({instanceIdentifier:nr})}catch{}for(const[t,n]of this.instancesDeferred.entries()){const s=this.normalizeInstanceIdentifier(t);try{const i=this.getOrInitializeService({instanceIdentifier:s});n.resolve(i)}catch{}}}}clearInstance(e=nr){this.instancesDeferred.delete(e),this.instancesOptions.delete(e),this.instances.delete(e)}async delete(){const e=Array.from(this.instances.values());await Promise.all([...e.filter(t=>"INTERNAL"in t).map(t=>t.INTERNAL.delete()),...e.filter(t=>"_delete"in t).map(t=>t._delete())])}isComponentSet(){return this.component!=null}isInitialized(e=nr){return this.instances.has(e)}getOptions(e=nr){return this.instancesOptions.get(e)||{}}initialize(e={}){const{options:t={}}=e,n=this.normalizeInstanceIdentifier(e.instanceIdentifier);if(this.isInitialized(n))throw Error(`${this.name}(${n}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);const s=this.getOrInitializeService({instanceIdentifier:n,options:t});for(const[i,o]of this.instancesDeferred.entries()){const c=this.normalizeInstanceIdentifier(i);n===c&&o.resolve(s)}return s}onInit(e,t){const n=this.normalizeInstanceIdentifier(t),s=this.onInitCallbacks.get(n)??new Set;s.add(e),this.onInitCallbacks.set(n,s);const i=this.instances.get(n);return i&&e(i,n),()=>{s.delete(e)}}invokeOnInitCallbacks(e,t){const n=this.onInitCallbacks.get(t);if(n)for(const s of n)try{s(e,t)}catch{}}getOrInitializeService({instanceIdentifier:e,options:t={}}){let n=this.instances.get(e);if(!n&&this.component&&(n=this.component.instanceFactory(this.container,{instanceIdentifier:nw(e),options:t}),this.instances.set(e,n),this.instancesOptions.set(e,t),this.invokeOnInitCallbacks(n,e),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,e,n)}catch{}return n||null}normalizeInstanceIdentifier(e=nr){return this.component?this.component.multipleInstances?e:nr:e}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}}function nw(r){return r===nr?void 0:r}function rw(r){return r.instantiationMode==="EAGER"}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class sw{constructor(e){this.name=e,this.providers=new Map}addComponent(e){const t=this.getProvider(e.name);if(t.isComponentSet())throw new Error(`Component ${e.name} has already been registered with ${this.name}`);t.setComponent(e)}addOrOverwriteComponent(e){this.getProvider(e.name).isComponentSet()&&this.providers.delete(e.name),this.addComponent(e)}getProvider(e){if(this.providers.has(e))return this.providers.get(e);const t=new tw(e,this);return this.providers.set(e,t),t}getProviders(){return Array.from(this.providers.values())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var ne;(function(r){r[r.DEBUG=0]="DEBUG",r[r.VERBOSE=1]="VERBOSE",r[r.INFO=2]="INFO",r[r.WARN=3]="WARN",r[r.ERROR=4]="ERROR",r[r.SILENT=5]="SILENT"})(ne||(ne={}));const iw={debug:ne.DEBUG,verbose:ne.VERBOSE,info:ne.INFO,warn:ne.WARN,error:ne.ERROR,silent:ne.SILENT},ow=ne.INFO,aw={[ne.DEBUG]:"log",[ne.VERBOSE]:"log",[ne.INFO]:"info",[ne.WARN]:"warn",[ne.ERROR]:"error"},cw=(r,e,...t)=>{if(e<r.logLevel)return;const n=new Date().toISOString(),s=aw[e];if(s)console[s](`[${n}]  ${r.name}:`,...t);else throw new Error(`Attempted to log a message with an invalid logType (value: ${e})`)};class Wa{constructor(e){this.name=e,this._logLevel=ow,this._logHandler=cw,this._userLogHandler=null}get logLevel(){return this._logLevel}set logLevel(e){if(!(e in ne))throw new TypeError(`Invalid value "${e}" assigned to \`logLevel\``);this._logLevel=e}setLogLevel(e){this._logLevel=typeof e=="string"?iw[e]:e}get logHandler(){return this._logHandler}set logHandler(e){if(typeof e!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=e}get userLogHandler(){return this._userLogHandler}set userLogHandler(e){this._userLogHandler=e}debug(...e){this._userLogHandler&&this._userLogHandler(this,ne.DEBUG,...e),this._logHandler(this,ne.DEBUG,...e)}log(...e){this._userLogHandler&&this._userLogHandler(this,ne.VERBOSE,...e),this._logHandler(this,ne.VERBOSE,...e)}info(...e){this._userLogHandler&&this._userLogHandler(this,ne.INFO,...e),this._logHandler(this,ne.INFO,...e)}warn(...e){this._userLogHandler&&this._userLogHandler(this,ne.WARN,...e),this._logHandler(this,ne.WARN,...e)}error(...e){this._userLogHandler&&this._userLogHandler(this,ne.ERROR,...e),this._logHandler(this,ne.ERROR,...e)}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class uw{constructor(e){this.container=e}getPlatformInfoString(){return this.container.getProviders().map(t=>{if(lw(t)){const n=t.getImmediate();return`${n.library}/${n.version}`}else return null}).filter(t=>t).join(" ")}}function lw(r){return r.getComponent()?.type==="VERSION"}const Iu="@firebase/app",Bd="0.16.7";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const qt=new Wa("@firebase/app"),hw="@firebase/app-compat",dw="@firebase/analytics-compat",fw="@firebase/analytics",pw="@firebase/app-check-compat",mw="@firebase/app-check",gw="@firebase/auth",_w="@firebase/auth-compat",yw="@firebase/crashlytics",Iw="@firebase/database",ww="@firebase/data-connect",Tw="@firebase/database-compat",Ew="@firebase/functions",vw="@firebase/functions-compat",Aw="@firebase/installations",bw="@firebase/installations-compat",Rw="@firebase/messaging",Pw="@firebase/messaging-compat",Sw="@firebase/performance",Vw="@firebase/performance-compat",xw="@firebase/remote-config",Cw="@firebase/remote-config-compat",Nw="@firebase/storage",kw="@firebase/storage-compat",Dw="@firebase/firestore",Ow="@firebase/ai",Lw="@firebase/firestore-compat",Mw="firebase",Uw="13.4.0";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const wu="[DEFAULT]",Fw={[Iu]:"fire-core",[hw]:"fire-core-compat",[fw]:"fire-analytics",[dw]:"fire-analytics-compat",[mw]:"fire-app-check",[pw]:"fire-app-check-compat",[gw]:"fire-auth",[_w]:"fire-auth-compat",[yw]:"fire-cls",[Iw]:"fire-rtdb",[ww]:"fire-data-connect",[Tw]:"fire-rtdb-compat",[Ew]:"fire-fn",[vw]:"fire-fn-compat",[Aw]:"fire-iid",[bw]:"fire-iid-compat",[Rw]:"fire-fcm",[Pw]:"fire-fcm-compat",[Sw]:"fire-perf",[Vw]:"fire-perf-compat",[xw]:"fire-rc",[Cw]:"fire-rc-compat",[Nw]:"fire-gcs",[kw]:"fire-gcs-compat",[Dw]:"fire-fst",[Lw]:"fire-fst-compat",[Ow]:"fire-vertex","fire-js":"fire-js",[Mw]:"fire-js-all"};/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ai=new Map,Bw=new Map,Tu=new Map;function qd(r,e){try{r.container.addComponent(e)}catch(t){qt.debug(`Component ${e.name} failed to register with FirebaseApp ${r.name}`,t)}}function bt(r){const e=r.name;if(Tu.has(e))return qt.debug(`There were multiple attempts to register component ${e}.`),!1;Tu.set(e,r);for(const t of Ai.values())qd(t,r);for(const t of Bw.values())qd(t,r);return!0}function hn(r,e){const t=r.container.getProvider("heartbeat").getImmediate({optional:!0});return t&&t.triggerHeartbeat(),r.container.getProvider(e)}function dt(r){return r==null?!1:r.settings!==void 0}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const qw={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different {$mismatchedParam}. Existing: '{$oldValue}'. New: '{$newValue}'.","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},Ht=new Cr("app","Firebase",qw);/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $w{constructor(e,t,n){this._isDeleted=!1,this._options={...e},this._config={...t},this._name=t.name,this._automaticDataCollectionEnabled=t.automaticDataCollectionEnabled,this._container=n,this.container.addComponent(new gt("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(e){this.checkDestroyed(),this._automaticDataCollectionEnabled=e}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(e){this._isDeleted=e}checkDestroyed(){if(this.isDeleted)throw Ht.create("app-deleted",{appName:this._name})}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const kr=Uw;function jw(r,e={}){let t=r;typeof e!="object"&&(e={name:e});const n={name:wu,automaticDataCollectionEnabled:!0,...e},s=n.name;if(typeof s!="string"||!s)throw Ht.create("bad-app-name",{appName:String(s)});if(t||(t=Xp()),!t)throw Ht.create("no-options");const i=Ai.get(s);if(i)if(tn(t,i.options)){if(tn(n,i.config))return i;throw Ht.create("duplicate-app",{appName:s,mismatchedParam:"config",oldValue:JSON.stringify(i.config),newValue:JSON.stringify(n)})}else throw Ht.create("duplicate-app",{appName:s,mismatchedParam:"options",oldValue:JSON.stringify(i.options),newValue:JSON.stringify(t)});const o=new sw(s);for(const u of Tu.values())o.addComponent(u);const c=new $w(t,n,o);return Ai.set(s,c),c}function Qa(r=wu){const e=Ai.get(r);if(!e&&r===wu&&Xp())return jw();if(!e)throw Ht.create("no-app",{appName:r});return e}function lV(){return Array.from(Ai.values())}function Xe(r,e,t){let n=Fw[r]??r;t&&(n+=`-${t}`);const s=n.match(/\s|\//),i=e.match(/\s|\//);if(s||i){const o=[`Unable to register library "${n}" with version "${e}":`];s&&o.push(`library name "${n}" contains illegal characters (whitespace or "/")`),s&&i&&o.push("and"),i&&o.push(`version name "${e}" contains illegal characters (whitespace or "/")`),qt.warn(o.join(" "));return}bt(new gt(`${n}-version`,()=>({library:n,version:e}),"VERSION"))}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zw="firebase-heartbeat-database",Gw=1,bi="firebase-heartbeat-store";let nu=null;function im(){return nu||(nu=Gp(zw,Gw,{upgrade:(r,e)=>{switch(e){case 0:try{r.createObjectStore(bi)}catch(t){console.warn(t)}}}}).catch(r=>{throw Ht.create("idb-open",{originalErrorMessage:r.message})})),nu}async function Kw(r){try{const t=(await im()).transaction(bi),n=await t.objectStore(bi).get(om(r));return await t.done,n}catch(e){if(e instanceof wt)qt.warn(e.message);else{const t=Ht.create("idb-get",{originalErrorMessage:e?.message});qt.warn(t.message)}}}async function $d(r,e){try{const n=(await im()).transaction(bi,"readwrite");await n.objectStore(bi).put(e,om(r)),await n.done}catch(t){if(t instanceof wt)qt.warn(t.message);else{const n=Ht.create("idb-set",{originalErrorMessage:t?.message});qt.warn(n.message)}}}function om(r){return`${r.name}!${r.options.appId}`}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Hw=1024,Ww=30;class Qw{constructor(e){this.container=e,this._heartbeatsCache=null;const t=this.container.getProvider("app").getImmediate();this._storage=new Jw(t),this._heartbeatsCachePromise=this._storage.read().then(n=>(this._heartbeatsCache=n,n))}async triggerHeartbeat(){try{const t=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),n=jd();if(this._heartbeatsCache?.heartbeats==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null)||this._heartbeatsCache.lastSentHeartbeatDate===n||this._heartbeatsCache.heartbeats.some(s=>s.date===n))return;if(this._heartbeatsCache.heartbeats.push({date:n,agent:t}),this._heartbeatsCache.heartbeats.length>Ww){const s=Xw(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(s,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(e){qt.warn(e)}}async getHeartbeatsHeader(){try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null||this._heartbeatsCache.heartbeats.length===0)return"";const e=jd(),{heartbeatsToSend:t,unsentEntries:n}=Yw(this._heartbeatsCache.heartbeats),s=ha(JSON.stringify({version:2,heartbeats:t}));return this._heartbeatsCache.lastSentHeartbeatDate=e,n.length>0?(this._heartbeatsCache.heartbeats=n,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),s}catch(e){return qt.warn(e),""}}}function jd(){return new Date().toISOString().substring(0,10)}function Yw(r,e=Hw){const t=[];let n=r.slice();for(const s of r){const i=t.find(o=>o.agent===s.agent);if(i){if(i.dates.push(s.date),zd(t)>e){i.dates.pop();break}}else if(t.push({agent:s.agent,dates:[s.date]}),zd(t)>e){t.pop();break}n=n.slice(1)}return{heartbeatsToSend:t,unsentEntries:n}}class Jw{constructor(e){this.app=e,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return Ka()?al().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){const t=await Kw(this.app);return t?.heartbeats?t:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(e){if(await this._canUseIndexedDBPromise){const n=await this.read();return $d(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??n.lastSentHeartbeatDate,heartbeats:e.heartbeats})}else return}async add(e){if(await this._canUseIndexedDBPromise){const n=await this.read();return $d(this.app,{lastSentHeartbeatDate:e.lastSentHeartbeatDate??n.lastSentHeartbeatDate,heartbeats:[...n.heartbeats,...e.heartbeats]})}else return}}function zd(r){return ha(JSON.stringify({version:2,heartbeats:r})).length}function Xw(r){if(r.length===0)return-1;let e=0,t=r[0].date;for(let n=1;n<r.length;n++)r[n].date<t&&(t=r[n].date,e=n);return e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Zw(r){bt(new gt("platform-logger",e=>new uw(e),"PRIVATE")),bt(new gt("heartbeat",e=>new Qw(e),"PRIVATE")),Xe(Iu,Bd,r),Xe(Iu,Bd,"esm2020"),Xe("fire-js","")}/**
 * @license
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Eu="firebase-js-sdk-policy",eT=["https://www.googletagmanager.com/gtag/js","https://apis.google.com/js/api.js","https://www.google.com/recaptcha/api.js","https://www.google.com/recaptcha/enterprise.js"];let Do,am=!1;function cm(r){if(!eT.some(t=>r.startsWith(t)&&(r.length===t.length||r.charAt(t.length)==="?")))throw new TypeError(`Firebase: Refusing to load untrusted script URL: ${r}`);return r}function tT(){if(Do===void 0){Do=null;const r=typeof window<"u"?window.trustedTypes:void 0;if(r?.createPolicy)try{Do=r.createPolicy(Eu,{createScriptURL:cm})}catch{am=!0}}return Do}function um(r,e){cm(e);const t=tT();if(t){r.src=t.createScriptURL(e);return}try{r.src=e}catch(n){throw am&&qt.error(`Unable to load ${e} because this page requires Trusted Types for scripts but does not allow the "${Eu}" Trusted Types policy. To fix this, add "${Eu}" to the trusted-types directive of the page's Content-Security-Policy.`),n}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */Zw("");var nT="firebase",rT="13.4.0";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */Xe(nT,rT,"app");const lm="@firebase/installations",cl="0.6.24";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const hm=1e4,dm=`w:${cl}`,fm="FIS_v2",sT="https://firebaseinstallations.googleapis.com/v1",iT=60*60*1e3,oT="installations",aT="Installations";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const cT={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},Er=new Cr(oT,aT,cT);function pm(r){return r instanceof wt&&r.code.includes("request-failed")}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function mm({projectId:r}){return`${sT}/projects/${r}/installations`}function gm(r){return{token:r.token,requestStatus:2,expiresIn:lT(r.expiresIn),creationTime:Date.now()}}async function _m(r,e){const n=(await e.json()).error;return Er.create("request-failed",{requestName:r,serverCode:n.code,serverMessage:n.message,serverStatus:n.status})}function ym({apiKey:r}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":r})}function uT(r,{refreshToken:e}){const t=ym(r);return t.append("Authorization",hT(e)),t}async function Im(r){const e=await r();return e.status>=500&&e.status<600?r():e}function lT(r){return Number(r.replace("s","000"))}function hT(r){return`${fm} ${r}`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function dT({appConfig:r,heartbeatServiceProvider:e},{fid:t}){const n=mm(r),s=ym(r),i=e.getImmediate({optional:!0});if(i){const l=await i.getHeartbeatsHeader();l&&s.append("x-firebase-client",l)}const o={fid:t,authVersion:fm,appId:r.appId,sdkVersion:dm},c={method:"POST",headers:s,body:JSON.stringify(o)},u=await Im(()=>fetch(n,c));if(u.ok){const l=await u.json();return{fid:l.fid||t,registrationStatus:2,refreshToken:l.refreshToken,authToken:gm(l.authToken)}}else throw await _m("Create Installation",u)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function wm(r){return new Promise(e=>{setTimeout(e,r)})}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function fT(r){return btoa(String.fromCharCode(...r)).replace(/\+/g,"-").replace(/\//g,"_")}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const pT=/^[cdef][\w-]{21}$/,vu="";function mT(){try{const r=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(r),r[0]=112+r[0]%16;const t=gT(r);return pT.test(t)?t:vu}catch{return vu}}function gT(r){return fT(r).substr(0,22)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ya(r){return`${r.appName}!${r.appId}`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Tm=new Map;function Em(r,e){const t=Ya(r);vm(t,e),_T(t,e)}function vm(r,e){const t=Tm.get(r);if(t)for(const n of t)n(e)}function _T(r,e){const t=yT();t&&t.postMessage({key:r,fid:e}),IT()}let lr=null;function yT(){return!lr&&"BroadcastChannel"in self&&(lr=new BroadcastChannel("[Firebase] FID Change"),lr.onmessage=r=>{vm(r.data.key,r.data.fid)}),lr}function IT(){Tm.size===0&&lr&&(lr.close(),lr=null)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const wT="firebase-installations-database",TT=1,vr="firebase-installations-store";let ru=null;function ul(){return ru||(ru=Gp(wT,TT,{upgrade:(r,e)=>{switch(e){case 0:r.createObjectStore(vr)}}})),ru}async function da(r,e){const t=Ya(r),s=(await ul()).transaction(vr,"readwrite"),i=s.objectStore(vr),o=await i.get(t);return await i.put(e,t),await s.done,(!o||o.fid!==e.fid)&&Em(r,e.fid),e}async function Am(r){const e=Ya(r),n=(await ul()).transaction(vr,"readwrite");await n.objectStore(vr).delete(e),await n.done}async function Ja(r,e){const t=Ya(r),s=(await ul()).transaction(vr,"readwrite"),i=s.objectStore(vr),o=await i.get(t),c=e(o);return c===void 0?await i.delete(t):await i.put(c,t),await s.done,c&&(!o||o.fid!==c.fid)&&Em(r,c.fid),c}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ll(r){let e;const t=await Ja(r.appConfig,n=>{const s=ET(n),i=vT(r,s);return e=i.registrationPromise,i.installationEntry});return t.fid===vu?{installationEntry:await e}:{installationEntry:t,registrationPromise:e}}function ET(r){const e=r||{fid:mT(),registrationStatus:0};return bm(e)}function vT(r,e){if(e.registrationStatus===0){if(!navigator.onLine){const s=Promise.reject(Er.create("app-offline"));return{installationEntry:e,registrationPromise:s}}const t={fid:e.fid,registrationStatus:1,registrationTime:Date.now()},n=AT(r,t);return{installationEntry:t,registrationPromise:n}}else return e.registrationStatus===1?{installationEntry:e,registrationPromise:bT(r)}:{installationEntry:e}}async function AT(r,e){try{const t=await dT(r,e);return da(r.appConfig,t)}catch(t){throw pm(t)&&t.customData.serverCode===409?await Am(r.appConfig):await da(r.appConfig,{fid:e.fid,registrationStatus:0}),t}}async function bT(r){let e=await Gd(r.appConfig);for(;e.registrationStatus===1;)await wm(100),e=await Gd(r.appConfig);if(e.registrationStatus===0){const{installationEntry:t,registrationPromise:n}=await ll(r);return n||t}return e}function Gd(r){return Ja(r,e=>{if(!e)throw Er.create("installation-not-found");return bm(e)})}function bm(r){return RT(r)?{fid:r.fid,registrationStatus:0}:r}function RT(r){return r.registrationStatus===1&&r.registrationTime+hm<Date.now()}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function PT({appConfig:r,heartbeatServiceProvider:e},t){const n=ST(r,t),s=uT(r,t),i=e.getImmediate({optional:!0});if(i){const l=await i.getHeartbeatsHeader();l&&s.append("x-firebase-client",l)}const o={installation:{sdkVersion:dm,appId:r.appId}},c={method:"POST",headers:s,body:JSON.stringify(o)},u=await Im(()=>fetch(n,c));if(u.ok){const l=await u.json();return gm(l)}else throw await _m("Generate Auth Token",u)}function ST(r,{fid:e}){return`${mm(r)}/${e}/authTokens:generate`}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function hl(r,e=!1){let t;const n=await Ja(r.appConfig,i=>{if(!Rm(i))throw Er.create("not-registered");const o=i.authToken;if(!e&&CT(o))return i;if(o.requestStatus===1)return t=VT(r,e),i;{if(!navigator.onLine)throw Er.create("app-offline");const c=kT(i);return t=xT(r,c),c}});return t?await t:n.authToken}async function VT(r,e){let t=await Kd(r.appConfig);for(;t.authToken.requestStatus===1;)await wm(100),t=await Kd(r.appConfig);const n=t.authToken;return n.requestStatus===0?hl(r,e):n}function Kd(r){return Ja(r,e=>{if(!Rm(e))throw Er.create("not-registered");const t=e.authToken;return DT(t)?{...e,authToken:{requestStatus:0}}:e})}async function xT(r,e){try{const t=await PT(r,e),n={...e,authToken:t};return await da(r.appConfig,n),t}catch(t){if(pm(t)&&(t.customData.serverCode===401||t.customData.serverCode===404))await Am(r.appConfig);else{const n={...e,authToken:{requestStatus:0}};await da(r.appConfig,n)}throw t}}function Rm(r){return r!==void 0&&r.registrationStatus===2}function CT(r){return r.requestStatus===2&&!NT(r)}function NT(r){const e=Date.now();return e<r.creationTime||r.creationTime+r.expiresIn<e+iT}function kT(r){const e={requestStatus:1,requestTime:Date.now()};return{...r,authToken:e}}function DT(r){return r.requestStatus===1&&r.requestTime+hm<Date.now()}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function OT(r){const e=r,{installationEntry:t,registrationPromise:n}=await ll(e);return n?n.catch(console.error):hl(e).catch(console.error),t.fid}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function LT(r,e=!1){const t=r;return await MT(t),(await hl(t,e)).token}async function MT(r){const{registrationPromise:e}=await ll(r);e&&await e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function UT(r){if(!r||!r.options)throw su("App Configuration");if(!r.name)throw su("App Name");const e=["projectId","apiKey","appId"];for(const t of e)if(!r.options[t])throw su(t);return{appName:r.name,projectId:r.options.projectId,apiKey:r.options.apiKey,appId:r.options.appId}}function su(r){return Er.create("missing-app-config-values",{valueName:r})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Pm="installations",FT="installations-internal",BT=r=>{const e=r.getProvider("app").getImmediate(),t=UT(e),n=hn(e,"heartbeat");return{app:e,appConfig:t,heartbeatServiceProvider:n,_delete:()=>Promise.resolve()}},qT=r=>{const e=r.getProvider("app").getImmediate(),t=hn(e,Pm).getImmediate();return{getId:()=>OT(t),getToken:s=>LT(t,s)}};function $T(){bt(new gt(Pm,BT,"PUBLIC")),bt(new gt(FT,qT,"PRIVATE"))}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */$T();Xe(lm,cl);Xe(lm,cl,"esm2020");/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fa="analytics",jT="firebase_id",zT="origin",GT=60*1e3,KT="https://firebase.googleapis.com/v1alpha/projects/-/apps/{app-id}/webConfig",Sm="https://www.googletagmanager.com/gtag/js";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ze=new Wa("@firebase/analytics");/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Vm(r){return Promise.all(r.map(e=>e.catch(t=>t)))}function HT(r,e){const t=document.createElement("script");um(t,`${Sm}?l=${r}&id=${e}`),t.async=!0,document.head.appendChild(t)}function WT(r){let e=[];return Array.isArray(window[r])?e=window[r]:window[r]=e,e}async function QT(r,e,t,n,s,i){const o=n[s];try{if(o)await e[o];else{const u=(await Vm(t)).find(l=>l.measurementId===s);u&&await e[u.appId]}}catch(c){Ze.error(c)}r("config",s,i)}async function YT(r,e,t,n,s){try{let i=[];if(s&&s.send_to){let o=s.send_to;Array.isArray(o)||(o=[o]);const c=await Vm(t);for(const u of o){const l=c.find(p=>p.measurementId===u),f=l&&e[l.appId];if(f)i.push(f);else{i=[];break}}}i.length===0&&(i=Object.values(e)),await Promise.all(i),r("event",n,s||{})}catch(i){Ze.error(i)}}function JT(r,e,t,n){async function s(i,...o){try{if(i==="event"){const[c,u]=o;await YT(r,e,t,c,u)}else if(i==="config"){const[c,u]=o;await QT(r,e,t,n,c,u)}else if(i==="consent"){const[c,u]=o;r("consent",c,u)}else if(i==="get"){const[c,u,l]=o;r("get",c,u,l)}else if(i==="set"){const[c]=o;r("set",c)}else r(i,...o)}catch(c){Ze.error(c)}}return s}function XT(r,e,t,n,s){let i=function(...o){window[n].push(arguments)};return window[s]&&typeof window[s]=="function"&&(i=window[s]),window[s]=JT(i,r,e,t),{gtagCore:i,wrappedGtag:window[s]}}function ZT(r){const e=window.document.getElementsByTagName("script");for(const t of Object.values(e))if(t.src&&t.src.includes(Sm)&&t.src.includes(r))return t;return null}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const eE={"already-exists":"A Firebase Analytics instance with the appId {$id}  already exists. Only one Firebase Analytics instance can be created for each appId.","already-initialized":"initializeAnalytics() cannot be called again with different options than those it was initially called with. It can be called again with the same options to return the existing instance, or getAnalytics() can be used to get a reference to the already-initialized instance.","already-initialized-settings":"Firebase Analytics has already been initialized.settings() must be called before initializing any Analytics instanceor it will have no effect.","interop-component-reg-failed":"Firebase Analytics Interop Component failed to instantiate: {$reason}","invalid-analytics-context":"Firebase Analytics is not supported in this environment. Wrap initialization of analytics in analytics.isSupported() to prevent initialization in unsupported environments. Details: {$errorInfo}","indexeddb-unavailable":"IndexedDB unavailable or restricted in this environment. Wrap initialization of analytics in analytics.isSupported() to prevent initialization in unsupported environments. Details: {$errorInfo}","fetch-throttle":"The config fetch request timed out while in an exponential backoff state. Unix timestamp in milliseconds when fetch request throttling ends: {$throttleEndTimeMillis}.","config-fetch-failed":"Dynamic config fetch failed: [{$httpStatus}] {$responseMessage}","no-api-key":'The "apiKey" field is empty in the local Firebase config. Firebase Analytics requires this field tocontain a valid API key.',"no-app-id":'The "appId" field is empty in the local Firebase config. Firebase Analytics requires this field tocontain a valid app ID.',"no-client-id":'The "client_id" field is empty.'},mt=new Cr("analytics","Analytics",eE);/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const tE=30,nE=1e3;class rE{constructor(e={},t=nE){this.throttleMetadata=e,this.intervalMillis=t}getThrottleMetadata(e){return this.throttleMetadata[e]}setThrottleMetadata(e,t){this.throttleMetadata[e]=t}deleteThrottleMetadata(e){delete this.throttleMetadata[e]}}const xm=new rE;function sE(r){return new Headers({Accept:"application/json","x-goog-api-key":r})}async function iE(r){const{appId:e,apiKey:t}=r,n={method:"GET",headers:sE(t)},s=KT.replace("{app-id}",e),i=await fetch(s,n);if(i.status!==200&&i.status!==304){let o="";try{const c=await i.json();c.error?.message&&(o=c.error.message)}catch{}throw mt.create("config-fetch-failed",{httpStatus:i.status,responseMessage:o})}return i.json()}async function oE(r,e=xm,t){const{appId:n,apiKey:s,measurementId:i}=r.options;if(!n)throw mt.create("no-app-id");if(!s){if(i)return{measurementId:i,appId:n};throw mt.create("no-api-key")}const o=e.getThrottleMetadata(n)||{backoffCount:0,throttleEndTimeMillis:Date.now()},c=new uE;return setTimeout(async()=>{c.abort()},GT),Cm({appId:n,apiKey:s,measurementId:i},o,c,e)}async function Cm(r,{throttleEndTimeMillis:e,backoffCount:t},n,s=xm){const{appId:i,measurementId:o}=r;try{await aE(n,e)}catch(c){if(o)return Ze.warn(`Timed out fetching this Firebase app's measurement ID from the server. Falling back to the measurement ID ${o} provided in the "measurementId" field in the local Firebase config. [${c?.message}]`),{appId:i,measurementId:o};throw c}try{const c=await iE(r);return s.deleteThrottleMetadata(i),c}catch(c){const u=c;if(!cE(u)){if(s.deleteThrottleMetadata(i),o)return Ze.warn(`Failed to fetch this Firebase app's measurement ID from the server. Falling back to the measurement ID ${o} provided in the "measurementId" field in the local Firebase config. [${u?.message}]`),{appId:i,measurementId:o};throw c}const l=Number(u?.customData?.httpStatus)===503?Fd(t,s.intervalMillis,tE):Fd(t,s.intervalMillis),f={throttleEndTimeMillis:Date.now()+l,backoffCount:t+1};return s.setThrottleMetadata(i,f),Ze.debug(`Calling attemptFetch again in ${l} millis`),Cm(r,f,n,s)}}function aE(r,e){return new Promise((t,n)=>{const s=Math.max(e-Date.now(),0),i=setTimeout(t,s);r.addEventListener(()=>{clearTimeout(i),n(mt.create("fetch-throttle",{throttleEndTimeMillis:e}))})})}function cE(r){if(!(r instanceof wt)||!r.customData)return!1;const e=Number(r.customData.httpStatus);return e===429||e===500||e===503||e===504}class uE{constructor(){this.listeners=[]}addEventListener(e){this.listeners.push(e)}abort(){this.listeners.forEach(e=>e())}}async function lE(r,e,t,n,s){if(s&&s.global){r("event",t,n);return}else{const i=await e,o={...n,send_to:i};r("event",t,o)}}async function hE(r,e,t,n){if(n&&n.global){const s={};for(const i of Object.keys(t))s[`user_properties.${i}`]=t[i];return r("set",s),Promise.resolve()}else{const s=await e;r("config",s,{update:!0,user_properties:t})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function dE(){if(Ka())try{await al()}catch(r){return Ze.warn(mt.create("indexeddb-unavailable",{errorInfo:r?.toString()}).message),!1}else return Ze.warn(mt.create("indexeddb-unavailable",{errorInfo:"IndexedDB is not available in this environment."}).message),!1;return!0}async function fE(r,e,t,n,s,i,o){const c=oE(r);c.then(_=>{t[_.measurementId]=_.appId,r.options.measurementId&&_.measurementId!==r.options.measurementId&&Ze.warn(`The measurement ID in the local Firebase config (${r.options.measurementId}) does not match the measurement ID fetched from the server (${_.measurementId}). To ensure analytics events are always sent to the correct Analytics property, update the measurement ID field in the local config or remove it from the local config.`)}).catch(_=>Ze.error(_)),e.push(c);const u=dE().then(_=>{if(_)return n.getId()}),[l,f]=await Promise.all([c,u]);ZT(i)||HT(i,l.measurementId),s("js",new Date);const p=o?.config??{};return p[zT]="firebase",p.update=!0,f!=null&&(p[jT]=f),s("config",l.measurementId,p),l.measurementId}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pE{constructor(e){this.app=e}_delete(){return delete ts[this.app.options.appId],Promise.resolve()}}let ts={},Hd=[];const Wd={};let iu="dataLayer",mE="gtag",Qd,dl,Yd=!1;function gE(){const r=[];if(ol()&&r.push("This is a browser extension environment."),sm()||r.push("Cookies are not available."),r.length>0){const e=r.map((n,s)=>`(${s+1}) ${n}`).join(" "),t=mt.create("invalid-analytics-context",{errorInfo:e});Ze.warn(t.message)}}function _E(r,e,t){gE();const n=r.options.appId;if(!n)throw mt.create("no-app-id");if(!r.options.apiKey)if(r.options.measurementId)Ze.warn(`The "apiKey" field is empty in the local Firebase config. This is needed to fetch the latest measurement ID for this Firebase app. Falling back to the measurement ID ${r.options.measurementId} provided in the "measurementId" field in the local Firebase config.`);else throw mt.create("no-api-key");if(ts[n]!=null)throw mt.create("already-exists",{id:n});if(!Yd){WT(iu);const{wrappedGtag:i,gtagCore:o}=XT(ts,Hd,Wd,iu,mE);dl=i,Qd=o,Yd=!0}return ts[n]=fE(r,Hd,Wd,e,Qd,iu,t),new pE(r)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function hV(r=Qa()){r=$e(r);const e=hn(r,fa);return e.isInitialized()?e.getImmediate():yE(r)}function yE(r,e={}){const t=hn(r,fa);if(t.isInitialized()){const s=t.getImmediate();if(tn(e,t.getOptions()))return s;throw mt.create("already-initialized")}return t.initialize({options:e})}async function dV(){if(ol()||!sm()||!Ka())return!1;try{return await al()}catch{return!1}}function IE(r,e,t){r=$e(r),hE(dl,ts[r.app.options.appId],e,t).catch(n=>Ze.error(n))}function wE(r,e,t,n){r=$e(r),lE(dl,ts[r.app.options.appId],e,t,n).catch(s=>Ze.error(s))}const Jd="@firebase/analytics",Xd="0.10.26";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function TE(){bt(new gt(fa,(e,{options:t})=>{const n=e.getProvider("app").getImmediate(),s=e.getProvider("installations-internal").getImmediate();return _E(n,s,t)},"PUBLIC")),bt(new gt("analytics-internal",r,"PRIVATE")),Xe(Jd,Xd),Xe(Jd,Xd,"esm2020");function r(e){try{const t=e.getProvider(fa).getImmediate();return{logEvent:(n,s,i)=>wE(t,n,s,i),setUserProperties:(n,s)=>IE(t,n,s)}}catch(t){throw mt.create("interop-component-reg-failed",{reason:t})}}}TE();var Zd=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var Vn,Nm;(function(){var r;/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/function e(w,g){function I(){}I.prototype=g.prototype,w.F=g.prototype,w.prototype=new I,w.prototype.constructor=w,w.D=function(v,E,R){for(var y=Array(arguments.length-2),Qe=2;Qe<arguments.length;Qe++)y[Qe-2]=arguments[Qe];return g.prototype[E].apply(v,y)}}function t(){this.blockSize=-1}function n(){this.blockSize=-1,this.blockSize=64,this.g=Array(4),this.C=Array(this.blockSize),this.o=this.h=0,this.u()}e(n,t),n.prototype.u=function(){this.g[0]=1732584193,this.g[1]=4023233417,this.g[2]=2562383102,this.g[3]=271733878,this.o=this.h=0};function s(w,g,I){I||(I=0);const v=Array(16);if(typeof g=="string")for(var E=0;E<16;++E)v[E]=g.charCodeAt(I++)|g.charCodeAt(I++)<<8|g.charCodeAt(I++)<<16|g.charCodeAt(I++)<<24;else for(E=0;E<16;++E)v[E]=g[I++]|g[I++]<<8|g[I++]<<16|g[I++]<<24;g=w.g[0],I=w.g[1],E=w.g[2];let R=w.g[3],y;y=g+(R^I&(E^R))+v[0]+3614090360&4294967295,g=I+(y<<7&4294967295|y>>>25),y=R+(E^g&(I^E))+v[1]+3905402710&4294967295,R=g+(y<<12&4294967295|y>>>20),y=E+(I^R&(g^I))+v[2]+606105819&4294967295,E=R+(y<<17&4294967295|y>>>15),y=I+(g^E&(R^g))+v[3]+3250441966&4294967295,I=E+(y<<22&4294967295|y>>>10),y=g+(R^I&(E^R))+v[4]+4118548399&4294967295,g=I+(y<<7&4294967295|y>>>25),y=R+(E^g&(I^E))+v[5]+1200080426&4294967295,R=g+(y<<12&4294967295|y>>>20),y=E+(I^R&(g^I))+v[6]+2821735955&4294967295,E=R+(y<<17&4294967295|y>>>15),y=I+(g^E&(R^g))+v[7]+4249261313&4294967295,I=E+(y<<22&4294967295|y>>>10),y=g+(R^I&(E^R))+v[8]+1770035416&4294967295,g=I+(y<<7&4294967295|y>>>25),y=R+(E^g&(I^E))+v[9]+2336552879&4294967295,R=g+(y<<12&4294967295|y>>>20),y=E+(I^R&(g^I))+v[10]+4294925233&4294967295,E=R+(y<<17&4294967295|y>>>15),y=I+(g^E&(R^g))+v[11]+2304563134&4294967295,I=E+(y<<22&4294967295|y>>>10),y=g+(R^I&(E^R))+v[12]+1804603682&4294967295,g=I+(y<<7&4294967295|y>>>25),y=R+(E^g&(I^E))+v[13]+4254626195&4294967295,R=g+(y<<12&4294967295|y>>>20),y=E+(I^R&(g^I))+v[14]+2792965006&4294967295,E=R+(y<<17&4294967295|y>>>15),y=I+(g^E&(R^g))+v[15]+1236535329&4294967295,I=E+(y<<22&4294967295|y>>>10),y=g+(E^R&(I^E))+v[1]+4129170786&4294967295,g=I+(y<<5&4294967295|y>>>27),y=R+(I^E&(g^I))+v[6]+3225465664&4294967295,R=g+(y<<9&4294967295|y>>>23),y=E+(g^I&(R^g))+v[11]+643717713&4294967295,E=R+(y<<14&4294967295|y>>>18),y=I+(R^g&(E^R))+v[0]+3921069994&4294967295,I=E+(y<<20&4294967295|y>>>12),y=g+(E^R&(I^E))+v[5]+3593408605&4294967295,g=I+(y<<5&4294967295|y>>>27),y=R+(I^E&(g^I))+v[10]+38016083&4294967295,R=g+(y<<9&4294967295|y>>>23),y=E+(g^I&(R^g))+v[15]+3634488961&4294967295,E=R+(y<<14&4294967295|y>>>18),y=I+(R^g&(E^R))+v[4]+3889429448&4294967295,I=E+(y<<20&4294967295|y>>>12),y=g+(E^R&(I^E))+v[9]+568446438&4294967295,g=I+(y<<5&4294967295|y>>>27),y=R+(I^E&(g^I))+v[14]+3275163606&4294967295,R=g+(y<<9&4294967295|y>>>23),y=E+(g^I&(R^g))+v[3]+4107603335&4294967295,E=R+(y<<14&4294967295|y>>>18),y=I+(R^g&(E^R))+v[8]+1163531501&4294967295,I=E+(y<<20&4294967295|y>>>12),y=g+(E^R&(I^E))+v[13]+2850285829&4294967295,g=I+(y<<5&4294967295|y>>>27),y=R+(I^E&(g^I))+v[2]+4243563512&4294967295,R=g+(y<<9&4294967295|y>>>23),y=E+(g^I&(R^g))+v[7]+1735328473&4294967295,E=R+(y<<14&4294967295|y>>>18),y=I+(R^g&(E^R))+v[12]+2368359562&4294967295,I=E+(y<<20&4294967295|y>>>12),y=g+(I^E^R)+v[5]+4294588738&4294967295,g=I+(y<<4&4294967295|y>>>28),y=R+(g^I^E)+v[8]+2272392833&4294967295,R=g+(y<<11&4294967295|y>>>21),y=E+(R^g^I)+v[11]+1839030562&4294967295,E=R+(y<<16&4294967295|y>>>16),y=I+(E^R^g)+v[14]+4259657740&4294967295,I=E+(y<<23&4294967295|y>>>9),y=g+(I^E^R)+v[1]+2763975236&4294967295,g=I+(y<<4&4294967295|y>>>28),y=R+(g^I^E)+v[4]+1272893353&4294967295,R=g+(y<<11&4294967295|y>>>21),y=E+(R^g^I)+v[7]+4139469664&4294967295,E=R+(y<<16&4294967295|y>>>16),y=I+(E^R^g)+v[10]+3200236656&4294967295,I=E+(y<<23&4294967295|y>>>9),y=g+(I^E^R)+v[13]+681279174&4294967295,g=I+(y<<4&4294967295|y>>>28),y=R+(g^I^E)+v[0]+3936430074&4294967295,R=g+(y<<11&4294967295|y>>>21),y=E+(R^g^I)+v[3]+3572445317&4294967295,E=R+(y<<16&4294967295|y>>>16),y=I+(E^R^g)+v[6]+76029189&4294967295,I=E+(y<<23&4294967295|y>>>9),y=g+(I^E^R)+v[9]+3654602809&4294967295,g=I+(y<<4&4294967295|y>>>28),y=R+(g^I^E)+v[12]+3873151461&4294967295,R=g+(y<<11&4294967295|y>>>21),y=E+(R^g^I)+v[15]+530742520&4294967295,E=R+(y<<16&4294967295|y>>>16),y=I+(E^R^g)+v[2]+3299628645&4294967295,I=E+(y<<23&4294967295|y>>>9),y=g+(E^(I|~R))+v[0]+4096336452&4294967295,g=I+(y<<6&4294967295|y>>>26),y=R+(I^(g|~E))+v[7]+1126891415&4294967295,R=g+(y<<10&4294967295|y>>>22),y=E+(g^(R|~I))+v[14]+2878612391&4294967295,E=R+(y<<15&4294967295|y>>>17),y=I+(R^(E|~g))+v[5]+4237533241&4294967295,I=E+(y<<21&4294967295|y>>>11),y=g+(E^(I|~R))+v[12]+1700485571&4294967295,g=I+(y<<6&4294967295|y>>>26),y=R+(I^(g|~E))+v[3]+2399980690&4294967295,R=g+(y<<10&4294967295|y>>>22),y=E+(g^(R|~I))+v[10]+4293915773&4294967295,E=R+(y<<15&4294967295|y>>>17),y=I+(R^(E|~g))+v[1]+2240044497&4294967295,I=E+(y<<21&4294967295|y>>>11),y=g+(E^(I|~R))+v[8]+1873313359&4294967295,g=I+(y<<6&4294967295|y>>>26),y=R+(I^(g|~E))+v[15]+4264355552&4294967295,R=g+(y<<10&4294967295|y>>>22),y=E+(g^(R|~I))+v[6]+2734768916&4294967295,E=R+(y<<15&4294967295|y>>>17),y=I+(R^(E|~g))+v[13]+1309151649&4294967295,I=E+(y<<21&4294967295|y>>>11),y=g+(E^(I|~R))+v[4]+4149444226&4294967295,g=I+(y<<6&4294967295|y>>>26),y=R+(I^(g|~E))+v[11]+3174756917&4294967295,R=g+(y<<10&4294967295|y>>>22),y=E+(g^(R|~I))+v[2]+718787259&4294967295,E=R+(y<<15&4294967295|y>>>17),y=I+(R^(E|~g))+v[9]+3951481745&4294967295,w.g[0]=w.g[0]+g&4294967295,w.g[1]=w.g[1]+(E+(y<<21&4294967295|y>>>11))&4294967295,w.g[2]=w.g[2]+E&4294967295,w.g[3]=w.g[3]+R&4294967295}n.prototype.v=function(w,g){g===void 0&&(g=w.length);const I=g-this.blockSize,v=this.C;let E=this.h,R=0;for(;R<g;){if(E==0)for(;R<=I;)s(this,w,R),R+=this.blockSize;if(typeof w=="string"){for(;R<g;)if(v[E++]=w.charCodeAt(R++),E==this.blockSize){s(this,v),E=0;break}}else for(;R<g;)if(v[E++]=w[R++],E==this.blockSize){s(this,v),E=0;break}}this.h=E,this.o+=g},n.prototype.A=function(){var w=Array((this.h<56?this.blockSize:this.blockSize*2)-this.h);w[0]=128;for(var g=1;g<w.length-8;++g)w[g]=0;g=this.o*8;for(var I=w.length-8;I<w.length;++I)w[I]=g&255,g/=256;for(this.v(w),w=Array(16),g=0,I=0;I<4;++I)for(let v=0;v<32;v+=8)w[g++]=this.g[I]>>>v&255;return w};function i(w,g){var I=c;return Object.prototype.hasOwnProperty.call(I,w)?I[w]:I[w]=g(w)}function o(w,g){this.h=g;const I=[];let v=!0;for(let E=w.length-1;E>=0;E--){const R=w[E]|0;v&&R==g||(I[E]=R,v=!1)}this.g=I}var c={};function u(w){return-128<=w&&w<128?i(w,function(g){return new o([g|0],g<0?-1:0)}):new o([w|0],w<0?-1:0)}function l(w){if(isNaN(w)||!isFinite(w))return p;if(w<0)return D(l(-w));const g=[];let I=1;for(let v=0;w>=I;v++)g[v]=w/I|0,I*=4294967296;return new o(g,0)}function f(w,g){if(w.length==0)throw Error("number format error: empty string");if(g=g||10,g<2||36<g)throw Error("radix out of range: "+g);if(w.charAt(0)=="-")return D(f(w.substring(1),g));if(w.indexOf("-")>=0)throw Error('number format error: interior "-" character');const I=l(Math.pow(g,8));let v=p;for(let R=0;R<w.length;R+=8){var E=Math.min(8,w.length-R);const y=parseInt(w.substring(R,R+E),g);E<8?(E=l(Math.pow(g,E)),v=v.j(E).add(l(y))):(v=v.j(I),v=v.add(l(y)))}return v}var p=u(0),_=u(1),P=u(16777216);r=o.prototype,r.m=function(){if(O(this))return-D(this).m();let w=0,g=1;for(let I=0;I<this.g.length;I++){const v=this.i(I);w+=(v>=0?v:4294967296+v)*g,g*=4294967296}return w},r.toString=function(w){if(w=w||10,w<2||36<w)throw Error("radix out of range: "+w);if(x(this))return"0";if(O(this))return"-"+D(this).toString(w);const g=l(Math.pow(w,6));var I=this;let v="";for(;;){const E=ee(I,g).g;I=K(I,E.j(g));let R=((I.g.length>0?I.g[0]:I.h)>>>0).toString(w);if(I=E,x(I))return R+v;for(;R.length<6;)R="0"+R;v=R+v}},r.i=function(w){return w<0?0:w<this.g.length?this.g[w]:this.h};function x(w){if(w.h!=0)return!1;for(let g=0;g<w.g.length;g++)if(w.g[g]!=0)return!1;return!0}function O(w){return w.h==-1}r.l=function(w){return w=K(this,w),O(w)?-1:x(w)?0:1};function D(w){const g=w.g.length,I=[];for(let v=0;v<g;v++)I[v]=~w.g[v];return new o(I,~w.h).add(_)}r.abs=function(){return O(this)?D(this):this},r.add=function(w){const g=Math.max(this.g.length,w.g.length),I=[];let v=0;for(let E=0;E<=g;E++){let R=v+(this.i(E)&65535)+(w.i(E)&65535),y=(R>>>16)+(this.i(E)>>>16)+(w.i(E)>>>16);v=y>>>16,R&=65535,y&=65535,I[E]=y<<16|R}return new o(I,I[I.length-1]&-2147483648?-1:0)};function K(w,g){return w.add(D(g))}r.j=function(w){if(x(this)||x(w))return p;if(O(this))return O(w)?D(this).j(D(w)):D(D(this).j(w));if(O(w))return D(this.j(D(w)));if(this.l(P)<0&&w.l(P)<0)return l(this.m()*w.m());const g=this.g.length+w.g.length,I=[];for(var v=0;v<2*g;v++)I[v]=0;for(v=0;v<this.g.length;v++)for(let E=0;E<w.g.length;E++){const R=this.i(v)>>>16,y=this.i(v)&65535,Qe=w.i(E)>>>16,Yn=w.i(E)&65535;I[2*v+2*E]+=y*Yn,J(I,2*v+2*E),I[2*v+2*E+1]+=R*Yn,J(I,2*v+2*E+1),I[2*v+2*E+1]+=y*Qe,J(I,2*v+2*E+1),I[2*v+2*E+2]+=R*Qe,J(I,2*v+2*E+2)}for(w=0;w<g;w++)I[w]=I[2*w+1]<<16|I[2*w];for(w=g;w<2*g;w++)I[w]=0;return new o(I,0)};function J(w,g){for(;(w[g]&65535)!=w[g];)w[g+1]+=w[g]>>>16,w[g]&=65535,g++}function H(w,g){this.g=w,this.h=g}function ee(w,g){if(x(g))throw Error("division by zero");if(x(w))return new H(p,p);if(O(w))return g=ee(D(w),g),new H(D(g.g),D(g.h));if(O(g))return g=ee(w,D(g)),new H(D(g.g),g.h);if(w.g.length>30){if(O(w)||O(g))throw Error("slowDivide_ only works with positive integers.");for(var I=_,v=g;v.l(w)<=0;)I=oe(I),v=oe(v);var E=te(I,1),R=te(v,1);for(v=te(v,2),I=te(I,2);!x(v);){var y=R.add(v);y.l(w)<=0&&(E=E.add(I),R=y),v=te(v,1),I=te(I,1)}return g=K(w,E.j(g)),new H(E,g)}for(E=p;w.l(g)>=0;){for(I=Math.max(1,Math.floor(w.m()/g.m())),v=Math.ceil(Math.log(I)/Math.LN2),v=v<=48?1:Math.pow(2,v-48),R=l(I),y=R.j(g);O(y)||y.l(w)>0;)I-=v,R=l(I),y=R.j(g);x(R)&&(R=_),E=E.add(R),w=K(w,y)}return new H(E,w)}r.B=function(w){return ee(this,w).h},r.and=function(w){const g=Math.max(this.g.length,w.g.length),I=[];for(let v=0;v<g;v++)I[v]=this.i(v)&w.i(v);return new o(I,this.h&w.h)},r.or=function(w){const g=Math.max(this.g.length,w.g.length),I=[];for(let v=0;v<g;v++)I[v]=this.i(v)|w.i(v);return new o(I,this.h|w.h)},r.xor=function(w){const g=Math.max(this.g.length,w.g.length),I=[];for(let v=0;v<g;v++)I[v]=this.i(v)^w.i(v);return new o(I,this.h^w.h)};function oe(w){const g=w.g.length+1,I=[];for(let v=0;v<g;v++)I[v]=w.i(v)<<1|w.i(v-1)>>>31;return new o(I,w.h)}function te(w,g){const I=g>>5;g%=32;const v=w.g.length-I,E=[];for(let R=0;R<v;R++)E[R]=g>0?w.i(R+I)>>>g|w.i(R+I+1)<<32-g:w.i(R+I);return new o(E,w.h)}n.prototype.digest=n.prototype.A,n.prototype.reset=n.prototype.u,n.prototype.update=n.prototype.v,Nm=n,o.prototype.add=o.prototype.add,o.prototype.multiply=o.prototype.j,o.prototype.modulo=o.prototype.B,o.prototype.compare=o.prototype.l,o.prototype.toNumber=o.prototype.m,o.prototype.toString=o.prototype.toString,o.prototype.getBits=o.prototype.i,o.fromNumber=l,o.fromString=f,Vn=o}).apply(typeof Zd<"u"?Zd:typeof self<"u"?self:typeof window<"u"?window:{});var Oo=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{};/** @license
Copyright The Closure Library Authors.
SPDX-License-Identifier: Apache-2.0
*/var km,si,Dm,Ho,Au,Om,Lm,Mm;(function(){var r,e=Object.defineProperty;function t(a){a=[typeof globalThis=="object"&&globalThis,a,typeof window=="object"&&window,typeof self=="object"&&self,typeof Oo=="object"&&Oo];for(var h=0;h<a.length;++h){var d=a[h];if(d&&d.Math==Math)return d}throw Error("Cannot find global object")}var n=t(this);function s(a,h){if(h)e:{var d=n;a=a.split(".");for(var m=0;m<a.length-1;m++){var b=a[m];if(!(b in d))break e;d=d[b]}a=a[a.length-1],m=d[a],h=h(m),h!=m&&h!=null&&e(d,a,{configurable:!0,writable:!0,value:h})}}s("Symbol.dispose",function(a){return a||Symbol("Symbol.dispose")}),s("Array.prototype.values",function(a){return a||function(){return this[Symbol.iterator]()}}),s("Object.entries",function(a){return a||function(h){var d=[],m;for(m in h)Object.prototype.hasOwnProperty.call(h,m)&&d.push([m,h[m]]);return d}});/** @license

 Copyright The Closure Library Authors.
 SPDX-License-Identifier: Apache-2.0
*/var i=i||{},o=this||self;function c(a){var h=typeof a;return h=="object"&&a!=null||h=="function"}function u(a,h,d){return a.call.apply(a.bind,arguments)}function l(a,h,d){return l=u,l.apply(null,arguments)}function f(a,h){var d=Array.prototype.slice.call(arguments,1);return function(){var m=d.slice();return m.push.apply(m,arguments),a.apply(this,m)}}function p(a,h){function d(){}d.prototype=h.prototype,a.Z=h.prototype,a.prototype=new d,a.prototype.constructor=a,a.Ob=function(m,b,S){for(var F=Array(arguments.length-2),Z=2;Z<arguments.length;Z++)F[Z-2]=arguments[Z];return h.prototype[b].apply(m,F)}}var _=typeof AsyncContext<"u"&&typeof AsyncContext.Snapshot=="function"?a=>a&&AsyncContext.Snapshot.wrap(a):a=>a;function P(a){const h=a.length;if(h>0){const d=Array(h);for(let m=0;m<h;m++)d[m]=a[m];return d}return[]}function x(a,h){for(let m=1;m<arguments.length;m++){const b=arguments[m];var d=typeof b;if(d=d!="object"?d:b?Array.isArray(b)?"array":d:"null",d=="array"||d=="object"&&typeof b.length=="number"){d=a.length||0;const S=b.length||0;a.length=d+S;for(let F=0;F<S;F++)a[d+F]=b[F]}else a.push(b)}}class O{constructor(h,d){this.i=h,this.j=d,this.h=0,this.g=null}get(){let h;return this.h>0?(this.h--,h=this.g,this.g=h.next,h.next=null):h=this.i(),h}}function D(a){o.setTimeout(()=>{throw a},0)}function K(){var a=w;let h=null;return a.g&&(h=a.g,a.g=a.g.next,a.g||(a.h=null),h.next=null),h}class J{constructor(){this.h=this.g=null}add(h,d){const m=H.get();m.set(h,d),this.h?this.h.next=m:this.g=m,this.h=m}}var H=new O(()=>new ee,a=>a.reset());class ee{constructor(){this.next=this.g=this.h=null}set(h,d){this.h=h,this.g=d,this.next=null}reset(){this.next=this.g=this.h=null}}let oe,te=!1,w=new J,g=()=>{const a=Promise.resolve(void 0);oe=()=>{a.then(I)}};function I(){for(var a;a=K();){try{a.h.call(a.g)}catch(d){D(d)}var h=H;h.j(a),h.h<100&&(h.h++,a.next=h.g,h.g=a)}te=!1}function v(){this.u=this.u,this.C=this.C}v.prototype.u=!1,v.prototype.dispose=function(){this.u||(this.u=!0,this.N())},v.prototype[Symbol.dispose]=function(){this.dispose()},v.prototype.N=function(){if(this.C)for(;this.C.length;)this.C.shift()()};function E(a,h){this.type=a,this.g=this.target=h,this.defaultPrevented=!1}E.prototype.h=function(){this.defaultPrevented=!0};var R=function(){if(!o.addEventListener||!Object.defineProperty)return!1;var a=!1,h=Object.defineProperty({},"passive",{get:function(){a=!0}});try{const d=()=>{};o.addEventListener("test",d,h),o.removeEventListener("test",d,h)}catch{}return a}();function y(a){return/^[\s\xa0]*$/.test(a)}function Qe(a,h){E.call(this,a?a.type:""),this.relatedTarget=this.g=this.target=null,this.button=this.screenY=this.screenX=this.clientY=this.clientX=0,this.key="",this.metaKey=this.shiftKey=this.altKey=this.ctrlKey=!1,this.state=null,this.pointerId=0,this.pointerType="",this.i=null,a&&this.init(a,h)}p(Qe,E),Qe.prototype.init=function(a,h){const d=this.type=a.type,m=a.changedTouches&&a.changedTouches.length?a.changedTouches[0]:null;this.target=a.target||a.srcElement,this.g=h,h=a.relatedTarget,h||(d=="mouseover"?h=a.fromElement:d=="mouseout"&&(h=a.toElement)),this.relatedTarget=h,m?(this.clientX=m.clientX!==void 0?m.clientX:m.pageX,this.clientY=m.clientY!==void 0?m.clientY:m.pageY,this.screenX=m.screenX||0,this.screenY=m.screenY||0):(this.clientX=a.clientX!==void 0?a.clientX:a.pageX,this.clientY=a.clientY!==void 0?a.clientY:a.pageY,this.screenX=a.screenX||0,this.screenY=a.screenY||0),this.button=a.button,this.key=a.key||"",this.ctrlKey=a.ctrlKey,this.altKey=a.altKey,this.shiftKey=a.shiftKey,this.metaKey=a.metaKey,this.pointerId=a.pointerId||0,this.pointerType=a.pointerType,this.state=a.state,this.i=a,a.defaultPrevented&&Qe.Z.h.call(this)},Qe.prototype.h=function(){Qe.Z.h.call(this);const a=this.i;a.preventDefault?a.preventDefault():a.returnValue=!1};var Yn="closure_listenable_"+(Math.random()*1e6|0),tI=0;function nI(a,h,d,m,b){this.listener=a,this.proxy=null,this.src=h,this.type=d,this.capture=!!m,this.ha=b,this.key=++tI,this.da=this.fa=!1}function Io(a){a.da=!0,a.listener=null,a.proxy=null,a.src=null,a.ha=null}function wo(a,h,d){for(const m in a)h.call(d,a[m],m,a)}function rI(a,h){for(const d in a)h.call(void 0,a[d],d,a)}function Lh(a){const h={};for(const d in a)h[d]=a[d];return h}const Mh="constructor hasOwnProperty isPrototypeOf propertyIsEnumerable toLocaleString toString valueOf".split(" ");function Uh(a,h){let d,m;for(let b=1;b<arguments.length;b++){m=arguments[b];for(d in m)a[d]=m[d];for(let S=0;S<Mh.length;S++)d=Mh[S],Object.prototype.hasOwnProperty.call(m,d)&&(a[d]=m[d])}}function To(a){this.src=a,this.g={},this.h=0}To.prototype.add=function(a,h,d,m,b){const S=a.toString();a=this.g[S],a||(a=this.g[S]=[],this.h++);const F=Nc(a,h,m,b);return F>-1?(h=a[F],d||(h.fa=!1)):(h=new nI(h,this.src,S,!!m,b),h.fa=d,a.push(h)),h};function Cc(a,h){const d=h.type;if(d in a.g){var m=a.g[d],b=Array.prototype.indexOf.call(m,h,void 0),S;(S=b>=0)&&Array.prototype.splice.call(m,b,1),S&&(Io(h),a.g[d].length==0&&(delete a.g[d],a.h--))}}function Nc(a,h,d,m){for(let b=0;b<a.length;++b){const S=a[b];if(!S.da&&S.listener==h&&S.capture==!!d&&S.ha==m)return b}return-1}var kc="closure_lm_"+(Math.random()*1e6|0),Dc={};function Fh(a,h,d,m,b){if(Array.isArray(h)){for(let S=0;S<h.length;S++)Fh(a,h[S],d,m,b);return null}return d=$h(d),a&&a[Yn]?a.J(h,d,c(m)?!!m.capture:!1,b):sI(a,h,d,!1,m,b)}function sI(a,h,d,m,b,S){if(!h)throw Error("Invalid event type");const F=c(b)?!!b.capture:!!b;let Z=Lc(a);if(Z||(a[kc]=Z=new To(a)),d=Z.add(h,d,m,F,S),d.proxy)return d;if(m=iI(),d.proxy=m,m.src=a,m.listener=d,a.addEventListener)R||(b=F),b===void 0&&(b=!1),a.addEventListener(h.toString(),m,b);else if(a.attachEvent)a.attachEvent(qh(h.toString()),m);else if(a.addListener&&a.removeListener)a.addListener(m);else throw Error("addEventListener and attachEvent are unavailable.");return d}function iI(){function a(d){return h.call(a.src,a.listener,d)}const h=oI;return a}function Bh(a,h,d,m,b){if(Array.isArray(h))for(var S=0;S<h.length;S++)Bh(a,h[S],d,m,b);else m=c(m)?!!m.capture:!!m,d=$h(d),a&&a[Yn]?(a=a.i,S=String(h).toString(),S in a.g&&(h=a.g[S],d=Nc(h,d,m,b),d>-1&&(Io(h[d]),Array.prototype.splice.call(h,d,1),h.length==0&&(delete a.g[S],a.h--)))):a&&(a=Lc(a))&&(h=a.g[h.toString()],a=-1,h&&(a=Nc(h,d,m,b)),(d=a>-1?h[a]:null)&&Oc(d))}function Oc(a){if(typeof a!="number"&&a&&!a.da){var h=a.src;if(h&&h[Yn])Cc(h.i,a);else{var d=a.type,m=a.proxy;h.removeEventListener?h.removeEventListener(d,m,a.capture):h.detachEvent?h.detachEvent(qh(d),m):h.addListener&&h.removeListener&&h.removeListener(m),(d=Lc(h))?(Cc(d,a),d.h==0&&(d.src=null,h[kc]=null)):Io(a)}}}function qh(a){return a in Dc?Dc[a]:Dc[a]="on"+a}function oI(a,h){if(a.da)a=!0;else{h=new Qe(h,this);const d=a.listener,m=a.ha||a.src;a.fa&&Oc(a),a=d.call(m,h)}return a}function Lc(a){return a=a[kc],a instanceof To?a:null}var Mc="__closure_events_fn_"+(Math.random()*1e9>>>0);function $h(a){return typeof a=="function"?a:(a[Mc]||(a[Mc]=function(h){return a.handleEvent(h)}),a[Mc])}function Me(){v.call(this),this.i=new To(this),this.M=this,this.G=null}p(Me,v),Me.prototype[Yn]=!0,Me.prototype.removeEventListener=function(a,h,d,m){Bh(this,a,h,d,m)};function Ge(a,h){var d,m=a.G;if(m)for(d=[];m;m=m.G)d.push(m);if(a=a.M,m=h.type||h,typeof h=="string")h=new E(h,a);else if(h instanceof E)h.target=h.target||a;else{var b=h;h=new E(m,a),Uh(h,b)}b=!0;let S,F;if(d)for(F=d.length-1;F>=0;F--)S=h.g=d[F],b=Eo(S,m,!0,h)&&b;if(S=h.g=a,b=Eo(S,m,!0,h)&&b,b=Eo(S,m,!1,h)&&b,d)for(F=0;F<d.length;F++)S=h.g=d[F],b=Eo(S,m,!1,h)&&b}Me.prototype.N=function(){if(Me.Z.N.call(this),this.i){var a=this.i;for(const h in a.g){const d=a.g[h];for(let m=0;m<d.length;m++)Io(d[m]);delete a.g[h],a.h--}}this.G=null},Me.prototype.J=function(a,h,d,m){return this.i.add(String(a),h,!1,d,m)},Me.prototype.K=function(a,h,d,m){return this.i.add(String(a),h,!0,d,m)};function Eo(a,h,d,m){if(h=a.i.g[String(h)],!h)return!0;h=h.concat();let b=!0;for(let S=0;S<h.length;++S){const F=h[S];if(F&&!F.da&&F.capture==d){const Z=F.listener,ve=F.ha||F.src;F.fa&&Cc(a.i,F),b=Z.call(ve,m)!==!1&&b}}return b&&!m.defaultPrevented}function aI(a,h){if(typeof a!="function")if(a&&typeof a.handleEvent=="function")a=l(a.handleEvent,a);else throw Error("Invalid listener argument");return Number(h)>2147483647?-1:o.setTimeout(a,h||0)}function jh(a){a.g=aI(()=>{a.g=null,a.i&&(a.i=!1,jh(a))},a.l);const h=a.h;a.h=null,a.m.apply(null,h)}class cI extends v{constructor(h,d){super(),this.m=h,this.l=d,this.h=null,this.i=!1,this.g=null}j(h){this.h=arguments,this.g?this.i=!0:jh(this)}N(){super.N(),this.g&&(o.clearTimeout(this.g),this.g=null,this.i=!1,this.h=null)}}function Ls(a){v.call(this),this.h=a,this.g={}}p(Ls,v);var zh=[];function Gh(a){wo(a.g,function(h,d){this.g.hasOwnProperty(d)&&Oc(h)},a),a.g={}}Ls.prototype.N=function(){Ls.Z.N.call(this),Gh(this)},Ls.prototype.handleEvent=function(){throw Error("EventHandler.handleEvent not implemented")};var Uc=o.JSON.stringify,uI=o.JSON.parse,lI=class{stringify(a){return o.JSON.stringify(a,void 0)}parse(a){return o.JSON.parse(a,void 0)}};function Kh(){}function Hh(){}var Ms={OPEN:"a",hb:"b",ERROR:"c",tb:"d"};function Fc(){E.call(this,"d")}p(Fc,E);function Bc(){E.call(this,"c")}p(Bc,E);var Jn={},Wh=null;function vo(){return Wh=Wh||new Me}Jn.Ia="serverreachability";function Qh(a){E.call(this,Jn.Ia,a)}p(Qh,E);function Us(a){const h=vo();Ge(h,new Qh(h))}Jn.STAT_EVENT="statevent";function Yh(a,h){E.call(this,Jn.STAT_EVENT,a),this.stat=h}p(Yh,E);function Ke(a){const h=vo();Ge(h,new Yh(h,a))}Jn.Ja="timingevent";function Jh(a,h){E.call(this,Jn.Ja,a),this.size=h}p(Jh,E);function Fs(a,h){if(typeof a!="function")throw Error("Fn must not be null and must be a function");return o.setTimeout(function(){a()},h)}function Bs(){this.g=!0}Bs.prototype.ua=function(){this.g=!1};function hI(a,h,d,m,b,S){a.info(function(){if(a.g)if(S){var F="",Z=S.split("&");for(let he=0;he<Z.length;he++){var ve=Z[he].split("=");if(ve.length>1){const Se=ve[0];ve=ve[1];const Pt=Se.split("_");F=Pt.length>=2&&Pt[1]=="type"?F+(Se+"="+ve+"&"):F+(Se+"=redacted&")}}}else F=null;else F=S;return"XMLHTTP REQ ("+m+") [attempt "+b+"]: "+h+`
`+d+`
`+F})}function dI(a,h,d,m,b,S,F){a.info(function(){return"XMLHTTP RESP ("+m+") [ attempt "+b+"]: "+h+`
`+d+`
`+S+" "+F})}function Ur(a,h,d,m){a.info(function(){return"XMLHTTP TEXT ("+h+"): "+pI(a,d)+(m?" "+m:"")})}function fI(a,h){a.info(function(){return"TIMEOUT: "+h})}Bs.prototype.info=function(){};function pI(a,h){if(!a.g)return h;if(!h)return null;try{const S=JSON.parse(h);if(S){for(a=0;a<S.length;a++)if(Array.isArray(S[a])){var d=S[a];if(!(d.length<2)){var m=d[1];if(Array.isArray(m)&&!(m.length<1)){var b=m[0];if(b!="noop"&&b!="stop"&&b!="close")for(let F=1;F<m.length;F++)m[F]=""}}}}return Uc(S)}catch{return h}}var Ao={NO_ERROR:0,cb:1,qb:2,pb:3,kb:4,ob:5,rb:6,Ga:7,TIMEOUT:8,ub:9},Xh={ib:"complete",Fb:"success",ERROR:"error",Ga:"abort",xb:"ready",yb:"readystatechange",TIMEOUT:"timeout",sb:"incrementaldata",wb:"progress",lb:"downloadprogress",Nb:"uploadprogress"},Zh;function qc(){}p(qc,Kh),qc.prototype.g=function(){return new XMLHttpRequest},Zh=new qc;function qs(a){return encodeURIComponent(String(a))}function mI(a){var h=1;a=a.split(":");const d=[];for(;h>0&&a.length;)d.push(a.shift()),h--;return a.length&&d.push(a.join(":")),d}function fn(a,h,d,m){this.j=a,this.i=h,this.l=d,this.S=m||1,this.V=new Ls(this),this.H=45e3,this.J=null,this.o=!1,this.u=this.B=this.A=this.M=this.F=this.T=this.D=null,this.G=[],this.g=null,this.C=0,this.m=this.v=null,this.X=-1,this.K=!1,this.P=0,this.O=null,this.W=this.L=this.U=this.R=!1,this.h=new ed}function ed(){this.i=null,this.g="",this.h=!1}var td={},$c={};function jc(a,h,d){a.M=1,a.A=Ro(Rt(h)),a.u=d,a.R=!0,nd(a,null)}function nd(a,h){a.F=Date.now(),bo(a),a.B=Rt(a.A);var d=a.B,m=a.S;Array.isArray(m)||(m=[String(m)]),md(d.i,"t",m),a.C=0,d=a.j.L,a.h=new ed,a.g=kd(a.j,d?h:null,!a.u),a.P>0&&(a.O=new cI(l(a.Y,a,a.g),a.P)),h=a.V,d=a.g,m=a.ba;var b="readystatechange";Array.isArray(b)||(b&&(zh[0]=b.toString()),b=zh);for(let S=0;S<b.length;S++){const F=Fh(d,b[S],m||h.handleEvent,!1,h.h||h);if(!F)break;h.g[F.key]=F}h=a.J?Lh(a.J):{},a.u?(a.v||(a.v="POST"),h["Content-Type"]="application/x-www-form-urlencoded",a.g.ea(a.B,a.v,a.u,h)):(a.v="GET",a.g.ea(a.B,a.v,null,h)),Us(),hI(a.i,a.v,a.B,a.l,a.S,a.u)}fn.prototype.ba=function(a){a=a.target;const h=this.O;h&&gn(a)==3?h.j():this.Y(a)},fn.prototype.Y=function(a){try{if(a==this.g)e:{const Z=gn(this.g),ve=this.g.ya(),he=this.g.ca();if(!(Z<3)&&(Z!=3||this.g&&(this.h.h||this.g.la()||Ed(this.g)))){this.K||Z!=4||ve==7||(ve==8||he<=0?Us(3):Us(2)),zc(this);var h=this.g.ca();this.X=h;var d=gI(this);if(this.o=h==200,dI(this.i,this.v,this.B,this.l,this.S,Z,h),this.o){if(this.U&&!this.L){t:{if(this.g){var m,b=this.g;if((m=b.g?b.g.getResponseHeader("X-HTTP-Initial-Response"):null)&&!y(m)){var S=m;break t}}S=null}if(a=S)Ur(this.i,this.l,a,"Initial handshake response via X-HTTP-Initial-Response"),this.L=!0,Gc(this,a);else{this.o=!1,this.m=3,Ke(12),Xn(this),$s(this);break e}}if(this.R){a=!0;let Se;for(;!this.K&&this.C<d.length;)if(Se=_I(this,d),Se==$c){Z==4&&(this.m=4,Ke(14),a=!1),Ur(this.i,this.l,null,"[Incomplete Response]");break}else if(Se==td){this.m=4,Ke(15),Ur(this.i,this.l,d,"[Invalid Chunk]"),a=!1;break}else Ur(this.i,this.l,Se,null),Gc(this,Se);if(rd(this)&&this.C!=0&&(this.h.g=this.h.g.slice(this.C),this.C=0),Z!=4||d.length!=0||this.h.h||(this.m=1,Ke(16),a=!1),this.o=this.o&&a,!a)Ur(this.i,this.l,d,"[Invalid Chunked Response]"),Xn(this),$s(this);else if(d.length>0&&!this.W){this.W=!0;var F=this.j;F.g==this&&F.aa&&!F.P&&(F.j.info("Great, no buffering proxy detected. Bytes received: "+d.length),Zc(F),F.P=!0,Ke(11))}}else Ur(this.i,this.l,d,null),Gc(this,d);Z==4&&Xn(this),this.o&&!this.K&&(Z==4?Vd(this.j,this):(this.o=!1,bo(this)))}else CI(this.g),h==400&&d.indexOf("Unknown SID")>0?(this.m=3,Ke(12)):(this.m=0,Ke(13)),Xn(this),$s(this)}}}catch{}finally{}};function gI(a){if(!rd(a))return a.g.la();const h=Ed(a.g);if(h==="")return"";let d="";const m=h.length,b=gn(a.g)==4;if(!a.h.i){if(typeof TextDecoder>"u")return Xn(a),$s(a),"";a.h.i=new o.TextDecoder}for(let S=0;S<m;S++)a.h.h=!0,d+=a.h.i.decode(h[S],{stream:!(b&&S==m-1)});return h.length=0,a.h.g+=d,a.C=0,a.h.g}function rd(a){return a.g?a.v=="GET"&&a.M!=2&&a.j.Aa:!1}function _I(a,h){var d=a.C,m=h.indexOf(`
`,d);return m==-1?$c:(d=Number(h.substring(d,m)),isNaN(d)?td:(m+=1,m+d>h.length?$c:(h=h.slice(m,m+d),a.C=m+d,h)))}fn.prototype.cancel=function(){this.K=!0,Xn(this)};function bo(a){a.T=Date.now()+a.H,sd(a,a.H)}function sd(a,h){if(a.D!=null)throw Error("WatchDog timer not null");a.D=Fs(l(a.aa,a),h)}function zc(a){a.D&&(o.clearTimeout(a.D),a.D=null)}fn.prototype.aa=function(){this.D=null;const a=Date.now();a-this.T>=0?(fI(this.i,this.B),this.M!=2&&(Us(),Ke(17)),Xn(this),this.m=2,$s(this)):sd(this,this.T-a)};function $s(a){a.j.I==0||a.K||Vd(a.j,a)}function Xn(a){zc(a);var h=a.O;h&&typeof h.dispose=="function"&&h.dispose(),a.O=null,Gh(a.V),a.g&&(h=a.g,a.g=null,h.abort(),h.dispose())}function Gc(a,h){try{var d=a.j;if(d.I!=0&&(d.g==a||Kc(d.h,a))){if(!a.L&&Kc(d.h,a)&&d.I==3){try{var m=d.Ba.g.parse(h)}catch{m=null}if(Array.isArray(m)&&m.length==3){var b=m;if(b[0]==0){e:if(!d.v){if(d.g)if(d.g.F+3e3<a.F)Co(d),Vo(d);else break e;Xc(d),Ke(18)}}else d.xa=b[1],0<d.xa-d.K&&b[2]<37500&&d.F&&d.A==0&&!d.C&&(d.C=Fs(l(d.Va,d),6e3));ad(d.h)<=1&&d.ta&&(d.ta=void 0)}else er(d,11)}else if((a.L||d.g==a)&&Co(d),!y(h))for(b=d.Ba.g.parse(h),h=0;h<b.length;h++){let he=b[h];const Se=he[0];if(!(Se<=d.K))if(d.K=Se,he=he[1],d.I==2)if(he[0]=="c"){d.M=he[1],d.ba=he[2];const Pt=he[3];Pt!=null&&(d.ka=Pt,d.j.info("VER="+d.ka));const tr=he[4];tr!=null&&(d.za=tr,d.j.info("SVER="+d.za));const _n=he[5];_n!=null&&typeof _n=="number"&&_n>0&&(m=1.5*_n,d.O=m,d.j.info("backChannelRequestTimeoutMs_="+m)),m=d;const yn=a.g;if(yn){const ko=yn.g?yn.g.getResponseHeader("X-Client-Wire-Protocol"):null;if(ko){var S=m.h;S.g||ko.indexOf("spdy")==-1&&ko.indexOf("quic")==-1&&ko.indexOf("h2")==-1||(S.j=S.l,S.g=new Set,S.h&&(Hc(S,S.h),S.h=null))}if(m.G){const eu=yn.g?yn.g.getResponseHeader("X-HTTP-Session-Id"):null;eu&&(m.wa=eu,pe(m.J,m.G,eu))}}d.I=3,d.l&&d.l.ra(),d.aa&&(d.T=Date.now()-a.F,d.j.info("Handshake RTT: "+d.T+"ms")),m=d;var F=a;if(m.na=Nd(m,m.L?m.ba:null,m.W),F.L){cd(m.h,F);var Z=F,ve=m.O;ve&&(Z.H=ve),Z.D&&(zc(Z),bo(Z)),m.g=F}else Pd(m);d.i.length>0&&xo(d)}else he[0]!="stop"&&he[0]!="close"||er(d,7);else d.I==3&&(he[0]=="stop"||he[0]=="close"?he[0]=="stop"?er(d,7):Jc(d):he[0]!="noop"&&d.l&&d.l.qa(he),d.A=0)}}Us(4)}catch{}}var yI=class{constructor(a,h){this.g=a,this.map=h}};function id(a){this.l=a||10,o.PerformanceNavigationTiming?(a=o.performance.getEntriesByType("navigation"),a=a.length>0&&(a[0].nextHopProtocol=="hq"||a[0].nextHopProtocol=="h2")):a=!!(o.chrome&&o.chrome.loadTimes&&o.chrome.loadTimes()&&o.chrome.loadTimes().wasFetchedViaSpdy),this.j=a?this.l:1,this.g=null,this.j>1&&(this.g=new Set),this.h=null,this.i=[]}function od(a){return a.h?!0:a.g?a.g.size>=a.j:!1}function ad(a){return a.h?1:a.g?a.g.size:0}function Kc(a,h){return a.h?a.h==h:a.g?a.g.has(h):!1}function Hc(a,h){a.g?a.g.add(h):a.h=h}function cd(a,h){a.h&&a.h==h?a.h=null:a.g&&a.g.has(h)&&a.g.delete(h)}id.prototype.cancel=function(){if(this.i=ud(this),this.h)this.h.cancel(),this.h=null;else if(this.g&&this.g.size!==0){for(const a of this.g.values())a.cancel();this.g.clear()}};function ud(a){if(a.h!=null)return a.i.concat(a.h.G);if(a.g!=null&&a.g.size!==0){let h=a.i;for(const d of a.g.values())h=h.concat(d.G);return h}return P(a.i)}var ld=RegExp("^(?:([^:/?#.]+):)?(?://(?:([^\\\\/?#]*)@)?([^\\\\/?#]*?)(?::([0-9]+))?(?=[\\\\/?#]|$))?([^?#]+)?(?:\\?([^#]*))?(?:#([\\s\\S]*))?$");function II(a,h){if(a){a=a.split("&");for(let d=0;d<a.length;d++){const m=a[d].indexOf("=");let b,S=null;m>=0?(b=a[d].substring(0,m),S=a[d].substring(m+1)):b=a[d],h(b,S?decodeURIComponent(S.replace(/\+/g," ")):"")}}}function pn(a){this.g=this.o=this.j="",this.u=null,this.m=this.h="",this.l=!1;let h;a instanceof pn?(this.l=a.l,js(this,a.j),this.o=a.o,this.g=a.g,zs(this,a.u),this.h=a.h,Wc(this,gd(a.i)),this.m=a.m):a&&(h=String(a).match(ld))?(this.l=!1,js(this,h[1]||"",!0),this.o=Gs(h[2]||""),this.g=Gs(h[3]||"",!0),zs(this,h[4]),this.h=Gs(h[5]||"",!0),Wc(this,h[6]||"",!0),this.m=Gs(h[7]||"")):(this.l=!1,this.i=new Hs(null,this.l))}pn.prototype.toString=function(){const a=[];var h=this.j;h&&a.push(Ks(h,hd,!0),":");var d=this.g;return(d||h=="file")&&(a.push("//"),(h=this.o)&&a.push(Ks(h,hd,!0),"@"),a.push(qs(d).replace(/%25([0-9a-fA-F]{2})/g,"%$1")),d=this.u,d!=null&&a.push(":",String(d))),(d=this.h)&&(this.g&&d.charAt(0)!="/"&&a.push("/"),a.push(Ks(d,d.charAt(0)=="/"?EI:TI,!0))),(d=this.i.toString())&&a.push("?",d),(d=this.m)&&a.push("#",Ks(d,AI)),a.join("")},pn.prototype.resolve=function(a){const h=Rt(this);let d=!!a.j;d?js(h,a.j):d=!!a.o,d?h.o=a.o:d=!!a.g,d?h.g=a.g:d=a.u!=null;var m=a.h;if(d)zs(h,a.u);else if(d=!!a.h){if(m.charAt(0)!="/")if(this.g&&!this.h)m="/"+m;else{var b=h.h.lastIndexOf("/");b!=-1&&(m=h.h.slice(0,b+1)+m)}if(b=m,b==".."||b==".")m="";else if(b.indexOf("./")!=-1||b.indexOf("/.")!=-1){m=b.lastIndexOf("/",0)==0,b=b.split("/");const S=[];for(let F=0;F<b.length;){const Z=b[F++];Z=="."?m&&F==b.length&&S.push(""):Z==".."?((S.length>1||S.length==1&&S[0]!="")&&S.pop(),m&&F==b.length&&S.push("")):(S.push(Z),m=!0)}m=S.join("/")}else m=b}return d?h.h=m:d=a.i.toString()!=="",d?Wc(h,gd(a.i)):d=!!a.m,d&&(h.m=a.m),h};function Rt(a){return new pn(a)}function js(a,h,d){a.j=d?Gs(h,!0):h,a.j&&(a.j=a.j.replace(/:$/,""))}function zs(a,h){if(h){if(h=Number(h),isNaN(h)||h<0)throw Error("Bad port number "+h);a.u=h}else a.u=null}function Wc(a,h,d){h instanceof Hs?(a.i=h,bI(a.i,a.l)):(d||(h=Ks(h,vI)),a.i=new Hs(h,a.l))}function pe(a,h,d){a.i.set(h,d)}function Ro(a){return pe(a,"zx",Math.floor(Math.random()*2147483648).toString(36)+Math.abs(Math.floor(Math.random()*2147483648)^Date.now()).toString(36)),a}function Gs(a,h){return a?h?decodeURI(a.replace(/%25/g,"%2525")):decodeURIComponent(a):""}function Ks(a,h,d){return typeof a=="string"?(a=encodeURI(a).replace(h,wI),d&&(a=a.replace(/%25([0-9a-fA-F]{2})/g,"%$1")),a):null}function wI(a){return a=a.charCodeAt(0),"%"+(a>>4&15).toString(16)+(a&15).toString(16)}var hd=/[#\/\?@]/g,TI=/[#\?:]/g,EI=/[#\?]/g,vI=/[#\?@]/g,AI=/#/g;function Hs(a,h){this.h=this.g=null,this.i=a||null,this.j=!!h}function Zn(a){a.g||(a.g=new Map,a.h=0,a.i&&II(a.i,function(h,d){a.add(decodeURIComponent(h.replace(/\+/g," ")),d)}))}r=Hs.prototype,r.add=function(a,h){Zn(this),this.i=null,a=Fr(this,a);let d=this.g.get(a);return d||this.g.set(a,d=[]),d.push(h),this.h+=1,this};function dd(a,h){Zn(a),h=Fr(a,h),a.g.has(h)&&(a.i=null,a.h-=a.g.get(h).length,a.g.delete(h))}function fd(a,h){return Zn(a),h=Fr(a,h),a.g.has(h)}r.forEach=function(a,h){Zn(this),this.g.forEach(function(d,m){d.forEach(function(b){a.call(h,b,m,this)},this)},this)};function pd(a,h){Zn(a);let d=[];if(typeof h=="string")fd(a,h)&&(d=d.concat(a.g.get(Fr(a,h))));else for(a=Array.from(a.g.values()),h=0;h<a.length;h++)d=d.concat(a[h]);return d}r.set=function(a,h){return Zn(this),this.i=null,a=Fr(this,a),fd(this,a)&&(this.h-=this.g.get(a).length),this.g.set(a,[h]),this.h+=1,this},r.get=function(a,h){return a?(a=pd(this,a),a.length>0?String(a[0]):h):h};function md(a,h,d){dd(a,h),d.length>0&&(a.i=null,a.g.set(Fr(a,h),P(d)),a.h+=d.length)}r.toString=function(){if(this.i)return this.i;if(!this.g)return"";const a=[],h=Array.from(this.g.keys());for(let m=0;m<h.length;m++){var d=h[m];const b=qs(d);d=pd(this,d);for(let S=0;S<d.length;S++){let F=b;d[S]!==""&&(F+="="+qs(d[S])),a.push(F)}}return this.i=a.join("&")};function gd(a){const h=new Hs;return h.i=a.i,a.g&&(h.g=new Map(a.g),h.h=a.h),h}function Fr(a,h){return h=String(h),a.j&&(h=h.toLowerCase()),h}function bI(a,h){h&&!a.j&&(Zn(a),a.i=null,a.g.forEach(function(d,m){const b=m.toLowerCase();m!=b&&(dd(this,m),md(this,b,d))},a)),a.j=h}function RI(a,h){const d=new Bs;if(o.Image){const m=new Image;m.onload=f(mn,d,"TestLoadImage: loaded",!0,h,m),m.onerror=f(mn,d,"TestLoadImage: error",!1,h,m),m.onabort=f(mn,d,"TestLoadImage: abort",!1,h,m),m.ontimeout=f(mn,d,"TestLoadImage: timeout",!1,h,m),o.setTimeout(function(){m.ontimeout&&m.ontimeout()},1e4),m.src=a}else h(!1)}function PI(a,h){const d=new Bs,m=new AbortController,b=setTimeout(()=>{m.abort(),mn(d,"TestPingServer: timeout",!1,h)},1e4);fetch(a,{signal:m.signal}).then(S=>{clearTimeout(b),S.ok?mn(d,"TestPingServer: ok",!0,h):mn(d,"TestPingServer: server error",!1,h)}).catch(()=>{clearTimeout(b),mn(d,"TestPingServer: error",!1,h)})}function mn(a,h,d,m,b){try{b&&(b.onload=null,b.onerror=null,b.onabort=null,b.ontimeout=null),m(d)}catch{}}function SI(){this.g=new lI}function Qc(a){this.i=a.Sb||null,this.h=a.ab||!1}p(Qc,Kh),Qc.prototype.g=function(){return new Po(this.i,this.h)};function Po(a,h){Me.call(this),this.H=a,this.o=h,this.m=void 0,this.status=this.readyState=0,this.responseType=this.responseText=this.response=this.statusText="",this.onreadystatechange=null,this.A=new Headers,this.h=null,this.F="GET",this.D="",this.g=!1,this.B=this.j=this.l=null,this.v=new AbortController}p(Po,Me),r=Po.prototype,r.open=function(a,h){if(this.readyState!=0)throw this.abort(),Error("Error reopening a connection");this.F=a,this.D=h,this.readyState=1,Qs(this)},r.send=function(a){if(this.readyState!=1)throw this.abort(),Error("need to call open() first. ");if(this.v.signal.aborted)throw this.abort(),Error("Request was aborted.");this.g=!0;const h={headers:this.A,method:this.F,credentials:this.m,cache:void 0,signal:this.v.signal};a&&(h.body=a),(this.H||o).fetch(new Request(this.D,h)).then(this.Pa.bind(this),this.ga.bind(this))},r.abort=function(){this.response=this.responseText="",this.A=new Headers,this.status=0,this.v.abort(),this.j&&this.j.cancel("Request was aborted.").catch(()=>{}),this.readyState>=1&&this.g&&this.readyState!=4&&(this.g=!1,Ws(this)),this.readyState=0},r.Pa=function(a){if(this.g&&(this.l=a,this.h||(this.status=this.l.status,this.statusText=this.l.statusText,this.h=a.headers,this.readyState=2,Qs(this)),this.g&&(this.readyState=3,Qs(this),this.g)))if(this.responseType==="arraybuffer")a.arrayBuffer().then(this.Na.bind(this),this.ga.bind(this));else if(typeof o.ReadableStream<"u"&&"body"in a){if(this.j=a.body.getReader(),this.o){if(this.responseType)throw Error('responseType must be empty for "streamBinaryChunks" mode responses.');this.response=[]}else this.response=this.responseText="",this.B=new TextDecoder;_d(this)}else a.text().then(this.Oa.bind(this),this.ga.bind(this))};function _d(a){a.j.read().then(a.Ma.bind(a)).catch(a.ga.bind(a))}r.Ma=function(a){if(this.g){if(this.o&&a.value)this.response.push(a.value);else if(!this.o){var h=a.value?a.value:new Uint8Array(0);(h=this.B.decode(h,{stream:!a.done}))&&(this.response=this.responseText+=h)}a.done?Ws(this):Qs(this),this.readyState==3&&_d(this)}},r.Oa=function(a){this.g&&(this.response=this.responseText=a,Ws(this))},r.Na=function(a){this.g&&(this.response=a,Ws(this))},r.ga=function(){this.g&&Ws(this)};function Ws(a){a.readyState=4,a.l=null,a.j=null,a.B=null,Qs(a)}r.setRequestHeader=function(a,h){this.A.append(a,h)},r.getResponseHeader=function(a){return this.h&&this.h.get(a.toLowerCase())||""},r.getAllResponseHeaders=function(){if(!this.h)return"";const a=[],h=this.h.entries();for(var d=h.next();!d.done;)d=d.value,a.push(d[0]+": "+d[1]),d=h.next();return a.join(`\r
`)};function Qs(a){a.onreadystatechange&&a.onreadystatechange.call(a)}Object.defineProperty(Po.prototype,"withCredentials",{get:function(){return this.m==="include"},set:function(a){this.m=a?"include":"same-origin"}});function yd(a){let h="";return wo(a,function(d,m){h+=m,h+=":",h+=d,h+=`\r
`}),h}function Yc(a,h,d){e:{for(m in d){var m=!1;break e}m=!0}m||(d=yd(d),typeof a=="string"?d!=null&&qs(d):pe(a,h,d))}function me(a){Me.call(this),this.headers=new Map,this.L=a||null,this.h=!1,this.g=null,this.D="",this.o=0,this.l="",this.j=this.B=this.v=this.A=!1,this.m=null,this.F="",this.H=!1}p(me,Me);var VI=/^https?$/i,xI=["POST","PUT"];r=me.prototype,r.Fa=function(a){this.H=a},r.ea=function(a,h,d,m){if(this.g)throw Error("[goog.net.XhrIo] Object is active with another request="+this.D+"; newUri="+a);h=h?h.toUpperCase():"GET",this.D=a,this.l="",this.o=0,this.A=!1,this.h=!0,this.g=this.L?this.L.g():Zh.g(),this.g.onreadystatechange=_(l(this.Ca,this));try{this.B=!0,this.g.open(h,String(a),!0),this.B=!1}catch(S){Id(this,S);return}if(a=d||"",d=new Map(this.headers),m)if(Object.getPrototypeOf(m)===Object.prototype)for(var b in m)d.set(b,m[b]);else if(typeof m.keys=="function"&&typeof m.get=="function")for(const S of m.keys())d.set(S,m.get(S));else throw Error("Unknown input type for opt_headers: "+String(m));m=Array.from(d.keys()).find(S=>S.toLowerCase()=="content-type"),b=o.FormData&&a instanceof o.FormData,!(Array.prototype.indexOf.call(xI,h,void 0)>=0)||m||b||d.set("Content-Type","application/x-www-form-urlencoded;charset=utf-8");for(const[S,F]of d)this.g.setRequestHeader(S,F);this.F&&(this.g.responseType=this.F),"withCredentials"in this.g&&this.g.withCredentials!==this.H&&(this.g.withCredentials=this.H);try{this.m&&(clearTimeout(this.m),this.m=null),this.v=!0,this.g.send(a),this.v=!1}catch(S){Id(this,S)}};function Id(a,h){a.h=!1,a.g&&(a.j=!0,a.g.abort(),a.j=!1),a.l=h,a.o=5,wd(a),So(a)}function wd(a){a.A||(a.A=!0,Ge(a,"complete"),Ge(a,"error"))}r.abort=function(a){this.g&&this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1,this.o=a||7,Ge(this,"complete"),Ge(this,"abort"),So(this))},r.N=function(){this.g&&(this.h&&(this.h=!1,this.j=!0,this.g.abort(),this.j=!1),So(this,!0)),me.Z.N.call(this)},r.Ca=function(){this.u||(this.B||this.v||this.j?Td(this):this.Xa())},r.Xa=function(){Td(this)};function Td(a){if(a.h&&typeof i<"u"){if(a.v&&gn(a)==4)setTimeout(a.Ca.bind(a),0);else if(Ge(a,"readystatechange"),gn(a)==4){a.h=!1;try{const S=a.ca();e:switch(S){case 200:case 201:case 202:case 204:case 206:case 304:case 1223:var h=!0;break e;default:h=!1}var d;if(!(d=h)){var m;if(m=S===0){let F=String(a.D).match(ld)[1]||null;!F&&o.self&&o.self.location&&(F=o.self.location.protocol.slice(0,-1)),m=!VI.test(F?F.toLowerCase():"")}d=m}if(d)Ge(a,"complete"),Ge(a,"success");else{a.o=6;try{var b=gn(a)>2?a.g.statusText:""}catch{b=""}a.l=b+" ["+a.ca()+"]",wd(a)}}finally{So(a)}}}}function So(a,h){if(a.g){a.m&&(clearTimeout(a.m),a.m=null);const d=a.g;a.g=null,h||Ge(a,"ready");try{d.onreadystatechange=null}catch{}}}r.isActive=function(){return!!this.g};function gn(a){return a.g?a.g.readyState:0}r.ca=function(){try{return gn(this)>2?this.g.status:-1}catch{return-1}},r.la=function(){try{return this.g?this.g.responseText:""}catch{return""}},r.La=function(a){if(this.g){var h=this.g.responseText;return a&&h.indexOf(a)==0&&(h=h.substring(a.length)),uI(h)}};function Ed(a){try{if(!a.g)return null;if("response"in a.g)return a.g.response;switch(a.F){case"":case"text":return a.g.responseText;case"arraybuffer":if("mozResponseArrayBuffer"in a.g)return a.g.mozResponseArrayBuffer}return null}catch{return null}}function CI(a){const h={};a=(a.g&&gn(a)>=2&&a.g.getAllResponseHeaders()||"").split(`\r
`);for(let m=0;m<a.length;m++){if(y(a[m]))continue;var d=mI(a[m]);const b=d[0];if(d=d[1],typeof d!="string")continue;d=d.trim();const S=h[b]||[];h[b]=S,S.push(d)}rI(h,function(m){return m.join(", ")})}r.ya=function(){return this.o},r.Ha=function(){return typeof this.l=="string"?this.l:String(this.l)};function Ys(a,h,d){return d&&d.internalChannelParams&&d.internalChannelParams[a]||h}function vd(a){this.za=0,this.i=[],this.j=new Bs,this.ba=this.na=this.J=this.W=this.g=this.wa=this.G=this.H=this.u=this.U=this.o=null,this.Ya=this.V=0,this.Sa=Ys("failFast",!1,a),this.F=this.C=this.v=this.m=this.l=null,this.X=!0,this.xa=this.K=-1,this.Y=this.A=this.D=0,this.Qa=Ys("baseRetryDelayMs",5e3,a),this.Za=Ys("retryDelaySeedMs",1e4,a),this.Ta=Ys("forwardChannelMaxRetries",2,a),this.va=Ys("forwardChannelRequestTimeoutMs",2e4,a),this.ma=a&&a.xmlHttpFactory||void 0,this.Ua=a&&a.Rb||void 0,this.Aa=a&&a.useFetchStreams||!1,this.O=void 0,this.L=a&&a.supportsCrossDomainXhr||!1,this.M="",this.h=new id(a&&a.concurrentRequestLimit),this.Ba=new SI,this.S=a&&a.fastHandshake||!1,this.R=a&&a.encodeInitMessageHeaders||!1,this.S&&this.R&&(this.R=!1),this.Ra=a&&a.Pb||!1,a&&a.ua&&this.j.ua(),a&&a.forceLongPolling&&(this.X=!1),this.aa=!this.S&&this.X&&a&&a.detectBufferingProxy||!1,this.ia=void 0,a&&a.longPollingTimeout&&a.longPollingTimeout>0&&(this.ia=a.longPollingTimeout),this.ta=void 0,this.T=0,this.P=!1,this.ja=this.B=null}r=vd.prototype,r.ka=8,r.I=1,r.connect=function(a,h,d,m){Ke(0),this.W=a,this.H=h||{},d&&m!==void 0&&(this.H.OSID=d,this.H.OAID=m),this.F=this.X,this.J=Nd(this,null,this.W),xo(this)};function Jc(a){if(Ad(a),a.I==3){var h=a.V++,d=Rt(a.J);if(pe(d,"SID",a.M),pe(d,"RID",h),pe(d,"TYPE","terminate"),Js(a,d),h=new fn(a,a.j,h),h.M=2,h.A=Ro(Rt(d)),d=!1,o.navigator&&o.navigator.sendBeacon)try{d=o.navigator.sendBeacon(h.A.toString(),"")}catch{}!d&&o.Image&&(new Image().src=h.A,d=!0),d||(h.g=kd(h.j,null),h.g.ea(h.A)),h.F=Date.now(),bo(h)}Cd(a)}function Vo(a){a.g&&(Zc(a),a.g.cancel(),a.g=null)}function Ad(a){Vo(a),a.v&&(o.clearTimeout(a.v),a.v=null),Co(a),a.h.cancel(),a.m&&(typeof a.m=="number"&&o.clearTimeout(a.m),a.m=null)}function xo(a){if(!od(a.h)&&!a.m){a.m=!0;var h=a.Ea;oe||g(),te||(oe(),te=!0),w.add(h,a),a.D=0}}function NI(a,h){return ad(a.h)>=a.h.j-(a.m?1:0)?!1:a.m?(a.i=h.G.concat(a.i),!0):a.I==1||a.I==2||a.D>=(a.Sa?0:a.Ta)?!1:(a.m=Fs(l(a.Ea,a,h),xd(a,a.D)),a.D++,!0)}r.Ea=function(a){if(this.m)if(this.m=null,this.I==1){if(!a){this.V=Math.floor(Math.random()*1e5),a=this.V++;const b=new fn(this,this.j,a);let S=this.o;if(this.U&&(S?(S=Lh(S),Uh(S,this.U)):S=this.U),this.u!==null||this.R||(b.J=S,S=null),this.S)e:{for(var h=0,d=0;d<this.i.length;d++){t:{var m=this.i[d];if("__data__"in m.map&&(m=m.map.__data__,typeof m=="string")){m=m.length;break t}m=void 0}if(m===void 0)break;if(h+=m,h>4096){h=d;break e}if(h===4096||d===this.i.length-1){h=d+1;break e}}h=1e3}else h=1e3;h=Rd(this,b,h),d=Rt(this.J),pe(d,"RID",a),pe(d,"CVER",22),this.G&&pe(d,"X-HTTP-Session-Id",this.G),Js(this,d),S&&(this.R?h="headers="+qs(yd(S))+"&"+h:this.u&&Yc(d,this.u,S)),Hc(this.h,b),this.Ra&&pe(d,"TYPE","init"),this.S?(pe(d,"$req",h),pe(d,"SID","null"),b.U=!0,jc(b,d,null)):jc(b,d,h),this.I=2}}else this.I==3&&(a?bd(this,a):this.i.length==0||od(this.h)||bd(this))};function bd(a,h){var d;h?d=h.l:d=a.V++;const m=Rt(a.J);pe(m,"SID",a.M),pe(m,"RID",d),pe(m,"AID",a.K),Js(a,m),a.u&&a.o&&Yc(m,a.u,a.o),d=new fn(a,a.j,d,a.D+1),a.u===null&&(d.J=a.o),h&&(a.i=h.G.concat(a.i)),h=Rd(a,d,1e3),d.H=Math.round(a.va*.5)+Math.round(a.va*.5*Math.random()),Hc(a.h,d),jc(d,m,h)}function Js(a,h){a.H&&wo(a.H,function(d,m){pe(h,m,d)}),a.l&&wo({},function(d,m){pe(h,m,d)})}function Rd(a,h,d){d=Math.min(a.i.length,d);const m=a.l?l(a.l.Ka,a.l,a):null;e:{var b=a.i;let Z=-1;for(;;){const ve=["count="+d];Z==-1?d>0?(Z=b[0].g,ve.push("ofs="+Z)):Z=0:ve.push("ofs="+Z);let he=!0;for(let Se=0;Se<d;Se++){var S=b[Se].g;const Pt=b[Se].map;if(S-=Z,S<0)Z=Math.max(0,b[Se].g-100),he=!1;else try{S="req"+S+"_"||"";try{var F=Pt instanceof Map?Pt:Object.entries(Pt);for(const[tr,_n]of F){let yn=_n;c(_n)&&(yn=Uc(_n)),ve.push(S+tr+"="+encodeURIComponent(yn))}}catch(tr){throw ve.push(S+"type="+encodeURIComponent("_badmap")),tr}}catch{m&&m(Pt)}}if(he){F=ve.join("&");break e}}F=void 0}return a=a.i.splice(0,d),h.G=a,F}function Pd(a){if(!a.g&&!a.v){a.Y=1;var h=a.Da;oe||g(),te||(oe(),te=!0),w.add(h,a),a.A=0}}function Xc(a){return a.g||a.v||a.A>=3?!1:(a.Y++,a.v=Fs(l(a.Da,a),xd(a,a.A)),a.A++,!0)}r.Da=function(){if(this.v=null,Sd(this),this.aa&&!(this.P||this.g==null||this.T<=0)){var a=4*this.T;this.j.info("BP detection timer enabled: "+a),this.B=Fs(l(this.Wa,this),a)}},r.Wa=function(){this.B&&(this.B=null,this.j.info("BP detection timeout reached."),this.j.info("Buffering proxy detected and switch to long-polling!"),this.F=!1,this.P=!0,Ke(10),Vo(this),Sd(this))};function Zc(a){a.B!=null&&(o.clearTimeout(a.B),a.B=null)}function Sd(a){a.g=new fn(a,a.j,"rpc",a.Y),a.u===null&&(a.g.J=a.o),a.g.P=0;var h=Rt(a.na);pe(h,"RID","rpc"),pe(h,"SID",a.M),pe(h,"AID",a.K),pe(h,"CI",a.F?"0":"1"),!a.F&&a.ia&&pe(h,"TO",a.ia),pe(h,"TYPE","xmlhttp"),Js(a,h),a.u&&a.o&&Yc(h,a.u,a.o),a.O&&(a.g.H=a.O);var d=a.g;a=a.ba,d.M=1,d.A=Ro(Rt(h)),d.u=null,d.R=!0,nd(d,a)}r.Va=function(){this.C!=null&&(this.C=null,Vo(this),Xc(this),Ke(19))};function Co(a){a.C!=null&&(o.clearTimeout(a.C),a.C=null)}function Vd(a,h){var d=null;if(a.g==h){Co(a),Zc(a),a.g=null;var m=2}else if(Kc(a.h,h))d=h.G,cd(a.h,h),m=1;else return;if(a.I!=0){if(h.o)if(m==1){d=h.u?h.u.length:0,h=Date.now()-h.F;var b=a.D;m=vo(),Ge(m,new Jh(m,d)),xo(a)}else Pd(a);else if(b=h.m,b==3||b==0&&h.X>0||!(m==1&&NI(a,h)||m==2&&Xc(a)))switch(d&&d.length>0&&(h=a.h,h.i=h.i.concat(d)),b){case 1:er(a,5);break;case 4:er(a,10);break;case 3:er(a,6);break;default:er(a,2)}}}function xd(a,h){let d=a.Qa+Math.floor(Math.random()*a.Za);return a.isActive()||(d*=2),d*h}function er(a,h){if(a.j.info("Error code "+h),h==2){var d=l(a.bb,a),m=a.Ua;const b=!m;m=new pn(m||"//www.google.com/images/cleardot.gif"),o.location&&o.location.protocol=="http"||js(m,"https"),Ro(m),b?RI(m.toString(),d):PI(m.toString(),d)}else Ke(2);a.I=0,a.l&&a.l.pa(h),Cd(a),Ad(a)}r.bb=function(a){a?(this.j.info("Successfully pinged google.com"),Ke(2)):(this.j.info("Failed to ping google.com"),Ke(1))};function Cd(a){if(a.I=0,a.ja=[],a.l){const h=ud(a.h);(h.length!=0||a.i.length!=0)&&(x(a.ja,h),x(a.ja,a.i),a.h.i.length=0,P(a.i),a.i.length=0),a.l.oa()}}function Nd(a,h,d){var m=d instanceof pn?Rt(d):new pn(d);if(m.g!="")h&&(m.g=h+"."+m.g),zs(m,m.u);else{var b=o.location;m=b.protocol,h=h?h+"."+b.hostname:b.hostname,b=+b.port;const S=new pn(null);m&&js(S,m),h&&(S.g=h),b&&zs(S,b),d&&(S.h=d),m=S}return d=a.G,h=a.wa,d&&h&&pe(m,d,h),pe(m,"VER",a.ka),Js(a,m),m}function kd(a,h,d){if(h&&!a.L)throw Error("Can't create secondary domain capable XhrIo object.");return h=a.Aa&&!a.ma?new me(new Qc({ab:d})):new me(a.ma),h.Fa(a.L),h}r.isActive=function(){return!!this.l&&this.l.isActive(this)};function Dd(){}r=Dd.prototype,r.ra=function(){},r.qa=function(){},r.pa=function(){},r.oa=function(){},r.isActive=function(){return!0},r.Ka=function(){};function No(){}No.prototype.g=function(a,h){return new nt(a,h)};function nt(a,h){Me.call(this),this.g=new vd(h),this.l=a,this.h=h&&h.messageUrlParams||null,a=h&&h.messageHeaders||null,h&&h.clientProtocolHeaderRequired&&(a?a["X-Client-Protocol"]="webchannel":a={"X-Client-Protocol":"webchannel"}),this.g.o=a,a=h&&h.initMessageHeaders||null,h&&h.messageContentType&&(a?a["X-WebChannel-Content-Type"]=h.messageContentType:a={"X-WebChannel-Content-Type":h.messageContentType}),h&&h.sa&&(a?a["X-WebChannel-Client-Profile"]=h.sa:a={"X-WebChannel-Client-Profile":h.sa}),this.g.U=a,(a=h&&h.Qb)&&!y(a)&&(this.g.u=a),this.A=h&&h.supportsCrossDomainXhr||!1,this.v=h&&h.sendRawJson||!1,(h=h&&h.httpSessionIdParam)&&!y(h)&&(this.g.G=h,a=this.h,a!==null&&h in a&&(a=this.h,h in a&&delete a[h])),this.j=new Br(this)}p(nt,Me),nt.prototype.m=function(){this.g.l=this.j,this.A&&(this.g.L=!0),this.g.connect(this.l,this.h||void 0)},nt.prototype.close=function(){Jc(this.g)},nt.prototype.o=function(a){var h=this.g;if(typeof a=="string"){var d={};d.__data__=a,a=d}else this.v&&(d={},d.__data__=Uc(a),a=d);h.i.push(new yI(h.Ya++,a)),h.I==3&&xo(h)},nt.prototype.N=function(){this.g.l=null,delete this.j,Jc(this.g),delete this.g,nt.Z.N.call(this)};function Od(a){Fc.call(this),a.__headers__&&(this.headers=a.__headers__,this.statusCode=a.__status__,delete a.__headers__,delete a.__status__);var h=a.__sm__;if(h){e:{for(const d in h){a=d;break e}a=void 0}(this.i=a)&&(a=this.i,h=h!==null&&a in h?h[a]:void 0),this.data=h}else this.data=a}p(Od,Fc);function Ld(){Bc.call(this),this.status=1}p(Ld,Bc);function Br(a){this.g=a}p(Br,Dd),Br.prototype.ra=function(){Ge(this.g,"a")},Br.prototype.qa=function(a){Ge(this.g,new Od(a))},Br.prototype.pa=function(a){Ge(this.g,new Ld)},Br.prototype.oa=function(){Ge(this.g,"b")},No.prototype.createWebChannel=No.prototype.g,nt.prototype.send=nt.prototype.o,nt.prototype.open=nt.prototype.m,nt.prototype.close=nt.prototype.close,Mm=function(){return new No},Lm=function(){return vo()},Om=Jn,Au={jb:0,mb:1,nb:2,Hb:3,Mb:4,Jb:5,Kb:6,Ib:7,Gb:8,Lb:9,PROXY:10,NOPROXY:11,Eb:12,Ab:13,Bb:14,zb:15,Cb:16,Db:17,fb:18,eb:19,gb:20},Ao.NO_ERROR=0,Ao.TIMEOUT=8,Ao.HTTP_ERROR=6,Ho=Ao,Xh.COMPLETE="complete",Dm=Xh,Hh.EventType=Ms,Ms.OPEN="a",Ms.CLOSE="b",Ms.ERROR="c",Ms.MESSAGE="d",Me.prototype.listen=Me.prototype.J,si=Hh,me.prototype.listenOnce=me.prototype.K,me.prototype.getLastError=me.prototype.Ha,me.prototype.getLastErrorCode=me.prototype.ya,me.prototype.getStatus=me.prototype.ca,me.prototype.getResponseJson=me.prototype.La,me.prototype.getResponseText=me.prototype.la,me.prototype.send=me.prototype.ea,me.prototype.setWithCredentials=me.prototype.Fa,km=me}).apply(typeof Oo<"u"?Oo:typeof self<"u"?self:typeof window<"u"?window:{});/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Ps="13.3.0";function EE(r){Ps=r}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ar=new Wa("@firebase/firestore");function Wr(){return Ar.logLevel}function N(r,...e){if(Ar.logLevel<=ne.DEBUG){const t=e.map(fl);Ar.debug(`Firestore (${Ps}): ${r}`,...t)}}function Ie(r,...e){if(Ar.logLevel<=ne.ERROR){const t=e.map(fl);Ar.error(`Firestore (${Ps}): ${r}`,...t)}}function _t(r,...e){if(Ar.logLevel<=ne.WARN){const t=e.map(fl);Ar.warn(`Firestore (${Ps}): ${r}`,...t)}}function fl(r){if(typeof r=="string")return r;try{return function(t){return JSON.stringify(t)}(r)}catch{return r}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function B(r,e,t){let n="Unexpected state";typeof e=="string"?n=e:t=e,Um(r,n,t)}function Um(r,e,t){let n=`FIRESTORE (${Ps}) INTERNAL ASSERTION FAILED: ${e} (ID: ${r.toString(16)})`;if(t!==void 0)try{n+=" CONTEXT: "+JSON.stringify(t)}catch{n+=" CONTEXT: "+t}throw Ie(n),new Error(n)}function k(r,e,t,n){let s="Unexpected state";typeof t=="string"?s=t:n=t,r||Um(e,s,n)}function q(r,e){return r}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vE(r){const e=typeof self<"u"&&(self.crypto||self.msCrypto),t=new Uint8Array(r);if(e&&typeof e.getRandomValues=="function")e.getRandomValues(t);else for(let n=0;n<r;n++)t[n]=Math.floor(256*Math.random());return t}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pl{static newId(){const e="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",t=62*Math.floor(4.129032258064516);let n="";for(;n.length<20;){const s=vE(40);for(let i=0;i<s.length;++i)n.length<20&&s[i]<t&&(n+=e.charAt(s[i]%62))}return n}}function Q(r,e){return r<e?-1:r>e?1:0}function Ri(r,e){const t=Math.min(r.length,e.length);for(let n=0;n<t;n++){const s=r.charAt(n),i=e.charAt(n);if(s!==i)return ou(s)===ou(i)?Q(s,i):ou(s)?1:-1}return Q(r.length,e.length)}const AE=55296,bE=57343;function ou(r){const e=r.charCodeAt(0);return e>=AE&&e<=bE}function os(r,e,t){return r.length===e.length&&r.every((n,s)=>t(n,e[s]))}function Fm(r){return r+"\0"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class de{constructor(e,t){this.comparator=e,this.root=t||Oe.EMPTY}insert(e,t){return new de(this.comparator,this.root.insert(e,t,this.comparator).copy(null,null,Oe.BLACK,null,null))}remove(e){return new de(this.comparator,this.root.remove(e,this.comparator).copy(null,null,Oe.BLACK,null,null))}get(e){let t=this.root;for(;!t.isEmpty();){const n=this.comparator(e,t.key);if(n===0)return t.value;n<0?t=t.left:n>0&&(t=t.right)}return null}indexOf(e){let t=0,n=this.root;for(;!n.isEmpty();){const s=this.comparator(e,n.key);if(s===0)return t+n.left.size;s<0?n=n.left:(t+=n.left.size+1,n=n.right)}return-1}isEmpty(){return this.root.isEmpty()}get size(){return this.root.size}minKey(){return this.root.minKey()}maxKey(){return this.root.maxKey()}inorderTraversal(e){return this.root.inorderTraversal(e)}forEach(e){this.inorderTraversal((t,n)=>(e(t,n),!1))}toString(){const e=[];return this.inorderTraversal((t,n)=>(e.push(`${t}:${n}`),!1)),`{${e.join(", ")}}`}reverseTraversal(e){return this.root.reverseTraversal(e)}getIterator(){return new Lo(this.root,null,this.comparator,!1)}getIteratorFrom(e){return new Lo(this.root,e,this.comparator,!1)}getReverseIterator(){return new Lo(this.root,null,this.comparator,!0)}getReverseIteratorFrom(e){return new Lo(this.root,e,this.comparator,!0)}}class Lo{constructor(e,t,n,s){this.isReverse=s,this.nodeStack=[];let i=1;for(;!e.isEmpty();)if(i=t?n(e.key,t):1,t&&s&&(i*=-1),i<0)e=this.isReverse?e.left:e.right;else{if(i===0){this.nodeStack.push(e);break}this.nodeStack.push(e),e=this.isReverse?e.right:e.left}}getNext(){let e=this.nodeStack.pop();const t={key:e.key,value:e.value};if(this.isReverse)for(e=e.left;!e.isEmpty();)this.nodeStack.push(e),e=e.right;else for(e=e.right;!e.isEmpty();)this.nodeStack.push(e),e=e.left;return t}hasNext(){return this.nodeStack.length>0}peek(){if(this.nodeStack.length===0)return null;const e=this.nodeStack[this.nodeStack.length-1];return{key:e.key,value:e.value}}}class Oe{constructor(e,t,n,s,i){this.key=e,this.value=t,this.color=n??Oe.RED,this.left=s??Oe.EMPTY,this.right=i??Oe.EMPTY,this.size=this.left.size+1+this.right.size}copy(e,t,n,s,i){return new Oe(e??this.key,t??this.value,n??this.color,s??this.left,i??this.right)}isEmpty(){return!1}inorderTraversal(e){return this.left.inorderTraversal(e)||e(this.key,this.value)||this.right.inorderTraversal(e)}reverseTraversal(e){return this.right.reverseTraversal(e)||e(this.key,this.value)||this.left.reverseTraversal(e)}min(){return this.left.isEmpty()?this:this.left.min()}minKey(){return this.min().key}maxKey(){return this.right.isEmpty()?this.key:this.right.maxKey()}insert(e,t,n){let s=this;const i=n(e,s.key);return s=i<0?s.copy(null,null,null,s.left.insert(e,t,n),null):i===0?s.copy(null,t,null,null,null):s.copy(null,null,null,null,s.right.insert(e,t,n)),s.fixUp()}removeMin(){if(this.left.isEmpty())return Oe.EMPTY;let e=this;return e.left.isRed()||e.left.left.isRed()||(e=e.moveRedLeft()),e=e.copy(null,null,null,e.left.removeMin(),null),e.fixUp()}remove(e,t){let n,s=this;if(t(e,s.key)<0)s.left.isEmpty()||s.left.isRed()||s.left.left.isRed()||(s=s.moveRedLeft()),s=s.copy(null,null,null,s.left.remove(e,t),null);else{if(s.left.isRed()&&(s=s.rotateRight()),s.right.isEmpty()||s.right.isRed()||s.right.left.isRed()||(s=s.moveRedRight()),t(e,s.key)===0){if(s.right.isEmpty())return Oe.EMPTY;n=s.right.min(),s=s.copy(n.key,n.value,null,null,s.right.removeMin())}s=s.copy(null,null,null,null,s.right.remove(e,t))}return s.fixUp()}isRed(){return this.color}fixUp(){let e=this;return e.right.isRed()&&!e.left.isRed()&&(e=e.rotateLeft()),e.left.isRed()&&e.left.left.isRed()&&(e=e.rotateRight()),e.left.isRed()&&e.right.isRed()&&(e=e.colorFlip()),e}moveRedLeft(){let e=this.colorFlip();return e.right.left.isRed()&&(e=e.copy(null,null,null,null,e.right.rotateRight()),e=e.rotateLeft(),e=e.colorFlip()),e}moveRedRight(){let e=this.colorFlip();return e.left.left.isRed()&&(e=e.rotateRight(),e=e.colorFlip()),e}rotateLeft(){const e=this.copy(null,null,Oe.RED,null,this.right.left);return this.right.copy(null,null,this.color,e,null)}rotateRight(){const e=this.copy(null,null,Oe.RED,this.left.right,null);return this.left.copy(null,null,this.color,null,e)}colorFlip(){const e=this.left.copy(null,null,!this.left.color,null,null),t=this.right.copy(null,null,!this.right.color,null,null);return this.copy(null,null,!this.color,e,t)}checkMaxDepth(){const e=this.check();return Math.pow(2,e)<=this.size+1}check(){if(this.isRed()&&this.left.isRed())throw B(43730,{key:this.key,value:this.value});if(this.right.isRed())throw B(14113,{key:this.key,value:this.value});const e=this.left.check();if(e!==this.right.check())throw B(27949);return e+(this.isRed()?0:1)}}Oe.EMPTY=null,Oe.RED=!0,Oe.BLACK=!1;Oe.EMPTY=new class{constructor(){this.size=0}get key(){throw B(57766)}get value(){throw B(16141)}get color(){throw B(16727)}get left(){throw B(29726)}get right(){throw B(36894)}copy(e,t,n,s,i){return this}insert(e,t,n){return new Oe(e,t)}remove(e,t){return this}isEmpty(){return!0}inorderTraversal(e){return!1}reverseTraversal(e){return!1}minKey(){return null}maxKey(){return null}isRed(){return!1}checkMaxDepth(){return!0}check(){return 0}};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ce{constructor(e){this.comparator=e,this.data=new de(this.comparator)}has(e){return this.data.get(e)!==null}first(){return this.data.minKey()}last(){return this.data.maxKey()}get size(){return this.data.size}indexOf(e){return this.data.indexOf(e)}forEach(e){this.data.inorderTraversal((t,n)=>(e(t),!1))}forEachInRange(e,t){const n=this.data.getIteratorFrom(e[0]);for(;n.hasNext();){const s=n.getNext();if(this.comparator(s.key,e[1])>=0)return;t(s.key)}}forEachWhile(e,t){let n;for(n=t!==void 0?this.data.getIteratorFrom(t):this.data.getIterator();n.hasNext();)if(!e(n.getNext().key))return}firstAfterOrEqual(e){const t=this.data.getIteratorFrom(e);return t.hasNext()?t.getNext().key:null}getIterator(){return new ef(this.data.getIterator())}getIteratorFrom(e){return new ef(this.data.getIteratorFrom(e))}add(e){return this.copy(this.data.remove(e).insert(e,!0))}delete(e){return this.has(e)?this.copy(this.data.remove(e)):this}isEmpty(){return this.data.isEmpty()}unionWith(e){let t=this;return t.size<e.size&&(t=e,e=this),e.forEach(n=>{t=t.add(n)}),t}isEqual(e){if(!(e instanceof ce)||this.size!==e.size)return!1;const t=this.data.getIterator(),n=e.data.getIterator();for(;t.hasNext();){const s=t.getNext().key,i=n.getNext().key;if(this.comparator(s,i)!==0)return!1}return!0}toArray(){const e=[];return this.forEach(t=>{e.push(t)}),e}toString(){const e=[];return this.forEach(t=>e.push(t)),"SortedSet("+e.toString()+")"}copy(e){const t=new ce(this.comparator);return t.data=e,t}}class ef{constructor(e){this.iter=e}getNext(){return this.iter.getNext().key}hasNext(){return this.iter.hasNext()}}function qr(r){return r.hasNext()?r.getNext():void 0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const C={OK:"ok",CANCELLED:"cancelled",UNKNOWN:"unknown",INVALID_ARGUMENT:"invalid-argument",DEADLINE_EXCEEDED:"deadline-exceeded",NOT_FOUND:"not-found",ALREADY_EXISTS:"already-exists",PERMISSION_DENIED:"permission-denied",UNAUTHENTICATED:"unauthenticated",RESOURCE_EXHAUSTED:"resource-exhausted",FAILED_PRECONDITION:"failed-precondition",ABORTED:"aborted",OUT_OF_RANGE:"out-of-range",UNIMPLEMENTED:"unimplemented",INTERNAL:"internal",UNAVAILABLE:"unavailable",DATA_LOSS:"data-loss"};class M extends wt{constructor(e,t){super(e,t),this.code=e,this.message=t,this.toString=()=>`${this.name}: [code=${this.code}]: ${this.message}`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const xt="__name__";class St{constructor(e,t,n){t===void 0?t=0:t>e.length&&B(637,{offset:t,range:e.length}),n===void 0?n=e.length-t:n>e.length-t&&B(1746,{length:n,range:e.length-t}),this.segments=e,this.offset=t,this.len=n}get length(){return this.len}isEqual(e){return St.comparator(this,e)===0}child(e){const t=this.segments.slice(this.offset,this.limit());return e instanceof St?e.forEach(n=>{t.push(n)}):t.push(e),this.construct(t)}limit(){return this.offset+this.length}popFirst(e){return e=e===void 0?1:e,this.construct(this.segments,this.offset+e,this.length-e)}popLast(){return this.construct(this.segments,this.offset,this.length-1)}firstSegment(){return this.segments[this.offset]}lastSegment(){return this.get(this.length-1)}get(e){return this.segments[this.offset+e]}isEmpty(){return this.length===0}isPrefixOf(e){if(e.length<this.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}isImmediateParentOf(e){if(this.length+1!==e.length)return!1;for(let t=0;t<this.length;t++)if(this.get(t)!==e.get(t))return!1;return!0}forEach(e){for(let t=this.offset,n=this.limit();t<n;t++)e(this.segments[t])}toArray(){return this.segments.slice(this.offset,this.limit())}static comparator(e,t){const n=Math.min(e.length,t.length);for(let s=0;s<n;s++){const i=St.compareSegments(e.get(s),t.get(s));if(i!==0)return i}return Q(e.length,t.length)}static compareSegments(e,t){const n=St.isNumericId(e),s=St.isNumericId(t);return n&&!s?-1:!n&&s?1:n&&s?St.extractNumericId(e).compare(St.extractNumericId(t)):Ri(e,t)}static isNumericId(e){return e.startsWith("__id")&&e.endsWith("__")}static extractNumericId(e){return Vn.fromString(e.substring(4,e.length-2))}}class re extends St{construct(e,t,n){return new re(e,t,n)}canonicalString(){return this.toArray().join("/")}toString(){return this.canonicalString()}toStringWithLeadingSlash(){return`/${this.canonicalString()}`}toUriEncodedString(){return this.toArray().map(encodeURIComponent).join("/")}static fromString(...e){const t=[];for(const n of e){if(n.indexOf("//")>=0)throw new M(C.INVALID_ARGUMENT,`Invalid segment (${n}). Paths must not contain // in them.`);t.push(...n.split("/").filter(s=>s.length>0))}return new re(t)}static emptyPath(){return new re([])}}const RE=/^[_a-zA-Z][_a-zA-Z0-9]*$/;let be=class Qr extends St{construct(e,t,n){return new Qr(e,t,n)}static isValidIdentifier(e){return RE.test(e)}canonicalString(){return this.toArray().map(e=>(e=e.replace(/\\/g,"\\\\").replace(/`/g,"\\`"),Qr.isValidIdentifier(e)||(e="`"+e+"`"),e)).join(".")}toString(){return this.canonicalString()}isKeyField(){return this.length===1&&this.get(0)===xt}static keyField(){return new Qr([xt])}static fromServerFormat(e){const t=[];let n="",s=0;const i=()=>{if(n.length===0)throw new M(C.INVALID_ARGUMENT,`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`);t.push(n),n=""};let o=!1;for(;s<e.length;){const c=e[s];if(c==="\\"){if(s+1===e.length)throw new M(C.INVALID_ARGUMENT,"Path has trailing escape character: "+e);const u=e[s+1];if(u!=="\\"&&u!=="."&&u!=="`")throw new M(C.INVALID_ARGUMENT,"Path has invalid escape sequence: "+e);n+=u,s+=2}else c==="`"?(o=!o,s++):c!=="."||o?(n+=c,s++):(i(),s++)}if(i(),o)throw new M(C.INVALID_ARGUMENT,"Unterminated ` in path: "+e);return new Qr(t)}static emptyPath(){return new Qr([])}};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class pt{constructor(e){this.fields=e,e.sort(be.comparator)}static empty(){return new pt([])}unionWith(e){let t=new ce(be.comparator);for(const n of this.fields)t=t.add(n);for(const n of e)t=t.add(n);return new pt(t.toArray())}covers(e){for(const t of this.fields)if(t.isPrefixOf(e))return!0;return!1}isEqual(e){return os(this.fields,e.fields,(t,n)=>t.isEqual(n))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function br(r){let e=0;for(const t in r)Object.prototype.hasOwnProperty.call(r,t)&&e++;return e}function Dr(r,e){for(const t in r)Object.prototype.hasOwnProperty.call(r,t)&&e(t,r[t])}function PE(r,e){const t=[];for(const n in r)Object.prototype.hasOwnProperty.call(r,n)&&t.push(e(r[n],n,r));return t}function Bm(r){for(const e in r)if(Object.prototype.hasOwnProperty.call(r,e))return!1;return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class U{constructor(e){this.path=e}static fromPath(e){return new U(re.fromString(e))}static fromName(e){return new U(re.fromString(e).popFirst(5))}static empty(){return new U(re.emptyPath())}get collectionGroup(){return this.path.popLast().lastSegment()}hasCollectionId(e){return this.path.length>=2&&this.path.get(this.path.length-2)===e}getCollectionGroup(){return this.path.get(this.path.length-2)}getCollectionPath(){return this.path.popLast()}isEqual(e){return e!==null&&re.comparator(this.path,e.path)===0}toString(){return this.path.toString()}static comparator(e,t){return re.comparator(e.path,t.path)}static isDocumentKey(e){return e.length%2==0}static fromSegments(e){return new U(new re(e.slice()))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function qm(r,e,t){if(!t)throw new M(C.INVALID_ARGUMENT,`Function ${r}() cannot be called with an empty ${e}.`)}function SE(r,e,t,n){if(e===!0&&n===!0)throw new M(C.INVALID_ARGUMENT,`${r} and ${t} cannot be used together.`)}function tf(r){if(!U.isDocumentKey(r))throw new M(C.INVALID_ARGUMENT,`Invalid document reference. Document references must have an even number of segments, but ${r} has ${r.length}.`)}function nf(r){if(U.isDocumentKey(r))throw new M(C.INVALID_ARGUMENT,`Invalid collection reference. Collection references must have an odd number of segments, but ${r} has ${r.length}.`)}function Xi(r){return typeof r=="object"&&r!==null&&(Object.getPrototypeOf(r)===Object.prototype||Object.getPrototypeOf(r)===null)}function ml(r){if(r===void 0)return"undefined";if(r===null)return"null";if(typeof r=="string")return r.length>20&&(r=`${r.substring(0,20)}...`),JSON.stringify(r);if(typeof r=="number"||typeof r=="boolean")return""+r;if(typeof r=="object"){if(r instanceof Array)return"an array";{const e=function(n){return n.constructor?n.constructor.name:null}(r);return e?`a custom ${e} object`:"an object"}}return typeof r=="function"?"a function":B(12329,{type:typeof r})}function at(r,e){if("_delegate"in r&&(r=r._delegate),!(r instanceof e)){if(e.name===r.constructor.name)throw new M(C.INVALID_ARGUMENT,"Type does not match the expected instance. Did you pass a reference from a different Firestore SDK?");{const t=ml(r);throw new M(C.INVALID_ARGUMENT,`Expected type '${e.name}', but it was: ${t}`)}}return r}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function we(r,e){const t={typeString:r};return e&&(t.value=e),t}function Zi(r,e){if(!Xi(r))throw new M(C.INVALID_ARGUMENT,"JSON must be an object");let t;for(const n in e)if(e[n]){const s=e[n].typeString,i="value"in e[n]?{value:e[n].value}:void 0,o=e[n].optional;if(!(n in r)){if(o)continue;t=`JSON missing required field: '${n}'`;break}const c=r[n];if(s&&typeof c!==s){t=`JSON field '${n}' must be a ${s}.`;break}if(i!==void 0&&c!==i.value){t=`Expected '${n}' field to equal '${i.value}'`;break}}if(t)throw new M(C.INVALID_ARGUMENT,t);return!0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const rf=-62135596800,sf=1e6;class ae{static now(){return ae.fromMillis(Date.now())}static fromDate(e){return ae.fromMillis(e.getTime())}static fromMillis(e){const t=Math.floor(e/1e3),n=Math.floor((e-1e3*t)*sf);return new ae(t,n)}static fromInstant(e){if(!e||typeof e.t!="bigint")throw new M(C.INVALID_ARGUMENT,"Invalid Temporal.Instant object provided.");return ae._fromEpochNanoseconds(e.t)}static _fromEpochNanoseconds(e){let t,n;if(e>=0n)t=Number(e/1000000000n),n=Number(e%1000000000n);else{const s=e%1000000000n;s===0n?(t=Number(e/1000000000n),n=0):(t=Number(e/1000000000n-1n),n=Number(s+1000000000n))}return new ae(t,n)}constructor(e,t){if(this.seconds=e,this.nanoseconds=t,t<0)throw new M(C.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(t>=1e9)throw new M(C.INVALID_ARGUMENT,"Timestamp nanoseconds out of range: "+t);if(e<rf)throw new M(C.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e);if(e>=253402300800)throw new M(C.INVALID_ARGUMENT,"Timestamp seconds out of range: "+e)}toDate(){return new Date(this.toMillis())}toMillis(){return 1e3*this.seconds+this.nanoseconds/sf}toInstant(){if(typeof Temporal>"u"||!Temporal.Instant)throw new M(C.FAILED_PRECONDITION,"The Temporal object is not available in the current environment.");const e=1000000000n*BigInt(this.seconds)+BigInt(this.nanoseconds);return Temporal.Instant.__PRIVATE_fromEpochNanoseconds(e)}_compareTo(e){return this.seconds===e.seconds?Q(this.nanoseconds,e.nanoseconds):Q(this.seconds,e.seconds)}isEqual(e){return e.seconds===this.seconds&&e.nanoseconds===this.nanoseconds}toString(){return"Timestamp(seconds="+this.seconds+", nanoseconds="+this.nanoseconds+")"}toJSON(){return{type:ae._jsonSchemaVersion,seconds:this.seconds,nanoseconds:this.nanoseconds}}static fromJSON(e){if(Zi(e,ae._jsonSchema))return new ae(e.seconds,e.nanoseconds)}valueOf(){const e=this.seconds-rf;return String(e).padStart(12,"0")+"."+String(this.nanoseconds).padStart(9,"0")}}ae._jsonSchemaVersion="firestore/timestamp/1.0",ae._jsonSchema={type:we("string",ae._jsonSchemaVersion),seconds:we("number"),nanoseconds:we("number")};/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $m extends Error{constructor(){super(...arguments),this.name="Base64DecodeError"}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class le{constructor(e){this.binaryString=e}static fromBase64String(e){const t=function(s){try{return atob(s)}catch(i){throw typeof DOMException<"u"&&i instanceof DOMException?new $m("Invalid base64 string: "+i):i}}(e);return new le(t)}static fromUint8Array(e){const t=function(s){let i="";for(let o=0;o<s.length;++o)i+=String.fromCharCode(s[o]);return i}(e);return new le(t)}[Symbol.iterator](){let e=0;return{next:()=>e<this.binaryString.length?{value:this.binaryString.charCodeAt(e++),done:!1}:{value:void 0,done:!0}}}toBase64(){return function(t){return btoa(t)}(this.binaryString)}toUint8Array(){return function(t){const n=new Uint8Array(t.length);for(let s=0;s<t.length;s++)n[s]=t.charCodeAt(s);return n}(this.binaryString)}approximateByteSize(){return 2*this.binaryString.length}compareTo(e){return Q(this.binaryString,e.binaryString)}isEqual(e){return this.binaryString===e.binaryString}}le.EMPTY_BYTE_STRING=new le("");const VE=new RegExp(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.(\d+))?Z$/);function nn(r){if(k(!!r,39018),typeof r=="string"){let e=0;const t=VE.exec(r);if(k(!!t,46558,{timestamp:r}),t[1]){let s=t[1];s=(s+"000000000").substr(0,9),e=Number(s)}const n=new Date(r);return{seconds:Math.floor(n.getTime()/1e3),nanos:e}}return{seconds:fe(r.seconds),nanos:fe(r.nanos)}}function fe(r){return typeof r=="number"?r:typeof r=="string"?Number(r):0}function Et(r){return typeof r=="string"?le.fromBase64String(r):le.fromUint8Array(r)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const jm="server_timestamp",zm="__type__",Gm="__previous_value__",Km="__local_write_time__";function gl(r){return(r?.mapValue?.fields||{})[zm]?.stringValue===jm}function eo(r){const e=r.mapValue.fields[Gm];return gl(e)?eo(e):e}function as(r){const e=nn(r.mapValue.fields[Km].timestampValue);return new ae(e.seconds,e.nanos)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class xE{constructor(e,t,n,s,i,o,c,u,l,f,p,_,P){this.databaseId=e,this.appId=t,this.persistenceKey=n,this.host=s,this.ssl=i,this.forceLongPolling=o,this.autoDetectLongPolling=c,this.longPollingOptions=u,this.useFetchStreams=l,this.isUsingEmulator=f,this.apiKey=p,this._customHeaders=_,this.grpcFlowControlWindow=P}}const Pi="(default)";class Dn{constructor(e,t){this.projectId=e,this.database=t||Pi}static empty(){return new Dn("","")}get isDefaultDatabase(){return this.database===Pi}isEqual(e){return e instanceof Dn&&e.projectId===this.projectId&&e.database===this.database}}function CE(r,e){if(!Object.prototype.hasOwnProperty.apply(r.options,["projectId"]))throw new M(C.INVALID_ARGUMENT,'"projectId" not provided in firebase.initializeApp.');return new Dn(r.options.projectId,e)}/**
 * Copyright 2021 M.Vokhmentsev
 *
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class G{constructor(){this.exponent=0,this.i=0n,this.o=0n,this.u=new Array(4).fill(0n),this.l=new Array(6).fill(0n),this.h=new Array(6).fill(0n),this.T=new Array(6).fill(0n),this.P=new Array(12).fill(0n)}static I(e,t){let n=new G;return n.parse(e,t),n}parse(e,t){t+=e.length-1,this.exponent=0,this.i=0n,this.o=0n;let n=this.T,s=this.R(e,n);if(s==0&&this.isEmpty(n)||(t+=s)<G.A)return;if(t>G.V)return void(this.exponent=Number(G.m));let i=this.p(t,n);this.S(t,i,n)}R(e,t){for(let i=0;i<6;i++)t[i]=0n;let n=0;for(;n<e.length&&e[n]==0;)n+=1;if(n==e.length)return 0;let s=-n;if(e.length-n>G.v){let i=e[G.v]>=5,o=new Array(G.v).fill(0);for(let c=0;c<G.v;c++)o[c]=e[c+n];i&&(s+=this.D(o)),e=o,n=0}for(let i=e.length-1;i>=n;i--)t[0]|=BigInt(e[i])<<32n,this.C(t);return s}C(e){let t=e.length;for(let n=0;n<t;n++){let s=e[n]%10n;e[n]=e[n]/10n,n+1<t&&(e[n+1]+=s<<32n)}}isEmpty(e){for(let t=0;t<e.length;t++)if(e[t]!=0n)return!1;return!0}D(e){for(let t=e.length-1;t>=0;t--){if(e[t]!=9)return e[t]=e[t]+1,0;e[t]=0}return e[0]=1,1}p(e,t){let n=t[0]<<31n|t[1]>>1n,s=Number(n)/G.F;return Math.floor(Number(e)*G.O+this.log2(s))}log2(e){return G.M*Math.log(e)}S(e,t,n){let s=this.u;this.N(-t,s);let i=this.P;this.B(n,s,i),this.L(i),BigInt(s[0])!=BigInt(-e)&&this.L(i),t+=this.$(i),(t+=G.U)<=0||(t+=this.k(i),BigInt(t)>=G.m?this.exponent=Number(G.m):(this.exponent=Number(t),this.i=(i[0]<<32n)+i[1]&0xffffffffffffffffn,this.o=(i[2]<<32n)+i[3]&0xffffffffffffffffn))}N(e,t){if(e==0)return void this.q(G.K[0],t);let n=G.K;e<0&&(e=-e,n=G.W);let s=G.G,i=32,o=!0;for(;e>0;)e>=s&&(o?(this.q(n[i],t),o=!1):this.j(t,n[i],t),e-=s),i-=1,s*=.5}q(e,t){for(let n=0;n<t.length;n++)t[n]=e[n]}j(e,t,n){this.H(e,t,this.P);let s=this.J(this.P);this.Y(this.P,n),n[0]=e[0]+t[0]+BigInt(s)}H(e,t,n){for(let s=0;s<n.length;s++)n[s]=0n;this.Z(e,this.l),this.Z(t,this.h);for(let s=5;s>=0;s--)for(let i=5;i>=0;i--){let o=this.l[s]*this.h[i];n[i+s+1]=n[i+s+1]+(o&G.X)&0xffffffffffffffffn,n[i+s]=n[i+s]+(o>>32n)&0xffffffffffffffffn}for(let s=11;s>=1;s--)n[s-1]=n[s-1]+(n[s]>>32n)&0xffffffffffffffffn,n[s]&=G.X}J(e){let t=0;for(;this.ee(e);)this.L(e),t-=1;return t}ee(e){if(e[0]<0x19999999n)return!0;if(e[0]>0x19999999n)return!1;for(let t=1;t<e.length;t++){if(e[t]<0x99999999n)return!0;if(e[t]>0x99999999n)return!1}return!1}B(e,t,n){for(let o=0;o<n.length;o++)n[o]=0n;let s=this.h;this.Z(t,s);let i=e.length;for(let o=i-1;o>=0;o--)for(let c=i-1;c>=0;c--){let u=e[o]*s[c];n[c+o+1]=n[c+o+1]+(u&G.X)&0xffffffffffffffffn,n[c+o]=n[c+o]+(u>>32n)&0xffffffffffffffffn}for(let o=11;o>=1;o--)n[o-1]=n[o-1]+(n[o]>>32n)&0xffffffffffffffffn,n[o]&=G.X}L(e){let t=e.length-1;e[0]&=G.X,e[t]*=10n;for(let n=t-1;n>=0;n--)e[n]=10n*e[n]+(e[n+1]>>32n)&0xffffffffffffffffn,e[n+1]&=G.X}$(e){let t=31-G.te(e[0]);return t!=0&&this.ne(e,t),t}k(e){return this.re(e,5,100n),this.re(e,4,0x80000000n),(e[0]&G.ie<<1n)!=0n?(this.ne(e,1),1):0}Y(e,t){t[1]=(e[0]<<32n)+e[1],t[2]=(e[2]<<32n)+e[3],t[3]=(e[4]<<32n)+e[5]}Z(e,t){t[0]=e[1]>>32n,t[1]=e[1]&G.X,t[2]=e[2]>>32n,t[3]=e[2]&G.X,t[4]=e[3]>>32n,t[5]=e[3]&G.X}ne(e,t){let n=e.length-1,s=BigInt(32-Math.abs(t));if(t>0){let i=BigInt(t);for(let o=n+1-1;o>=1;o--)e[o]=e[o]>>i|e[o-1]<<s&G.X;e[0]=e[0]>>i}else if(t<0){let i=BigInt(-t);e[0]=0xffffffffffffffffn&(e[0]<<i|e[1]>>s);for(let o=1;o<n;o++)e[o]=0xffffffffffffffffn&(e[o]<<i&G.X|e[o+1]>>s);e[n]=e[n]<<i&G.X}}re(e,t,n){let s=t;e[s]=e[s]+n&0xffffffffffffffffn;for(let i=s+1-1;i>=1&&(e[i]&G.ie)!=0n;i--)e[i]&=G.X,e[i-1]+=1n}static te(e){let t=Number(e>>32n);return t==0?32+Math.clz32(Number(BigInt.asUintN(32,e))):Math.clz32(t)}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var Ve,Zr,bu,Wo,Qo,ii;G.v=59,G.V=646456993,G.A=-646457032,G.F=0xccccccccccccd00,G.se=0x8000000000000000n,G.G=2147483648,G.X=0x00000000ffffffffn,G.ie=0xffffffff00000000n,G.O=Math.log(10)/Math.log(2),G.M=1/Math.log(2),G.U=2147483647,G.m=0xffffffffn,G.K=[[1n,0x1999999999999999n,0x9999999999999999n,0x999999999999999an],[1n,0x3333333333333333n,0x3333333333333333n,0x3333333333333334n],[1n,0x6666666666666666n,0x6666666666666666n,0x6666666666666667n],[2n,0x28f5c28f5c28f5c2n,0x8f5c28f5c28f5c28n,0xf5c28f5c28f5c290n],[3n,0x4189374bc6a7ef9dn,0xb22d0e5604189374n,0xbc6a7ef9db22d0e6n],[5n,0xa7c5ac471b478423n,0x0fcf80dc33721d53n,0xcddd6e04c0592104n],[10n,0x6df37f675ef6eadfn,0x5ab9a2072d44268dn,0x97df837e6748956en],[20n,0x2f394219248446ban,0xa23d2ec729af3d61n,0x0607aa0167dd94cbn],[39n,0x571cbec554b60dbbn,0xd5f64baf0506840dn,0x451db70d5904029bn],[78n,0x1da48ce468e7c702n,0x6520247d3556476dn,0x1469caf6db224cfan],[155n,0x2252f0e5b39769dcn,0x9ae2eea30ca3ade0n,0xeeaa3c08dfe84e30n],[309n,0x2e055c9a3f6ba793n,0x16583a816eb60a59n,0x22c4b0826cf1ebf7n],[617n,0x52bb45e9cf23f17fn,0x7688c07606e50364n,0xb34479aa9d449a57n],[1234n,0x1abc81c8ff5f846cn,0x8f5e3c9853e38c97n,0x45060097f3bf9296n],[2467n,0x1bec53b510daa7b4n,0x48369ed77dbb0eb1n,0x3b05587b2187b41en],[4933n,0x1e75063a5ba91326n,0x8abfb8e460016ae3n,0x28008702d29e8a3cn],[9865n,0x243c5d8bb5c5fa55n,0x40c6d248c5881915n,0x4c0fd99fd5befc22n],[19729n,0x334a5570c3f4ef3cn,0xa13c36c43f979c90n,0xda7ac473555fb7a8n],[39457n,0x66c304445dd98f3bn,0xa8c293a20e47a41bn,0x4c5b03dc12604964n],[78914n,0x293ffbf5fb028cc4n,0x89d3e5ff44238406n,0x369a339e1bfe8c9bn],[157827n,0x427792fbb68e5d20n,0x7b297cd9fc154b62n,0xf09142114aa9a20cn],[315653n,0xac92bc65ad5c08fcn,0x00beeb115a566c19n,0x4ba882d8a4622437n],[631306n,0x745581440f92e80en,0x4da822cf7f896f41n,0x509d598678164ecdn],[1262612n,0x34dd99b4c69523a5n,0x64bc2e8f0d8b1044n,0xb03b1c96da5dd349n],[2525223n,0x6d2bbea9d6d25a08n,0xa0a4606a88e96b70n,0x182063bbc2fe8520n],[5050446n,0x2e8e47d63bfdd6e3n,0x2b55fa8976eaa3e9n,0x1a6b9d3086412a73n],[10100891n,0x54aa68efa1d719dfn,0xd8505806612c5c8fn,0xad068837fee8b43an],[20201782n,0x1c00464ccb7bae77n,0x9e3877784c77982cn,0xd94af3b61717404fn],[40403563n,0x1ea099c8be2b6cd0n,0x8bfb6d539fa50466n,0x6d3bc37e69a84218n],[80807125n,0x24a457f466ce8d18n,0xf2c8f3b81bc6bb59n,0xa78c757692e02d49n],[161614249n,0x347256677aba6b53n,0x3fbf90d30611a67cn,0x1e039d87e0bdb32bn],[323228497n,0x6b727daf0fd3432an,0x71f71121f9e4200fn,0x8fcd9942d486c10cn],[646456994n,0x2d18e84484d91f78n,0x4079bfe7829dec6fn,0x21551643e365abc6n]],G.W=[[1n,0x1999999999999999n,0x9999999999999999n,0x999999999999999an],[0n,0x8000000000000000n,0x0000000000000000n,0x0000000000000000n],[0n,0x4000000000000000n,0x0000000000000000n,0x0000000000000001n],[-1n,0xa000000000000000n,0x0000000000000000n,0x0000000000000000n],[-2n,0x6400000000000000n,0x0000000000000000n,0x0000000000000000n],[-4n,0x2710000000000000n,0x0000000000000000n,0x0000000000000001n],[-9n,0x3b9aca0000000000n,0x0000000000000000n,0x0000000000000001n],[-19n,0x8ac7230489e80000n,0x0000000000000000n,0x0000000000000000n],[-38n,0x4b3b4ca85a86c47an,0x098a224000000000n,0x0000000000000001n],[-77n,0xdd15fe86affad912n,0x49ef0eb713f39eben,0xaa987b6e6fd2a002n],[-154n,0xbeeefb584aff8603n,0xaafb550ffacfd8fan,0x5ca47e4f88d45371n],[-308n,0x8e679c2f5e44ff8fn,0x570f09eaa7ea7648n,0x5961db50c6d2b888n],[-616n,0x4f371b3399fc2ab0n,0x8170041c9feb05aan,0xc7c343447c75bcf6n],[-1233n,0xf51e928179013fd3n,0xde4bd12cde4d985cn,0x4a573ca6f94bff14n],[-2466n,0xeab388127bccaff7n,0x1667639142b9fbaen,0x775ec9995e1039fbn],[-4932n,0xd72cb2a95c7ef6ccn,0xe81bf1e825ba7515n,0xc2feb521d6cb5dcdn],[-9864n,0xb4dc1be6604502dcn,0xd491079b8eef6535n,0x578d3965d24de84dn],[-19728n,0x7fc6447bee60ea43n,0x2548da5c8b125b27n,0x5f42d1142f41d349n],[-39456n,0x3fc65180f88af8fbn,0x6a6915f383349413n,0x063c3708b6ceb291n],[-78913n,0x9ee0197c8dcd55bfn,0x2b2b9b942c38f4a2n,0x0f8ba634e9c706aen],[-157826n,0x629963a25b8b2d79n,0xd00b9d2286f70876n,0xe97004700c3644fcn],[-315652n,0x25f9cc308ceef4f3n,0x40f19543911a4546n,0xa2cd389452cfc366n],[-631305n,0x385597b0d47e76b8n,0x1b9f67e103bf2329n,0xc3119848595985f7n],[-1262611n,0x7bf795d276c12f66n,0x66a61d62a446659an,0xa1a4d73bebf093d5n],[-2525222n,0x3c07d96ab1ed7799n,0xcb7355c22cc05ac0n,0x4ffc0ab73b1f6a49n],[-5050445n,0x8cc4cd8c3edefb9an,0x6c8ff86a90a97e0cn,0x166cfddbf98b71bfn],[-10100890n,0x4d67d81cc88e1228n,0x1d7cfb06666b79b3n,0x7b916728aaa4e70dn],[-20201781n,0xea0c55494e7a552dn,0xb88cb9484bb86c61n,0x8d44893c610bb7dfn],[-40403562n,0xd5fa8c821ec0c24an,0xa80e46e764e0f8b0n,0xa7276bfa432fac7en],[-80807124n,0xb2dae307426f6791n,0xc970b82f58b12918n,0x0472592f7f39190en],[-161614248n,0x7cf51edd8a15f1c9n,0x656dab3498f8e697n,0x12daa2a80e53c807n],[-323228496n,0x3cfe609ab5883c50n,0xbec8b5d22b198871n,0xe18477703b4622b4n],[-646456993n,0x9152447b9d7cda9an,0x3b4d3f6110d77aadn,0xfa81bad1c394adb4n]];class ${constructor(e,t,n,s){this.negative=e,this._e=t,this.i=n,this.o=s}exponent(){return this._e-G.U}oe(){return this._e===0&&this.i===0n&&this.o===0n}ae(){return this._e===De($,Ve,"f",Zr)&&this.i===0n&&this.o===0n}isNaN(){return this._e===De($,Ve,"f",Zr)&&!(this.i===0n&&this.o===0n)}compareTo(e){if(this.isNaN())return e.isNaN()?0:1;if(e.isNaN())return-1;let t,n;if(this.negative){if(!e.negative)return-1;t=1,n=-1}else{if(e.negative)return 1;t=-1,n=1}return this._e<e._e?t:this._e>e._e?n:this.i<e.i?t:this.i>e.i?n:this.o<e.o?t:this.o>e.o?n:0}debug(){return(this.negative?"+":"-")+De($,Ve,"m",bu).call($,this.i)+De($,Ve,"m",bu).call($,this.o)+"*2^"+this.exponent()}static fromNumber(e){if(isNaN(e))return $.NaN;if(!isFinite(e))return e<0?$.ue:$.ce;if(e===0)return Math.sign(1/e)>0?$.le:$.Ee;const t=new DataView(new ArrayBuffer(8));t.setFloat64(0,e);const n=t.getBigUint64(0);let s=BigInt.asUintN(64,n<<12n),i=2047&Number(n>>52n);if(i===0){const o=G.te(s);s=o<63?s<<BigInt(o+1):0n,i=-o}return new $(e<0,De($,Ve,"m",ii).call($,i-1023),s,0n)}static fromString(e){if(e==="NaN")return $.NaN;if(e==="-Infinity")return $.ue;if(e==="Infinity"||e==="+Infinity")return $.ce;const t=new Array(e.length).fill(0);let n=0,s=0,i=0,o=!1;for(e[n]==="-"?(o=!0,n++):e[n]==="+"&&n++;De($,Ve,"m",Wo).call($,e,n);)t[s++]=De($,Ve,"m",Qo).call($,e,n++);if(e[n]==="."){const u=++n;for(;De($,Ve,"m",Wo).call($,e,n);)t[s++]=De($,Ve,"m",Qo).call($,e,n++);i=u-n}if(e[n]==="e"||e[n]==="E"){let u=0;n++;let l=1;e[n]==="-"?(l=-1,n++):e[n]==="+"&&n++;const f=n;for(;De($,Ve,"m",Wo).call($,e,n);)if(u=10*u+De($,Ve,"m",Qo).call($,e,n++),n-f>9)throw new Error("Exponent too large "+e);if(n===f)throw new Error("Invalid number "+e);i+=u*l}if(s===0||n!==e.length)throw new Error("Invalid number "+e);const c=G.I(t.slice(0,s),i);return new $(o,c.exponent,c.i,c.o)}}Ve=$,bu=function(e){return e.toString(16).padStart(16,"0")},Wo=function(e,t){const n=e.codePointAt(t);return n!==void 0&&n>=48&&n<=57},Qo=function(e,t){return e.codePointAt(t)-48},ii=function(e){return e+G.U},Zr={value:Number(G.m)},$.le=new $(!1,0,0n,0n),$.Ee=new $(!0,0,0n,0n),$.NaN=new $(!1,De($,Ve,"f",Zr),1n<<63n,0n),$.ue=new $(!0,De($,Ve,"f",Zr),0n,0n),$.ce=new $(!1,De($,Ve,"f",Zr),0n,0n),new $(!0,De($,Ve,"m",ii).call($,63),0n,0n),new $(!1,De($,Ve,"m",ii).call($,0),0n,0n),new $(!0,De($,Ve,"m",ii).call($,0),0n,0n);/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const fr=-1;function Xa(r){return r==null}function cs(r){return r===0&&1/r==-1/0}function Hm(r){return typeof r=="number"&&Number.isInteger(r)&&!cs(r)&&r<=Number.MAX_SAFE_INTEGER&&r>=Number.MIN_SAFE_INTEGER}function Ru(r){return typeof r=="string"}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Za="__type__",ec="__vector__",Rr="value",NE="server_timestamp",_l="__min__",to="__max__",Ct="__regex__",us="pattern",ls="options",Pr="__oid__",zn="__int__",rn="__decimal128__",Wt="__request_timestamp__",Si="seconds",Vi="increment",hs="__binary__",sn={nullValue:"NULL_VALUE"},hr={mapValue:{fields:{__type__:{stringValue:to}}}},Wm={mapValue:{fields:{[Za]:{stringValue:ec},[Rr]:{arrayValue:{}}}}},yl={mapValue:{fields:{[_l]:{nullValue:"NULL_VALUE"}}}},Il={mapValue:{fields:{[to]:{nullValue:"NULL_VALUE"}}}},Qm={mapValue:{fields:{[Pr]:{stringValue:""}}}},Ym={mapValue:{fields:{[Wt]:{mapValue:{fields:{[Si]:{integerValue:0},[Vi]:{integerValue:0}}}}}}},Jm={mapValue:{fields:{[Ct]:{mapValue:{fields:{[us]:{stringValue:""},[ls]:{stringValue:""}}}}}}};var z,ht;(ht=z||(z={})).he="regexValue",ht.Te="bsonObjectIdValue",ht.Pe="int32Value",ht.Ie="decimal128Value",ht.Re="bsonTimestampValue",ht.Ae="bsonBinaryValue",ht.Ve="minKeyValue",ht.de="maxKeyValue",ht.fe="maxValue",ht.me="vectorValue",ht.pe="serverTimestampValue",ht.ge="regularMapValue";const of={[ec]:z.me,[to]:z.fe,[NE]:z.pe},Xm={[Ct]:z.he,[Pr]:z.Te,[zn]:z.Pe,[rn]:z.Ie,[Wt]:z.Re,[hs]:z.Ae,[_l]:z.Ve,[to]:z.de},kE=new Set(Object.values(Xm)),tt={booleanValue:!0},Ne={booleanValue:!1};function Ee(r){if("nullValue"in r)return 0;if("booleanValue"in r)return 2;if("integerValue"in r||"doubleValue"in r)return 3;if("timestampValue"in r)return 4;if("stringValue"in r)return 7;if("bytesValue"in r)return 8;if("referenceValue"in r)return 9;if("geoPointValue"in r)return 11;if("arrayValue"in r)return 13;if(!("mapValue"in r))return B(28295,{value:r});switch(no(r)){case z.pe:return 6;case z.fe:return 9007199254740991;case z.me:return 14;case z.he:return 12;case z.Te:return 10;case z.Pe:case z.Ie:return 3;case z.Re:return 5;case z.Ae:return 8;case z.Ve:return 1;case z.de:return 16;default:return 15}}function yt(r,e,t){if(r===e)return!0;const n=Ee(r);if(n!==Ee(e))return!1;switch(n){case 0:case 9007199254740991:case 16:case 1:return!0;case 2:return r.booleanValue===e.booleanValue;case 6:return as(r).isEqual(as(e));case 4:return function(i,o){if(typeof i.timestampValue=="string"&&typeof o.timestampValue=="string"&&i.timestampValue.length===o.timestampValue.length)return i.timestampValue===o.timestampValue;const c=nn(i.timestampValue),u=nn(o.timestampValue);return c.seconds===u.seconds&&c.nanos===u.nanos}(r,e);case 7:return r.stringValue===e.stringValue;case 8:return function(i,o){return ng(i,o)===0}(r,e);case 9:return r.referenceValue===e.referenceValue;case 11:return function(i,o){return fe(i.geoPointValue.latitude)===fe(o.geoPointValue.latitude)&&fe(i.geoPointValue.longitude)===fe(o.geoPointValue.longitude)}(r,e);case 3:return function(i,o,c){if(It(i)&&It(o))return eg(i,o)===0;if("integerValue"in i&&"integerValue"in o||On(i)&&On(o))return Ci(i)===Ci(o);let u,l;if("doubleValue"in i&&"doubleValue"in o)u=fe(i.doubleValue),l=fe(o.doubleValue);else{if(!c?.ye)return!1;u=fe(i.integerValue??i.doubleValue),l=fe(o.integerValue??o.doubleValue)}return u===l?!!c?.we||cs(u)===cs(l):!!(c===void 0||c.be)&&isNaN(u)&&isNaN(l)}(r,e,t);case 13:return os(r.arrayValue.values||[],e.arrayValue.values||[],(s,i)=>yt(s,i,t));case 14:case 15:return function(i,o,c){const u=i.mapValue.fields||{},l=o.mapValue.fields||{};if(br(u)!==br(l))return!1;for(const f in u)if(u.hasOwnProperty(f)&&(l[f]===void 0||!yt(u[f],l[f],c)))return!1;return!0}(r,e,t);case 5:return tg(r,e)===0;case 12:return rg(r,e)===0;case 10:return sg(r,e)===0;default:return B(52216,{left:r})}}function xi(r,e){return(r.values||[]).find(t=>yt(t,e))!==void 0}function je(r,e){if(r===e)return 0;const t=Ee(r),n=Ee(e);if(t!==n)return Q(t,n);switch(t){case 0:case 1:case 16:case 9007199254740991:return 0;case 2:return Q(r.booleanValue,e.booleanValue);case 3:return Ni(r,e);case 4:return cf(r.timestampValue,e.timestampValue);case 6:return cf(as(r),as(e));case 7:return Ri(r.stringValue,e.stringValue);case 8:return ng(r,e);case 9:return function(i,o){const c=i.split("/"),u=o.split("/");for(let l=0;l<c.length&&l<u.length;l++){const f=Q(c[l],u[l]);if(f!==0)return f}return Q(c.length,u.length)}(r.referenceValue,e.referenceValue);case 11:return function(i,o){const c=Q(fe(i.latitude),fe(o.latitude));return c!==0?c:Q(fe(i.longitude),fe(o.longitude))}(r.geoPointValue,e.geoPointValue);case 13:return uf(r.arrayValue,e.arrayValue);case 14:return function(i,o){const c=i.fields||{},u=o.fields||{},l=c[Rr]?.arrayValue,f=u[Rr]?.arrayValue,p=Q(l?.values?.length||0,f?.values?.length||0);return p!==0?p:uf(l,f)}(r.mapValue,e.mapValue);case 15:return function(i,o){if(i===hr.mapValue&&o===hr.mapValue)return 0;if(i===hr.mapValue)return 1;if(o===hr.mapValue)return-1;const c=i.fields||{},u=Object.keys(c),l=o.fields||{},f=Object.keys(l);u.sort(),f.sort();for(let p=0;p<u.length&&p<f.length;++p){const _=Ri(u[p],f[p]);if(_!==0)return _;const P=je(c[u[p]],l[f[p]]);if(P!==0)return P}return Q(u.length,f.length)}(r.mapValue,e.mapValue);case 5:return tg(r,e);case 12:return rg(r,e);case 10:return sg(r,e);default:throw B(23264,{Se:t})}}function Ci(r){let e;return e=On(r)?r.mapValue.fields[zn].integerValue:r.integerValue||r.doubleValue,fe(e)}function Zm(r){return r.mapValue.fields[rn].stringValue}function Ni(r,e){if(It(r)||It(e))return eg(r,e);const t=Ci(r),n=Ci(e);return isNaN(t)?isNaN(n)?0:-1:isNaN(n)?1:Q(t,n)}function eg(r,e){const t=af(r),n=af(e);return t.oe()&&n.oe()?0:t.isNaN()?n.isNaN()?0:-1:n.isNaN()?1:t.compareTo(n)}function af(r){return It(r)?$.fromString(Zm(r)):$.fromNumber(Ci(r))}function cf(r,e){if(typeof r=="string"&&typeof e=="string"&&r.length===e.length)return Q(r,e);const t=nn(r),n=nn(e),s=Q(t.seconds,n.seconds);return s!==0?s:Q(t.nanos,n.nanos)}function uf(r,e){const t=r.values||[],n=e.values||[];for(let s=0;s<t.length&&s<n.length;++s){const i=je(t[s],n[s]);if(i!==void 0&&i!==0)return i}return Q(t.length,n.length)}function tg(r,e){const t=r.mapValue.fields?.[Wt].mapValue?.fields?.[Si],n=e.mapValue.fields?.[Wt].mapValue?.fields?.[Si],s=r.mapValue.fields?.[Wt].mapValue?.fields?.[Vi],i=e.mapValue.fields?.[Wt].mapValue?.fields?.[Vi],o=Ni(t,n);return o!==0?o:Ni(s,i)}function lf(r){if("bytesValue"in r)return{subtype:0,bytes:Et(r.bytesValue)};const e=r.mapValue?.fields,t=e?.[hs],n=t?.bytesValue;if(!n)throw new Error("Received incorrect value for BsonBinaryData");const s=Et(n).toUint8Array();if(s.length===0)throw new Error("Received empty bytesValue for BsonBinaryData");const i=s[0],o=s.slice(1);return{subtype:i,bytes:le.fromUint8Array(o)}}function ng(r,e){const t=lf(r),n=lf(e);return t.subtype!==n.subtype?t.subtype<n.subtype?-1:1:t.bytes.compareTo(n.bytes)}function rg(r,e){const t=r.mapValue.fields,n=t?.[Ct]?.mapValue?.fields?.[us]?.stringValue??"",s=t?.[Ct]?.mapValue?.fields?.[ls]?.stringValue??"",i=e.mapValue.fields,o=i?.[Ct]?.mapValue?.fields?.[us]?.stringValue??"",c=i?.[Ct]?.mapValue?.fields?.[ls]?.stringValue??"",u=Ri(n,o);return u!==0?u:Q(s,c)}function sg(r,e){return Ri(r.mapValue.fields?.[Pr]?.stringValue??"",e.mapValue.fields?.[Pr]?.stringValue??"")}function ds(r){return Pu(r)}function Pu(r){return"nullValue"in r?"null":"booleanValue"in r?""+r.booleanValue:"integerValue"in r?""+r.integerValue:"doubleValue"in r?""+r.doubleValue:"timestampValue"in r?function(t){const n=nn(t);return`time(${n.seconds},${n.nanos})`}(r.timestampValue):"stringValue"in r?r.stringValue:"bytesValue"in r?function(t){return Et(t).toBase64()}(r.bytesValue):"referenceValue"in r?function(t){return U.fromName(t).toString()}(r.referenceValue):"geoPointValue"in r?function(t){return`geo(${t.latitude},${t.longitude})`}(r.geoPointValue):"arrayValue"in r?function(t){let n="[",s=!0;for(const i of t.values||[])s?s=!1:n+=",",n+=Pu(i);return n+"]"}(r.arrayValue):"mapValue"in r?function(t){const n=Object.keys(t.fields||{}).sort();let s="{",i=!0;for(const o of n)i?i=!1:s+=",",s+=`${o}:${Pu(t.fields[o])}`;return s+"}"}(r.mapValue):B(61005,{value:r})}function pa(r){switch(Ee(r)){case 0:case 2:return 4;case 3:return It(r)?16:8;case 4:case 11:return 16;case 6:const e=eo(r);return e?16+pa(e):16;case 7:return 2*r.stringValue.length;case 8:return"bytesValue"in r?Et(r.bytesValue).approximateByteSize():hf(r.mapValue);case 9:return r.referenceValue.length;case 13:return function(n){return(n.values||[]).reduce((s,i)=>s+pa(i),0)}(r.arrayValue);case 14:case 15:case 12:case 10:case 5:case 1:case 16:return hf(r.mapValue);default:throw B(13486,{value:r})}}function hf(r){let e=0;return Dr(r.fields,(t,n)=>{e+=t.length+pa(n)}),e}function ma(r,e){return{referenceValue:`projects/${r.projectId}/databases/${r.database}/documents/${e.path.canonicalString()}`}}function Nt(r){return!!r&&"integerValue"in r}function kt(r){return!!r&&"doubleValue"in r}function It(r){if(!r.mapValue?.fields)return!1;const e=r.mapValue.fields;return br(e)===1&&e[rn]&&!!e[rn].stringValue}function On(r){if(!r.mapValue?.fields)return!1;const e=r.mapValue.fields;return br(e)===1&&e[zn]?.integerValue!==void 0}function on(r){return Nt(r)||kt(r)||!!r&&On(r)||!!r&&It(r)}function Ln(r){return!!r&&"arrayValue"in r}function ot(r){return!!r&&"nullValue"in r}function ke(r){return!(!kt(r)||!isNaN(Number(r.doubleValue)))||!(!It(r)||Zm(r)!=="NaN")}function pr(r){return!!r&&"mapValue"in r}function no(r){if(!r.mapValue?.fields)return z.ge;const e=r.mapValue.fields,t=e[Za]?.stringValue;if(t&&of[t])return of[t];if(br(e)===1){const n=Object.keys(e);return Xm[n[0]]??z.ge}return z.ge}function Su(r){return(r?.mapValue?.fields||{})[Za]?.stringValue===ec}function Vu(r){return(r?.mapValue?.fields||{})[Rr]?.arrayValue}function li(r){if(r.geoPointValue)return{geoPointValue:{...r.geoPointValue}};if(r.timestampValue&&typeof r.timestampValue=="object")return{timestampValue:{...r.timestampValue}};if(r.mapValue){const e={mapValue:{fields:{}}};return Dr(r.mapValue.fields,(t,n)=>e.mapValue.fields[t]=li(n)),e}if(r.arrayValue){const e={arrayValue:{values:[]}};for(let t=0;t<(r.arrayValue.values||[]).length;++t)e.arrayValue.values[t]=li(r.arrayValue.values[t]);return e}return{...r}}function DE(r){if("nullValue"in r)return sn;if("booleanValue"in r)return{booleanValue:!1};if("integerValue"in r||"doubleValue"in r)return{doubleValue:NaN};if("timestampValue"in r)return{timestampValue:{seconds:Number.MIN_SAFE_INTEGER}};if("stringValue"in r)return{stringValue:""};if("bytesValue"in r)return{bytesValue:""};if("referenceValue"in r)return ma(Dn.empty(),U.empty());if("geoPointValue"in r)return{geoPointValue:{latitude:-90,longitude:-180}};if("arrayValue"in r)return{arrayValue:{}};if(!("mapValue"in r))return B(35942,{value:r});switch(no(r)){case z.me:return Wm;case z.Te:return Qm;case z.Re:return Ym;case z.Ae:return{bytesValue:""};case z.he:return Jm;case z.Pe:case z.Ie:return{doubleValue:NaN};case z.Ve:return yl;case z.de:return Il;default:return{mapValue:{}}}}function OE(r){if("nullValue"in r)return yl;if("booleanValue"in r)return{doubleValue:NaN};if("integerValue"in r||"doubleValue"in r)return{timestampValue:{seconds:Number.MIN_SAFE_INTEGER}};if("timestampValue"in r)return Ym;if("stringValue"in r)return{bytesValue:""};if("bytesValue"in r)return ma(Dn.empty(),U.empty());if("referenceValue"in r)return Qm;if("geoPointValue"in r)return Jm;if("arrayValue"in r)return Wm;if(!("mapValue"in r))return B(61959,{value:r});switch(no(r)){case z.me:return{mapValue:{}};case z.Te:return{geoPointValue:{latitude:-90,longitude:-180}};case z.Re:return{stringValue:""};case z.Ae:return ma(Dn.empty(),U.empty());case z.he:return{arrayValue:{}};case z.Pe:case z.Ie:return{timestampValue:{seconds:Number.MIN_SAFE_INTEGER}};case z.Ve:return{booleanValue:!1};case z.de:return hr;default:return Il}}function df(r,e){const t=je(r.value,e.value);return t!==0?t:r.inclusive&&!e.inclusive?-1:!r.inclusive&&e.inclusive?1:0}function ff(r,e){const t=je(r.value,e.value);return t!==0?t:r.inclusive&&!e.inclusive?1:!r.inclusive&&e.inclusive?-1:0}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class He{constructor(e){this.value=e}static empty(){return new He({mapValue:{}})}field(e){if(e.isEmpty())return this.value;{let t=this.value;for(let n=0;n<e.length-1;++n)if(t=(t.mapValue.fields||{})[e.get(n)],!pr(t))return null;return t=(t.mapValue.fields||{})[e.lastSegment()],t||null}}set(e,t){this.getFieldsMap(e.popLast())[e.lastSegment()]=li(t)}setAll(e){let t=be.emptyPath(),n={},s=[];e.forEach((o,c)=>{if(!t.isImmediateParentOf(c)){const u=this.getFieldsMap(t);this.applyChanges(u,n,s),n={},s=[],t=c.popLast()}o?n[c.lastSegment()]=li(o):s.push(c.lastSegment())});const i=this.getFieldsMap(t);this.applyChanges(i,n,s)}delete(e){const t=this.field(e.popLast());pr(t)&&t.mapValue.fields&&delete t.mapValue.fields[e.lastSegment()]}isEqual(e){return yt(this.value,e.value)}getFieldsMap(e){let t=this.value;t.mapValue.fields||(t.mapValue={fields:{}});for(let n=0;n<e.length;++n){let s=t.mapValue.fields[e.get(n)];pr(s)&&s.mapValue.fields||(s={mapValue:{fields:{}}},t.mapValue.fields[e.get(n)]=s),t=s}return t.mapValue.fields}applyChanges(e,t,n){Dr(t,(s,i)=>e[s]=i);for(const s of n)delete e[s]}clone(){return new He(li(this.value))}}function ig(r){const e=[];return Dr(r.fields,(t,n)=>{const s=new be([t]);if(pr(n)&&!function(o){return kE.has(no(o))}(n)){const i=ig(n.mapValue).fields;if(i.length===0)e.push(s);else for(const o of i)e.push(s.child(o))}else e.push(s)}),new pt(e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function wl(r,e){if(r.useProto3Json){if(isNaN(e))return{doubleValue:"NaN"};if(e===1/0)return{doubleValue:"Infinity"};if(e===-1/0)return{doubleValue:"-Infinity"}}return{doubleValue:cs(e)?"-0":e}}function ns(r){return{integerValue:""+r}}function tc(r,e,t){return Hm(e)?ns(e):wl(r,e)}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nc{constructor(){this._=void 0}}function LE(r,e,t){return r instanceof ki?function(s,i){const o={fields:{[zm]:{stringValue:jm},[Km]:{timestampValue:{seconds:s.seconds,nanos:s.nanoseconds}}}};return i&&gl(i)&&(i=eo(i)),i&&(o.fields[Gm]=i),{mapValue:o}}(t,e):r instanceof fs?ag(r,e):r instanceof ps?cg(r,e):r instanceof ms?function(s,i){const o=og(s,i),c=pf(o)+pf(s.xe);return It(o)||It(s.xe)?{mapValue:{fields:{[rn]:{stringValue:c.toString()}}}}:On(o)?kt(s.xe)?{doubleValue:c}:Nt(s.xe)?{integerValue:c.toString()}:{mapValue:{fields:{[zn]:ns(c)}}}:Nt(o)&&(Nt(s.xe)||On(s.xe))?ns(c):wl(s.serializer,c)}(r,e):r instanceof Di?function(s,i){return!on(i)||ke(s.xe)?s.xe:ke(i)?i:Ni(s.xe,i)<0?s.xe:i}(r,e):r instanceof Oi?function(s,i){return!on(i)||ke(s.xe)?s.xe:ke(i)?i:Ni(s.xe,i)>0?s.xe:i}(r,e):void 0}function ME(r,e,t){return r instanceof fs?ag(r,e):r instanceof ps?cg(r,e):t}function og(r,e){return r instanceof ms?on(e)?e:{integerValue:0}:null}class ki extends nc{}class fs extends nc{constructor(e){super(),this.elements=e}}function ag(r,e){const t=ug(e);for(const n of r.elements)t.some(s=>yt(s,n))||t.push(n);return{arrayValue:{values:t}}}class ps extends nc{constructor(e){super(),this.elements=e}}function cg(r,e){let t=ug(e);for(const n of r.elements)t=t.filter(s=>!yt(s,n));return{arrayValue:{values:t}}}class Tl extends nc{constructor(e,t){super(),this.serializer=e,this.xe=t}}class ms extends Tl{}class Di extends Tl{}class Oi extends Tl{}function pf(r){return Nt(r)?fe(r.integerValue):kt(r)?fe(r.doubleValue):On(r)?fe(r.mapValue.fields[zn].integerValue):It(r)?parseFloat(r.mapValue.fields[rn].stringValue):0}function ug(r){return Ln(r)&&r.arrayValue.values?r.arrayValue.values.slice():[]}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class UE{constructor(e,t){this.field=e,this.transform=t}}function FE(r,e){return r.field.isEqual(e.field)&&function(n,s){return n instanceof fs&&s instanceof fs||n instanceof ps&&s instanceof ps?os(n.elements,s.elements,yt):n instanceof ms&&s instanceof ms||n instanceof Di&&s instanceof Di||n instanceof Oi&&s instanceof Oi?yt(n.xe,s.xe):n instanceof ki&&s instanceof ki}(r.transform,e.transform)}class BE{constructor(e,t){this.version=e,this.transformResults=t}}class Ye{constructor(e,t){this.updateTime=e,this.exists=t}static none(){return new Ye}static exists(e){return new Ye(void 0,e)}static updateTime(e){return new Ye(e)}get isNone(){return this.updateTime===void 0&&this.exists===void 0}isEqual(e){return this.exists===e.exists&&(this.updateTime?!!e.updateTime&&this.updateTime.isEqual(e.updateTime):!e.updateTime)}}function Yo(r,e){return r.updateTime!==void 0?e.isFoundDocument()&&e.version.isEqual(r.updateTime):r.exists===void 0||r.exists===e.isFoundDocument()}class rc{}function lg(r,e){if(!r.hasLocalMutations||e&&e.fields.length===0)return null;if(e===null)return r.isNoDocument()?new sc(r.key,Ye.none()):new Ss(r.key,r.data,Ye.none());{const t=r.data,n=He.empty();let s=new ce(be.comparator);for(let i of e.fields)if(!s.has(i)){let o=t.field(i);o===null&&i.length>1&&(i=i.popLast(),o=t.field(i)),o===null?n.delete(i):n.set(i,o),s=s.add(i)}return new Gn(r.key,n,new pt(s.toArray()),Ye.none())}}function qE(r,e,t){r instanceof Ss?function(s,i,o){const c=s.value.clone(),u=gf(s.fieldTransforms,i,o.transformResults);c.setAll(u),i.convertToFoundDocument(o.version,c).setHasCommittedMutations()}(r,e,t):r instanceof Gn?function(s,i,o){if(!Yo(s.precondition,i))return void i.convertToUnknownDocument(o.version);const c=gf(s.fieldTransforms,i,o.transformResults),u=i.data;u.setAll(hg(s)),u.setAll(c),i.convertToFoundDocument(o.version,u).setHasCommittedMutations()}(r,e,t):function(s,i,o){i.convertToNoDocument(o.version).setHasCommittedMutations()}(0,e,t)}function hi(r,e,t,n){return r instanceof Ss?function(i,o,c,u){if(!Yo(i.precondition,o))return c;const l=i.value.clone(),f=_f(i.fieldTransforms,u,o);return l.setAll(f),o.convertToFoundDocument(o.version,l).setHasLocalMutations(),null}(r,e,t,n):r instanceof Gn?function(i,o,c,u){if(!Yo(i.precondition,o))return c;const l=_f(i.fieldTransforms,u,o),f=o.data;return f.setAll(hg(i)),f.setAll(l),o.convertToFoundDocument(o.version,f).setHasLocalMutations(),c===null?null:c.unionWith(i.fieldMask.fields).unionWith(i.fieldTransforms.map(p=>p.field))}(r,e,t,n):function(i,o,c){return Yo(i.precondition,o)?(o.convertToNoDocument(o.version).setHasLocalMutations(),null):c}(r,e,t)}function $E(r,e){let t=null;for(const n of r.fieldTransforms){const s=e.data.field(n.field),i=og(n.transform,s||null);i!=null&&(t===null&&(t=He.empty()),t.set(n.field,i))}return t||null}function mf(r,e){return r.type===e.type&&!!r.key.isEqual(e.key)&&!!r.precondition.isEqual(e.precondition)&&!!function(n,s){return n===void 0&&s===void 0||!(!n||!s)&&os(n,s,(i,o)=>FE(i,o))}(r.fieldTransforms,e.fieldTransforms)&&(r.type===0?r.value.isEqual(e.value):r.type!==1||r.data.isEqual(e.data)&&r.fieldMask.isEqual(e.fieldMask))}class Ss extends rc{constructor(e,t,n,s=[]){super(),this.key=e,this.value=t,this.precondition=n,this.fieldTransforms=s,this.type=0}getFieldMask(){return null}}class Gn extends rc{constructor(e,t,n,s,i=[]){super(),this.key=e,this.data=t,this.fieldMask=n,this.precondition=s,this.fieldTransforms=i,this.type=1}getFieldMask(){return this.fieldMask}}function hg(r){const e=new Map;return r.fieldMask.fields.forEach(t=>{if(!t.isEmpty()){const n=r.data.field(t);e.set(t,n)}}),e}function gf(r,e,t){const n=new Map;k(r.length===t.length,32656,{ve:t.length,De:r.length});for(let s=0;s<t.length;s++){const i=r[s],o=i.transform,c=e.data.field(i.field);n.set(i.field,ME(o,c,t[s]))}return n}function _f(r,e,t){const n=new Map;for(const s of r){const i=s.transform,o=t.data.field(s.field);n.set(s.field,LE(i,o,e))}return n}class sc extends rc{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=2,this.fieldTransforms=[]}getFieldMask(){return null}}class dg extends rc{constructor(e,t){super(),this.key=e,this.precondition=t,this.type=3,this.fieldTransforms=[]}getFieldMask(){return null}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gs{constructor(e,t){this.position=e,this.inclusive=t}}function yf(r,e,t){let n=0;for(let s=0;s<r.position.length;s++){const i=e[s],o=r.position[s];if(i.field.isKeyField()?n=U.comparator(U.fromName(o.referenceValue),t.key):n=je(o,t.data.field(i.field)),i.dir==="desc"&&(n*=-1),n!==0)break}return n}function If(r,e){if(r===null)return e===null;if(e===null||r.inclusive!==e.inclusive||r.position.length!==e.position.length)return!1;for(let t=0;t<r.position.length;t++)if(!yt(r.position[t],e.position[t]))return!1;return!0}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fg{}class se extends fg{constructor(e,t,n){super(),this.field=e,this.op=t,this.value=n}static create(e,t,n){return e.isKeyField()?t==="in"||t==="not-in"?this.createKeyFieldInFilter(e,t,n):new jE(e,t,n):t==="array-contains"?new KE(e,n):t==="in"?new Ig(e,n):t==="not-in"?new HE(e,n):t==="array-contains-any"?new WE(e,n):new se(e,t,n)}static createKeyFieldInFilter(e,t,n){return t==="in"?new zE(e,n):new GE(e,n)}matches(e){const t=e.data.field(this.field);return this.op==="!="?t!==null&&t.nullValue===void 0&&this.matchesComparison(je(t,this.value)):t!==null&&Ee(this.value)===Ee(t)&&this.matchesComparison(je(t,this.value))}matchesComparison(e){switch(this.op){case"<":return e<0;case"<=":return e<=0;case"==":return e===0;case"!=":return e!==0;case">":return e>0;case">=":return e>=0;default:return B(47266,{operator:this.op})}}isInequality(){return["<","<=",">",">=","!=","not-in"].indexOf(this.op)>=0}getFlattenedFilters(){return[this]}getFilters(){return[this]}}class ue extends fg{constructor(e,t){super(),this.filters=e,this.op=t,this.Ce=null}static create(e,t){return new ue(e,t)}matches(e){return _s(this)?this.filters.find(t=>!t.matches(e))===void 0:this.filters.find(t=>t.matches(e))!==void 0}getFlattenedFilters(){return this.Ce!==null||(this.Ce=this.filters.reduce((e,t)=>e.concat(t.getFlattenedFilters()),[])),this.Ce}getFilters(){return Object.assign([],this.filters)}}function _s(r){return r.op==="and"}function xu(r){return r.op==="or"}function El(r){return pg(r)&&_s(r)}function pg(r){for(const e of r.filters)if(e instanceof ue)return!1;return!0}function Cu(r){if(r instanceof se)return r.field.canonicalString()+r.op.toString()+ds(r.value);if(El(r))return r.filters.map(e=>Cu(e)).join(",");{const e=r.filters.map(t=>Cu(t)).join(",");return`${r.op}(${e})`}}function mg(r,e){return r instanceof se?function(n,s){return s instanceof se&&n.op===s.op&&n.field.isEqual(s.field)&&yt(n.value,s.value)}(r,e):r instanceof ue?function(n,s){return s instanceof ue&&n.op===s.op&&n.filters.length===s.filters.length?n.filters.reduce((i,o,c)=>i&&mg(o,s.filters[c]),!0):!1}(r,e):void B(19439)}function gg(r,e){const t=r.filters.concat(e);return ue.create(t,r.op)}function _g(r){return r instanceof se?function(t){return`${t.field.canonicalString()} ${t.op} ${ds(t.value)}`}(r):r instanceof ue?function(t){return t.op.toString()+" {"+t.getFilters().map(_g).join(" ,")+"}"}(r):"Filter"}class jE extends se{constructor(e,t,n){super(e,t,n),this.key=U.fromName(n.referenceValue)}matches(e){const t=U.comparator(e.key,this.key);return this.matchesComparison(t)}}class zE extends se{constructor(e,t){super(e,"in",t),this.keys=yg("in",t)}matches(e){return this.keys.some(t=>t.isEqual(e.key))}}class GE extends se{constructor(e,t){super(e,"not-in",t),this.keys=yg("not-in",t)}matches(e){return!this.keys.some(t=>t.isEqual(e.key))}}function yg(r,e){return(e.arrayValue?.values||[]).map(t=>U.fromName(t.referenceValue))}class KE extends se{constructor(e,t){super(e,"array-contains",t)}matches(e){const t=e.data.field(this.field);return Ln(t)&&xi(t.arrayValue,this.value)}}class Ig extends se{constructor(e,t){super(e,"in",t)}matches(e){const t=e.data.field(this.field);return t!==null&&xi(this.value.arrayValue,t)}}class HE extends se{constructor(e,t){super(e,"not-in",t)}matches(e){if(xi(this.value.arrayValue,{nullValue:"NULL_VALUE"}))return!1;const t=e.data.field(this.field);return t!==null&&t.nullValue===void 0&&!xi(this.value.arrayValue,t)}}class WE extends se{constructor(e,t){super(e,"array-contains-any",t)}matches(e){const t=e.data.field(this.field);return!(!Ln(t)||!t.arrayValue.values)&&t.arrayValue.values.some(n=>xi(this.value.arrayValue,n))}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ga{constructor(e,t="asc"){this.field=e,this.dir=t}}function QE(r,e){return r.dir===e.dir&&r.field.isEqual(e.field)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class j{static fromTimestamp(e){return new j(e)}static min(){return new j(new ae(0,0))}static max(){return new j(new ae(253402300799,999999999))}constructor(e){this.timestamp=e}compareTo(e){return this.timestamp._compareTo(e.timestamp)}isEqual(e){return this.timestamp.isEqual(e.timestamp)}toMicroseconds(){return 1e6*this.timestamp.seconds+this.timestamp.nanoseconds/1e3}toString(){return"SnapshotVersion("+this.timestamp.toString()+")"}toTimestamp(){return this.timestamp}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ge{constructor(e,t,n,s,i,o,c){this.key=e,this.documentType=t,this.version=n,this.readTime=s,this.createTime=i,this.data=o,this.documentState=c}static newInvalidDocument(e){return new ge(e,0,j.min(),j.min(),j.min(),He.empty(),0)}static newFoundDocument(e,t,n,s){return new ge(e,1,t,j.min(),n,s,0)}static newNoDocument(e,t){return new ge(e,2,t,j.min(),j.min(),He.empty(),0)}static newUnknownDocument(e,t){return new ge(e,3,t,j.min(),j.min(),He.empty(),2)}convertToFoundDocument(e,t){return!this.createTime.isEqual(j.min())||this.documentType!==2&&this.documentType!==0||(this.createTime=e),this.version=e,this.documentType=1,this.data=t,this.documentState=0,this}convertToNoDocument(e){return this.version=e,this.documentType=2,this.data=He.empty(),this.documentState=0,this}convertToUnknownDocument(e){return this.version=e,this.documentType=3,this.data=He.empty(),this.documentState=2,this}setHasCommittedMutations(){return this.documentState=2,this}setHasLocalMutations(){return this.documentState=1,this.version=j.min(),this}setReadTime(e){return this.readTime=e,this}get hasLocalMutations(){return this.documentState===1}get hasCommittedMutations(){return this.documentState===2}get hasPendingWrites(){return this.hasLocalMutations||this.hasCommittedMutations}isValidDocument(){return this.documentType!==0}isFoundDocument(){return this.documentType===1}isNoDocument(){return this.documentType===2}isUnknownDocument(){return this.documentType===3}isEqual(e){return e instanceof ge&&this.key.isEqual(e.key)&&this.version.isEqual(e.version)&&this.documentType===e.documentType&&this.documentState===e.documentState&&this.data.isEqual(e.data)}mutableCopy(){return new ge(this.key,this.documentType,this.version,this.readTime,this.createTime,this.data.clone(),this.documentState)}toString(){return`Document(${this.key}, ${this.version}, ${JSON.stringify(this.data.value)}, {createTime: ${this.createTime}}), {documentType: ${this.documentType}}), {documentState: ${this.documentState}})`}}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ys=-1;class _a{constructor(e,t,n,s){this.indexId=e,this.collectionGroup=t,this.fields=n,this.indexState=s}}function Nu(r){return r.fields.find(e=>e.kind===2)}function rr(r){return r.fields.filter(e=>e.kind!==2)}_a.UNKNOWN_ID=-1;class Jo{constructor(e,t){this.fieldPath=e,this.kind=t}}class Li{constructor(e,t){this.sequenceNumber=e,this.offset=t}static empty(){return new Li(0,ut.min())}}function wg(r,e){const t=r.toTimestamp().seconds,n=r.toTimestamp().nanoseconds+1,s=j.fromTimestamp(n===1e9?new ae(t+1,0):new ae(t,n));return new ut(s,U.empty(),e)}function Tg(r){return new ut(r.readTime,r.key,ys)}class ut{constructor(e,t,n){this.readTime=e,this.documentKey=t,this.largestBatchId=n}static min(){return new ut(j.min(),U.empty(),ys)}static max(){return new ut(j.max(),U.empty(),ys)}}function vl(r,e){let t=r.readTime.compareTo(e.readTime);return t!==0?t:(t=U.comparator(r.documentKey,e.documentKey),t!==0?t:Q(r.largestBatchId,e.largestBatchId))}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class YE{constructor(e,t=null,n=[],s=[],i=null,o=null,c=null){this.path=e,this.collectionGroup=t,this.orderBy=n,this.filters=s,this.limit=i,this.startAt=o,this.endAt=c,this.Fe=null}}function ku(r,e=null,t=[],n=[],s=null,i=null,o=null){return new YE(r,e,t,n,s,i,o)}function ya(r){const e=q(r);if(e.Fe===null){let t=e.path.canonicalString();e.collectionGroup!==null&&(t+="|cg:"+e.collectionGroup),t+="|f:",t+=e.filters.map(n=>Cu(n)).join(","),t+="|ob:",t+=e.orderBy.map(n=>function(i){return i.field.canonicalString()+i.dir}(n)).join(","),Xa(e.limit)||(t+="|l:",t+=e.limit),e.startAt&&(t+="|lb:",t+=e.startAt.inclusive?"b:":"a:",t+=e.startAt.position.map(n=>ds(n)).join(",")),e.endAt&&(t+="|ub:",t+=e.endAt.inclusive?"a:":"b:",t+=e.endAt.position.map(n=>ds(n)).join(",")),e.Fe=t}return e.Fe}function Al(r,e){if(r.limit!==e.limit||r.orderBy.length!==e.orderBy.length)return!1;for(let t=0;t<r.orderBy.length;t++)if(!QE(r.orderBy[t],e.orderBy[t]))return!1;if(r.filters.length!==e.filters.length)return!1;for(let t=0;t<r.filters.length;t++)if(!mg(r.filters[t],e.filters[t]))return!1;return r.collectionGroup===e.collectionGroup&&!!r.path.isEqual(e.path)&&!!If(r.startAt,e.startAt)&&If(r.endAt,e.endAt)}function Kt(r){return!!r.isCorePipeline}function bl(r){return!!r.path&&U.isDocumentKey(r.path)&&r.collectionGroup===null&&r.filters.length===0}function Ia(r,e){return r.filters.filter(t=>t instanceof se&&t.field.isEqual(e))}function wf(r,e,t){let n=sn,s=!0;for(const i of Ia(r,e)){let o=sn,c=!0;switch(i.op){case"<":case"<=":o=DE(i.value);break;case"==":case"in":case">=":o=i.value;break;case">":o=i.value,c=!1;break;case"!=":case"not-in":o=yl}df({value:n,inclusive:s},{value:o,inclusive:c})<0&&(n=o,s=c)}if(t!==null){for(let i=0;i<r.orderBy.length;++i)if(r.orderBy[i].field.isEqual(e)){const o=t.position[i];df({value:n,inclusive:s},{value:o,inclusive:t.inclusive})<0&&(n=o,s=t.inclusive);break}}return{value:n,inclusive:s}}function Tf(r,e,t){let n=hr,s=!0;for(const i of Ia(r,e)){let o=hr,c=!0;switch(i.op){case">=":case">":o=OE(i.value),c=!1;break;case"==":case"in":case"<=":o=i.value;break;case"<":o=i.value,c=!1;break;case"!=":case"not-in":o=Il}ff({value:n,inclusive:s},{value:o,inclusive:c})>0&&(n=o,s=c)}if(t!==null){for(let i=0;i<r.orderBy.length;++i)if(r.orderBy[i].field.isEqual(e)){const o=t.position[i];ff({value:n,inclusive:s},{value:o,inclusive:t.inclusive})>0&&(n=o,s=t.inclusive);break}}return{value:n,inclusive:s}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ic{constructor(e,t=null,n=[],s=[],i=null,o="F",c=null,u=null){this.path=e,this.collectionGroup=t,this.explicitOrderBy=n,this.filters=s,this.limit=i,this.limitType=o,this.startAt=c,this.endAt=u,this.Oe=null,this.Me=null,this.Ne=null,this.startAt,this.endAt}}function Eg(r,e,t,n,s,i,o,c){return new ic(r,e,t,n,s,i,o,c)}function ro(r){return new ic(r)}function Ef(r){return r.filters.length===0&&r.limit===null&&r.startAt==null&&r.endAt==null&&(r.explicitOrderBy.length===0||r.explicitOrderBy.length===1&&r.explicitOrderBy[0].field.isKeyField())}function JE(r){return U.isDocumentKey(r.path)&&r.collectionGroup===null&&r.filters.length===0}function XE(r){return r.collectionGroup!==null}function di(r){const e=q(r);if(e.Oe===null){e.Oe=[];const t=new Set;for(const i of e.explicitOrderBy)e.Oe.push(i),t.add(i.field.canonicalString());const n=e.explicitOrderBy.length>0?e.explicitOrderBy[e.explicitOrderBy.length-1].dir:"asc";(function(o){let c=new ce(be.comparator);return o.filters.forEach(u=>{u.getFlattenedFilters().forEach(l=>{l.isInequality()&&(c=c.add(l.field))})}),c})(e).forEach(i=>{t.has(i.canonicalString())||i.isKeyField()||e.Oe.push(new ga(i,n))}),t.has(be.keyField().canonicalString())||e.Oe.push(new ga(be.keyField(),n))}return e.Oe}function ct(r){const e=q(r);return e.Me||(e.Me=ZE(e,di(r))),e.Me}function ZE(r,e){if(r.limitType==="F")return ku(r.path,r.collectionGroup,e,r.filters,r.limit,r.startAt,r.endAt);{e=e.map(s=>{const i=s.dir==="desc"?"asc":"desc";return new ga(s.field,i)});const t=r.endAt?new gs(r.endAt.position,r.endAt.inclusive):null,n=r.startAt?new gs(r.startAt.position,r.startAt.inclusive):null;return ku(r.path,r.collectionGroup,e,r.filters,r.limit,t,n)}}function Du(r,e,t){return new ic(r.path,r.collectionGroup,r.explicitOrderBy.slice(),r.filters.slice(),e,t,r.startAt,r.endAt)}function e0(r,e){return Al(ct(r),ct(e))&&r.limitType===e.limitType}function fi(r){return`Query(target=${function(t){let n=t.path.canonicalString();return t.collectionGroup!==null&&(n+=" collectionGroup="+t.collectionGroup),t.filters.length>0&&(n+=`, filters: [${t.filters.map(s=>_g(s)).join(", ")}]`),Xa(t.limit)||(n+=", limit: "+t.limit),t.orderBy.length>0&&(n+=`, orderBy: [${t.orderBy.map(s=>function(o){return`${o.field.canonicalString()} (${o.dir})`}(s)).join(", ")}]`),t.startAt&&(n+=", startAt: ",n+=t.startAt.inclusive?"b:":"a:",n+=t.startAt.position.map(s=>ds(s)).join(",")),t.endAt&&(n+=", endAt: ",n+=t.endAt.inclusive?"a:":"b:",n+=t.endAt.position.map(s=>ds(s)).join(",")),`Target(${n})`}(ct(r))}; limitType=${r.limitType})`}function oc(r,e){return e.isFoundDocument()&&function(n,s){const i=s.key.path;return n.collectionGroup!==null?s.key.hasCollectionId(n.collectionGroup)&&n.path.isPrefixOf(i):U.isDocumentKey(n.path)?n.path.isEqual(i):n.path.isImmediateParentOf(i)}(r,e)&&function(n,s){for(const i of di(n))if(!i.field.isKeyField()&&s.data.field(i.field)===null)return!1;return!0}(r,e)&&function(n,s){for(const i of n.filters)if(!i.matches(s))return!1;return!0}(r,e)&&function(n,s){return!(n.startAt&&!function(o,c,u){const l=yf(o,c,u);return o.inclusive?l<=0:l<0}(n.startAt,di(n),s)||n.endAt&&!function(o,c,u){const l=yf(o,c,u);return o.inclusive?l>=0:l>0}(n.endAt,di(n),s))}(r,e)}function Rl(r){return(e,t)=>{let n=!1;for(const s of di(r)){const i=t0(s,e,t);if(i!==0)return i;n=n||s.field.isKeyField()}return 0}}function t0(r,e,t){const n=r.field.isKeyField()?U.comparator(e.key,t.key):function(i,o,c){const u=o.data.field(i),l=c.data.field(i);return u!==null&&l!==null?je(u,l):B(42886)}(r.field,e,t);switch(r.dir){case"asc":return n;case"desc":return-1*n;default:return B(19790,{direction:r.dir})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class n0{constructor(e,t){this.count=e,this.unchangedNames=t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */var Te,ie;function r0(r){switch(r){case C.OK:return B(64938);case C.CANCELLED:case C.UNKNOWN:case C.DEADLINE_EXCEEDED:case C.RESOURCE_EXHAUSTED:case C.INTERNAL:case C.UNAVAILABLE:case C.UNAUTHENTICATED:return!1;case C.INVALID_ARGUMENT:case C.NOT_FOUND:case C.ALREADY_EXISTS:case C.PERMISSION_DENIED:case C.FAILED_PRECONDITION:case C.ABORTED:case C.OUT_OF_RANGE:case C.UNIMPLEMENTED:case C.DATA_LOSS:return!0;default:return B(15467,{code:r})}}function vg(r){if(r===void 0)return Ie("GRPC error has no .code"),C.UNKNOWN;switch(r){case Te.OK:return C.OK;case Te.CANCELLED:return C.CANCELLED;case Te.UNKNOWN:return C.UNKNOWN;case Te.DEADLINE_EXCEEDED:return C.DEADLINE_EXCEEDED;case Te.RESOURCE_EXHAUSTED:return C.RESOURCE_EXHAUSTED;case Te.INTERNAL:return C.INTERNAL;case Te.UNAVAILABLE:return C.UNAVAILABLE;case Te.UNAUTHENTICATED:return C.UNAUTHENTICATED;case Te.INVALID_ARGUMENT:return C.INVALID_ARGUMENT;case Te.NOT_FOUND:return C.NOT_FOUND;case Te.ALREADY_EXISTS:return C.ALREADY_EXISTS;case Te.PERMISSION_DENIED:return C.PERMISSION_DENIED;case Te.FAILED_PRECONDITION:return C.FAILED_PRECONDITION;case Te.ABORTED:return C.ABORTED;case Te.OUT_OF_RANGE:return C.OUT_OF_RANGE;case Te.UNIMPLEMENTED:return C.UNIMPLEMENTED;case Te.DATA_LOSS:return C.DATA_LOSS;default:return B(39323,{code:r})}}(ie=Te||(Te={}))[ie.OK=0]="OK",ie[ie.CANCELLED=1]="CANCELLED",ie[ie.UNKNOWN=2]="UNKNOWN",ie[ie.INVALID_ARGUMENT=3]="INVALID_ARGUMENT",ie[ie.DEADLINE_EXCEEDED=4]="DEADLINE_EXCEEDED",ie[ie.NOT_FOUND=5]="NOT_FOUND",ie[ie.ALREADY_EXISTS=6]="ALREADY_EXISTS",ie[ie.PERMISSION_DENIED=7]="PERMISSION_DENIED",ie[ie.UNAUTHENTICATED=16]="UNAUTHENTICATED",ie[ie.RESOURCE_EXHAUSTED=8]="RESOURCE_EXHAUSTED",ie[ie.FAILED_PRECONDITION=9]="FAILED_PRECONDITION",ie[ie.ABORTED=10]="ABORTED",ie[ie.OUT_OF_RANGE=11]="OUT_OF_RANGE",ie[ie.UNIMPLEMENTED=12]="UNIMPLEMENTED",ie[ie.INTERNAL=13]="INTERNAL",ie[ie.UNAVAILABLE=14]="UNAVAILABLE",ie[ie.DATA_LOSS=15]="DATA_LOSS";/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class dn{constructor(e,t){this.mapKeyFn=e,this.equalsFn=t,this.inner={},this.innerSize=0}get(e){const t=this.mapKeyFn(e),n=this.inner[t];if(n!==void 0){for(const[s,i]of n)if(this.equalsFn(s,e))return i}}has(e){return this.get(e)!==void 0}set(e,t){const n=this.mapKeyFn(e),s=this.inner[n];if(s===void 0)return this.inner[n]=[[e,t]],void this.innerSize++;for(let i=0;i<s.length;i++)if(this.equalsFn(s[i][0],e))return void(s[i]=[e,t]);s.push([e,t]),this.innerSize++}delete(e){const t=this.mapKeyFn(e),n=this.inner[t];if(n===void 0)return!1;for(let s=0;s<n.length;s++)if(this.equalsFn(n[s][0],e))return n.length===1?delete this.inner[t]:n.splice(s,1),this.innerSize--,!0;return!1}forEach(e){Dr(this.inner,(t,n)=>{for(const[s,i]of n)e(s,i)})}isEmpty(){return Bm(this.inner)}size(){return this.innerSize}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const s0=new de(U.comparator);function Ae(){return s0}const Ag=new de(U.comparator);function ir(...r){let e=Ag;for(const t of r)e=e.insert(t.key,t);return e}function bg(r){let e=Ag;return r.forEach((t,n)=>e=e.insert(t,n.overlayedDocument)),e}function ft(){return pi()}function Rg(){return pi()}function pi(){return new dn(r=>r.toString(),(r,e)=>r.isEqual(e))}const i0=new de(U.comparator),o0=new ce(U.comparator);function X(...r){let e=o0;for(const t of r)e=e.add(t);return e}const a0=new ce(Q);function Pl(){return a0}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function c0(){return new TextEncoder}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const u0=new Vn([4294967295,4294967295],0);function vf(r){const e=c0().encode(r),t=new Nm;return t.update(e),new Uint8Array(t.digest())}function Af(r){const e=new DataView(r.buffer),t=e.getUint32(0,!0),n=e.getUint32(4,!0),s=e.getUint32(8,!0),i=e.getUint32(12,!0);return[new Vn([t,n],0),new Vn([s,i],0)]}class Sl{constructor(e,t,n){if(this.bitmap=e,this.padding=t,this.hashCount=n,t<0||t>=8)throw new oi(`Invalid padding: ${t}`);if(n<0)throw new oi(`Invalid hash count: ${n}`);if(e.length>0&&this.hashCount===0)throw new oi(`Invalid hash count: ${n}`);if(e.length===0&&t!==0)throw new oi(`Invalid padding when bitmap length is 0: ${t}`);this.Be=8*e.length-t,this.Le=Vn.fromNumber(this.Be)}$e(e,t,n){let s=e.add(t.multiply(Vn.fromNumber(n)));return s.compare(u0)===1&&(s=new Vn([s.getBits(0),s.getBits(1)],0)),s.modulo(this.Le).toNumber()}Ue(e){return!!(this.bitmap[Math.floor(e/8)]&1<<e%8)}mightContain(e){if(this.Be===0)return!1;const t=vf(e),[n,s]=Af(t);for(let i=0;i<this.hashCount;i++){const o=this.$e(n,s,i);if(!this.Ue(o))return!1}return!0}static create(e,t,n){const s=e%8==0?0:8-e%8,i=new Uint8Array(Math.ceil(e/8)),o=new Sl(i,s,t);return n.forEach(c=>o.insert(c)),o}insert(e){if(this.Be===0)return;const t=vf(e),[n,s]=Af(t);for(let i=0;i<this.hashCount;i++){const o=this.$e(n,s,i);this.ke(o)}}ke(e){const t=Math.floor(e/8),n=e%8;this.bitmap[t]|=1<<n}}class oi extends Error{constructor(){super(...arguments),this.name="BloomFilterError"}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Vs{constructor(e,t,n,s,i,o){this.snapshotVersion=e,this.targetChanges=t,this.targetMismatches=n,this.documentUpdates=s,this.augmentedDocumentUpdates=i,this.resolvedLimboDocuments=o}static createSynthesizedRemoteEventForCurrentChange(e,t,n){const s=new Map;return s.set(e,so.createSynthesizedTargetChangeForCurrentChange(e,t,n)),new Vs(j.min(),s,new de(Q),Ae(),Ae(),X())}}class so{constructor(e,t,n,s,i){this.resumeToken=e,this.current=t,this.addedDocuments=n,this.modifiedDocuments=s,this.removedDocuments=i}static createSynthesizedTargetChangeForCurrentChange(e,t,n){return new so(n,t,X(),X(),X())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Xo{constructor(e,t,n,s){this.Qe=e,this.removedTargetIds=t,this.key=n,this.qe=s}}class Pg{constructor(e,t){this.targetId=e,this.Ke=t}}class Sg{constructor(e,t,n=le.EMPTY_BYTE_STRING,s=null){this.state=e,this.targetIds=t,this.resumeToken=n,this.cause=s}}class bf{constructor(e){this.targetId=e,this.We=0,this.Ge=Rf(),this.je=le.EMPTY_BYTE_STRING,this.ze=!1,this.He=!0}get current(){return this.ze}get resumeToken(){return this.je}get Je(){return this.We!==0}get Ye(){return this.He}Ze(e){e.approximateByteSize()>0&&(this.He=!0,this.je=e)}Xe(){let e=X(),t=X(),n=X();return this.Ge.forEach((s,i)=>{switch(i){case 0:e=e.add(s);break;case 2:t=t.add(s);break;case 1:n=n.add(s);break;default:B(38017,{changeType:i})}}),new so(this.je,this.ze,e,t,n)}et(){this.He=!1,this.Ge=Rf()}tt(e,t){this.He=!0,this.Ge=this.Ge.insert(e,t)}nt(e){this.He=!0,this.Ge=this.Ge.remove(e)}rt(){this.We+=1}it(){this.We-=1,k(this.We>=0,3241,{We:this.We,targetId:this.targetId})}st(){this.He=!0,this.ze=!0}}const Xs="WatchChangeAggregator";class l0{constructor(e){this._t=e,this.ot=new Map,this.ut=Ae(),this.ct=Mo(),this.lt=Ae(),this.Et=Mo(),this.ht=new de(Q)}Tt(e){for(const t of e.Qe)e.qe&&e.qe.isFoundDocument()?this.Pt(t,e.qe):this.It(t,e.key,e.qe);for(const t of e.removedTargetIds)this.It(t,e.key,e.qe)}Rt(e){this.forEachTarget(e,t=>{const n=this.ot.get(t);if(n)switch(e.state){case 0:this.At(t)&&n.Ze(e.resumeToken);break;case 1:n.it(),n.Je||n.et(),n.Ze(e.resumeToken);break;case 2:n.it(),n.Je||this.removeTarget(t);break;case 3:this.At(t)&&(n.st(),n.Ze(e.resumeToken));break;case 4:this.At(t)&&(this.Vt(t),n.Ze(e.resumeToken));break;default:B(56790,{state:e.state})}else N(Xs,`handleTargetChange received targetChange for untracked target ID (${t}) with state (${e.state})`)})}forEachTarget(e,t){e.targetIds.length>0?e.targetIds.forEach(t):this.ot.forEach((n,s)=>{this.At(s)&&t(s)})}dt(e){return Kt(e)?e.getPipelineSourceType()==="documents"&&e.getPipelineDocuments()?.length===1:bl(e)}ft(e){const t=e.targetId,n=e.Ke.count,s=this.gt(t);if(s){const i=s.target;if(this.dt(i))if(n===0){const o=new U(Kt(i)?re.fromString(i.getPipelineDocuments()[0]):i.path);this.It(t,o,ge.newNoDocument(o,j.min()))}else k(n===1,20013,"Single document existence filter with count: "+n);else{const o=this.yt(t);if(o!==n){const c=this.wt(e),u=c?this.bt(c,e,o):1;if(u!==0){this.Vt(t);const l=u===2?"TargetPurposeExistenceFilterMismatchBloom":"TargetPurposeExistenceFilterMismatch";this.ht=this.ht.insert(t,l)}}}}}wt(e){const t=e.Ke.unchangedNames;if(!t||!t.bits)return null;const{bits:{bitmap:n="",padding:s=0},hashCount:i=0}=t;let o,c;try{o=Et(n).toUint8Array()}catch(u){if(u instanceof $m)return _t("Decoding the base64 bloom filter in existence filter failed ("+u.message+"); ignoring the bloom filter and falling back to full re-query."),null;throw u}try{c=new Sl(o,s,i)}catch(u){return _t(u instanceof oi?"BloomFilter error: ":"Applying bloom filter failed: ",u),null}return c.Be===0?null:c}bt(e,t,n){return t.Ke.count===n-this.vt(e,t.targetId)?0:2}vt(e,t){const n=this._t.getRemoteKeysForTarget(t);let s=0;return n.forEach(i=>{const o=this._t.xt(),c=`projects/${o.projectId}/databases/${o.database}/documents/${i.path.canonicalString()}`;e.mightContain(c)||(this.It(t,i,null),s++)}),s}Dt(e){const t=new Map;this.ot.forEach((i,o)=>{const c=this.gt(o);if(c){if(i.current&&this.dt(c.target)){const u=Kt(c.target)?re.fromString(c.target.getPipelineDocuments()[0]):c.target.path,l=new U(u);this.Ct(l).has(o)||this.Ft(o,l)||this.It(o,l,ge.newNoDocument(l,e))}i.Ye&&(t.set(o,i.Xe()),i.et())}});let n=X();this.Et.forEach((i,o)=>{let c=!0;o.forEachWhile(u=>{const l=this.gt(u);return!l||l.purpose==="TargetPurposeLimboResolution"||(c=!1,!1)}),c&&(n=n.add(i))}),this.ut.forEach((i,o)=>o.setReadTime(e)),this.lt.forEach((i,o)=>o.setReadTime(e));const s=new Vs(e,t,this.ht,this.ut,this.lt,n);return this.ut=Ae(),this.ct=Mo(),this.lt=Ae(),this.Et=Mo(),this.ht=new de(Q),s}Pt(e,t){const n=this.ot.get(e);if(!n||!this.At(e))return void N(Xs,`addDocumentToTarget received document for unknown inactive target (${e})`);const s=this.Ft(e,t.key)?2:0;n.tt(t.key,s),Kt(this.gt(e).target)&&this.gt(e).target.getPipelineFlavor()!=="exact"?this.lt=this.lt.insert(t.key,t):this.ut=this.ut.insert(t.key,t),this.ct=this.ct.insert(t.key,this.Ct(t.key).add(e)),this.Et=this.Et.insert(t.key,this.Ot(t.key).add(e))}It(e,t,n){const s=this.ot.get(e);s&&this.At(e)?(this.Ft(e,t)?s.tt(t,1):s.nt(t),this.Et=this.Et.insert(t,this.Ot(t).delete(e)),this.Et=this.Et.insert(t,this.Ot(t).add(e)),n&&(Kt(this.gt(e).target)&&this.gt(e).target.getPipelineFlavor()!=="exact"?this.lt=this.lt.insert(t,n):this.ut=this.ut.insert(t,n))):N(Xs,`removeDocumentFromTarget received document for unknown or inactive target (${e})`)}removeTarget(e){this.ot.delete(e)}yt(e){const t=this.ot.get(e);if(!t)return 0;const n=t.Xe();return this._t.getRemoteKeysForTarget(e).size+n.addedDocuments.size-n.removedDocuments.size}rt(e){let t=this.ot.get(e);t||(N(Xs,`recordPendingTargetRequest set up tracking for target ID ${e}`),t=new bf(e),this.ot.set(e,t)),t.rt()}Ot(e){let t=this.Et.get(e);return t||(t=new ce(Q),this.Et=this.Et.insert(e,t)),t}Ct(e){let t=this.ct.get(e);return t||(t=new ce(Q),this.ct=this.ct.insert(e,t)),t}At(e){const t=this.gt(e)!==null;return t||N(Xs,"Detected inactive target",e),t}gt(e){const t=this.ot.get(e);return t===void 0||t.Je?null:this._t.Mt(e)}Vt(e){this.ot.set(e,new bf(e)),this._t.getRemoteKeysForTarget(e).forEach(t=>{this.It(e,t,null)})}Ft(e,t){return this._t.getRemoteKeysForTarget(e).has(t)}}function Mo(){return new de(U.comparator)}function Rf(){return new de(U.comparator)}const h0={asc:"ASCENDING",desc:"DESCENDING"},d0={"<":"LESS_THAN","<=":"LESS_THAN_OR_EQUAL",">":"GREATER_THAN",">=":"GREATER_THAN_OR_EQUAL","==":"EQUAL","!=":"NOT_EQUAL","array-contains":"ARRAY_CONTAINS",in:"IN","not-in":"NOT_IN","array-contains-any":"ARRAY_CONTAINS_ANY"},f0={and:"AND",or:"OR"};class p0{constructor(e,t){this.databaseId=e,this.useProto3Json=t}}function Ou(r,e){return r.useProto3Json||Xa(e)?e:{value:e}}function mr(r,e){return r.useProto3Json?`${new Date(1e3*e.seconds).toISOString().replace(/\.\d*/,"").replace("Z","")}.${("000000000"+e.nanoseconds).slice(-9)}Z`:{seconds:""+e.seconds,nanos:e.nanoseconds}}function Vl(r){const e=nn(r);return new ae(e.seconds,e.nanos)}function Lu(r,e){return r.useProto3Json?e.toBase64():e.toUint8Array()}function Zo(r,e){return mr(r,e.toTimestamp())}function We(r){return k(!!r,49232),j.fromTimestamp(Vl(r))}function xl(r,e){return Mu(r,e).canonicalString()}function Mu(r,e){const t=function(s){return new re(["projects",s.projectId,"databases",s.database])}(r).child("documents");return e===void 0?t:t.child(e)}function Vg(r){const e=re.fromString(r);return k(Fg(e),10190,{key:e.toString()}),e}function Mi(r,e){return xl(r.databaseId,e.path)}function gr(r,e){const t=Vg(e);if(t.get(1)!==r.databaseId.projectId)throw new M(C.INVALID_ARGUMENT,"Tried to deserialize key from different project: "+t.get(1)+" vs "+r.databaseId.projectId);if(t.get(3)!==r.databaseId.database)throw new M(C.INVALID_ARGUMENT,"Tried to deserialize key from different database: "+t.get(3)+" vs "+r.databaseId.database);return new U(Ng(t))}function xg(r,e){return xl(r.databaseId,e)}function Cg(r){const e=Vg(r);return e.length===4?re.emptyPath():Ng(e)}function Uu(r){return new re(["projects",r.databaseId.projectId,"databases",r.databaseId.database]).canonicalString()}function Ng(r){return k(r.length>4&&r.get(4)==="documents",29091,{key:r.toString()}),r.popFirst(5)}function Pf(r,e,t){return{name:Mi(r,e),fields:t.value.mapValue.fields}}function m0(r,e,t){const n=gr(r,e.name),s=We(e.updateTime),i=e.createTime?We(e.createTime):j.min(),o=new He({mapValue:{fields:e.fields}}),c=ge.newFoundDocument(n,s,i,o);return t&&c.setHasCommittedMutations(),t?c.setHasCommittedMutations():c}function g0(r,e){let t;if("targetChange"in e){e.targetChange;const n=function(l){return l==="NO_CHANGE"?0:l==="ADD"?1:l==="REMOVE"?2:l==="CURRENT"?3:l==="RESET"?4:B(39313,{state:l})}(e.targetChange.targetChangeType||"NO_CHANGE"),s=e.targetChange.targetIds||[],i=function(l,f){return l.useProto3Json?(k(f===void 0||typeof f=="string",58123),le.fromBase64String(f||"")):(k(f===void 0||f instanceof Buffer||f instanceof Uint8Array,16193),le.fromUint8Array(f||new Uint8Array))}(r,e.targetChange.resumeToken),o=e.targetChange.cause,c=o&&function(l){const f=l.code===void 0?C.UNKNOWN:vg(l.code);return new M(f,l.message||"")}(o);t=new Sg(n,s,i,c||null)}else if("documentChange"in e){e.documentChange;const n=e.documentChange;n.document,n.document.name,n.document.updateTime;const s=gr(r,n.document.name),i=We(n.document.updateTime),o=n.document.createTime?We(n.document.createTime):j.min(),c=new He({mapValue:{fields:n.document.fields}}),u=ge.newFoundDocument(s,i,o,c),l=n.targetIds||[],f=n.removedTargetIds||[];t=new Xo(l,f,u.key,u)}else if("documentDelete"in e){e.documentDelete;const n=e.documentDelete;n.document;const s=gr(r,n.document),i=n.readTime?We(n.readTime):j.min(),o=ge.newNoDocument(s,i),c=n.removedTargetIds||[];t=new Xo([],c,o.key,o)}else if("documentRemove"in e){e.documentRemove;const n=e.documentRemove;n.document;const s=gr(r,n.document),i=n.removedTargetIds||[];t=new Xo([],i,s,null)}else{if(!("filter"in e))return B(11601,{Nt:e});{e.filter;const n=e.filter;n.targetId;const{count:s=0,unchangedNames:i}=n,o=new n0(s,i),c=n.targetId;t=new Pg(c,o)}}return t}function wa(r,e){let t;if(e instanceof Ss)t={update:Pf(r,e.key,e.value)};else if(e instanceof sc)t={delete:Mi(r,e.key)};else if(e instanceof Gn)t={update:Pf(r,e.key,e.data),updateMask:E0(e.fieldMask)};else{if(!(e instanceof dg))return B(16599,{Bt:e.type});t={verify:Mi(r,e.key)}}return e.fieldTransforms.length>0&&(t.updateTransforms=e.fieldTransforms.map(n=>function(i,o){const c=o.transform;if(c instanceof ki)return{fieldPath:o.field.canonicalString(),setToServerValue:"REQUEST_TIME"};if(c instanceof fs)return{fieldPath:o.field.canonicalString(),appendMissingElements:{values:c.elements}};if(c instanceof ps)return{fieldPath:o.field.canonicalString(),removeAllFromArray:{values:c.elements}};if(c instanceof ms)return{fieldPath:o.field.canonicalString(),increment:c.xe};if(c instanceof Di)return{fieldPath:o.field.canonicalString(),minimum:c.xe};if(c instanceof Oi)return{fieldPath:o.field.canonicalString(),maximum:c.xe};throw B(20930,{transform:o.transform})}(0,n))),e.precondition.isNone||(t.currentDocument=function(s,i){return i.updateTime!==void 0?{updateTime:Zo(s,i.updateTime)}:i.exists!==void 0?{exists:i.exists}:B(27497)}(r,e.precondition)),t}function Fu(r,e){const t=e.currentDocument?function(i){return i.updateTime!==void 0?Ye.updateTime(We(i.updateTime)):i.exists!==void 0?Ye.exists(i.exists):Ye.none()}(e.currentDocument):Ye.none(),n=e.updateTransforms?e.updateTransforms.map(s=>function(o,c){let u=null;if("setToServerValue"in c)k(c.setToServerValue==="REQUEST_TIME",16630,{proto:c}),u=new ki;else if("appendMissingElements"in c){const f=c.appendMissingElements.values||[];u=new fs(f)}else if("removeAllFromArray"in c){const f=c.removeAllFromArray.values||[];u=new ps(f)}else"increment"in c?u=new ms(o,c.increment):"minimum"in c?u=new Di(o,c.minimum):"maximum"in c?u=new Oi(o,c.maximum):B(16584,{proto:c});const l=be.fromServerFormat(c.fieldPath);return new UE(l,u)}(r,s)):[];if(e.update){e.update.name;const s=gr(r,e.update.name),i=new He({mapValue:{fields:e.update.fields}});if(e.updateMask){const o=function(u){const l=u.fieldPaths||[];return new pt(l.map(f=>be.fromServerFormat(f)))}(e.updateMask);return new Gn(s,i,o,t,n)}return new Ss(s,i,t,n)}if(e.delete){const s=gr(r,e.delete);return new sc(s,t)}if(e.verify){const s=gr(r,e.verify);return new dg(s,t)}return B(1463,{proto:e})}function _0(r,e){return r&&r.length>0?(k(e!==void 0,14353),r.map(t=>function(s,i){let o=s.updateTime?We(s.updateTime):We(i);return o.isEqual(j.min())&&(o=We(i)),new BE(o,s.transformResults||[])}(t,e))):[]}function kg(r,e){return{documents:[xg(r,e.path)]}}function Dg(r,e){const t={structuredQuery:{}},n=e.path;let s;e.collectionGroup!==null?(s=n,t.structuredQuery.from=[{collectionId:e.collectionGroup,allDescendants:!0}]):(s=n.popLast(),t.structuredQuery.from=[{collectionId:n.lastSegment()}]),t.parent=xg(r,s);const i=function(l){if(l.length!==0)return Ug(ue.create(l,"and"))}(e.filters);i&&(t.structuredQuery.where=i);const o=function(l){if(l.length!==0)return l.map(f=>function(_){return{field:Yr(_.field),direction:I0(_.dir)}}(f))}(e.orderBy);o&&(t.structuredQuery.orderBy=o);const c=Ou(r,e.limit);return c!==null&&(t.structuredQuery.limit=c),e.startAt&&(t.structuredQuery.startAt=function(l){return{before:l.inclusive,values:l.position}}(e.startAt)),e.endAt&&(t.structuredQuery.endAt=function(l){return{before:!l.inclusive,values:l.position}}(e.endAt)),{Lt:t,parent:s}}function Og(r){let e=Cg(r.parent);const t=r.structuredQuery,n=t.from?t.from.length:0;let s=null;if(n>0){k(n===1,65062);const f=t.from[0];f.allDescendants?s=f.collectionId:e=e.child(f.collectionId)}let i=[];t.where&&(i=function(p){const _=Mg(p);return _ instanceof ue&&El(_)?_.getFilters():[_]}(t.where));let o=[];t.orderBy&&(o=function(p){return p.map(_=>function(x){return new ga(Jr(x.field),function(D){switch(D){case"ASCENDING":return"asc";case"DESCENDING":return"desc";default:return}}(x.direction))}(_))}(t.orderBy));let c=null;t.limit&&(c=function(p){let _;return _=typeof p=="object"?p.value:p,Xa(_)?null:_}(t.limit));let u=null;t.startAt&&(u=function(p){const _=!!p.before,P=p.values||[];return new gs(P,_)}(t.startAt));let l=null;return t.endAt&&(l=function(p){const _=!p.before,P=p.values||[];return new gs(P,_)}(t.endAt)),Eg(e,s,o,i,c,"F",u,l)}function y0(r,e){const t=function(s){switch(s){case"TargetPurposeListen":return null;case"TargetPurposeExistenceFilterMismatch":return"existence-filter-mismatch";case"TargetPurposeExistenceFilterMismatchBloom":return"existence-filter-mismatch-bloom";case"TargetPurposeLimboResolution":return"limbo-document";default:return B(28987,{purpose:s})}}(e.purpose);return t==null?null:{"goog-listen-tags":t}}function Lg(r,e){return{structuredPipeline:{pipeline:{stages:e.stages.map(t=>t._toProto(r))}}}}function Mg(r){return r.unaryFilter!==void 0?function(t){switch(t.unaryFilter.op){case"IS_NAN":const n=Jr(t.unaryFilter.field);return se.create(n,"==",{doubleValue:NaN});case"IS_NULL":const s=Jr(t.unaryFilter.field);return se.create(s,"==",{nullValue:"NULL_VALUE"});case"IS_NOT_NAN":const i=Jr(t.unaryFilter.field);return se.create(i,"!=",{doubleValue:NaN});case"IS_NOT_NULL":const o=Jr(t.unaryFilter.field);return se.create(o,"!=",{nullValue:"NULL_VALUE"});case"OPERATOR_UNSPECIFIED":return B(61313);default:return B(60726)}}(r):r.fieldFilter!==void 0?function(t){return se.create(Jr(t.fieldFilter.field),function(s){switch(s){case"EQUAL":return"==";case"NOT_EQUAL":return"!=";case"GREATER_THAN":return">";case"GREATER_THAN_OR_EQUAL":return">=";case"LESS_THAN":return"<";case"LESS_THAN_OR_EQUAL":return"<=";case"ARRAY_CONTAINS":return"array-contains";case"IN":return"in";case"NOT_IN":return"not-in";case"ARRAY_CONTAINS_ANY":return"array-contains-any";case"OPERATOR_UNSPECIFIED":return B(58110);default:return B(50506)}}(t.fieldFilter.op),t.fieldFilter.value)}(r):r.compositeFilter!==void 0?function(t){return ue.create(t.compositeFilter.filters.map(n=>Mg(n)),function(s){switch(s){case"AND":return"and";case"OR":return"or";default:return B(1026)}}(t.compositeFilter.op))}(r):B(30097,{filter:r})}function I0(r){return h0[r]}function w0(r){return d0[r]}function T0(r){return f0[r]}function Yr(r){return{fieldPath:r.canonicalString()}}function Jr(r){return be.fromServerFormat(r.fieldPath)}function Ug(r){return r instanceof se?function(t){if(t.op==="=="){if(ke(t.value))return{unaryFilter:{field:Yr(t.field),op:"IS_NAN"}};if(ot(t.value))return{unaryFilter:{field:Yr(t.field),op:"IS_NULL"}}}else if(t.op==="!="){if(ke(t.value))return{unaryFilter:{field:Yr(t.field),op:"IS_NOT_NAN"}};if(ot(t.value))return{unaryFilter:{field:Yr(t.field),op:"IS_NOT_NULL"}}}return{fieldFilter:{field:Yr(t.field),op:w0(t.op),value:t.value}}}(r):r instanceof ue?function(t){const n=t.getFilters().map(s=>Ug(s));return n.length===1?n[0]:{compositeFilter:{op:T0(t.op),filters:n}}}(r):B(54877,{filter:r})}function E0(r){const e=[];return r.fields.forEach(t=>e.push(t.canonicalString())),{fieldPaths:e}}function Fg(r){return r.length>=4&&r.get(0)==="projects"&&r.get(2)==="databases"}function Bg(r){return!!r&&typeof r._toProto=="function"&&r._protoValueType==="ProtoValue"}function Ui(r,e){const t={fields:{}};return e.forEach((n,s)=>{if(typeof s!="string")throw new Error(`Cannot encode map with non-string key: ${s}`);t.fields[s]=n._toProto(r)}),{mapValue:t}}function Ta(r){return{stringValue:r}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ac(r){return new p0(r,!0)}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Cl{constructor(e){this.value=e}isEqual(e){return this.value===e.value}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Nl{constructor(e,t){if(this.seconds=e,this.increment=t,!Number.isInteger(e)||e<0||e>4294967295)throw new Error("BsonTimestamp 'seconds' must be in the range of a 32-bit unsigned integer (0-4294967295).");if(!Number.isInteger(t)||t<0||t>4294967295)throw new Error("BsonTimestamp 'increment' must be in the range of a 32-bit unsigned integer (0-4294967295).")}isEqual(e){return this.seconds===e.seconds&&this.increment===e.increment}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class it{constructor(e,t=0){if(this.subtype=t,!Number.isInteger(t)||t<0||t>255)throw new M(C.INVALID_ARGUMENT,"The subtype for Bytes must be a value in the inclusive [0, 255] range.");this._byteString=e}static fromBase64String(e,t=0){try{return new it(le.fromBase64String(e),t)}catch(n){throw new M(C.INVALID_ARGUMENT,"Failed to construct data from Base64 string: "+n)}}static fromUint8Array(e,t=0){return new it(le.fromUint8Array(e),t)}toBase64(){return this._byteString.toBase64()}toUint8Array(){return this._byteString.toUint8Array()}get data(){return this.toUint8Array()}toString(){return"Bytes(base64: "+this.toBase64()+", subtype: "+this.subtype+")"}isEqual(e){return this.subtype===e.subtype&&this._byteString.isEqual(e._byteString)}toJSON(){const e={type:it._jsonSchemaVersion,bytes:this.toBase64()};return this.subtype!==0&&(e.subtype=this.subtype),e}static fromJSON(e){if(Zi(e,it._jsonSchema)){const t=e.subtype??0;return it.fromBase64String(e.bytes,t)}}}it._jsonSchemaVersion="firestore/bytes/1.0",it._jsonSchema={type:we("string",it._jsonSchemaVersion),bytes:we("string"),subtype:{...we("number"),optional:!0}};/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class kl{constructor(e){this.stringValue=e,this.value=$.fromString(e)}isEqual(e){return!(!this.value.oe()||!e.value.oe())||this.value.compareTo(e.value)===0}toJSON(){return{Ut:{stringValue:this.stringValue}}}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Dl{constructor(...e){for(let t=0;t<e.length;++t)if(e[t].length===0)throw new M(C.INVALID_ARGUMENT,"Invalid field name at argument $(i + 1). Field names must not be empty.");this._internalPath=new be(e)}isEqual(e){return this._internalPath.isEqual(e._internalPath)}}function v0(){return new Dl(xt)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class qg{constructor(e){this._methodName=e}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Mt{constructor(e,t){if(!isFinite(e)||e<-90||e>90)throw new M(C.INVALID_ARGUMENT,"Latitude must be a number between -90 and 90, but was: "+e);if(!isFinite(t)||t<-180||t>180)throw new M(C.INVALID_ARGUMENT,"Longitude must be a number between -180 and 180, but was: "+t);this._lat=e,this._long=t}get latitude(){return this._lat}get longitude(){return this._long}isEqual(e){return this._lat===e._lat&&this._long===e._long}_compareTo(e){return Q(this._lat,e._lat)||Q(this._long,e._long)}toJSON(){return{latitude:this._lat,longitude:this._long,type:Mt._jsonSchemaVersion}}static fromJSON(e){if(Zi(e,Mt._jsonSchema))return new Mt(e.latitude,e.longitude)}}Mt._jsonSchemaVersion="firestore/geoPoint/1.0",Mt._jsonSchema={type:we("string",Mt._jsonSchemaVersion),latitude:we("number"),longitude:we("number")};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ol{constructor(e){this.value=e}isEqual(e){return this.value===e.value}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Qt{constructor(){this.type="MaxKey"}static instance(){return Qt.MAX_KEY_VALUE_INSTANCE||(Qt.MAX_KEY_VALUE_INSTANCE=new Qt),Qt.MAX_KEY_VALUE_INSTANCE}}Qt.MAX_KEY_VALUE_INSTANCE=null;/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Yt{constructor(){this.type="MinKey"}static instance(){return Yt.MIN_KEY_VALUE_INSTANCE||(Yt.MIN_KEY_VALUE_INSTANCE=new Yt),Yt.MIN_KEY_VALUE_INSTANCE}}Yt.MIN_KEY_VALUE_INSTANCE=null;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ce{constructor(e){this.uid=e}isAuthenticated(){return this.uid!=null}toKey(){return this.isAuthenticated()?"uid:"+this.uid:"anonymous-user"}isEqual(e){return e.uid===this.uid}}Ce.UNAUTHENTICATED=new Ce(null),Ce.GOOGLE_CREDENTIALS=new Ce("google-credentials-uid"),Ce.FIRST_PARTY=new Ce("first-party-uid"),Ce.MOCK_USER=new Ce("mock-user");/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ut{constructor(){this.promise=new Promise((e,t)=>{this.resolve=e,this.reject=t})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class $g{constructor(e,t){this.user=t,this.type="OAuth",this.headers=new Map,this.headers.set("Authorization",`Bearer ${e}`)}}class A0{getToken(){return Promise.resolve(null)}invalidateToken(){}start(e,t){e.enqueueRetryable(()=>t(Ce.UNAUTHENTICATED))}shutdown(){}}class b0{constructor(e){this.token=e,this.changeListener=null}getToken(){return Promise.resolve(this.token)}invalidateToken(){}start(e,t){this.changeListener=t,e.enqueueRetryable(()=>t(this.token.user))}shutdown(){this.changeListener=null}}class R0{constructor(e){this.kt=e,this.currentUser=Ce.UNAUTHENTICATED,this.Qt=0,this.forceRefresh=!1,this.auth=null}start(e,t){k(this.qt===void 0,42304);let n=this.Qt;const s=u=>this.Qt!==n?(n=this.Qt,t(u)):Promise.resolve();let i=new Ut;this.qt=()=>{this.Qt++,this.currentUser=this.Kt(),i.resolve(),i=new Ut,e.enqueueRetryable(()=>s(this.currentUser))};const o=()=>{const u=i;e.enqueueRetryable(async()=>{await u.promise,await s(this.currentUser)})},c=u=>{N("FirebaseAuthCredentialsProvider","Auth detected"),this.auth=u,this.qt&&(this.auth.addAuthTokenListener(this.qt),o())};this.kt.onInit(u=>c(u)),setTimeout(()=>{if(!this.auth){const u=this.kt.getImmediate({optional:!0});u?c(u):(N("FirebaseAuthCredentialsProvider","Auth not yet detected"),i.resolve(),i=new Ut)}},0),o()}getToken(){const e=this.Qt,t=this.forceRefresh;return this.forceRefresh=!1,this.auth?this.auth.getToken(t).then(n=>this.Qt!==e?(N("FirebaseAuthCredentialsProvider","getToken aborted due to token change."),this.getToken()):n?(k(typeof n.accessToken=="string",31837,{Wt:n}),new $g(n.accessToken,this.currentUser)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.auth&&this.qt&&this.auth.removeAuthTokenListener(this.qt),this.qt=void 0}Kt(){const e=this.auth&&this.auth.getUid();return k(e===null||typeof e=="string",2055,{Gt:e}),new Ce(e)}}class P0{constructor(e,t,n){this.jt=e,this.zt=t,this.Ht=n,this.type="FirstParty",this.user=Ce.FIRST_PARTY,this.Jt=new Map}Yt(){return this.Ht?this.Ht():null}get headers(){this.Jt.set("X-Goog-AuthUser",this.jt);const e=this.Yt();return e&&this.Jt.set("Authorization",e),this.zt&&this.Jt.set("X-Goog-Iam-Authorization-Token",this.zt),this.Jt}}class S0{constructor(e,t,n){this.jt=e,this.zt=t,this.Ht=n}getToken(){return Promise.resolve(new P0(this.jt,this.zt,this.Ht))}start(e,t){e.enqueueRetryable(()=>t(Ce.FIRST_PARTY))}shutdown(){}invalidateToken(){}}class Sf{constructor(e){this.value=e,this.type="AppCheck",this.headers=new Map,e&&e.length>0&&this.headers.set("x-firebase-appcheck",this.value)}}class V0{constructor(e,t){this.Zt=t,this.forceRefresh=!1,this.appCheck=null,this.Xt=null,this.en=null,dt(e)&&e.settings.appCheckToken&&(this.en=e.settings.appCheckToken)}start(e,t){k(this.qt===void 0,3512);const n=i=>{i.error!=null&&N("FirebaseAppCheckTokenProvider",`Error getting App Check token; using placeholder token instead. Error: ${i.error.message}`);const o=i.token!==this.Xt;return this.Xt=i.token,N("FirebaseAppCheckTokenProvider",`Received ${o?"new":"existing"} token.`),o?t(i.token):Promise.resolve()};this.qt=i=>{e.enqueueRetryable(()=>n(i))};const s=i=>{N("FirebaseAppCheckTokenProvider","AppCheck detected"),this.appCheck=i,this.qt&&this.appCheck.addTokenListener(this.qt)};this.Zt.onInit(i=>s(i)),setTimeout(()=>{if(!this.appCheck){const i=this.Zt.getImmediate({optional:!0});i?s(i):N("FirebaseAppCheckTokenProvider","AppCheck not yet detected")}},0)}getToken(){if(this.en)return Promise.resolve(new Sf(this.en));const e=this.forceRefresh;return this.forceRefresh=!1,this.appCheck?this.appCheck.getToken(e).then(t=>t?(k(typeof t.token=="string",44558,{tokenResult:t}),this.Xt=t.token,new Sf(t.token)):null):Promise.resolve(null)}invalidateToken(){this.forceRefresh=!0}shutdown(){this.appCheck&&this.qt&&this.appCheck.removeTokenListener(this.qt),this.qt=void 0}}function jg(r){const e={};return r.timeoutSeconds!==void 0&&(e.timeoutSeconds=r.timeoutSeconds),e}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class x0{tn(e){}shutdown(){}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Vf="ConnectivityMonitor";class xf{constructor(){this.nn=()=>this.rn(),this.sn=()=>this._n(),this.an=[],this.un()}tn(e){this.an.push(e)}shutdown(){window.removeEventListener("online",this.nn),window.removeEventListener("offline",this.sn)}un(){window.addEventListener("online",this.nn),window.addEventListener("offline",this.sn)}rn(){N(Vf,"Network connectivity changed: AVAILABLE");for(const e of this.an)e(0)}_n(){N(Vf,"Network connectivity changed: UNAVAILABLE");for(const e of this.an)e(1)}static cn(){return typeof window<"u"&&window.addEventListener!==void 0&&window.removeEventListener!==void 0}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let Uo=null;function Bu(){return Uo===null?Uo=function(){return 268435456+Math.round(2147483648*Math.random())}():Uo++,"0x"+Uo.toString(16)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const au="RestConnection",C0={BatchGetDocuments:"batchGet",Commit:"commit",RunQuery:"runQuery",RunAggregationQuery:"runAggregationQuery",ExecutePipeline:"executePipeline"};class N0{get En(){return!1}constructor(e){this.databaseInfo=e,this.databaseId=e.databaseId;const t=e.ssl?"https":"http",n=encodeURIComponent(this.databaseId.projectId),s=encodeURIComponent(this.databaseId.database);this.hn=t+"://"+e.host,this.Tn=`projects/${n}/databases/${s}`,this.Pn=this.databaseId.database===Pi?`project_id=${n}`:`project_id=${n}&database_id=${s}`}In(e,t,n,s,i){const o=Bu(),c=this.Rn(e,t.toUriEncodedString());N(au,`Sending RPC '${e}' ${o}:`,c,n);const u={"google-cloud-resource-prefix":this.Tn,"x-goog-request-params":this.Pn};this.An(u,s,i);const{host:l}=new URL(c),f=Nr(l);return this.Vn(e,c,u,n,f).then(p=>(N(au,`Received RPC '${e}' ${o}: `,p),p),p=>{throw _t(au,`RPC '${e}' ${o} failed with error: `,p,"url: ",c,"request:",n),p})}dn(e,t,n,s,i,o){return this.In(e,t,n,s,i)}An(e,t,n){if(e["X-Goog-Api-Client"]=function(){return"gl-js/ fire/"+Ps}(),e["Content-Type"]="text/plain",this.databaseInfo.appId&&(e["X-Firebase-GMPID"]=this.databaseInfo.appId),t&&t.headers.forEach((s,i)=>e[i]=s),n&&n.headers.forEach((s,i)=>e[i]=s),this.databaseInfo._customHeaders)for(const s of Object.keys(this.databaseInfo._customHeaders))e[s]=this.databaseInfo._customHeaders[s]}Rn(e,t){const n=C0[e];let s=`${this.hn}/v1/${t}:${n}`;return this.databaseInfo.apiKey&&(s=`${s}?key=${encodeURIComponent(this.databaseInfo.apiKey)}`),s}terminate(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class k0{constructor(e){this.fn=e.fn,this.mn=e.mn}pn(e){this.gn=e}yn(e){this.wn=e}bn(e){this.Sn=e}onMessage(e){this.xn=e}close(){this.mn()}send(e){this.fn(e)}vn(){this.gn()}Dn(){this.wn()}Cn(e){this.Sn(e)}Fn(e){this.xn(e)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ue="WebChannelConnection",Zs=(r,e,t)=>{r.listen(e,n=>{try{t(n)}catch(s){setTimeout(()=>{throw s},0)}})};class rs extends N0{constructor(e){super(e),this.On=[],this.forceLongPolling=e.forceLongPolling,this.autoDetectLongPolling=e.autoDetectLongPolling,this.useFetchStreams=e.useFetchStreams,this.longPollingOptions=e.longPollingOptions}static Mn(){if(!rs.Nn){const e=Lm();Zs(e,Om.STAT_EVENT,t=>{t.stat===Au.PROXY?N(Ue,"STAT_EVENT: detected buffering proxy"):t.stat===Au.NOPROXY&&N(Ue,"STAT_EVENT: detected no buffering proxy")}),rs.Nn=!0}}Vn(e,t,n,s,i){const o=Bu();return new Promise((c,u)=>{const l=new km;l.setWithCredentials(!0),l.listenOnce(Dm.COMPLETE,()=>{try{switch(l.getLastErrorCode()){case Ho.NO_ERROR:const p=l.getResponseJson();N(Ue,`XHR for RPC '${e}' ${o} received:`,JSON.stringify(p)),c(p);break;case Ho.TIMEOUT:N(Ue,`RPC '${e}' ${o} timed out`),u(new M(C.DEADLINE_EXCEEDED,"Request time out"));break;case Ho.HTTP_ERROR:const _=l.getStatus();if(N(Ue,`RPC '${e}' ${o} failed with status:`,_,"response text:",l.getResponseText()),_>0){let P=l.getResponseJson();Array.isArray(P)&&(P=P[0]);const x=P?.error;if(x&&x.status&&x.message){const O=function(K){const J=K.toLowerCase().replace(/_/g,"-");return Object.values(C).indexOf(J)>=0?J:C.UNKNOWN}(x.status);u(new M(O,x.message))}else u(new M(C.UNKNOWN,"Server responded with status "+l.getStatus()))}else u(new M(C.UNAVAILABLE,"Connection failed."));break;default:B(9055,{Bn:e,streamId:o,Ln:l.getLastErrorCode(),$n:l.getLastError()})}}finally{N(Ue,`RPC '${e}' ${o} completed.`)}});const f=JSON.stringify(s);N(Ue,`RPC '${e}' ${o} sending request:`,s),l.send(t,"POST",f,n,15)})}Un(e,t,n){const s=Bu(),i=[this.hn,"/","google.firestore.v1.Firestore","/",e,"/channel"],o=this.createWebChannelTransport(),c={httpSessionIdParam:"gsessionid",initMessageHeaders:{},messageUrlParams:{database:`projects/${this.databaseId.projectId}/databases/${this.databaseId.database}`},sendRawJson:!0,supportsCrossDomainXhr:!0,internalChannelParams:{forwardChannelRequestTimeoutMs:6e5},forceLongPolling:this.forceLongPolling,detectBufferingProxy:this.autoDetectLongPolling},u=this.longPollingOptions.timeoutSeconds;u!==void 0&&(c.longPollingTimeout=Math.round(1e3*u)),this.useFetchStreams&&(c.useFetchStreams=!0),this.An(c.initMessageHeaders,t,n),c.encodeInitMessageHeaders=!0;const l=i.join("");N(Ue,`Creating RPC '${e}' stream ${s}: ${l}`,c);const f=o.createWebChannel(l,c);this.kn(f);let p=!1,_=!1;const P=new k0({fn:x=>{_?N(Ue,`Not sending because RPC '${e}' stream ${s} is closed:`,x):(p||(N(Ue,`Opening RPC '${e}' stream ${s} transport.`),f.open(),p=!0),N(Ue,`RPC '${e}' stream ${s} sending:`,x),f.send(x))},mn:()=>f.close()});return Zs(f,si.EventType.OPEN,()=>{_||(N(Ue,`RPC '${e}' stream ${s} transport opened.`),P.vn())}),Zs(f,si.EventType.CLOSE,()=>{_||(_=!0,N(Ue,`RPC '${e}' stream ${s} transport closed`),P.Cn(),this.Qn(f))}),Zs(f,si.EventType.ERROR,x=>{_||(_=!0,_t(Ue,`RPC '${e}' stream ${s} transport errored. Name:`,x.name,"Message:",x.message),P.Cn(new M(C.UNAVAILABLE,"The operation could not be completed")))}),Zs(f,si.EventType.MESSAGE,x=>{if(!_){const O=x.data[0];k(!!O,16349);const D=O,K=D?.error||D[0]?.error;if(K){N(Ue,`RPC '${e}' stream ${s} received error:`,K);const J=K.status;let H=function(te){const w=Te[te];if(w!==void 0)return vg(w)}(J),ee=K.message;J==="NOT_FOUND"&&ee.includes("database")&&ee.includes("does not exist")&&ee.includes(this.databaseId.database)&&_t(`Database '${this.databaseId.database}' not found. Please check your project configuration.`),H===void 0&&(H=C.INTERNAL,ee="Unknown error status: "+J+" with message "+K.message),_=!0,P.Cn(new M(H,ee)),f.close()}else N(Ue,`RPC '${e}' stream ${s} received:`,O),P.Fn(O)}}),rs.Mn(),setTimeout(()=>{P.Dn()},0),P}terminate(){this.On.forEach(e=>e.close()),this.On=[]}kn(e){this.On.push(e)}Qn(e){this.On=this.On.filter(t=>t===e)}An(e,t,n){super.An(e,t,n),this.databaseInfo.apiKey&&(e["x-goog-api-key"]=this.databaseInfo.apiKey)}createWebChannelTransport(){return Mm()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function D0(r){return new rs(r)}rs.Nn=!1;class zg{constructor(e,t,n=1e3,s=1.5,i=6e4){this.qn=e,this.timerId=t,this.Kn=n,this.Wn=s,this.Gn=i,this.jn=0,this.zn=null,this.Hn=Date.now(),this.reset()}reset(){this.jn=0}Jn(){this.jn=this.Gn}Yn(e){this.cancel();const t=Math.floor(this.jn+this.Zn()),n=Math.max(0,Date.now()-this.Hn),s=Math.max(0,t-n);s>0&&N("ExponentialBackoff",`Backing off for ${s} ms (base delay: ${this.jn} ms, delay with jitter: ${t} ms, last attempt: ${n} ms ago)`),this.zn=this.qn.enqueueAfterDelay(this.timerId,s,()=>(this.Hn=Date.now(),e())),this.jn*=this.Wn,this.jn<this.Kn&&(this.jn=this.Kn),this.jn>this.Gn&&(this.jn=this.Gn)}Xn(){this.zn!==null&&(this.zn.skipDelay(),this.zn=null)}cancel(){this.zn!==null&&(this.zn.cancel(),this.zn=null)}Zn(){return(Math.random()-.5)*this.jn}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Cf="PersistentStream";class Gg{constructor(e,t,n,s,i,o,c,u){this.qn=e,this.er=n,this.tr=s,this.connection=i,this.authCredentialsProvider=o,this.appCheckCredentialsProvider=c,this.listener=u,this.state=0,this.nr=0,this.rr=null,this.ir=null,this.stream=null,this.sr=0,this._r=new zg(e,t)}ar(){return this.state===1||this.state===5||this.ur()}ur(){return this.state===2||this.state===3}start(){this.sr=0,this.state!==4?this.auth():this.cr()}async stop(){this.ar()&&await this.close(0)}lr(){this.state=0,this._r.reset()}Er(){this.ur()&&this.rr===null&&(this.rr=this.qn.enqueueAfterDelay(this.er,6e4,()=>this.hr()))}Tr(e){this.Pr(),this.stream.send(e)}async hr(){if(this.ur())return this.close(0)}Pr(){this.rr&&(this.rr.cancel(),this.rr=null)}Ir(){this.ir&&(this.ir.cancel(),this.ir=null)}async close(e,t){this.Pr(),this.Ir(),this._r.cancel(),this.nr++,e!==4?this._r.reset():t&&t.code===C.RESOURCE_EXHAUSTED?(Ie(t.toString()),Ie("Using maximum backoff delay to prevent overloading the backend."),this._r.Jn()):t&&t.code===C.UNAUTHENTICATED&&this.state!==3&&(this.authCredentialsProvider.invalidateToken(),this.appCheckCredentialsProvider.invalidateToken()),this.stream!==null&&(this.Rr(),this.stream.close(),this.stream=null),this.state=e,await this.listener.bn(t)}Rr(){}auth(){this.state=1;const e=this.Ar(this.nr),t=this.nr;Promise.all([this.authCredentialsProvider.getToken(),this.appCheckCredentialsProvider.getToken()]).then(([n,s])=>{this.nr===t&&this.Vr(n,s)},n=>{e(()=>{const s=new M(C.UNKNOWN,"Fetching auth token failed: "+n.message);return this.dr(s)})})}Vr(e,t){const n=this.Ar(this.nr);this.stream=this.mr(e,t),this.stream.pn(()=>{n(()=>this.listener.pn())}),this.stream.yn(()=>{n(()=>(this.state=2,this.ir=this.qn.enqueueAfterDelay(this.tr,1e4,()=>(this.ur()&&(this.state=3),Promise.resolve())),this.listener.yn()))}),this.stream.bn(s=>{n(()=>this.dr(s))}),this.stream.onMessage(s=>{n(()=>++this.sr==1?this.pr(s):this.onNext(s))})}cr(){this.state=5,this._r.Yn(async()=>{this.state=0,this.start()})}dr(e){return N(Cf,`close with error: ${e}`),this.stream=null,this.close(4,e)}Ar(e){return t=>{this.qn.enqueueAndForget(()=>this.nr===e?t():(N(Cf,"stream callback skipped by getCloseGuardedDispatcher."),Promise.resolve()))}}}class O0 extends Gg{constructor(e,t,n,s,i,o){super(e,"listen_stream_connection_backoff","listen_stream_idle","health_check_timeout",t,n,s,o),this.serializer=i}mr(e,t){return this.connection.Un("Listen",e,t)}pr(e){return this.onNext(e)}onNext(e){this._r.reset();const t=g0(this.serializer,e),n=function(i){if(!("targetChange"in i))return j.min();const o=i.targetChange;return o.targetIds&&o.targetIds.length?j.min():o.readTime?We(o.readTime):j.min()}(e);return this.listener.gr(t,n)}yr(e){const t={};t.database=Uu(this.serializer),t.addTarget=function(i,o){let c;const u=o.target;if(c=Kt(u)?{pipelineQuery:Lg(i,u)}:bl(u)?{documents:kg(i,u)}:{query:Dg(i,u).Lt},c.targetId=o.targetId,o.resumeToken.approximateByteSize()>0){c.resumeToken=Lu(i,o.resumeToken);const l=Ou(i,o.expectedCount);l!==null&&(c.expectedCount=l)}else if(o.snapshotVersion.compareTo(j.min())>0){c.readTime=mr(i,o.snapshotVersion.toTimestamp());const l=Ou(i,o.expectedCount);l!==null&&(c.expectedCount=l)}return c}(this.serializer,e);const n=y0(this.serializer,e);n&&(t.labels=n),this.Tr(t)}wr(e){const t={};t.database=Uu(this.serializer),t.removeTarget=e,this.Tr(t)}}class L0 extends Gg{constructor(e,t,n,s,i,o){super(e,"write_stream_connection_backoff","write_stream_idle","health_check_timeout",t,n,s,o),this.serializer=i}get br(){return this.sr>0}start(){this.lastStreamToken=void 0,super.start()}Rr(){this.br&&this.Sr([])}mr(e,t){return this.connection.Un("Write",e,t)}pr(e){return k(!!e.streamToken,31322),this.lastStreamToken=e.streamToken,k(!e.writeResults||e.writeResults.length===0,55816),this.listener.vr()}onNext(e){k(!!e.streamToken,12678),this.lastStreamToken=e.streamToken,this._r.reset();const t=_0(e.writeResults,e.commitTime),n=We(e.commitTime);return this.listener.Dr(n,t)}Cr(){const e={};e.database=Uu(this.serializer),this.Tr(e)}Sr(e){const t={streamToken:this.lastStreamToken,writes:e.map(n=>wa(this.serializer,n))};this.Tr(t)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class M0{}class U0 extends M0{constructor(e,t,n,s){super(),this.authCredentials=e,this.appCheckCredentials=t,this.connection=n,this.serializer=s,this.Fr=!1}Or(){if(this.Fr)throw new M(C.FAILED_PRECONDITION,"The client has already been terminated.")}In(e,t,n,s){return this.Or(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([i,o])=>this.connection.In(e,Mu(t,n),s,i,o)).catch(i=>{throw i.name==="FirebaseError"?(i.code===C.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),i):new M(C.UNKNOWN,i.toString())})}dn(e,t,n,s,i){return this.Or(),Promise.all([this.authCredentials.getToken(),this.appCheckCredentials.getToken()]).then(([o,c])=>this.connection.dn(e,Mu(t,n),s,o,c,i)).catch(o=>{throw o.name==="FirebaseError"?(o.code===C.UNAUTHENTICATED&&(this.authCredentials.invalidateToken(),this.appCheckCredentials.invalidateToken()),o):new M(C.UNKNOWN,o.toString())})}terminate(){this.Fr=!0,this.connection.terminate()}}function F0(r,e,t,n){return new U0(r,e,t,n)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const B0="ComponentProvider",Nf=new Map;function q0(r,e,t,n,s){return new xE(r,e,t,s.host,s.ssl,s.experimentalForceLongPolling,s.experimentalAutoDetectLongPolling,jg(s.experimentalLongPollingOptions),s.useFetchStreams,s.isUsingEmulator,n,s._customHeaders,s.grpcFlowControlWindow)}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const kf={didRun:!1,sequenceNumbersCollected:0,targetsRemoved:0,documentsRemoved:0},Kg=41943040;class Fe{static withCacheSize(e){return new Fe(e,Fe.DEFAULT_COLLECTION_PERCENTILE,Fe.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT)}constructor(e,t,n){this.cacheSizeCollectionThreshold=e,this.percentileToCollect=t,this.maximumSequenceNumbersToCollect=n}}Fe.DEFAULT_COLLECTION_PERCENTILE=10,Fe.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT=1e3,Fe.DEFAULT=new Fe(Kg,Fe.DEFAULT_COLLECTION_PERCENTILE,Fe.DEFAULT_MAX_SEQUENCE_NUMBERS_TO_COLLECT),Fe.DISABLED=new Fe(-1,0,0);/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Je{constructor(e,t){this.previousValue=e,t&&(t.sequenceNumberHandler=n=>this.Mr(n),this.Nr=n=>t.writeSequenceNumber(n))}Mr(e){return this.previousValue=Math.max(e,this.previousValue),this.previousValue}next(){const e=++this.previousValue;return this.Nr&&this.Nr(e),e}}Je.Br=-1;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Hg="The current tab is not in the required state to perform this operation. It might be necessary to refresh the browser tab.";class Wg{constructor(){this.onCommittedListeners=[]}addOnCommittedListener(e){this.onCommittedListeners.push(e)}raiseOnCommittedEvent(){this.onCommittedListeners.forEach(e=>e())}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Kn(r){if(r.code!==C.FAILED_PRECONDITION||r.message!==Hg)throw r;N("LocalStore","Unexpectedly lost primary lease")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class A{constructor(e){this.nextCallback=null,this.catchCallback=null,this.result=void 0,this.error=void 0,this.isDone=!1,this.callbackAttached=!1,e(t=>{this.isDone=!0,this.result=t,this.nextCallback&&this.nextCallback(t)},t=>{this.isDone=!0,this.error=t,this.catchCallback&&this.catchCallback(t)})}catch(e){return this.next(void 0,e)}next(e,t){return this.callbackAttached&&B(59440),this.callbackAttached=!0,this.isDone?this.error?this.wrapFailure(t,this.error):this.wrapSuccess(e,this.result):new A((n,s)=>{this.nextCallback=i=>{this.wrapSuccess(e,i).next(n,s)},this.catchCallback=i=>{this.wrapFailure(t,i).next(n,s)}})}toPromise(){return new Promise((e,t)=>{this.next(e,t)})}wrapUserFunction(e){try{const t=e();return t instanceof A?t:A.resolve(t)}catch(t){return A.reject(t)}}wrapSuccess(e,t){return e?this.wrapUserFunction(()=>e(t)):A.resolve(t)}wrapFailure(e,t){return e?this.wrapUserFunction(()=>e(t)):A.reject(t)}static resolve(e){return new A((t,n)=>{t(e)})}static reject(e){return new A((t,n)=>{n(e)})}static waitFor(e){return new A((t,n)=>{let s=0,i=0,o=!1;e.forEach(c=>{++s,c.next(()=>{++i,o&&i===s&&t()},u=>n(u))}),o=!0,i===s&&t()})}static or(e){let t=A.resolve(!1);for(const n of e)t=t.next(s=>s?A.resolve(s):n());return t}static forEach(e,t){const n=[];return e.forEach((s,i)=>{n.push(t.call(this,s,i))}),this.waitFor(n)}static mapArray(e,t){return new A((n,s)=>{const i=e.length,o=new Array(i);let c=0;for(let u=0;u<i;u++){const l=u;t(e[l]).next(f=>{o[l]=f,++c,c===i&&n(o)},f=>s(f))}})}static doWhile(e,t){return new A((n,s)=>{const i=()=>{e()===!0?t().next(()=>{i()},s):n()};i()})}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const st="SimpleDb";class cc{static open(e,t,n,s){try{return new cc(t,e.transaction(s,n))}catch(i){throw new mi(t,i)}}constructor(e,t){this.action=e,this.transaction=t,this.aborted=!1,this.Lr=new Ut,this.transaction.oncomplete=()=>{this.Lr.resolve()},this.transaction.onabort=()=>{t.error?this.Lr.reject(new mi(e,t.error)):this.Lr.resolve()},this.transaction.onerror=n=>{const s=Ll(n.target.error);this.Lr.reject(new mi(e,s))}}get $r(){return this.Lr.promise}abort(e){e&&this.Lr.reject(e),this.aborted||(N(st,"Aborting transaction:",e?e.message:"Client-initiated abort"),this.aborted=!0,this.transaction.abort())}Ur(){const e=this.transaction;this.aborted||typeof e.commit!="function"||e.commit()}store(e){const t=this.transaction.objectStore(e);return new j0(t)}}class xn{static delete(e){return N(st,"Removing database:",e),or(Qp().indexedDB.deleteDatabase(e)).toPromise()}static cn(){if(!Ka())return!1;if(xn.kr())return!0;const e=Re(),t=xn.Qr(e),n=0<t&&t<10,s=Qg(e),i=0<s&&s<4.5;return!(e.indexOf("MSIE ")>0||e.indexOf("Trident/")>0||e.indexOf("Edge/")>0||n||i)}static kr(){return typeof process<"u"&&process.__PRIVATE_env?.__PRIVATE_USE_MOCK_PERSISTENCE==="YES"}static qr(e,t){return e.store(t)}static Qr(e){const t=e.match(/i(?:phone|pad|pod) os ([\d_]+)/i),n=t?t[1].split("_").slice(0,2).join("."):"-1";return Number(n)}constructor(e,t,n){this.name=e,this.version=t,this.Kr=n,this.Wr=null,xn.Qr(Re())===12.2&&Ie("Firestore persistence suffers from a bug in iOS 12.2 Safari that may cause your app to stop working. See https://stackoverflow.com/q/56496296/110915 for details and a potential workaround.")}async Gr(e){return this.db||(N(st,"Opening database:",this.name),this.db=await new Promise((t,n)=>{const s=indexedDB.open(this.name,this.version);s.onsuccess=i=>{const o=i.target.result;t(o)},s.onblocked=()=>{n(new mi(e,"Cannot upgrade IndexedDB schema while another tab is open. Close all tabs that access Firestore and reload this page to proceed."))},s.onerror=i=>{const o=i.target.error;o.name==="VersionError"?n(new M(C.FAILED_PRECONDITION,"A newer version of the Firestore SDK was previously used and so the persisted data is not compatible with the version of the SDK you are now using. The SDK will operate with persistence disabled. If you need persistence, please re-upgrade to a newer version of the SDK or else clear the persisted IndexedDB data for your app to start fresh.")):o.name==="InvalidStateError"?n(new M(C.FAILED_PRECONDITION,"Unable to open an IndexedDB connection. This could be due to running in a private browsing session on a browser whose private browsing sessions do not support IndexedDB: "+o)):n(new mi(e,o))},s.onupgradeneeded=i=>{N(st,'Database "'+this.name+'" requires upgrade from version:',i.oldVersion);const o=i.target.result;this.Kr.jr(o,s.transaction,i.oldVersion,this.version).next(()=>{N(st,"Database upgrade to version "+this.version+" complete")})}})),this.zr&&(this.db.onversionchange=t=>this.zr(t)),this.db}Hr(e){this.zr=e,this.db&&(this.db.onversionchange=t=>e(t))}async runTransaction(e,t,n,s){const i=t==="readonly";let o=0;for(;;){++o;try{this.db=await this.Gr(e);const c=cc.open(this.db,e,i?"readonly":"readwrite",n),u=s(c).next(l=>(c.Ur(),l)).catch(l=>(c.abort(l),A.reject(l))).toPromise();return u.catch(()=>{}),await c.$r,u}catch(c){const u=c,l=u.name!=="FirebaseError"&&o<3;if(N(st,"Transaction failed with error:",u.message,"Retrying:",l),this.close(),!l)return Promise.reject(u)}}}close(){this.db&&this.db.close(),this.db=void 0}}function Qg(r){const e=r.match(/Android ([\d.]+)/i),t=e?e[1].split(".").slice(0,2).join("."):"-1";return Number(t)}class $0{constructor(e){this.Jr=e,this.Yr=!1,this.Zr=null}get isDone(){return this.Yr}get Xr(){return this.Zr}set cursor(e){this.Jr=e}done(){this.Yr=!0}ei(e){this.Zr=e}delete(){return or(this.Jr.delete())}}class mi extends M{constructor(e,t){super(C.UNAVAILABLE,`IndexedDB transaction '${e}' failed: ${t}`),this.name="IndexedDbTransactionError"}}function Hn(r){return r.name==="IndexedDbTransactionError"}class j0{constructor(e){this.store=e}put(e,t){let n;return t!==void 0?(N(st,"PUT",this.store.name,e,t),n=this.store.put(t,e)):(N(st,"PUT",this.store.name,"<auto-key>",e),n=this.store.put(e)),or(n)}add(e){return N(st,"ADD",this.store.name,e,e),or(this.store.add(e))}get(e){return or(this.store.get(e)).next(t=>(t===void 0&&(t=null),N(st,"GET",this.store.name,e,t),t))}delete(e){return N(st,"DELETE",this.store.name,e),or(this.store.delete(e))}count(){return N(st,"COUNT",this.store.name),or(this.store.count())}ti(e,t){const n=this.options(e,t),s=n.index?this.store.index(n.index):this.store;if(typeof s.getAll=="function"){const i=s.getAll(n.range);return new A((o,c)=>{i.onerror=u=>{c(u.target.error)},i.onsuccess=u=>{o(u.target.result)}})}{const i=this.cursor(n),o=[];return this.ni(i,(c,u)=>{o.push(u)}).next(()=>o)}}ri(e,t){const n=this.store.getAll(e,t===null?void 0:t);return new A((s,i)=>{n.onerror=o=>{i(o.target.error)},n.onsuccess=o=>{s(o.target.result)}})}ii(e,t){N(st,"DELETE ALL",this.store.name);const n=this.options(e,t);n.si=!1;const s=this.cursor(n);return this.ni(s,(i,o,c)=>c.delete())}_i(e,t){let n;t?n=e:(n={},t=e);const s=this.cursor(n);return this.ni(s,t)}oi(e){const t=this.cursor({});return new A((n,s)=>{t.onerror=i=>{const o=Ll(i.target.error);s(o)},t.onsuccess=i=>{const o=i.target.result;o?e(o.primaryKey,o.value).next(c=>{c?o.continue():n()}):n()}})}ni(e,t){const n=[];return new A((s,i)=>{e.onerror=o=>{i(o.target.error)},e.onsuccess=o=>{const c=o.target.result;if(!c)return void s();const u=new $0(c),l=t(c.primaryKey,c.value,u);if(l instanceof A){const f=l.catch(p=>(u.done(),A.reject(p)));n.push(f)}u.isDone?s():u.Xr===null?c.continue():c.continue(u.Xr)}}).next(()=>A.waitFor(n))}options(e,t){let n;return e!==void 0&&(typeof e=="string"?n=e:t=e),{index:n,range:t}}cursor(e){let t="next";if(e.reverse&&(t="prev"),e.index){const n=this.store.index(e.index);return e.si?n.openKeyCursor(e.range,t):n.openCursor(e.range,t)}return this.store.openCursor(e.range,t)}}function or(r){return new A((e,t)=>{r.onsuccess=n=>{const s=n.target.result;e(s)},r.onerror=n=>{const s=Ll(n.target.error);t(s)}})}let Df=!1;function Ll(r){const e=xn.Qr(Re());if(e>=12.2&&e<13){const t="An internal error was encountered in the Indexed Database server";if(r.message.indexOf(t)>=0){const n=new M("internal",`IOS_INDEXEDDB_BUG1: IndexedDb has thrown '${t}'. This is likely due to an unavoidable bug in iOS. See https://stackoverflow.com/q/56496296/110915 for details and a potential workaround.`);return Df||(Df=!0,setTimeout(()=>{throw n},0)),n}}return r}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Of="LruGarbageCollector",Yg=1048576;function Lf([r,e],[t,n]){const s=Q(r,t);return s===0?Q(e,n):s}class z0{constructor(e){this.ai=e,this.buffer=new ce(Lf),this.ui=0}ci(){return++this.ui}li(e){const t=[e,this.ci()];if(this.buffer.size<this.ai)this.buffer=this.buffer.add(t);else{const n=this.buffer.last();Lf(t,n)<0&&(this.buffer=this.buffer.delete(n).add(t))}}get maxValue(){return this.buffer.last()[0]}}class Jg{constructor(e,t,n){this.garbageCollector=e,this.asyncQueue=t,this.localStore=n,this.Ei=null}start(){this.garbageCollector.params.cacheSizeCollectionThreshold!==-1&&this.hi(6e4)}stop(){this.Ei&&(this.Ei.cancel(),this.Ei=null)}get started(){return this.Ei!==null}hi(e){N(Of,`Garbage collection scheduled in ${e}ms`),this.Ei=this.asyncQueue.enqueueAfterDelay("lru_garbage_collection",e,async()=>{this.Ei=null;try{await this.localStore.collectGarbage(this.garbageCollector)}catch(t){Hn(t)?N(Of,"Ignoring IndexedDB error during garbage collection: ",t):await Kn(t)}await this.hi(3e5)})}}class G0{constructor(e,t){this.Ti=e,this.params=t}calculateTargetCount(e,t){return this.Ti.Pi(e).next(n=>Math.floor(t/100*n))}nthSequenceNumber(e,t){if(t===0)return A.resolve(Je.Br);const n=new z0(t);return this.Ti.forEachTarget(e,s=>n.li(s.sequenceNumber)).next(()=>this.Ti.Ii(e,s=>n.li(s))).next(()=>n.maxValue)}removeTargets(e,t,n){return this.Ti.removeTargets(e,t,n)}removeOrphanedDocuments(e,t){return this.Ti.removeOrphanedDocuments(e,t)}collect(e,t){return this.params.cacheSizeCollectionThreshold===-1?(N("LruGarbageCollector","Garbage collection skipped; disabled"),A.resolve(kf)):this.getCacheSize(e).next(n=>n<this.params.cacheSizeCollectionThreshold?(N("LruGarbageCollector",`Garbage collection skipped; Cache size ${n} is lower than threshold ${this.params.cacheSizeCollectionThreshold}`),kf):this.Ri(e,t))}getCacheSize(e){return this.Ti.getCacheSize(e)}Ri(e,t){let n,s,i,o,c,u,l;const f=Date.now();return this.calculateTargetCount(e,this.params.percentileToCollect).next(p=>(p>this.params.maximumSequenceNumbersToCollect?(N("LruGarbageCollector",`Capping sequence numbers to collect down to the maximum of ${this.params.maximumSequenceNumbersToCollect} from ${p}`),s=this.params.maximumSequenceNumbersToCollect):s=p,o=Date.now(),this.nthSequenceNumber(e,s))).next(p=>(n=p,c=Date.now(),this.removeTargets(e,n,t))).next(p=>(i=p,u=Date.now(),this.removeOrphanedDocuments(e,n))).next(p=>(l=Date.now(),Wr()<=ne.DEBUG&&N("LruGarbageCollector",`LRU Garbage Collection
	Counted targets in ${o-f}ms
	Determined least recently used ${s} in `+(c-o)+`ms
	Removed ${i} targets in `+(u-c)+`ms
	Removed ${p} documents in `+(l-u)+`ms
Total Duration: ${l-f}ms`),A.resolve({didRun:!0,sequenceNumbersCollected:s,targetsRemoved:i,documentsRemoved:p})))}}function Xg(r,e){return new G0(r,e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Zg="firestore.googleapis.com",Mf=!0;class Uf{constructor(e){if(e.host===void 0){if(e.ssl!==void 0)throw new M(C.INVALID_ARGUMENT,"Can't provide ssl option if host option is not set");this.host=Zg,this.ssl=Mf}else this.host=e.host,this.ssl=e.ssl??Mf;if(this.isUsingEmulator=e.emulatorOptions!==void 0,this.credentials=e.credentials,this.ignoreUndefinedProperties=!!e.ignoreUndefinedProperties,this.localCache=e.localCache,e._customHeaders&&(this._customHeaders={...e._customHeaders}),e.cacheSizeBytes===void 0)this.cacheSizeBytes=Kg;else{if(e.cacheSizeBytes!==-1&&e.cacheSizeBytes<Yg)throw new M(C.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");this.cacheSizeBytes=e.cacheSizeBytes}if(SE("experimentalForceLongPolling",e.experimentalForceLongPolling,"experimentalAutoDetectLongPolling",e.experimentalAutoDetectLongPolling),this.experimentalForceLongPolling=!!e.experimentalForceLongPolling,this.experimentalForceLongPolling?this.experimentalAutoDetectLongPolling=!1:e.experimentalAutoDetectLongPolling===void 0?this.experimentalAutoDetectLongPolling=!0:this.experimentalAutoDetectLongPolling=!!e.experimentalAutoDetectLongPolling,this.experimentalLongPollingOptions=jg(e.experimentalLongPollingOptions??{}),function(n){if(n.timeoutSeconds!==void 0){if(isNaN(n.timeoutSeconds))throw new M(C.INVALID_ARGUMENT,`invalid long polling timeout: ${n.timeoutSeconds} (must not be NaN)`);if(n.timeoutSeconds<5)throw new M(C.INVALID_ARGUMENT,`invalid long polling timeout: ${n.timeoutSeconds} (minimum allowed value is 5)`);if(n.timeoutSeconds>30)throw new M(C.INVALID_ARGUMENT,`invalid long polling timeout: ${n.timeoutSeconds} (maximum allowed value is 30)`)}}(this.experimentalLongPollingOptions),this.useFetchStreams=!!e.useFetchStreams,e.grpcFlowControlWindow!==void 0){if(typeof e.grpcFlowControlWindow!="number"||e.grpcFlowControlWindow<=0||e.grpcFlowControlWindow>2147483647||!Number.isInteger(e.grpcFlowControlWindow))throw new M(C.INVALID_ARGUMENT,"grpcFlowControlWindow must be a positive integer and cannot exceed 2147483647");this.grpcFlowControlWindow=e.grpcFlowControlWindow}}isEqual(e){return this.host===e.host&&this.ssl===e.ssl&&this.credentials===e.credentials&&this.cacheSizeBytes===e.cacheSizeBytes&&this.experimentalForceLongPolling===e.experimentalForceLongPolling&&this.experimentalAutoDetectLongPolling===e.experimentalAutoDetectLongPolling&&function(n,s){return n.timeoutSeconds===s.timeoutSeconds}(this.experimentalLongPollingOptions,e.experimentalLongPollingOptions)&&this.ignoreUndefinedProperties===e.ignoreUndefinedProperties&&this.useFetchStreams===e.useFetchStreams&&this.grpcFlowControlWindow===e.grpcFlowControlWindow&&function(n,s){if(n===s)return!0;if(!n||!s)return!1;const i=Object.keys(n),o=Object.keys(s);if(i.length!==o.length)return!1;for(const c of i)if(n[c]!==s[c])return!1;return!0}(this._customHeaders,e._customHeaders)}}let uc=class{constructor(e,t,n,s){this._authCredentials=e,this._appCheckCredentials=t,this._databaseId=n,this._app=s,this.type="firestore-lite",this._persistenceKey="(lite)",this._settings=new Uf({}),this._settingsFrozen=!1,this._emulatorOptions={},this._terminateTask="notTerminated"}get app(){if(!this._app)throw new M(C.FAILED_PRECONDITION,"Firestore was not initialized using the Firebase SDK. 'app' is not available");return this._app}get _initialized(){return this._settingsFrozen}get _terminated(){return this._terminateTask!=="notTerminated"}_setSettings(e){if(this._settingsFrozen)throw new M(C.FAILED_PRECONDITION,"Firestore has already been started and its settings can no longer be changed. You can only modify settings before calling any other methods on a Firestore object.");this._settings=new Uf(e),this._emulatorOptions=e.emulatorOptions||{},e.credentials!==void 0&&(this._authCredentials=function(n){if(!n)return new A0;switch(n.type){case"firstParty":return new S0(n.sessionIndex||"0",n.iamToken||null,n.authTokenFactory||null);case"provider":return n.client;default:throw new M(C.INVALID_ARGUMENT,"makeAuthCredentialsProvider failed due to invalid credential type")}}(e.credentials))}_getSettings(){return this._settings}_getEmulatorOptions(){return this._emulatorOptions}_freezeSettings(){return this._settingsFrozen=!0,this._settings}_delete(){return this._terminateTask==="notTerminated"&&(this._terminateTask=this._terminate()),this._terminateTask}async _restart(){this._terminateTask==="notTerminated"?await this._terminate():this._terminateTask="notTerminated"}toJSON(){return{app:this._app,databaseId:this._databaseId,settings:this._settings}}_terminate(){return function(t){const n=Nf.get(t);n&&(N(B0,"Removing Datastore"),Nf.delete(t),n.terminate())}(this),Promise.resolve()}};function K0(r,e,t,n={}){r=at(r,uc);const s=Nr(e),i=r._getSettings(),o={...i,emulatorOptions:r._getEmulatorOptions()},c=`${e}:${t}`;s&&Ha(`https://${c}`),i.host!==Zg&&i.host!==c&&_t("Host has been set in both settings() and connectFirestoreEmulator(), emulator host will be used.");const u={...i,host:c,ssl:s,emulatorOptions:n};if(!tn(u,o)&&(r._setSettings(u),n.mockUserToken)){let l,f;if(typeof n.mockUserToken=="string")l=n.mockUserToken,f=Ce.MOCK_USER;else{l=em(n.mockUserToken,r._app?.options.projectId);const p=n.mockUserToken.sub||n.mockUserToken.user_id;if(!p)throw new M(C.INVALID_ARGUMENT,"mockUserToken must contain 'sub' or 'user_id' field!");f=new Ce(p)}r._authCredentials=new b0(new $g(l,f))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class io{constructor(e,t,n){this.converter=t,this._query=n,this.type="query",this.firestore=e}withConverter(e){return new io(this.firestore,e,this._query)}}class ye{constructor(e,t,n){this.converter=t,this._key=n,this.type="document",this.firestore=e}get _path(){return this._key.path}get id(){return this._key.path.lastSegment()}get path(){return this._key.path.canonicalString()}get parent(){return new Cn(this.firestore,this.converter,this._key.path.popLast())}withConverter(e){return new ye(this.firestore,e,this._key)}toJSON(){return{type:ye._jsonSchemaVersion,referencePath:this._key.toString()}}static fromJSON(e,t,n){if(Zi(t,ye._jsonSchema))return new ye(e,n||null,new U(re.fromString(t.referencePath)))}}ye._jsonSchemaVersion="firestore/documentReference/1.0",ye._jsonSchema={type:we("string",ye._jsonSchemaVersion),referencePath:we("string")};class Cn extends io{constructor(e,t,n){super(e,t,ro(n)),this._path=n,this.type="collection"}get id(){return this._query.path.lastSegment()}get path(){return this._query.path.canonicalString()}get parent(){const e=this._path.popLast();return e.isEmpty()?null:new ye(this.firestore,null,new U(e))}withConverter(e){return new Cn(this.firestore,e,this._path)}}function mV(r,e,...t){if(r=$e(r),qm("collection","path",e),r instanceof uc){const n=re.fromString(e,...t);return nf(n),new Cn(r,null,n)}{if(!(r instanceof ye||r instanceof Cn))throw new M(C.INVALID_ARGUMENT,"Expected first argument to collection() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const n=r._path.child(re.fromString(e,...t));return nf(n),new Cn(r.firestore,null,n)}}function gV(r,e,...t){if(r=$e(r),arguments.length===1&&(e=pl.newId()),qm("doc","path",e),r instanceof uc){const n=re.fromString(e,...t);return tf(n),new ye(r,null,new U(n))}{if(!(r instanceof ye||r instanceof Cn))throw new M(C.INVALID_ARGUMENT,"Expected first argument to doc() to be a CollectionReference, a DocumentReference or FirebaseFirestore");const n=r._path.child(re.fromString(e,...t));return tf(n),new ye(r.firestore,r instanceof Cn?r.converter:null,new U(n))}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ml{constructor(e,t){this.pattern=e,this.options=t}isEqual(e){return this.pattern===e.pattern&&this.options===e.options}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class et{constructor(e){this._values=(e||[]).map(t=>t)}toArray(){return this._values.map(e=>e)}isEqual(e){return function(n,s){if(n.length!==s.length)return!1;for(let i=0;i<n.length;++i)if(n[i]!==s[i])return!1;return!0}(this._values,e._values)}toJSON(){return{type:et._jsonSchemaVersion,vectorValues:this._values}}static fromJSON(e){if(Zi(e,et._jsonSchema)){if(Array.isArray(e.vectorValues)&&e.vectorValues.every(t=>typeof t=="number"))return new et(e.vectorValues);throw new M(C.INVALID_ARGUMENT,"Expected 'vectorValues' field to be a number array")}}}et._jsonSchemaVersion="firestore/vectorValue/1.0",et._jsonSchema={type:we("string",et._jsonSchemaVersion),vectorValues:we("object")};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const H0=/^__.*__$/;class W0{constructor(e,t,n){this.data=e,this.fieldMask=t,this.fieldTransforms=n}toMutation(e,t){return this.fieldMask!==null?new Gn(e,this.data,this.fieldMask,t,this.fieldTransforms):new Ss(e,this.data,t,this.fieldTransforms)}}function e_(r){switch(r){case 0:case 2:case 1:return!0;case 3:case 4:return!1;default:throw B(40011,{dataSource:r})}}class Ul{constructor(e,t,n,s,i,o){this.settings=e,this.databaseId=t,this.serializer=n,this.ignoreUndefinedProperties=s,i===void 0&&this.validatePath(),this.fieldTransforms=i||[],this.fieldMask=o||[]}get path(){return this.settings.path}get dataSource(){return this.settings.dataSource}contextWith(e){return new Ul({...this.settings,...e},this.databaseId,this.serializer,this.ignoreUndefinedProperties,this.fieldTransforms,this.fieldMask)}childContextForField(e){const t=this.path?.child(e),n=this.contextWith({path:t,arrayElement:!1});return n.validatePathSegment(e),n}childContextForFieldPath(e){const t=this.path?.child(e),n=this.contextWith({path:t,arrayElement:!1});return n.validatePath(),n}childContextForArray(e){return this.contextWith({path:void 0,arrayElement:!0})}createError(e){return Ea(e,this.settings.methodName,this.settings.hasConverter||!1,this.path,this.settings.targetDoc)}contains(e){return this.fieldMask.find(t=>e.isPrefixOf(t))!==void 0||this.fieldTransforms.find(t=>e.isPrefixOf(t.field))!==void 0}validatePath(){if(this.path)for(let e=0;e<this.path.length;e++)this.validatePathSegment(this.path.get(e))}validatePathSegment(e){if(e.length===0)throw this.createError("Document fields must not be empty");if(e_(this.dataSource)&&H0.test(e))throw this.createError('Document fields cannot begin and end with "__"')}}class Q0{constructor(e,t,n){this.databaseId=e,this.ignoreUndefinedProperties=t,this.serializer=n||ac(e)}createContext(e,t,n,s=!1){return new Ul({dataSource:e,methodName:t,targetDoc:n,path:be.emptyPath(),arrayElement:!1,hasConverter:s},this.databaseId,this.serializer,this.ignoreUndefinedProperties)}}function Y0(r){const e=r._freezeSettings(),t=ac(r._databaseId);return new Q0(r._databaseId,!!e.ignoreUndefinedProperties,t)}function J0(r,e,t,n,s,i={}){const o=r.createContext(i.merge||i.mergeFields?2:0,e,t,s);s_("Data must be an object, but it was:",o,n);const c=t_(n,o);let u,l;if(i.merge)u=new pt(o.fieldMask),l=o.fieldTransforms;else if(i.mergeFields){const f=[];for(const p of i.mergeFields){const _=oo(e,p,t);if(!o.contains(_))throw new M(C.INVALID_ARGUMENT,`Field '${_}' is specified in your field mask but missing from your input data.`);ev(f,_)||f.push(_)}u=new pt(f),l=o.fieldTransforms.filter(p=>u.covers(p.field))}else u=null,l=o.fieldTransforms;return new W0(new He(c),u,l)}function Fi(r,e,t){if(r_(r=$e(r)))return s_("Unsupported field value:",e,r),t_(r,e);if(r instanceof qg)return function(s,i){if(!e_(i.dataSource))throw i.createError(`${s._methodName}() can only be used with update() and set()`);if(!i.path)throw i.createError(`${s._methodName}() is not currently supported inside arrays`);const o=s._toFieldTransform(i);o&&i.fieldTransforms.push(o)}(r,e),null;if(r===void 0&&e.ignoreUndefinedProperties)return null;if(e.path&&e.fieldMask.push(e.path),r instanceof Array){if(e.settings.arrayElement&&e.dataSource!==4)throw e.createError("Nested arrays are not supported");return function(s,i){const o=[];let c=0;for(const u of s){let l=Fi(u,i.childContextForArray(c));l==null&&(l={nullValue:"NULL_VALUE"}),o.push(l),c++}return{arrayValue:{values:o}}}(r,e)}return function(s,i,o){if((s=$e(s))===null)return{nullValue:"NULL_VALUE"};if(typeof s=="number")return tc(i.serializer,s);if(typeof s=="boolean")return{booleanValue:s};if(typeof s=="string")return{stringValue:s};if(s instanceof Date){const c=ae.fromDate(s);return{timestampValue:mr(i.serializer,c)}}if(s instanceof ae){const c=new ae(s.seconds,1e3*Math.floor(s.nanoseconds/1e3));return{timestampValue:mr(i.serializer,c)}}if(n_(s)){const c=ae.fromInstant(s),u=new ae(c.seconds,1e3*Math.floor(c.nanoseconds/1e3));return{timestampValue:mr(i.serializer,u)}}if(s instanceof Mt)return{geoPointValue:{latitude:s.latitude,longitude:s.longitude}};if(s instanceof it)return s.subtype===0?{bytesValue:Lu(i.serializer,s._byteString)}:function(u,l){const f=l.toUint8Array(),p=new Uint8Array(f.length+1);return p[0]=l.subtype,p.set(f,1),{mapValue:{fields:{[hs]:{bytesValue:Lu(u,le.fromUint8Array(p))}}}}}(i.serializer,s);if(s instanceof ye){const c=i.databaseId,u=s.firestore._databaseId;if(!u.isEqual(c))throw i.createError(`Document reference is for database ${u.projectId}/${u.database} but should be for database ${c.projectId}/${c.database}`);return{referenceValue:xl(s.firestore._databaseId||i.databaseId,s._key.path)}}if(s instanceof et)return function(u,l){const f=u instanceof et?u.toArray():u;return{mapValue:{fields:{[Za]:{stringValue:ec},[Rr]:{arrayValue:{values:f.map(_=>{if(typeof _!="number")throw l.createError("VectorValues must only contain numeric values.");return wl(l.serializer,_)})}}}}}}(s,i);if(s instanceof Ml)return function(u){return{mapValue:{fields:{[Ct]:{mapValue:{fields:{[us]:{stringValue:u.pattern},[ls]:{stringValue:u.options}}}}}}}}(s);if(s instanceof Cl)return function(u){return{mapValue:{fields:{[Pr]:{stringValue:u.value}}}}}(s);if(s instanceof Ol)return function(u){return{mapValue:{fields:{[zn]:ns(u.value)}}}}(s);if(s instanceof kl)return function(u){return{mapValue:{fields:{[rn]:{stringValue:u.stringValue}}}}}(s);if(s instanceof Nl)return function(u){return{mapValue:{fields:{[Wt]:{mapValue:{fields:{[Si]:ns(u.seconds),[Vi]:ns(u.increment)}}}}}}}(s);if(s instanceof Yt)return function(){return{mapValue:{fields:{[_l]:{nullValue:"NULL_VALUE"}}}}}();if(s instanceof Qt)return function(){return{mapValue:{fields:{[to]:{nullValue:"NULL_VALUE"}}}}}();if(Bg(s))return s._toProto(i.serializer);throw i.createError(`Unsupported field value: ${ml(s)}`)}(r,e)}function t_(r,e){const t={};return Bm(r)?e.path&&e.path.length>0&&e.fieldMask.push(e.path):Dr(r,(n,s)=>{const i=Fi(s,e.childContextForField(n));i!=null&&(t[n]=i)}),{mapValue:{fields:t}}}function n_(r){if(typeof r!="object"||r===null)return!1;if(typeof Temporal<"u"&&typeof Temporal.Instant=="function"&&r instanceof Temporal.Instant)return!0;const e=r;return e[Symbol.toStringTag]==="Temporal.Instant"&&typeof e.t=="bigint"}function r_(r){return!(typeof r!="object"||r===null||r instanceof Array||r instanceof Date||r instanceof ae||r instanceof Mt||r instanceof it||r instanceof ye||r instanceof qg||r instanceof et||r instanceof Yt||r instanceof Qt||r instanceof Ol||r instanceof kl||r instanceof Ml||r instanceof Cl||r instanceof Nl||n_(r)||Bg(r))}function s_(r,e,t){if(!r_(t)||!Xi(t)){const n=ml(t);throw n==="an object"?e.createError(r+" a custom object"):e.createError(r+" "+n)}}function oo(r,e,t){if((e=$e(e))instanceof Dl)return e._internalPath;if(typeof e=="string")return Z0(r,e);throw Ea("Field path arguments must be of type string or ",r,!1,void 0,t)}const X0=new RegExp("[~\\*/\\[\\]]");function Z0(r,e,t){if(e.search(X0)>=0)throw Ea(`Invalid field path (${e}). Paths must not contain '~', '*', '/', '[', or ']'`,r,!1,void 0,t);try{return new Dl(...e.split("."))._internalPath}catch{throw Ea(`Invalid field path (${e}). Paths must not be empty, begin with '.', end with '.', or contain '..'`,r,!1,void 0,t)}}function Ea(r,e,t,n,s){const i=n&&!n.isEmpty(),o=s!==void 0;let c=`Function ${e}() called with invalid data`;t&&(c+=" (via `toFirestore()`)"),c+=". ";let u="";return(i||o)&&(u+=" (found",i&&(u+=` in field ${n}`),o&&(u+=` in document ${s}`),u+=")"),new M(C.INVALID_ARGUMENT,c+r+u)}function ev(r,e){return r.some(t=>t.isEqual(e))}function i_(r){return typeof r._readUserData=="function"}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ze{constructor(e){this.optionDefinitions=e}_getKnownOptions(e,t){const n=He.empty();for(const s in this.optionDefinitions)if(this.optionDefinitions.hasOwnProperty(s)){const i=this.optionDefinitions[s];if(s in e){const o=e[s];let c;i.nestedOptions&&Xi(o)?c={mapValue:{fields:new ze(i.nestedOptions).getOptionsProto(t,o)}}:o&&(c=Fi(o,t)??void 0),c&&n.set(be.fromServerFormat(i.serverName),c)}}return n}getOptionsProto(e,t,n){const s=this._getKnownOptions(t,e);if(n){const i=new Map(PE(n,(o,c)=>[be.fromServerFormat(c),o!==void 0?Fi(o,e):null]));s.setAll(i)}return s.value.mapValue.fields??{}}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function tv(r){return typeof r=="object"&&r!==null&&!!("nullValue"in r&&(r.nullValue===null||r.nullValue==="NULL_VALUE")||"booleanValue"in r&&(r.booleanValue===null||typeof r.booleanValue=="boolean")||"integerValue"in r&&(r.integerValue===null||typeof r.integerValue=="number"||typeof r.integerValue=="string")||"doubleValue"in r&&(r.doubleValue===null||typeof r.doubleValue=="number")||"timestampValue"in r&&(r.timestampValue===null||function(t){return typeof t=="object"&&t!==null&&"seconds"in t&&(t.seconds===null||typeof t.seconds=="number"||typeof t.seconds=="string")&&"nanos"in t&&(t.nanos===null||typeof t.nanos=="number")}(r.timestampValue))||"stringValue"in r&&(r.stringValue===null||typeof r.stringValue=="string")||"bytesValue"in r&&(r.bytesValue===null||r.bytesValue instanceof Uint8Array)||"referenceValue"in r&&(r.referenceValue===null||typeof r.referenceValue=="string")||"geoPointValue"in r&&(r.geoPointValue===null||function(t){return typeof t=="object"&&t!==null&&"latitude"in t&&(t.latitude===null||typeof t.latitude=="number")&&"longitude"in t&&(t.longitude===null||typeof t.longitude=="number")}(r.geoPointValue))||"arrayValue"in r&&(r.arrayValue===null||function(t){return typeof t=="object"&&t!==null&&!(!("values"in t)||t.values!==null&&!Array.isArray(t.values))}(r.arrayValue))||"mapValue"in r&&(r.mapValue===null||function(t){return typeof t=="object"&&t!==null&&!(!("fields"in t)||t.fields!==null&&!Xi(t.fields))}(r.mapValue))||"fieldReferenceValue"in r&&(r.fieldReferenceValue===null||typeof r.fieldReferenceValue=="string")||"functionValue"in r&&(r.functionValue===null||function(t){return typeof t=="object"&&t!==null&&!(!("name"in t)||t.name!==null&&typeof t.name!="string"||!("args"in t)||t.args!==null&&!Array.isArray(t.args))}(r.functionValue))||"pipelineValue"in r&&(r.pipelineValue===null||function(t){return typeof t=="object"&&t!==null&&!(!("stages"in t)||t.stages!==null&&!Array.isArray(t.stages))}(r.pipelineValue)))}function nv(r){return new et(r)}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function L(r){let e;return r instanceof Wn?r:(e=Xi(r)?av(r):r instanceof Array?cv(r):o_(r,void 0),e)}function cu(r){if(r instanceof Wn)return r;if(r instanceof et)return Bi(r);if(Array.isArray(r))return Bi(nv(r));throw new Error("Unsupported value: "+typeof r)}function lc(r){return Ru(r)?ea(r):L(r)}class Wn{constructor(){this._protoValueType="ProtoValue"}add(e){return new V("add",[this,L(e)],"add")}asBoolean(){if(this instanceof Mn)return this;if(this instanceof Lr)return new c_(this);if(this instanceof Or)return new ov(this);if(this instanceof V)return new a_(this);throw new M("invalid-argument",`Conversion of type ${typeof this} to BooleanExpression not supported.`)}subtract(e){return new V("subtract",[this,L(e)],"subtract")}multiply(e){return new V("multiply",[this,L(e)],"multiply")}divide(e){return new V("divide",[this,L(e)],"divide")}mod(e){return new V("mod",[this,L(e)],"mod")}equal(e){return new V("equal",[this,L(e)],"equal").asBoolean()}notEqual(e){return new V("not_equal",[this,L(e)],"notEqual").asBoolean()}lessThan(e){return new V("less_than",[this,L(e)],"lessThan").asBoolean()}lessThanOrEqual(e){return new V("less_than_or_equal",[this,L(e)],"lessThanOrEqual").asBoolean()}greaterThan(e){return new V("greater_than",[this,L(e)],"greaterThan").asBoolean()}greaterThanOrEqual(e){return new V("greater_than_or_equal",[this,L(e)],"greaterThanOrEqual").asBoolean()}arrayConcat(e,...t){const n=[e,...t].map(s=>L(s));return new V("array_concat",[this,...n],"arrayConcat")}arrayContains(e){return new V("array_contains",[this,L(e)],"arrayContains").asBoolean()}arrayContainsAll(e){const t=Array.isArray(e)?new ai(e.map(L),"arrayContainsAll"):e;return new V("array_contains_all",[this,t],"arrayContainsAll").asBoolean()}arrayContainsAny(e){const t=Array.isArray(e)?new ai(e.map(L),"arrayContainsAny"):e;return new V("array_contains_any",[this,t],"arrayContainsAny").asBoolean()}arrayReverse(){return new V("array_reverse",[this])}arrayLength(){return new V("array_length",[this],"arrayLength")}equalAny(e){const t=Array.isArray(e)?new ai(e.map(L),"equalAny"):e;return new V("equal_any",[this,t],"equalAny").asBoolean()}notEqualAny(e){const t=Array.isArray(e)?new ai(e.map(L),"notEqualAny"):e;return new V("not_equal_any",[this,t],"notEqualAny").asBoolean()}exists(){return new V("exists",[this],"exists").asBoolean()}charLength(){return new V("char_length",[this],"charLength")}like(e){return new V("like",[this,L(e)],"like").asBoolean()}regexContains(e){return new V("regex_contains",[this,L(e)],"regexContains").asBoolean()}regexFind(e){return new V("regex_find",[this,L(e)],"regexFind")}regexFindAll(e){return new V("regex_find_all",[this,L(e)],"regexFindAll")}regexMatch(e){return new V("regex_match",[this,L(e)],"regexMatch").asBoolean()}stringContains(e){return new V("string_contains",[this,L(e)],"stringContains").asBoolean()}startsWith(e){return new V("starts_with",[this,L(e)],"startsWith").asBoolean()}endsWith(e){return new V("ends_with",[this,L(e)],"endsWith").asBoolean()}toLower(){return new V("to_lower",[this],"toLower")}toUpper(){return new V("to_upper",[this],"toUpper")}trim(e){const t=[this];return e&&t.push(L(e)),new V("trim",t,"trim")}ltrim(e){const t=[this];return e&&t.push(L(e)),new V("ltrim",t,"ltrim")}rtrim(e){const t=[this];return e&&t.push(L(e)),new V("rtrim",t,"rtrim")}type(){return new V("type",[this])}isType(e){return new V("is_type",[this,Bi(e)],"isType").asBoolean()}stringConcat(e,...t){const n=[e,...t].map(L);return new V("string_concat",[this,...n],"stringConcat")}stringIndexOf(e){return new V("string_index_of",[this,L(e)],"stringIndexOf")}stringRepeat(e){return new V("string_repeat",[this,L(e)],"stringRepeat")}stringReplaceAll(e,t){return new V("string_replace_all",[this,L(e),L(t)],"stringReplaceAll")}stringReplaceOne(e,t){return new V("string_replace_one",[this,L(e),L(t)],"stringReplaceOne")}concat(e,...t){const n=[e,...t].map(L);return new V("concat",[this,...n],"concat")}reverse(){return new V("reverse",[this],"reverse")}arrayFilter(e,t){return new V("array_filter",[this,L(e),t],"arrayFilter")}arrayTransform(e,t){return new V("array_transform",[this,L(e),t],"arrayTransform")}arrayTransformWithIndex(e,t,n){return new V("array_transform",[this,L(e),L(t),n],"arrayTransformWithIndex")}arraySlice(e,t){const n=[this,L(e)];return t!==void 0&&n.push(L(t)),new V("array_slice",n,"arraySlice")}arrayFirst(){return new V("array_first",[this],"arrayFirst")}arrayFirstN(e){return new V("array_first_n",[this,L(e)],"arrayFirstN")}arrayLast(){return new V("array_last",[this],"arrayLast")}arrayLastN(e){return new V("array_last_n",[this,L(e)],"arrayLastN")}arrayMaximum(){return new V("maximum",[this],"arrayMaximum")}arrayMaximumN(e){return new V("maximum_n",[this,L(e)],"arrayMaximumN")}arrayMinimum(){return new V("minimum",[this],"arrayMinimum")}arrayMinimumN(e){return new V("minimum_n",[this,L(e)],"arrayMinimumN")}arrayIndexOf(e){return new V("array_index_of",[this,L(e),L("first")],"arrayIndexOf")}arrayLastIndexOf(e){return new V("array_index_of",[this,L(e),L("last")],"arrayLastIndexOf")}arrayIndexOfAll(e){return new V("array_index_of_all",[this,L(e)],"arrayIndexOfAll")}byteLength(){return new V("byte_length",[this],"byteLength")}ceil(){return new V("ceil",[this])}floor(){return new V("floor",[this])}abs(){return new V("abs",[this])}exp(){return new V("exp",[this])}mapGet(e){return new V("map_get",[this,Bi(e)],"mapGet")}mapSet(e,t,...n){const s=[this,L(e),L(t),...n.map(L)];return new V("map_set",s,"mapSet")}mapKeys(){return new V("map_keys",[this],"mapKeys")}mapValues(){return new V("map_values",[this],"mapValues")}mapEntries(){return new V("map_entries",[this],"mapEntries")}getField(e){return new V("get_field",[this,L(e)],"get_field")}count(){return rt._create("count",[this],"count")}sum(){return rt._create("sum",[this],"sum")}average(){return rt._create("average",[this],"average")}minimum(){return rt._create("minimum",[this],"minimum")}maximum(){return rt._create("maximum",[this],"maximum")}first(){return rt._create("first",[this],"first")}last(){return rt._create("last",[this],"last")}arrayAgg(){return rt._create("array_agg",[this],"arrayAgg")}arrayAggDistinct(){return rt._create("array_agg_distinct",[this],"arrayAggDistinct")}countDistinct(){return rt._create("count_distinct",[this],"countDistinct")}logicalMaximum(e,...t){const n=[e,...t];return new V("maximum",[this,...n.map(L)],"logicalMaximum")}logicalMinimum(e,...t){const n=[e,...t];return new V("minimum",[this,...n.map(L)],"minimum")}vectorLength(){return new V("vector_length",[this],"vectorLength")}cosineDistance(e){return new V("cosine_distance",[this,cu(e)],"cosineDistance")}dotProduct(e){return new V("dot_product",[this,cu(e)],"dotProduct")}euclideanDistance(e){return new V("euclidean_distance",[this,cu(e)],"euclideanDistance")}unixMicrosToTimestamp(){return new V("unix_micros_to_timestamp",[this],"unixMicrosToTimestamp")}timestampToUnixMicros(){return new V("timestamp_to_unix_micros",[this],"timestampToUnixMicros")}unixMillisToTimestamp(){return new V("unix_millis_to_timestamp",[this],"unixMillisToTimestamp")}timestampToUnixMillis(){return new V("timestamp_to_unix_millis",[this],"timestampToUnixMillis")}unixSecondsToTimestamp(){return new V("unix_seconds_to_timestamp",[this],"unixSecondsToTimestamp")}timestampToUnixSeconds(){return new V("timestamp_to_unix_seconds",[this],"timestampToUnixSeconds")}timestampAdd(e,t){return new V("timestamp_add",[this,L(e),L(t)],"timestampAdd")}timestampSubtract(e,t){return new V("timestamp_subtract",[this,L(e),L(t)],"timestampSubtract")}timestampDiff(e,t){return new V("timestamp_diff",[this,lc(e),L(t)],"timestampDiff")}timestampExtract(e,t){const n=[this,L(e)];return t&&n.push(L(t)),new V("timestamp_extract",n,"timestampExtract")}documentId(){return new V("document_id",[this],"documentId")}parent(){return new V("parent",[this],"parent")}substring(e,t){const n=L(e);return new V("substring",t===void 0?[this,n]:[this,n,L(t)],"substring")}arrayGet(e){return new V("array_get",[this,L(e)],"arrayGet")}isError(){return new V("is_error",[this],"isError").asBoolean()}ifError(e){const t=new V("if_error",[this,L(e)],"ifError");return e instanceof Mn?t.asBoolean():t}isAbsent(){return new V("is_absent",[this],"isAbsent").asBoolean()}mapRemove(e){return new V("map_remove",[this,L(e)],"mapRemove")}mapMerge(e,...t){const n=L(e),s=t.map(L);return new V("map_merge",[this,n,...s],"mapMerge")}pow(e){return new V("pow",[this,L(e)])}trunc(e){return e===void 0?new V("trunc",[this]):new V("trunc",[this,L(e)],"trunc")}round(e){return e===void 0?new V("round",[this]):new V("round",[this,L(e)],"round")}collectionId(){return new V("collection_id",[this])}length(){return new V("length",[this])}ln(){return new V("ln",[this])}sqrt(){return new V("sqrt",[this])}stringReverse(){return new V("string_reverse",[this])}ifAbsent(e){return new V("if_absent",[this,L(e)],"ifAbsent")}ifNull(e){return new V("if_null",[this,L(e)],"ifNull")}coalesce(e,...t){return new V("coalesce",[this,L(e),...t.map(L)],"coalesce")}join(e){return new V("join",[this,L(e)],"join")}log10(){return new V("log10",[this])}arraySum(){return new V("sum",[this])}split(e){return new V("split",[this,L(e)])}timestampTruncate(e,t){const n=[this,L(e)];return t&&n.push(L(t)),new V("timestamp_trunc",n)}ascending(){return uv(this)}descending(){return lv(this)}as(e){return new sv(this,e,"as")}}class rt{constructor(e,t){this.name=e,this.params=t,this.exprType="AggregateFunction",this._protoValueType="ProtoValue"}static _create(e,t,n){const s=new rt(e,t);return s._methodName=n,s}as(e){return new rv(this,e,"as")}over(e){return new Bl(this.name,this.params,new u_(e),"over")}_toProto(e){return{functionValue:{name:this.name,args:this.params.map(t=>t._toProto(e))}}}_readUserData(e){e=this._methodName?e.contextWith({methodName:this._methodName}):e,this.params.forEach(t=>t._readUserData(e))}}class rv{constructor(e,t,n){this.aggregate=e,this.alias=t,this._methodName=n}_readUserData(e){this.aggregate._readUserData(e)}}class sv{constructor(e,t,n){this.expr=e,this.alias=t,this._methodName=n,this.exprType="AliasedExpression",this.selectable=!0}_readUserData(e){this.expr._readUserData(e)}}class ai extends Wn{constructor(e,t){super(),this.di=e,this._methodName=t,this.expressionType="ListOfExpressions"}_toProto(e){return{arrayValue:{values:this.di.map(t=>t._toProto(e))}}}_readUserData(e){this.di.forEach(t=>t._readUserData(e))}}class Or extends Wn{constructor(e,t){super(),this.fieldPath=e,this._methodName=t,this.expressionType="Field",this.selectable=!0}get _fieldPath(){return this.fieldPath}get fieldName(){return this.fieldPath.canonicalString()}get alias(){return this.fieldName}get expr(){return this}geoDistance(e){return new V("geo_distance",[this,L(e)],"geoDistance")}_toProto(e){return{fieldReferenceValue:this.fieldPath.canonicalString()}}_readUserData(e){}}function ea(r){return iv(r,"field")}function iv(r,e){return new Or(typeof r=="string"?xt===r?v0()._internalPath:oo("field",r):r._internalPath,e)}class Lr extends Wn{constructor(e,t){super(),this.value=e,this._methodName=t,this.expressionType="Constant"}static _fromProto(e){const t=new Lr(e,void 0);return t._protoValue=e,t}_toProto(e){return k(this._protoValue!==void 0,237),this._protoValue}_getValue(){return this._protoValue}_readUserData(e){e=this._methodName?e.contextWith({methodName:this._methodName}):e,tv(this._protoValue)||(this._protoValue=Fi(this.value,e))}}function Bi(r,e){return o_(r,"constant")}function o_(r,e){const t=new Lr(r,e);return typeof r=="boolean"?new c_(t):t}class V extends Wn{constructor(e,t,n,s){super(),this.name=e,this.params=t,this.expressionType="Function",this._optionsProto=void 0,n!==void 0&&(this._methodName=n),s!==void 0&&(this._options=s)}get _optionsUtil(){return new ze({})}_toProto(e){const t={functionValue:{name:this.name,args:this.params.map(n=>n._toProto(e))}};return this._optionsProto&&(t.functionValue.options=this._optionsProto),t}_readUserData(e){e=this._methodName?e.contextWith({methodName:this._methodName}):e,this.params.forEach(t=>t._readUserData(e)),this._options&&(this._optionsProto=this._optionsUtil.getOptionsProto(e,this._options))}}class Mn extends Wn{get _methodName(){return this._expr._methodName}countIf(){return rt._create("count_if",[this],"countIf")}not(){return new V("not",[this],"not").asBoolean()}conditional(e,t){return new V("conditional",[this,e,t],"conditional")}ifError(e){const t=L(e),n=new V("if_error",[this,t],"ifError");return t instanceof Mn?n.asBoolean():n}_toProto(e){return this._expr._toProto(e)}_readUserData(e){this._expr._readUserData(e)}}class a_ extends Mn{constructor(e){super(),this._expr=e,this.expressionType="Function"}}class c_ extends Mn{constructor(e){super(),this._expr=e,this.expressionType="Constant"}_getValue(){return this._expr._getValue()}}class ov extends Mn{constructor(e){super(),this._expr=e,this.expressionType="Field"}}function av(r,e){const t=[];for(const n in r)if(Object.prototype.hasOwnProperty.call(r,n)){const s=r[n];t.push(Bi(n)),t.push(L(s))}return new V("map",t,"map")}function cv(r){return function(t,n){return new V("array",t.map(s=>L(s)),n)}(r,"array")}function uv(r){return new Fl(lc(r),"ascending","ascending")}function lv(r){return new Fl(lc(r),"descending","descending")}class Fl{constructor(e,t,n){this.expr=e,this.direction=t,this._methodName=n,this._protoValueType="ProtoValue"}_toProto(e){return{mapValue:{fields:{direction:Ta(this.direction),expression:this.expr._toProto(e)}}}}_readUserData(e){this.expr._readUserData(e)}}function Fo(r){return r instanceof Wn}class u_{constructor(e){this._protoValueType="ProtoValue";const t=e.sort;this.partition=(e.partition??[]).map(lc),this.sort=t===void 0?[]:Array.isArray(t)?t:[t],this.documents=e.documents,this.range=e.range}_toProto(e){const t={};return this.partition.length>0&&(t.partition={arrayValue:{values:this.partition.map(n=>n._toProto(e))}}),this.sort.length>0&&(t.sort={arrayValue:{values:this.sort.map(n=>n._toProto(e))}}),this.documents!==void 0&&(t.documents=this.frameToProto(e,this.documents)),this.range!==void 0&&(t.range=this.frameToProto(e,this.range)),{mapValue:{fields:t}}}_readUserData(e){this.partition.forEach(t=>t._readUserData(e)),this.sort.forEach(t=>t._readUserData(e));for(const t of[this.documents,this.range]){if(t===void 0)continue;Fo(t.preceding)&&t.preceding._readUserData(e),Fo(t.following)&&t.following._readUserData(e);const n=t.unit;n!==void 0&&Fo(n)&&n._readUserData(e)}}frameToProto(e,t){const n={};t.preceding!==void 0&&(n.preceding=this.frameBoundToProto(e,t.preceding,"preceding")),t.following!==void 0&&(n.following=this.frameBoundToProto(e,t.following,"following"));const s=t.unit;return s!==void 0&&(n.unit=Ru(s)?Ta(s):s._toProto(e)),{mapValue:{fields:n}}}frameBoundToProto(e,t,n){if(typeof t=="number")return tc(e,t);if(Ru(t))return Ta(t);if(Fo(t))return t._toProto(e);throw new M("invalid-argument",`Invalid window frame bound: '${n}'. Expected a number, 'current', 'unbounded', or an Expression.`)}}class Bl{constructor(e,t=[],n,s){this.name=e,this.params=t,this.window=n,this._methodName=s,this.exprType="WindowFunction",this._protoValueType="ProtoValue"}over(e){return new Bl(this.name,this.params,new u_(e),this._methodName??"over")}as(e){return new hv(this,e,"as")}_toProto(e){const t={functionValue:{name:this.name,args:this.params.map(n=>n._toProto(e))}};return this.window===void 0?t:{functionValue:{name:"over",args:[t,this.window._toProto(e)]}}}_readUserData(e){e=this._methodName?e.contextWith({methodName:this._methodName}):e,this.params.forEach(t=>t._readUserData(e)),this.window?._readUserData(e)}}class hv{constructor(e,t,n){this.windowFunction=e,this.alias=t,this._methodName=n}_readUserData(e){this.windowFunction._readUserData(e)}}class lt{constructor(e){this.optionsProto=void 0,{rawOptions:this.rawOptions,...this.knownOptions}=e}_readUserData(e){this.optionsProto=this._optionsUtil.getOptionsProto(e,this.knownOptions,this.rawOptions)}_toProto(e){return{name:this._name,options:this.optionsProto}}}class l_ extends lt{get _name(){return"add_fields"}get _optionsUtil(){return new ze({})}constructor(e,t){super(t),this.fields=e}_toProto(e){return{...super._toProto(e),args:[Ui(e,this.fields)]}}_readUserData(e){super._readUserData(e),Fn(this.fields,e)}}class h_ extends lt{get _name(){return"aggregate"}get _optionsUtil(){return new ze({})}constructor(e,t,n){super(n),this.groups=e,this.accumulators=t}_toProto(e){return{...super._toProto(e),args:[Ui(e,this.accumulators),Ui(e,this.groups)]}}_readUserData(e){super._readUserData(e),Fn(this.groups,e),Fn(this.accumulators,e)}}class d_ extends lt{get _name(){return"distinct"}get _optionsUtil(){return new ze({})}constructor(e,t){super(t),this.groups=e}_toProto(e){return{...super._toProto(e),args:[Ui(e,this.groups)]}}_readUserData(e){super._readUserData(e),Fn(this.groups,e)}}class ao extends lt{get _name(){return"collection"}get _optionsUtil(){return new ze({forceIndex:{serverName:"force_index"}})}constructor(e,t){super(t),this.pi=fv(e)}_toProto(e){return{...super._toProto(e),args:[{referenceValue:this.pi}]}}_readUserData(e){super._readUserData(e)}}class co extends lt{get _name(){return"collection_group"}get _optionsUtil(){return new ze({forceIndex:{serverName:"force_index"}})}constructor(e,t){super(t),this.collectionId=e}_toProto(e){return{...super._toProto(e),args:[{referenceValue:""},{stringValue:this.collectionId}]}}_readUserData(e){super._readUserData(e)}}class hc extends lt{get _name(){return"database"}get _optionsUtil(){return new ze({})}_toProto(e){return{...super._toProto(e)}}_readUserData(e){super._readUserData(e)}}class dc extends lt{get _name(){return"documents"}get _optionsUtil(){return new ze({})}constructor(e,t){if(super(t),!e||e.length===0)throw new M(C.INVALID_ARGUMENT,"Empty document paths are not allowed in DocumentsSource");const n=e.map(i=>i.startsWith("/")?i:"/"+i),s=new Set(n);if(s.size!==n.length)throw new M(C.INVALID_ARGUMENT,"Duplicate document paths are not allowed in DocumentsSource");this.gi=n,this.yi=s}_toProto(e){return{...super._toProto(e),args:this.gi.map(t=>({referenceValue:t}))}}_readUserData(e){super._readUserData(e)}}class uo extends lt{get _name(){return"where"}get _optionsUtil(){return new ze({})}constructor(e,t){super(t),this.condition=e}_toProto(e){return{...super._toProto(e),args:[this.condition._toProto(e)]}}_readUserData(e){super._readUserData(e),Fn(this.condition,e)}}class Un extends lt{get _name(){return"limit"}get _optionsUtil(){return new ze({})}constructor(e,t){k(!isNaN(e)&&e!==1/0&&e!==-1/0,34860),super(t),this.limit=e}_toProto(e){return{...super._toProto(e),args:[tc(e,this.limit)]}}}class Ff extends lt{get _name(){return"offset"}get _optionsUtil(){return new ze({})}constructor(e,t){super(t),this.offset=e}_toProto(e){return{...super._toProto(e),args:[tc(e,this.offset)]}}}class dv extends lt{get _name(){return"select"}get _optionsUtil(){return new ze({})}constructor(e,t){super(t),this.selections=e}_toProto(e){return{...super._toProto(e),args:[Ui(e,this.selections)]}}_readUserData(e){super._readUserData(e),Fn(this.selections,e)}}class Dt extends lt{get _name(){return"sort"}get _optionsUtil(){return new ze({})}constructor(e,t){super(t),this.orderings=e}_toProto(e){return{...super._toProto(e),args:this.orderings.map(t=>t._toProto(e))}}_readUserData(e){super._readUserData(e),Fn(this.orderings,e)}}class ql extends lt{get _name(){return"replace_with"}get _optionsUtil(){return new ze({})}constructor(e,t){super(t),this.map=e}_toProto(e){return{...super._toProto(e),args:[this.map._toProto(e),Ta(ql.bi)]}}_readUserData(e){super._readUserData(e),Fn(this.map,e)}}ql.bi="full_replace";function fv(r){const e=typeof r=="string"?r:r.path;return e.startsWith("/")?e:"/"+e}function Fn(r,e){return i_(r)?r._readUserData(e):Array.isArray(r)?r.forEach(t=>t._readUserData(e)):r instanceof Map?r.forEach(t=>t._readUserData(e)):Object.values(r).forEach(t=>t._readUserData(e)),r}/**
 * @license
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class gi{constructor(e,t,n,s){this._db=e,this.userDataReader=t,this._userDataWriter=n,this.stages=s}Ci(e,t){const n=this.userDataReader.createContext(3,e);return i_(t)?t._readUserData(n):Array.isArray(t)?t.forEach(s=>s._readUserData(n)):t.forEach(s=>s._readUserData(n)),t}where(e){const t=this.stages.map(n=>n);return this.Ci("where",e),t.push(new uo(e,{})),new gi(this._db,this.userDataReader,this._userDataWriter,t)}limit(e){const t=this.stages.map(n=>n);return t.push(new Un(e,{})),new gi(this._db,this.userDataReader,this._userDataWriter,t)}sort(e,...t){const n=this.stages.map(s=>s);return"orderings"in e?n.push(new Dt(this.Ci("sort",e.orderings),{})):n.push(new Dt(this.Ci("sort",[e,...t]),{})),new gi(this._db,this.userDataReader,this._userDataWriter,n)}Fi(e){return{pipeline:{stages:this.stages.map(t=>t._toProto(e))}}}}// Copyright 2024 Google LLC* @license
class Be{constructor(e,t,n){this.serializer=e,this.stages=t,this.listenOptions=n,this.isCorePipeline=!0}getPipelineCollection(){return lo(this)}getPipelineCollectionGroup(){return $l(this)}getPipelineCollectionId(){return f_(this)}getPipelineDocuments(){return va(this)}getPipelineFlavor(){return function(t){let n="exact";return t.stages.forEach((s,i)=>{s._name!==d_.name&&s._name!==h_.name||(n="keyless"),s._name===dv.name&&n==="exact"&&(n="augmented"),s._name===l_.name&&i<t.stages.length-1&&n==="exact"&&(n="augmented")}),n}(this)}getPipelineSourceType(){return Zt(this)}}function Zt(r){const e=r.stages[0];return e instanceof ao||e instanceof co||e instanceof hc||e instanceof dc?e._name:"unknown"}function lo(r){if(Zt(r)==="collection")return r.stages[0].pi}function $l(r){if(Zt(r)==="collection_group")return r.stages[0].collectionId}function f_(r){switch(Zt(r)){case"collection":return re.fromString(lo(r)).lastSegment();case"collection_group":return $l(r);default:return}}function va(r){if(Zt(r)==="documents")return r.stages[0].gi}class T{constructor(e,t){this.type=e,this.value=t}static Oi(){return new T("ERROR",void 0)}static Mi(){return new T("UNSET",void 0)}static Ni(){return new T("NULL",sn)}static newValue(e){return ot(e)?new T("NULL",sn):function(n){return!!n&&"booleanValue"in n}(e)?new T("BOOLEAN",e):Nt(e)?new T("INT",e):kt(e)?new T("DOUBLE",e):function(n){return!!n&&"timestampValue"in n&&!!n.timestampValue}(e)?new T("TIMESTAMP",e):function(n){return!!n&&"stringValue"in n}(e)?new T("STRING",e):function(n){return!!n&&"bytesValue"in n}(e)?new T("BYTES",e):e.referenceValue?new T("REFERENCE",e):e.geoPointValue?new T("GEO_POINT",e):Ln(e)?new T("ARRAY",e):Su(e)?new T("VECTOR",e):pr(e)?new T("MAP",e):new T("ERROR",void 0)}Bi(){return this.type==="ERROR"||this.type==="UNSET"}Li(){return this.type==="NULL"}}function _i(r){if(!r.Bi())return r.value}function p_(r){return r instanceof Mn?r._expr:r}function W(r){if((r=p_(r))instanceof Or)return new pv(r);if(r instanceof Lr)return new mv(r);if(r instanceof ai)return new gv(r);if(r instanceof V){if(r.name==="add")return new Iv(r);if(r.name==="subtract")return new wv(r);if(r.name==="multiply")return new Tv(r);if(r.name==="divide")return new Ev(r);if(r.name==="mod")return new vv(r);if(r.name==="and")return new Av(r);if(r.name==="equal")return new Lv(r);if(r.name==="not_equal")return new Mv(r);if(r.name==="less_than")return new Uv(r);if(r.name==="less_than_or_equal")return new Fv(r);if(r.name==="greater_than")return new Bv(r);if(r.name==="greater_than_or_equal")return new qv(r);if(r.name==="array_concat")return new $v(r);if(r.name==="array_reverse")return new jv(r);if(r.name==="array_contains")return new zv(r);if(r.name==="array_contains_all")return new Gv(r);if(r.name==="array_contains_any")return new Kv(r);if(r.name==="array_length")return new Hv(r);if(r.name==="array_element")return new Wv(r);if(r.name==="equal_any")return new m_(r);if(r.name==="not_equal_any")return new Rv(r);if(r.name==="is_nan")return new Pv(r);if(r.name==="is_not_nan")return new Sv(r);if(r.name==="is_null")return new Vv(r);if(r.name==="is_not_null")return new xv(r);if(r.name==="is_error")return new Cv(r);if(r.name==="exists")return new Nv(r);if(r.name==="not")return new fc(r);if(r.name==="or")return new bv(r);if(r.name==="xor")return new jl(r);if(r.name==="conditional")return new kv(r);if(r.name==="maximum")return new Dv(r);if(r.name==="minimum")return new Ov(r);if(r.name==="reverse")return new Qv(r);if(r.name==="replace_first")return new Yv(r);if(r.name==="replace_all")return new Jv(r);if(r.name==="char_length")return new Xv(r);if(r.name==="byte_length")return new Zv(r);if(r.name==="like")return new eA(r);if(r.name==="regex_contains")return new tA(r);if(r.name==="regex_match")return new nA(r);if(r.name==="string_contains")return new rA(r);if(r.name==="starts_with")return new sA(r);if(r.name==="ends_with")return new iA(r);if(r.name==="to_lower")return new oA(r);if(r.name==="to_upper")return new aA(r);if(r.name==="trim")return new cA(r);if(r.name==="string_concat")return new uA(r);if(r.name==="map_get")return new lA(r);if(r.name==="cosine_distance")return new hA(r);if(r.name==="dot_product")return new dA(r);if(r.name==="euclidean_distance")return new fA(r);if(r.name==="vector_length")return new pA(r);if(r.name==="unix_micros_to_timestamp")return new IA(r);if(r.name==="timestamp_to_unix_micros")return new EA(r);if(r.name==="unix_millis_to_timestamp")return new wA(r);if(r.name==="timestamp_to_unix_millis")return new vA(r);if(r.name==="unix_seconds_to_timestamp")return new TA(r);if(r.name==="timestamp_to_unix_seconds")return new AA(r);if(r.name==="timestamp_add")return new bA(r);if(r.name==="timestamp_subtract")return new RA(r)}throw new Error(`Unknown Expr : ${r}`)}class pv{constructor(e){this.expr=e}evaluate(e,t){if(this.expr.fieldName===xt)return T.newValue({referenceValue:Mi(e.serializer,t.key)});if(this.expr.fieldName==="__update_time__")return T.newValue({timestampValue:Zo(e.serializer,t.version)});if(this.expr.fieldName==="__create_time__")return T.newValue({timestampValue:Zo(e.serializer,t.createTime)});const n=t.data.field(this.expr._fieldPath);return n?gl(n)?T.newValue(function(i,o){if(i.serverTimestampBehavior==="estimate")return{timestampValue:Zo(i.serializer,j.fromTimestamp(as(o)))};if(i.serverTimestampBehavior==="previous"){const c=eo(o);if(c)return c}return{nullValue:"NULL_VALUE"}}(e,n)):T.newValue(n):T.Mi()}}class mv{constructor(e){this.expr=e}evaluate(e,t){return T.newValue(this.expr._getValue())}}class gv{constructor(e){this.expr=e}evaluate(e,t){const n=this.expr.di.map(s=>W(s).evaluate(e,t));return n.some(s=>s.Bi())?T.Oi():T.newValue({arrayValue:{values:n.map(s=>s.value)}})}}function Le(r){return kt(r)?Number(r.doubleValue):Number(r.integerValue)}function $t(r){return BigInt(r.integerValue)}const _v=BigInt("0x7fffffffffffffff"),yv=-BigInt("0x8000000000000000");class ho{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length>=2,24778);const n=W(this.expr.params[0]).evaluate(e,t),s=W(this.expr.params[1]).evaluate(e,t);let i=this.$i(n,s);for(const o of this.expr.params.slice(2)){const c=W(o).evaluate(e,t);i=this.$i(i,c)}return i}$i(e,t){if(e.Bi()||t.Bi())return T.Oi();if(e.Li()||t.Li())return T.Ni();const n=e.value,s=t.value;if(!kt(n)&&!Nt(n)||!kt(s)&&!Nt(s))return T.Oi();if(kt(n)||kt(s)){const i=this.Ui(n,s);return i?T.newValue(i):T.Oi()}if(Nt(n)&&Nt(s)){const i=this.ki(n,s);return i===void 0?T.Oi():typeof i=="number"?T.newValue({doubleValue:i}):i<yv||i>_v?T.Oi():T.newValue({integerValue:`${i}`})}return T.Oi()}}function an(r,e){return Ee(r)!==Ee(e)?"TYPE_MISMATCH":ke(r)||ke(e)?"NOT_EQ":ot(r)&&ot(e)?"EQ":ot(r)||ot(e)?"NULL":Ln(r)&&Ln(e)?function(n,s){if(n.values?.length!==s.values?.length)return"NOT_EQ";let i=!1;for(let o=0;o<(n.values?.length??0);o++){const c=n.values[o],u=s.values[o];switch(an(c,u)){case"EQ":break;case"NOT_EQ":case"TYPE_MISMATCH":return"NOT_EQ";case"NULL":i=!0;break;default:B(44609,{Qi:c,qi:u})}}return i?"NULL":"EQ"}(r.arrayValue,e.arrayValue):Su(r)&&Su(e)||pr(r)&&pr(e)?function(n,s){const i=n.fields||{},o=s.fields||{};if(br(i)!==br(o))return"NOT_EQ";let c=!1;for(const u in i)if(i.hasOwnProperty(u)){if(o[u]===void 0)return"NOT_EQ";switch(an(i[u],o[u])){case"NOT_EQ":case"TYPE_MISMATCH":return"NOT_EQ";case"NULL":c=!0}}return c?"NULL":"EQ"}(r.mapValue,e.mapValue):function(n,s){return yt(n,s,{be:!1,ye:!0,we:!0})}(r,e)?"EQ":"NOT_EQ"}class Iv extends ho{ki(e,t){return $t(e)+$t(t)}Ui(e,t){return{doubleValue:Le(e)+Le(t)}}}class wv extends ho{constructor(e){super(e),this.expr=e}ki(e,t){return $t(e)-$t(t)}Ui(e,t){return{doubleValue:Le(e)-Le(t)}}}class Tv extends ho{constructor(e){super(e),this.expr=e}ki(e,t){return $t(e)*$t(t)}Ui(e,t){return{doubleValue:Le(e)*Le(t)}}}class Ev extends ho{constructor(e){super(e),this.expr=e}ki(e,t){const n=$t(t);if(n!==BigInt(0))return $t(e)/n}Ui(e,t){const n=Le(t);return n===0?{doubleValue:cs(n)?Number.NEGATIVE_INFINITY:Number.POSITIVE_INFINITY}:{doubleValue:Le(e)/n}}}class vv extends ho{constructor(e){super(e),this.expr=e}ki(e,t){const n=$t(t);if(n!==BigInt(0))return $t(e)%n}Ui(e,t){const n=Le(t);if(n!==0)return{doubleValue:Le(e)%n}}}class Av{constructor(e){this.expr=e}evaluate(e,t){let n=!1,s=!1;for(const i of this.expr.params){const o=W(i).evaluate(e,t);switch(o.type){case"BOOLEAN":if(!o.value?.booleanValue)return T.newValue(Ne);break;case"NULL":s=!0;break;default:n=!0}}return n?T.Oi():s?T.Ni():T.newValue(tt)}}class fc{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,9634);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"BOOLEAN":return T.newValue({booleanValue:!n.value?.booleanValue});case"NULL":return T.Ni();default:return T.Oi()}}}class bv{constructor(e){this.expr=e}evaluate(e,t){let n=!1,s=!1;for(const i of this.expr.params){const o=W(i).evaluate(e,t);switch(o.type){case"BOOLEAN":if(o.value?.booleanValue)return T.newValue(tt);break;case"NULL":s=!0;break;default:n=!0}}return n?T.Oi():s?T.Ni():T.newValue(Ne)}}class jl{constructor(e){this.expr=e}evaluate(e,t){let n=!1,s=!1;for(const i of this.expr.params){const o=W(i).evaluate(e,t);switch(o.type){case"BOOLEAN":n=jl.xor(n,!!o.value?.booleanValue);break;case"NULL":s=!0;break;default:return T.Oi()}}return s?T.Ni():T.newValue({booleanValue:n})}static xor(e,t){return(e||t)&&!(e&&t)}}class m_{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===2,55094);let n=!1;const s=W(this.expr.params[0]).evaluate(e,t);switch(s.type){case"NULL":n=!0;break;case"ERROR":case"UNSET":return T.Oi()}const i=W(this.expr.params[1]).evaluate(e,t);switch(i.type){case"ARRAY":break;case"NULL":n=!0;break;default:return T.Oi()}if(n)return T.Ni();for(const o of i.value?.arrayValue?.values??[])switch(ot(s.value)&&ot(o)?"EQ":an(s.value,o)){case"EQ":return T.newValue(tt);case"NOT_EQ":case"TYPE_MISMATCH":break;case"NULL":n=!0;break;default:B(44608,{value:s.value,candidate:o})}return n?T.Ni():T.newValue(Ne)}}class Rv{constructor(e){this.expr=e}evaluate(e,t){return new fc(new V("not",[new V("equal_any",this.expr.params)])).evaluate(e,t)}}class Pv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,23322);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"INT":return T.newValue(Ne);case"DOUBLE":return T.newValue({booleanValue:isNaN(Le(n.value))});case"NULL":return T.Ni();default:return T.Oi()}}}class Sv{constructor(e){this.expr=e}evaluate(e,t){return k(this.expr.params.length===1,50406),new fc(new V("not",[new V("is_nan",this.expr.params)])).evaluate(e,t)}}class Vv{constructor(e){this.expr=e}evaluate(e,t){switch(k(this.expr.params.length===1,23123),W(this.expr.params[0]).evaluate(e,t).type){case"NULL":return T.newValue(tt);case"UNSET":case"ERROR":return T.Oi();default:return T.newValue(Ne)}}}class xv{constructor(e){this.expr=e}evaluate(e,t){return k(this.expr.params.length===1,23167),new fc(new V("not",[new V("is_null",this.expr.params)])).evaluate(e,t)}}class Cv{constructor(e){this.expr=e}evaluate(e,t){return k(this.expr.params.length===1,5228),W(this.expr.params[0]).evaluate(e,t).type==="ERROR"?T.newValue(tt):T.newValue(Ne)}}class Nv{constructor(e){this.expr=e}evaluate(e,t){switch(k(this.expr.params.length===1,6877),W(this.expr.params[0]).evaluate(e,t).type){case"ERROR":return T.Oi();case"UNSET":return T.newValue(Ne);default:return T.newValue(tt)}}}class kv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===3,11706);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"BOOLEAN":return n.value?.booleanValue?W(this.expr.params[1]).evaluate(e,t):W(this.expr.params[2]).evaluate(e,t);case"NULL":return W(this.expr.params[2]).evaluate(e,t);default:return T.Oi()}}}class Dv{constructor(e){this.expr=e}evaluate(e,t){const n=this.expr.params.map(i=>W(i).evaluate(e,t));let s;for(const i of n)switch(i.type){case"ERROR":case"UNSET":case"NULL":continue;default:s=s===void 0||je(i.value,s.value)>0?i:s}return s===void 0?T.Ni():s}}class Ov{constructor(e){this.expr=e}evaluate(e,t){const n=this.expr.params.map(i=>W(i).evaluate(e,t));let s;for(const i of n)switch(i.type){case"ERROR":case"UNSET":case"NULL":continue;default:s=s===void 0||je(i.value,s.value)<0?i:s}return s===void 0?T.Ni():s}}class xs{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===2,31033,`${this.expr.name}() function should have exactly 2 params`);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"ERROR":case"UNSET":return T.Oi()}const s=W(this.expr.params[1]).evaluate(e,t);switch(s.type){case"ERROR":case"UNSET":return T.Oi()}return this.Ki(n,s)}}class Lv extends xs{constructor(e){super(e),this.expr=e}Ki(e,t){if(e.Li()&&t.Li())return T.newValue(tt);if(e.Li()||t.Li()||ke(e.value)||ke(t.value)||Ee(e.value)!==Ee(t.value))return T.newValue(Ne);switch(an(e.value,t.value)){case"EQ":return T.newValue(tt);case"NOT_EQ":return T.newValue(Ne);case"NULL":return T.Ni();default:B(44615,{left:e,right:t})}}}class Mv extends xs{constructor(e){super(e),this.expr=e}Ki(e,t){switch(an(e.value,t.value)){case"EQ":return T.newValue(Ne);case"NOT_EQ":case"TYPE_MISMATCH":return T.newValue(tt);case"NULL":return T.Ni();default:B(44614,{left:e,right:t})}}}class Uv extends xs{constructor(e){super(e),this.expr=e}Ki(e,t){return Ee(e.value)!==Ee(t.value)||ke(e.value)||ke(t.value)?T.newValue(Ne):T.newValue({booleanValue:je(e.value,t.value)<0})}}class Fv extends xs{constructor(e){super(e),this.expr=e}Ki(e,t){return Ee(e.value)!==Ee(t.value)||ke(e.value)||ke(t.value)?T.newValue(Ne):an(e.value,t.value)==="EQ"?T.newValue(tt):T.newValue({booleanValue:je(e.value,t.value)<0})}}class Bv extends xs{constructor(e){super(e),this.expr=e}Ki(e,t){return Ee(e.value)!==Ee(t.value)||ke(e.value)||ke(t.value)?T.newValue(Ne):T.newValue({booleanValue:je(e.value,t.value)>0})}}class qv extends xs{constructor(e){super(e),this.expr=e}Ki(e,t){return Ee(e.value)!==Ee(t.value)||ke(e.value)||ke(t.value)?T.newValue(Ne):an(e.value,t.value)==="EQ"?T.newValue(tt):T.newValue({booleanValue:je(e.value,t.value)>0})}}class $v{constructor(e){this.expr=e}evaluate(e,t){throw new Error("Unimplemented")}}class jv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,216);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"NULL":return T.Ni();case"ARRAY":{const s=n.value.arrayValue?.values??[];return T.newValue({arrayValue:{values:[...s].reverse()}})}default:return T.Oi()}}}class zv{constructor(e){this.expr=e}evaluate(e,t){return k(this.expr.params.length===2,52884),new m_(new V("eq_any",[this.expr.params[1],this.expr.params[0]])).evaluate(e,t)}}class Gv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===2,1392);let n=!1;const s=W(this.expr.params[0]).evaluate(e,t);switch(s.type){case"ARRAY":break;case"NULL":n=!0;break;default:return T.Oi()}const i=W(this.expr.params[1]).evaluate(e,t);switch(i.type){case"ARRAY":break;case"NULL":n=!0;break;default:return T.Oi()}if(n)return T.Ni();const o=i.value?.arrayValue?.values??[],c=s.value?.arrayValue?.values??[];for(const u of o){let l=!1;n=!1;for(const f of c){switch(ot(u)&&ot(f)?"EQ":an(u,f)){case"EQ":l=!0;break;case"NOT_EQ":case"TYPE_MISMATCH":break;case"NULL":n=!0;break;default:B(44613,{value:f,search:u})}if(l)break}if(!l)return T.newValue(Ne)}return T.newValue(tt)}}class Kv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===2,2680);let n=!1;const s=W(this.expr.params[0]).evaluate(e,t);switch(s.type){case"ARRAY":break;case"NULL":n=!0;break;default:return T.Oi()}const i=W(this.expr.params[1]).evaluate(e,t);switch(i.type){case"ARRAY":break;case"NULL":n=!0;break;default:return T.Oi()}if(n)return T.Ni();const o=i.value?.arrayValue?.values??[],c=s.value?.arrayValue?.values??[];for(const u of c)for(const l of o)switch(ot(u)&&ot(l)?"EQ":an(u,l)){case"EQ":return T.newValue(tt);case"NOT_EQ":case"TYPE_MISMATCH":break;case"NULL":n=!0;break;default:B(60403,{value:u,search:l})}return n?T.Ni():T.newValue(Ne)}}class Hv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,38605);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"NULL":return T.Ni();case"ARRAY":return T.newValue({integerValue:`${n.value?.arrayValue?.values?.length??0}`});default:return T.Oi()}}}class Wv{constructor(e){this.expr=e}evaluate(e,t){throw new Error("Unimplemented")}}class Qv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,1508);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"NULL":return T.Ni();case"BYTES":{const s=n.value?.bytesValue;if(typeof s=="string"){const i=le.fromBase64String(s).toUint8Array();return i.reverse(),T.newValue({bytesValue:le.fromUint8Array(i).toBase64()})}return T.newValue({bytesValue:new Uint8Array(s).reverse()})}case"STRING":{const s=n.value?.stringValue,i=new Intl.__PRIVATE_Segmenter(void 0,{granularity:"grapheme"}).segment(s),o=Array.from(i,c=>c.segment).reverse();return T.newValue({stringValue:o.join("")})}default:return T.Oi()}}}class Yv{constructor(e){this.expr=e}evaluate(e,t){throw new Error("Unimplemented")}}class Jv{constructor(e){this.expr=e}evaluate(e,t){throw new Error("Unimplemented")}}class Xv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,19400);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"NULL":return T.Ni();case"STRING":{const s=function(o){let c=0;for(let u=0;u<o.length;u++){const l=o.codePointAt(u);if(l===void 0)return;if(l<=65535)if(l>=55296&&l<=57343)if(l<=56319){const f=o.codePointAt(u+1);f!==void 0&&f>=56320&&f<=57343?(c+=1,u++):c+=1}else c+=1;else c+=1;else{if(!(l<=1114111))return;c+=1,u++}}return c}(n.value.stringValue);return s===void 0?T.Oi():T.newValue({integerValue:s})}default:return T.Oi()}}}class Zv{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,8486);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"BYTES":{const s=n.value?.bytesValue;return typeof s=="string"?T.newValue({integerValue:le.fromBase64String(s).toUint8Array().length}):T.newValue({integerValue:new Uint8Array(s).length})}case"STRING":{const s=function(o){let c=0;for(let u=0;u<o.length;u++){const l=o.codePointAt(u);if(l===void 0)return;if(l>=55296&&l<=57343){if(!(l<=56319))return;{const f=o.codePointAt(u+1);if(f===void 0||!(f>=56320&&f<=57343))return;c+=4,u++}}else if(l<=127)c+=1;else if(l<=2047)c+=2;else if(l<=65535)c+=3;else{if(!(l<=1114111))return;c+=4,u++}}return c}(n.value?.stringValue);return s===void 0?T.Oi():T.newValue({integerValue:s})}case"NULL":return T.Ni();default:return T.Oi()}}}class Cs{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===2,39773,`${this.expr.name}() function should have exactly two parameters`);let n=!1;const s=W(this.expr.params[0]).evaluate(e,t);switch(s.type){case"STRING":break;case"NULL":n=!0;break;default:return T.Oi()}const i=W(this.expr.params[1]).evaluate(e,t);switch(i.type){case"STRING":break;case"NULL":n=!0;break;default:return T.Oi()}return n?T.Ni():this.Wi(s.value?.stringValue,i.value?.stringValue)}}class eA extends Cs{Wi(e,t){try{const n=function(o){let c="";for(let u=0;u<o.length;u++){const l=o.charAt(u);switch(l){case"_":c+=".";break;case"%":c+=".*";break;case"\\":case".":case"*":case"?":case"+":case"^":case"$":case"|":case"(":case")":case"[":case"]":case"{":case"}":c+="\\"+l;break;default:c+=l}}return"^"+c+"$"}(t),s=il.compile(n);return T.newValue({booleanValue:s.matches(e)})}catch(n){return _t(`Invalid LIKE pattern converted to regex: ${t}, returning error. Error: ${n}`),T.Oi()}}}class tA extends Cs{Wi(e,t){try{const n=il.compile(t);return T.newValue({booleanValue:n.test(e)})}catch{return _t(`Invalid regex pattern found in regex_contains: ${t}, returning error`),T.Oi()}}}class nA extends Cs{Wi(e,t){try{return T.newValue({booleanValue:il.compile(t).matches(e)})}catch{return _t(`Invalid regex pattern found in regex_match: ${t}, returning error`),T.Oi()}}}class rA extends Cs{Wi(e,t){return T.newValue({booleanValue:e.includes(t)})}}class sA extends Cs{Wi(e,t){return T.newValue({booleanValue:e.startsWith(t)})}}class iA extends Cs{Wi(e,t){return T.newValue({booleanValue:e.endsWith(t)})}}class oA{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,29079);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"STRING":return T.newValue({stringValue:n.value?.stringValue?.toLowerCase()});case"NULL":return T.Ni();default:return T.Oi()}}}class aA{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,60487);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"STRING":return T.newValue({stringValue:n.value?.stringValue?.toUpperCase()});case"NULL":return T.Ni();default:return T.Oi()}}}class cA{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,28544);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"STRING":return T.newValue({stringValue:n.value?.stringValue?.trim()});case"NULL":return T.Ni();default:return T.Oi()}}}class uA{constructor(e){this.expr=e}evaluate(e,t){const n=this.expr.params.map(o=>W(o).evaluate(e,t));let s="",i=!1;for(const o of n)switch(o.type){case"STRING":s+=o.value.stringValue;break;case"NULL":i=!0;break;default:return T.Oi()}return i?T.Ni():T.newValue({stringValue:s})}}class lA{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===2,4483);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"UNSET":return T.Mi();case"MAP":break;default:return T.Oi()}const s=W(this.expr.params[1]).evaluate(e,t);if(s.type!=="STRING")return T.Oi();const i=n.value?.mapValue?.fields?.[s.value?.stringValue];return i===void 0?T.Mi():T.newValue(i)}}class zl{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===2,25231,`${this.expr.name}() function should have exactly 2 params`);let n=!1;const s=W(this.expr.params[0]).evaluate(e,t);switch(s.type){case"VECTOR":break;case"NULL":n=!0;break;default:return T.Oi()}const i=W(this.expr.params[1]).evaluate(e,t);switch(i.type){case"VECTOR":break;case"NULL":n=!0;break;default:return T.Oi()}if(n)return T.Ni();const o=Vu(s.value),c=Vu(i.value);if(o===void 0||c===void 0||o.values?.length!==c.values?.length)return T.Oi();const u=this.Gi(o,c);return u===void 0||isNaN(u)?T.Oi():T.newValue({doubleValue:u})}}class hA extends zl{Gi(e,t){const n=e?.values??[],s=t?.values??[];if(n.length===0)return;let i=0,o=0,c=0;for(let l=0;l<n.length;l++){if(!on(n[l])||!on(s[l]))return;const f=Le(n[l]),p=Le(s[l]);i+=f*p,o+=f*f,c+=p*p}const u=Math.sqrt(o)*Math.sqrt(c);if(u!==0)return 1-Math.max(-1,Math.min(1,i/u))}}class dA extends zl{Gi(e,t){const n=e?.values??[],s=t?.values??[];if(n.length===0)return 0;let i=0;for(let o=0;o<n.length;o++){if(!on(n[o])||!on(s[o]))return;i+=Le(n[o])*Le(s[o])}return i}}class fA extends zl{Gi(e,t){const n=e?.values??[],s=t?.values??[];if(n.length===0)return 0;let i=0;for(let o=0;o<n.length;o++){if(!on(n[o])||!on(s[o]))return;const c=Le(n[o]),u=Le(s[o]);i+=Math.pow(c-u,2)}return Math.sqrt(i)}}class pA{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,39044);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"VECTOR":{const s=Vu(n.value);return T.newValue({integerValue:s?.values?.length??0})}case"NULL":return T.Ni();default:return T.Oi()}}}const qi=BigInt(-62135596800),$i=BigInt(253402300799),Aa=BigInt(1e3),Nn=BigInt(1e6),mA=qi*Aa,gA=$i*Aa+BigInt(999),_A=qi*Nn,yA=$i*Nn+BigInt(999999);function Gl(r){return r>=_A&&r<=yA}function g_(r){return r>=qi&&r<=$i}function ji(r,e){const t=BigInt(r);return!(t<qi||t>$i)&&!(e<0||e>=1e9)&&(t!==qi||e===0)&&!(t===$i&&e>999999999)}function __(r,e){return e<0?{seconds:r-1,nanos:e+1e9}:{seconds:r,nanos:e}}function Kl(r){return BigInt(r.seconds)*Nn+BigInt(Math.trunc(r.nanoseconds/1e3))}class Hl{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,49262,`${this.expr.name}() function should have exactly one parameter`);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"INT":return this.toTimestamp(BigInt(n.value.integerValue));case"NULL":return T.Ni();default:return T.Oi()}}}class IA extends Hl{toTimestamp(e){if(!Gl(e))return T.Oi();let t=Number(e/Nn),n=Number(e%Nn*BigInt(1e3));const s=__(t,n);return t=s.seconds,n=s.nanos,ji(t,n)?T.newValue({timestampValue:{seconds:t,nanos:n}}):T.Oi()}}class wA extends Hl{toTimestamp(e){if(!function(o){return o>=mA&&o<=gA}(e))return T.Oi();let t=Number(e/Aa),n=Number(e%Aa*BigInt(1e6));const s=__(t,n);return t=s.seconds,n=s.nanos,ji(t,n)?T.newValue({timestampValue:{seconds:t,nanos:n}}):T.Oi()}}class TA extends Hl{toTimestamp(e){if(!g_(e))return T.Oi();const t=Number(e);return T.newValue({timestampValue:{seconds:t,nanos:0}})}}class Wl{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===1,1265,`${this.expr.name}() function should have exactly one parameter`);const n=W(this.expr.params[0]).evaluate(e,t);switch(n.type){case"TIMESTAMP":break;case"NULL":return T.Ni();default:return T.Oi()}const s=Vl(n.value.timestampValue);return ji(s.seconds,s.nanoseconds)?this.ji(s):T.Oi()}}class EA extends Wl{ji(e){const t=Kl(e);return Gl(t)?T.newValue({integerValue:`${t.toString()}`}):T.Oi()}}class vA extends Wl{ji(e){const t=Kl(e),n=t/BigInt(1e3),s=t%BigInt(1e3);return n>BigInt(0)||s===BigInt(0)?T.newValue({integerValue:n.toString()}):T.newValue({integerValue:(n-BigInt(1)).toString()})}}class AA extends Wl{ji(e){const t=BigInt(e.seconds);return g_(t)?T.newValue({integerValue:t.toString()}):T.Oi()}}class y_{constructor(e){this.expr=e}evaluate(e,t){k(this.expr.params.length===3,2775,`${this.expr.name}() function should have exactly 3 parameters`);let n=!1;const s=W(this.expr.params[0]).evaluate(e,t);switch(s.type){case"TIMESTAMP":break;case"NULL":n=!0;break;default:return T.Oi()}const i=W(this.expr.params[1]).evaluate(e,t);let o;switch(i.type){case"STRING":if(o=function(J){switch(J){case"microsecond":return"microsecond";case"millisecond":return"millisecond";case"second":return"second";case"minute":return"minute";case"hour":return"hour";case"day":return"day";default:return}}(i.value.stringValue),o===void 0)return T.Oi();break;case"NULL":n=!0;break;default:return T.Oi()}const c=W(this.expr.params[2]).evaluate(e,t);switch(c.type){case"INT":break;case"NULL":n=!0;break;default:return T.Oi()}if(n)return T.Ni();const u=BigInt(c.value.integerValue);let l;try{switch(o){case"microsecond":l=u;break;case"millisecond":l=u*BigInt(1e3);break;case"second":l=u*BigInt(1e6);break;case"minute":l=u*BigInt(6e7);break;case"hour":l=u*BigInt(36e8);break;case"day":l=u*BigInt(864e8);break;default:return T.Oi()}if(o!=="microsecond"&&u!==BigInt(0)&&l/u!==BigInt(this.zi(o)))return T.Oi()}catch(K){return _t(`Error during timestamp arithmetic: ${K}`),T.Oi()}const f=Vl(s.value.timestampValue);if(!ji(f.seconds,f.nanoseconds))return T.Oi();const p=Kl(f),_=this.Hi(p,l);if(!Gl(_))return T.Oi();const P=Number(_/Nn),x=_%Nn,O=Number((x<0?x+Nn:x)*BigInt(1e3)),D=x<0?P-1:P;return ji(D,O)?T.newValue({timestampValue:{seconds:D,nanos:O}}):T.Oi()}zi(e){switch(e){case"millisecond":return 1e3;case"second":return 1e6;case"minute":return 6e7;case"hour":return 36e8;case"day":return 864e8;default:return 1}}}class bA extends y_{Hi(e,t){return e+t}}class RA extends y_{Hi(e,t){return e-t}}function zi(r){if((r=p_(r))instanceof Or)return`fld(${r.fieldName})`;if(r instanceof Lr)return`cst(${function(t){return t===null?"null":typeof t=="number"?t.toString():typeof t=="string"?`"${t}"`:t instanceof ye?`ref(${t.path})`:t instanceof et?`vec(${JSON.stringify(t)})`:JSON.stringify(t)}(r.value)})`;if(r instanceof V)return`fn(${r.name},[${r.params.map(zi).join(",")}])`;if(r.expressionType==="ListOfExpressions")return`list([${r.di.map(zi).join(",")}])`;throw new Error(`Unrecognized expr ${JSON.stringify(r,null,2)}`)}function PA(r){if(r instanceof l_)return`${r._name}(${Bo(r.fields)})`;if(r instanceof h_){let e=`${r._name}(${Bo(r.accumulators)})`;return r.groups.size>0&&(e+=`grouping(${Bo(r.groups)})`),e}if(r instanceof d_)return`${r._name}(${Bo(r.groups)})`;if(r instanceof ao)return`${r._name}(${r.pi})`;if(r instanceof co)return`${r._name}(${r.collectionId})`;if(r instanceof hc)return`${r._name}()`;if(r instanceof dc)return`${r._name}(${r.gi.sort()})`;if(r instanceof uo)return`${r._name}(${zi(r.condition)})`;if(r instanceof Un)return`${r._name}(${r.limit})`;if(r instanceof Dt)return`${r._name}(${function(t){return t.map(n=>`${zi(n.expr)}${n.direction}`).join(",")}(r.orderings)})`;throw new Error(`Unrecognized stage ${r._name}`)}function Bo(r){return`${Array.from(r.entries()).sort().map(([e,t])=>`${e}=${zi(t)}`).join(",")}`}function en(r){return r.stages.map(e=>PA(e)).join("|")}function I_(r,e){return en(r)===en(e)}function _e(r){return r instanceof Be}function Bf(r){return _e(r)?en(r):fi(r)}function w_(r){return _e(r)?en(r):function(t){return`${ya(ct(t))}|lt:${t.limitType}`}(r)}function pc(r,e){return r instanceof Be&&e instanceof Be?I_(r,e):!(r instanceof Be&&!(e instanceof Be)||!(r instanceof Be)&&e instanceof Be)&&e0(r,e)}function mc(r){return Kt(r)?en(r):ya(r)}function Ql(r,e){return r instanceof Be&&e instanceof Be?I_(r,e):!(r instanceof Be&&!(e instanceof Be)||!(r instanceof Be)&&e instanceof Be)&&Al(r,e)}function SA(r,e){const t=function(s){let i=!1;const o=[];for(const c of s)if(c instanceof Dt)if(i=!0,c.orderings.some(u=>u.expr instanceof Or&&u.expr.fieldName===xt))o.push(c);else{const u=c.orderings.map(l=>l);u.push(ea(xt).ascending()),o.push(new Dt(u,{}))}else c instanceof Un&&(i||(o.push(new Dt([ea(xt).ascending()],{})),i=!0)),o.push(c);return i||o.push(new Dt([ea(xt).ascending()],{})),o}(r.stages);if(r.userDataReader){const n=r.userDataReader.createContext(3,"toCorePipeline");t.forEach(s=>s._readUserData(n))}return new Be(r.userDataReader.serializer,t,e)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Yl{constructor(e,t,n,s){this.batchId=e,this.localWriteTime=t,this.baseMutations=n,this.mutations=s}applyToRemoteDocument(e,t){const n=t.mutationResults;for(let s=0;s<this.mutations.length;s++){const i=this.mutations[s];i.key.isEqual(e.key)&&qE(i,e,n[s])}}applyToLocalView(e,t){for(const n of this.baseMutations)n.key.isEqual(e.key)&&(t=hi(n,e,t,this.localWriteTime));for(const n of this.mutations)n.key.isEqual(e.key)&&(t=hi(n,e,t,this.localWriteTime));return t}applyToLocalDocumentSet(e,t){const n=Rg();return this.mutations.forEach(s=>{const i=e.get(s.key),o=i.overlayedDocument;let c=this.applyToLocalView(o,i.mutatedFields);c=t.has(s.key)?null:c;const u=lg(o,c);u!==null&&n.set(s.key,u),o.isValidDocument()||o.convertToNoDocument(j.min())}),n}keys(){return this.mutations.reduce((e,t)=>e.add(t.key),X())}isEqual(e){return this.batchId===e.batchId&&os(this.mutations,e.mutations,(t,n)=>mf(t,n))&&os(this.baseMutations,e.baseMutations,(t,n)=>mf(t,n))}}class Jl{constructor(e,t,n,s){this.batch=e,this.commitVersion=t,this.mutationResults=n,this.docVersions=s}static from(e,t,n){k(e.mutations.length===n.length,58842,{Ji:e.mutations.length,Yi:n.length});let s=function(){return i0}();const i=e.mutations;for(let o=0;o<i.length;o++)s=s.insert(i[o].key,n[o].version);return new Jl(e,t,n,s)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ba="";function qe(r){let e="";for(let t=0;t<r.length;t++)e.length>0&&(e=qf(e)),e=VA(r.get(t),e);return qf(e)}function VA(r,e){let t=e;const n=r.length;for(let s=0;s<n;s++){const i=r.charAt(s);switch(i){case"\0":t+="";break;case ba:t+="";break;default:t+=i}}return t}function qf(r){return r+ba+""}function Ot(r){const e=r.length;if(k(e>=2,64408,{path:r}),e===2)return k(r.charAt(0)===ba&&r.charAt(1)==="",56145,{path:r}),re.emptyPath();const t=e-2,n=[];let s="";for(let i=0;i<e;){const o=r.indexOf(ba,i);switch((o<0||o>t)&&B(50515,{path:r}),r.charAt(o+1)){case"":const c=r.substring(i,o);let u;s.length===0?u=c:(s+=c,u=s,s=""),n.push(u);break;case"":s+=r.substring(i,o),s+="\0";break;case"":s+=r.substring(i,o+1);break;default:B(61167,{path:r})}i=o+2}return new re(n)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sr="remoteDocuments",fo="owner",$r="owner",Gi="mutationQueues",xA="userId",Tt="mutations",$f="batchId",dr="userMutationsIndex",jf=["userId","batchId"];/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ta(r,e){return[r,qe(e)]}function T_(r,e,t){return[r,qe(e),t]}const CA={},Is="documentMutations",Ra="remoteDocumentsV14",NA=["prefixPath","collectionGroup","readTime","documentId"],na="documentKeyIndex",kA=["prefixPath","collectionGroup","documentId"],E_="collectionGroupIndex",DA=["collectionGroup","readTime","prefixPath","documentId"],Ki="remoteDocumentGlobal",qu="remoteDocumentGlobalKey",ws="targets",v_="queryTargetsIndex",OA=["canonicalId","targetId"],Ts="targetDocuments",LA=["targetId","path"],Xl="documentTargetsIndex",MA=["path","targetId"],Pa="targetGlobalKey",_r="targetGlobal",Hi="collectionParents",UA=["collectionId","parent"],Es="clientMetadata",FA="clientId",gc="bundles",BA="bundleId",_c="namedQueries",qA="name",Zl="indexConfiguration",$A="indexId",$u="collectionGroupIndex",jA="collectionGroup",yi="indexState",zA=["indexId","uid"],A_="sequenceNumberIndex",GA=["uid","sequenceNumber"],Ii="indexEntries",KA=["indexId","uid","arrayValue","directionalValue","orderedDocumentKey","documentKey"],b_="documentKeyIndex",HA=["indexId","uid","orderedDocumentKey"],yc="documentOverlays",WA=["userId","collectionPath","documentId"],ju="collectionPathOverlayIndex",QA=["userId","collectionPath","largestBatchId"],R_="collectionGroupOverlayIndex",YA=["userId","collectionGroup","largestBatchId"],eh="globals",JA="name",P_=[Gi,Tt,Is,sr,ws,fo,_r,Ts,Es,Ki,Hi,gc,_c],XA=[...P_,yc],S_=[Gi,Tt,Is,Ra,ws,fo,_r,Ts,Es,Ki,Hi,gc,_c,yc],V_=S_,th=[...V_,Zl,yi,Ii],ZA=th,x_=[...th,eh],eb=x_;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function C_(r,e,t){const n=r.store(Tt),s=r.store(Is),i=[],o=IDBKeyRange.only(t.batchId);let c=0;const u=n._i({range:o},(f,p,_)=>(c++,_.delete()));i.push(u.next(()=>{k(c===1,47070,{batchId:t.batchId})}));const l=[];for(const f of t.mutations){const p=T_(e,f.key.path,t.batchId);i.push(s.delete(p)),l.push(f.key)}return A.waitFor(i).next(()=>l)}function Sa(r){if(!r)return 0;let e;if(r.document)e=r.document;else if(r.unknownDocument)e=r.unknownDocument;else{if(!r.noDocument)throw B(14731);e=r.noDocument}return JSON.stringify(e).length}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class zu extends Wg{constructor(e,t){super(),this.Zi=e,this.currentSequenceNumber=t}}function Pe(r,e){const t=q(r);return xn.qr(t.Zi,e)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nh{constructor(e,t){this.largestBatchId=e,this.mutation=t}getKey(){return this.mutation.key}isEqual(e){return e!==null&&this.mutation===e.mutation}toString(){return`Overlay{
      largestBatchId: ${this.largestBatchId},
      mutation: ${this.mutation.toString()}
    }`}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Lt{constructor(e,t,n,s,i=j.min(),o=j.min(),c=le.EMPTY_BYTE_STRING,u=null){this.target=e,this.targetId=t,this.purpose=n,this.sequenceNumber=s,this.snapshotVersion=i,this.lastLimboFreeSnapshotVersion=o,this.resumeToken=c,this.expectedCount=u}withSequenceNumber(e){return new Lt(this.target,this.targetId,this.purpose,e,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,this.expectedCount)}withResumeToken(e,t){return new Lt(this.target,this.targetId,this.purpose,this.sequenceNumber,t,this.lastLimboFreeSnapshotVersion,e,null)}withExpectedCount(e){return new Lt(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,this.lastLimboFreeSnapshotVersion,this.resumeToken,e)}withLastLimboFreeSnapshotVersion(e){return new Lt(this.target,this.targetId,this.purpose,this.sequenceNumber,this.snapshotVersion,e,this.resumeToken,this.expectedCount)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class N_{constructor(e){this.Xi=e}}function tb(r,e){let t;if(e.document)t=m0(r.Xi,e.document,!!e.hasCommittedMutations);else if(e.noDocument){const n=U.fromSegments(e.noDocument.path),s=Vr(e.noDocument.readTime);t=ge.newNoDocument(n,s),e.hasCommittedMutations&&t.setHasCommittedMutations()}else{if(!e.unknownDocument)return B(56709);{const n=U.fromSegments(e.unknownDocument.path),s=Vr(e.unknownDocument.version);t=ge.newUnknownDocument(n,s)}}return e.readTime&&t.setReadTime(function(s){const i=new ae(s[0],s[1]);return j.fromTimestamp(i)}(e.readTime)),t}function zf(r,e){const t=e.key,n={prefixPath:t.getCollectionPath().popLast().toArray(),collectionGroup:t.collectionGroup,documentId:t.path.lastSegment(),readTime:Va(e.readTime),hasCommittedMutations:e.hasCommittedMutations};if(e.isFoundDocument())n.document=function(i,o){return{name:Mi(i,o.key),fields:o.data.value.mapValue.fields,updateTime:mr(i,o.version.toTimestamp()),createTime:mr(i,o.createTime.toTimestamp())}}(r.Xi,e);else if(e.isNoDocument())n.noDocument={path:t.path.toArray(),readTime:Sr(e.version)};else{if(!e.isUnknownDocument())return B(57904,{document:e});n.unknownDocument={path:t.path.toArray(),version:Sr(e.version)}}return n}function Va(r){const e=r.toTimestamp();return[e.seconds,e.nanoseconds]}function Sr(r){const e=r.toTimestamp();return{seconds:e.seconds,nanoseconds:e.nanoseconds}}function Vr(r){const e=new ae(r.seconds,r.nanoseconds);return j.fromTimestamp(e)}function ar(r,e){const t=(e.baseMutations||[]).map(i=>Fu(r.Xi,i));for(let i=0;i<e.mutations.length-1;++i){const o=e.mutations[i];if(i+1<e.mutations.length&&e.mutations[i+1].transform!==void 0){const c=e.mutations[i+1];o.updateTransforms=c.transform.fieldTransforms,e.mutations.splice(i+1,1),++i}}const n=e.mutations.map(i=>Fu(r.Xi,i)),s=ae.fromMillis(e.localWriteTimeMs);return new Yl(e.batchId,s,t,n)}function ci(r,e){const t=Vr(e.readTime),n=e.lastLimboFreeSnapshotVersion!==void 0?Vr(e.lastLimboFreeSnapshotVersion):j.min();let s;return s=function(o){return o.structuredPipeline!==void 0}(e.query)?function(o,c){const u=o.structuredPipeline;k((u?.pipeline?.stages??[]).length>0,1845);const l=u?.pipeline?.stages.map(nb);return new Be(c,l)}(e.query,r.Xi):function(o){return o.documents!==void 0}(e.query)?function(o){const c=o.documents.length;return k(c===1,1966,{count:c}),ct(ro(Cg(o.documents[0])))}(e.query):function(o){return ct(Og(o))}(e.query),new Lt(s,e.targetId,"TargetPurposeListen",e.lastListenSequenceNumber,t,n,le.fromBase64String(e.resumeToken))}function k_(r,e){const t=Sr(e.snapshotVersion),n=Sr(e.lastLimboFreeSnapshotVersion);let s;s=Kt(e.target)?Lg(r.Xi,e.target):bl(e.target)?kg(r.Xi,e.target):Dg(r.Xi,e.target).Lt;const i=e.resumeToken.toBase64();return{targetId:e.targetId,canonicalId:mc(e.target),readTime:t,resumeToken:i,lastListenSequenceNumber:e.sequenceNumber,lastLimboFreeSnapshotVersion:n,query:s}}function D_(r){const e=Og({parent:r.parent,structuredQuery:r.structuredQuery});return r.limitType==="LAST"?Du(e,e.limit,"L"):e}function qo(r,e){return new nh(e.largestBatchId,Fu(r.Xi,e.overlayMutation))}function Gf(r,e){const t=e.path.lastSegment();return[r,qe(e.path.popLast()),t]}function Kf(r,e,t,n){return{indexId:r,uid:e,sequenceNumber:t,readTime:Sr(n.readTime),documentKey:qe(n.documentKey.path),largestBatchId:n.largestBatchId}}function nb(r){switch(r.name){case"collection":return new ao(r.args[0].referenceValue,{});case"collection_group":return new co(r.args[1].stringValue,{});case"database":return new hc({});case"documents":return new dc(r.args.map(e=>e.referenceValue),{});case"where":return new uo(Gu(r.args[0]),{});case"limit":{const e=r.args[0].integerValue??r.args[0].doubleValue;return new Un(typeof e=="number"?e:Number(e),{})}case"sort":return new Dt(r.args.map(e=>function(n){const s=n.mapValue?.fields;return new Fl(Gu(s.expression),s.direction?.stringValue,"orderingFromProto")}(e)),{});default:throw new Error(`Stage type: ${r.name} not supported.`)}}function Gu(r){return r.fieldReferenceValue?new Or(oo("_exprFromProto",r.fieldReferenceValue),"_exprFromProto"):r.functionValue?function(t){return new V(t.functionValue.name,t.functionValue.args?.map(Gu)||[])}(r):Lr._fromProto(r)}class Ic{constructor(e,t,n,s){this.userId=e,this.serializer=t,this.indexManager=n,this.referenceDelegate=s,this.es={}}static ts(e,t,n,s){k(e.uid!=="",64387);const i=e.isAuthenticated()?e.uid:"";return new Ic(i,t,n,s)}checkEmpty(e){let t=!0;const n=IDBKeyRange.bound([this.userId,Number.NEGATIVE_INFINITY],[this.userId,Number.POSITIVE_INFINITY]);return In(e)._i({index:dr,range:n},(s,i,o)=>{t=!1,o.done()}).next(()=>t)}addMutationBatch(e,t,n,s){const i=Xr(e),o=In(e);return o.add({}).next(c=>{k(typeof c=="number",49019);const u=new Yl(c,t,n,s),l=function(P,x,O){const D=O.baseMutations.map(J=>wa(P.Xi,J)),K=O.mutations.map(J=>wa(P.Xi,J));return{userId:x,batchId:O.batchId,localWriteTimeMs:O.localWriteTime.toMillis(),baseMutations:D,mutations:K}}(this.serializer,this.userId,u),f=[];let p=new ce((_,P)=>Q(_.canonicalString(),P.canonicalString()));for(const _ of s){const P=T_(this.userId,_.key.path,c);p=p.add(_.key.path.popLast()),f.push(o.put(l)),f.push(i.put(P,CA))}return p.forEach(_=>{f.push(this.indexManager.addToCollectionParentIndex(e,_))}),e.addOnCommittedListener(()=>{this.es[c]=u.keys()}),A.waitFor(f).next(()=>u)})}lookupMutationBatch(e,t){return In(e).get(t).next(n=>n?(k(n.userId===this.userId,48,"Unexpected user for mutation batch",{userId:n.userId,batchId:t}),ar(this.serializer,n)):null)}ns(e,t){return this.es[t]?A.resolve(this.es[t]):this.lookupMutationBatch(e,t).next(n=>{if(n){const s=n.keys();return this.es[t]=s,s}return null})}getNextMutationBatchAfterBatchId(e,t){const n=t+1,s=IDBKeyRange.lowerBound([this.userId,n]);let i=null;return In(e)._i({index:dr,range:s},(o,c,u)=>{c.userId===this.userId&&(k(c.batchId>=n,47524,{rs:n}),i=ar(this.serializer,c)),u.done()}).next(()=>i)}getHighestUnacknowledgedBatchId(e){const t=IDBKeyRange.upperBound([this.userId,Number.POSITIVE_INFINITY]);let n=fr;return In(e)._i({index:dr,range:t,reverse:!0},(s,i,o)=>{n=i.batchId,o.done()}).next(()=>n)}getAllMutationBatches(e){const t=IDBKeyRange.bound([this.userId,fr],[this.userId,Number.POSITIVE_INFINITY]);return In(e).ti(dr,t).next(n=>n.map(s=>ar(this.serializer,s)))}getAllMutationBatchesAffectingDocumentKey(e,t){const n=ta(this.userId,t.path),s=IDBKeyRange.lowerBound(n),i=[];return Xr(e)._i({range:s},(o,c,u)=>{const[l,f,p]=o,_=Ot(f);if(l===this.userId&&t.path.isEqual(_))return In(e).get(p).next(P=>{if(!P)throw B(61480,{ss:o,batchId:p});k(P.userId===this.userId,10503,"Unexpected user for mutation batch",{userId:P.userId,batchId:p}),i.push(ar(this.serializer,P))});u.done()}).next(()=>i)}getAllMutationBatchesAffectingDocumentKeys(e,t){let n=new ce(Q);const s=[];return t.forEach(i=>{const o=ta(this.userId,i.path),c=IDBKeyRange.lowerBound(o),u=Xr(e)._i({range:c},(l,f,p)=>{const[_,P,x]=l,O=Ot(P);_===this.userId&&i.path.isEqual(O)?n=n.add(x):p.done()});s.push(u)}),A.waitFor(s).next(()=>this._s(e,n))}getAllMutationBatchesAffectingQuery(e,t){const n=t.path,s=n.length+1,i=ta(this.userId,n),o=IDBKeyRange.lowerBound(i);let c=new ce(Q);return Xr(e)._i({range:o},(u,l,f)=>{const[p,_,P]=u,x=Ot(_);p===this.userId&&n.isPrefixOf(x)?x.length===s&&(c=c.add(P)):f.done()}).next(()=>this._s(e,c))}_s(e,t){const n=[],s=[];return t.forEach(i=>{s.push(In(e).get(i).next(o=>{if(o===null)throw B(35274,{batchId:i});k(o.userId===this.userId,9748,"Unexpected user for mutation batch",{userId:o.userId,batchId:i}),n.push(ar(this.serializer,o))}))}),A.waitFor(s).next(()=>n)}removeMutationBatch(e,t){return C_(e.Zi,this.userId,t).next(n=>(e.addOnCommittedListener(()=>{this.us(t.batchId)}),A.forEach(n,s=>this.referenceDelegate.markPotentiallyOrphaned(e,s))))}us(e){delete this.es[e]}performConsistencyCheck(e){return this.checkEmpty(e).next(t=>{if(!t)return A.resolve();const n=IDBKeyRange.lowerBound(function(o){return[o]}(this.userId)),s=[];return Xr(e)._i({range:n},(i,o,c)=>{if(i[0]===this.userId){const u=Ot(i[1]);s.push(u)}else c.done()}).next(()=>{k(s.length===0,56720,{cs:s.map(i=>i.canonicalString())})})})}containsKey(e,t){return O_(e,this.userId,t)}ls(e){return L_(e).get(this.userId).next(t=>t||{userId:this.userId,lastAcknowledgedBatchId:fr,lastStreamToken:""})}}function O_(r,e,t){const n=ta(e,t.path),s=n[1],i=IDBKeyRange.lowerBound(n);let o=!1;return Xr(r)._i({range:i,si:!0},(c,u,l)=>{const[f,p,_]=c;f===e&&p===s&&(o=!0),l.done()}).next(()=>o)}function In(r){return Pe(r,Tt)}function Xr(r){return Pe(r,Is)}function L_(r){return Pe(r,Gi)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class rb{getBundleMetadata(e,t){return Hf(e).get(t).next(n=>{if(n)return function(i){return{id:i.bundleId,createTime:Vr(i.createTime),version:i.version}}(n)})}saveBundleMetadata(e,t){return Hf(e).put(function(s){return{bundleId:s.id,createTime:Sr(We(s.createTime)),version:s.version}}(t))}getNamedQuery(e,t){return Wf(e).get(t).next(n=>{if(n)return function(i){return{name:i.name,query:D_(i.bundledQuery),readTime:Vr(i.readTime)}}(n)})}saveNamedQuery(e,t){return Wf(e).put(function(s){return{name:s.name,readTime:Sr(We(s.readTime)),bundledQuery:s.bundledQuery}}(t))}}function Hf(r){return Pe(r,gc)}function Wf(r){return Pe(r,_c)}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wc{constructor(e,t){this.serializer=e,this.userId=t}static ts(e,t){const n=t.uid||"";return new wc(e,n)}getOverlay(e,t){return jr(e).get(Gf(this.userId,t)).next(n=>n?qo(this.serializer,n):null)}getOverlays(e,t){const n=ft();return A.forEach(t,s=>this.getOverlay(e,s).next(i=>{i!==null&&n.set(s,i)})).next(()=>n)}getAllOverlays(e,t){const n=ft();return jr(e)._i((s,i)=>{const o=qo(this.serializer,i);o.largestBatchId>t&&n.set(o.getKey(),o)}).next(()=>n)}saveOverlays(e,t,n){const s=[];return n.forEach((i,o)=>{const c=new nh(t,o);s.push(this.Es(e,c))}),A.waitFor(s)}removeOverlaysForBatchId(e,t,n){const s=new Set;t.forEach(o=>s.add(qe(o.getCollectionPath())));const i=[];return s.forEach(o=>{const c=IDBKeyRange.bound([this.userId,o,n],[this.userId,o,n+1],!1,!0);i.push(jr(e).ii(ju,c))}),A.waitFor(i)}getOverlaysForCollection(e,t,n){const s=ft(),i=qe(t),o=IDBKeyRange.bound([this.userId,i,n],[this.userId,i,Number.POSITIVE_INFINITY],!0);return jr(e).ti(ju,o).next(c=>{for(const u of c){const l=qo(this.serializer,u);s.set(l.getKey(),l)}return s})}getOverlaysForCollectionGroup(e,t,n,s){const i=ft();let o;const c=IDBKeyRange.bound([this.userId,t,n],[this.userId,t,Number.POSITIVE_INFINITY],!0);return jr(e)._i({index:R_,range:c},(u,l,f)=>{const p=qo(this.serializer,l);i.size()<s||p.largestBatchId===o?(i.set(p.getKey(),p),o=p.largestBatchId):f.done()}).next(()=>i)}Es(e,t){return jr(e).put(function(s,i,o){const[c,u,l]=Gf(i,o.mutation.key);return{userId:i,collectionPath:u,documentId:l,collectionGroup:o.mutation.key.getCollectionGroup(),largestBatchId:o.largestBatchId,overlayMutation:wa(s.Xi,o.mutation)}}(this.serializer,this.userId,t))}}function jr(r){return Pe(r,yc)}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class sb{hs(e){return Pe(e,eh)}getSessionToken(e){return this.hs(e).get("sessionToken").next(t=>{const n=t?.value;return n?le.fromUint8Array(n):le.EMPTY_BYTE_STRING})}setSessionToken(e,t){return this.hs(e).put({name:"sessionToken",value:t.toUint8Array()})}}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cr{constructor(){}Ts(e,t){this.Ps(e,t),t.Is()}Ps(e,t){if("nullValue"in e)this.Rs(t,5);else if("booleanValue"in e)this.Rs(t,10),t.As(e.booleanValue?1:0);else if("integerValue"in e)this.Rs(t,15),t.As(fe(e.integerValue));else if("doubleValue"in e){const n=fe(e.doubleValue);this.Vs(n,t)}else if("timestampValue"in e)this.ds(e.timestampValue,t);else if("stringValue"in e)this.fs(e.stringValue,t),this.ps(t);else if("bytesValue"in e)this.Rs(t,30),t.gs(Et(e.bytesValue)),this.ps(t);else if("referenceValue"in e)this.ys(e.referenceValue,t);else if("geoPointValue"in e)this.ws(e.geoPointValue,t);else if("mapValue"in e){const n=no(e);if(n===z.fe)this.Rs(t,Number.MAX_SAFE_INTEGER);else if(n===z.me)this.bs(e.mapValue,t);else if(n===z.de)this.Rs(t,999);else if(n===z.Ve)this.Rs(t,7);else if(n===z.Ae){const s=e.mapValue?.fields,i=s?.[hs],o=i?.bytesValue,c=Et(o).toUint8Array();if(c[0]===0){const u=c.slice(1);this.Rs(t,30),t.gs(le.fromUint8Array(u)),this.ps(t)}else this.Ss(e.mapValue,t)}else if(n===z.he)this.xs(e.mapValue,t);else if(n===z.Re)this.vs(e.mapValue,t);else if(n===z.Te)this.Ds(e.mapValue,t);else if(n===z.Pe)this.Cs(e.mapValue,t);else if(n===z.Ie){const s=parseFloat(e.mapValue.fields[rn].stringValue);this.Vs(s,t)}else this.Fs(e.mapValue,t),this.ps(t)}else"arrayValue"in e?(this.Os(e.arrayValue,t),this.ps(t)):B(19022,{Ms:e})}fs(e,t){this.Rs(t,25),this.Ns(e,t)}Ns(e,t){t.Bs(e)}Vs(e,t){isNaN(e)?this.Rs(t,13):(this.Rs(t,15),cs(e)?t.As(0):t.As(e))}Cs(e,t){this.Rs(t,15),t.As(fe(e.fields[zn].integerValue))}ds(e,t){this.Rs(t,20),typeof e=="string"&&(e=nn(e)),t.Bs(`${e.seconds||""}`),t.As(e.nanos||0)}ws(e,t){this.Rs(t,45),t.As(e.latitude||0),t.As(e.longitude||0)}Fs(e,t){const n=e.fields||{};this.Rs(t,55);for(const s of Object.keys(n))this.fs(s,t),this.Ps(n[s],t)}bs(e,t){const n=e.fields||{};this.Rs(t,53);const s=Rr,i=n[s].arrayValue?.values?.length||0;this.Rs(t,15),t.As(fe(i)),this.fs(s,t),this.Ps(n[s],t)}Os(e,t){const n=e.values||[];this.Rs(t,50);for(const s of n)this.Ps(s,t)}ys(e,t){this.Rs(t,37);const n=e.split("/").filter(s=>s.length>0);U.fromSegments(n.slice(5)).path.forEach(s=>{this.Rs(t,60),this.Ns(s,t)})}Rs(e,t){e.As(t)}ps(e){e.As(2)}vs(e,t){this.Rs(t,22);const n=e.fields||{};n&&this.Fs(n[Wt].mapValue,t)}Ds(e,t){this.Rs(t,43);const n=e.fields||{},s=n[Pr]?.stringValue||"";t.gs(Et(s))}Ss(e,t){this.Rs(t,31);const n=e.fields||{},s=n[hs]?.bytesValue||"";t.gs(Et(s)),this.ps(t)}xs(e,t){this.Rs(t,47);const n=e.fields||{},s=n[Ct]?.mapValue?.fields||{};s&&(t.Bs(s[us]?.stringValue||""),t.Bs(s[ls]?.stringValue||"")),this.ps(t)}}cr.Ls=new cr;/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law | agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES | CONDITIONS OF ANY KIND, either express | implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zr=255;function ib(r){if(r===0)return 8;let e=0;return r>>4||(e+=4,r<<=4),r>>6||(e+=2,r<<=2),r>>7||(e+=1),e}function Qf(r){const e=64-function(n){let s=0;for(let i=0;i<8;++i){const o=ib(255&n[i]);if(s+=o,o!==8)break}return s}(r);return Math.ceil(e/8)}class ob{constructor(){this.buffer=new Uint8Array(1024),this.position=0}$s(e){const t=e[Symbol.iterator]();let n=t.next();for(;!n.done;)this.Us(n.value),n=t.next();this.ks()}Qs(e){const t=e[Symbol.iterator]();let n=t.next();for(;!n.done;)this.qs(n.value),n=t.next();this.Ks()}Ws(e){for(const t of e){const n=t.charCodeAt(0);if(n<128)this.Us(n);else if(n<2048)this.Us(960|n>>>6),this.Us(128|63&n);else if(t<"\uD800"||"\uDBFF"<t)this.Us(480|n>>>12),this.Us(128|63&n>>>6),this.Us(128|63&n);else{const s=t.codePointAt(0);this.Us(240|s>>>18),this.Us(128|63&s>>>12),this.Us(128|63&s>>>6),this.Us(128|63&s)}}this.ks()}Gs(e){for(const t of e){const n=t.charCodeAt(0);if(n<128)this.qs(n);else if(n<2048)this.qs(960|n>>>6),this.qs(128|63&n);else if(t<"\uD800"||"\uDBFF"<t)this.qs(480|n>>>12),this.qs(128|63&n>>>6),this.qs(128|63&n);else{const s=t.codePointAt(0);this.qs(240|s>>>18),this.qs(128|63&s>>>12),this.qs(128|63&s>>>6),this.qs(128|63&s)}}this.Ks()}js(e){const t=this.zs(e),n=Qf(t);this.Hs(1+n),this.buffer[this.position++]=255&n;for(let s=t.length-n;s<t.length;++s)this.buffer[this.position++]=255&t[s]}Js(e){const t=this.zs(e),n=Qf(t);this.Hs(1+n),this.buffer[this.position++]=~(255&n);for(let s=t.length-n;s<t.length;++s)this.buffer[this.position++]=~(255&t[s])}Ys(){this.Zs(zr),this.Zs(255)}Xs(){this.e_(zr),this.e_(255)}reset(){this.position=0}seed(e){this.Hs(e.length),this.buffer.set(e,this.position),this.position+=e.length}t_(){return this.buffer.slice(0,this.position)}zs(e){const t=function(i){const o=new DataView(new ArrayBuffer(8));return o.setFloat64(0,i,!1),new Uint8Array(o.buffer)}(e),n=!!(128&t[0]);t[0]^=n?255:128;for(let s=1;s<t.length;++s)t[s]^=n?255:0;return t}Us(e){const t=255&e;t===0?(this.Zs(0),this.Zs(255)):t===zr?(this.Zs(zr),this.Zs(0)):this.Zs(t)}qs(e){const t=255&e;t===0?(this.e_(0),this.e_(255)):t===zr?(this.e_(zr),this.e_(0)):this.e_(e)}ks(){this.Zs(0),this.Zs(1)}Ks(){this.e_(0),this.e_(1)}Zs(e){this.Hs(1),this.buffer[this.position++]=e}e_(e){this.Hs(1),this.buffer[this.position++]=~e}Hs(e){const t=e+this.position;if(t<=this.buffer.length)return;let n=2*this.buffer.length;n<t&&(n=t);const s=new Uint8Array(n);s.set(this.buffer),this.buffer=s}}class ab{constructor(e){this.n_=e}gs(e){this.n_.$s(e)}Bs(e){this.n_.Ws(e)}As(e){this.n_.js(e)}Is(){this.n_.Ys()}}class cb{constructor(e){this.n_=e}gs(e){this.n_.Qs(e)}Bs(e){this.n_.Gs(e)}As(e){this.n_.Js(e)}Is(){this.n_.Xs()}}class ei{constructor(){this.n_=new ob,this.ascending=new ab(this.n_),this.descending=new cb(this.n_)}seed(e){this.n_.seed(e)}r_(e){return e===0?this.ascending:this.descending}t_(){return this.n_.t_()}reset(){this.n_.reset()}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ur{constructor(e,t,n,s){this.i_=e,this.s_=t,this.__=n,this.o_=s}a_(){const e=this.o_.length,t=e===0||this.o_[e-1]===255?e+1:e,n=new Uint8Array(t);return n.set(this.o_,0),t!==e?n.set([0],this.o_.length):++n[n.length-1],new ur(this.i_,this.s_,this.__,n)}u_(e,t,n){return{indexId:this.i_,uid:e,arrayValue:ra(this.__),directionalValue:ra(this.o_),orderedDocumentKey:ra(t),documentKey:n.path.toArray()}}c_(e,t,n){const s=this.u_(e,t,n);return[s.indexId,s.uid,s.arrayValue,s.directionalValue,s.orderedDocumentKey,s.documentKey]}}function wn(r,e){let t=r.i_-e.i_;return t!==0?t:(t=Yf(r.__,e.__),t!==0?t:(t=Yf(r.o_,e.o_),t!==0?t:U.comparator(r.s_,e.s_)))}function Yf(r,e){for(let t=0;t<r.length&&t<e.length;++t){const n=r[t]-e[t];if(n!==0)return n}return r.length-e.length}function ra(r){return rm()?function(t){let n="";for(let s=0;s<t.length;s++)n+=String.fromCharCode(t[s]);return n}(r):r}function Jf(r){return typeof r!="string"?r:function(t){const n=new Uint8Array(t.length);for(let s=0;s<t.length;s++)n[s]=t.charCodeAt(s);return n}(r)}class Xf{constructor(e){this.l_=new ce((t,n)=>be.comparator(t.field,n.field)),this.collectionId=e.collectionGroup!=null?e.collectionGroup:e.path.lastSegment(),this.E_=e.orderBy,this.h_=[];for(const t of e.filters){const n=t;n.isInequality()?this.l_=this.l_.add(n):this.h_.push(n)}}get T_(){return this.l_.size>1}P_(e){if(k(e.collectionGroup===this.collectionId,49279),this.T_)return!1;const t=Nu(e);if(t!==void 0&&!this.I_(t))return!1;const n=rr(e);let s=new Set,i=0,o=0;for(;i<n.length&&this.I_(n[i]);++i)s=s.add(n[i].fieldPath.canonicalString());if(i===n.length)return!0;if(this.l_.size>0){const c=this.l_.getIterator().getNext();if(!s.has(c.field.canonicalString())){const u=n[i];if(!this.R_(c,u)||!this.A_(this.E_[o++],u))return!1}++i}for(;i<n.length;++i){const c=n[i];if(o>=this.E_.length||!this.A_(this.E_[o++],c))return!1}return!0}V_(){if(this.T_)return null;let e=new ce(be.comparator);const t=[];for(const n of this.h_)if(!n.field.isKeyField())if(n.op==="array-contains"||n.op==="array-contains-any")t.push(new Jo(n.field,2));else{if(e.has(n.field))continue;e=e.add(n.field),t.push(new Jo(n.field,0))}for(const n of this.E_)n.field.isKeyField()||e.has(n.field)||(e=e.add(n.field),t.push(new Jo(n.field,n.dir==="asc"?0:1)));return new _a(_a.UNKNOWN_ID,this.collectionId,t,Li.empty())}I_(e){for(const t of this.h_)if(this.R_(t,e))return!0;return!1}R_(e,t){if(e===void 0||!e.field.isEqual(t.fieldPath))return!1;const n=e.op==="array-contains"||e.op==="array-contains-any";return t.kind===2===n}A_(e,t){return!!e.field.isEqual(t.fieldPath)&&(t.kind===0&&e.dir==="asc"||t.kind===1&&e.dir==="desc")}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function M_(r){if(k(r instanceof se||r instanceof ue,20012),r instanceof se){if(r instanceof Ig){const t=r.value.arrayValue?.values?.map(n=>se.create(r.field,"==",n))||[];return ue.create(t,"or")}return r}const e=r.filters.map(t=>M_(t));return ue.create(e,r.op)}function ub(r){if(r.getFilters().length===0)return[];const e=Wu(M_(r));return k(U_(e),7391),Ku(e)||Hu(e)?[e]:e.getFilters()}function Ku(r){return r instanceof se}function Hu(r){return r instanceof ue&&El(r)}function U_(r){return Ku(r)||Hu(r)||function(t){if(t instanceof ue&&xu(t)){for(const n of t.getFilters())if(!Ku(n)&&!Hu(n))return!1;return!0}return!1}(r)}function Wu(r){if(k(r instanceof se||r instanceof ue,34018),r instanceof se)return r;if(r.filters.length===1)return Wu(r.filters[0]);const e=r.filters.map(n=>Wu(n));let t=ue.create(e,r.op);return t=xa(t),U_(t)?t:(k(t instanceof ue,64498),k(_s(t),40251),k(t.filters.length>1,57927),t.filters.reduce((n,s)=>rh(n,s)))}function rh(r,e){let t;return k(r instanceof se||r instanceof ue,38388),k(e instanceof se||e instanceof ue,25473),t=r instanceof se?e instanceof se?function(s,i){return ue.create([s,i],"and")}(r,e):Zf(r,e):e instanceof se?Zf(e,r):function(s,i){if(k(s.filters.length>0&&i.filters.length>0,48005),_s(s)&&_s(i))return gg(s,i.getFilters());const o=xu(s)?s:i,c=xu(s)?i:s,u=o.filters.map(l=>rh(l,c));return ue.create(u,"or")}(r,e),xa(t)}function Zf(r,e){if(_s(e))return gg(e,r.getFilters());{const t=e.filters.map(n=>rh(r,n));return ue.create(t,"or")}}function xa(r){if(k(r instanceof se||r instanceof ue,11850),r instanceof se)return r;const e=r.getFilters();if(e.length===1)return xa(e[0]);if(pg(r))return r;const t=e.map(s=>xa(s)),n=[];return t.forEach(s=>{s instanceof se?n.push(s):s instanceof ue&&(s.op===r.op?n.push(...s.filters):n.push(s))}),n.length===1?n[0]:ue.create(n,r.op)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class lb{constructor(){this.d_=new sh}addToCollectionParentIndex(e,t){return this.d_.add(t),A.resolve()}getCollectionParents(e,t){return A.resolve(this.d_.getEntries(t))}addFieldIndex(e,t){return A.resolve()}deleteFieldIndex(e,t){return A.resolve()}deleteAllFieldIndexes(e){return A.resolve()}createTargetIndexes(e,t){return A.resolve()}getDocumentsMatchingTarget(e,t){return A.resolve(null)}getIndexType(e,t){return A.resolve(0)}getFieldIndexes(e,t){return A.resolve([])}getNextCollectionGroupToUpdate(e){return A.resolve(null)}getMinOffset(e,t){return A.resolve(ut.min())}getMinOffsetFromCollectionGroup(e,t){return A.resolve(ut.min())}updateCollectionGroup(e,t,n){return A.resolve()}updateIndexEntries(e,t){return A.resolve()}}class sh{constructor(){this.index={}}add(e){const t=e.lastSegment(),n=e.popLast(),s=this.index[t]||new ce(re.comparator),i=!s.has(n);return this.index[t]=s.add(n),i}has(e){const t=e.lastSegment(),n=e.popLast(),s=this.index[t];return s&&s.has(n)}getEntries(e){return(this.index[e]||new ce(re.comparator)).toArray()}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ep="IndexedDbIndexManager",$o=new Uint8Array(0);class hb{constructor(e,t){this.databaseId=t,this.f_=new sh,this.m_=new dn(n=>ya(n),(n,s)=>Al(n,s)),this.uid=e.uid||""}addToCollectionParentIndex(e,t){if(!this.f_.has(t)){const n=t.lastSegment(),s=t.popLast();e.addOnCommittedListener(()=>{this.f_.add(t)});const i={collectionId:n,parent:qe(s)};return tp(e).put(i)}return A.resolve()}getCollectionParents(e,t){const n=[],s=IDBKeyRange.bound([t,""],[Fm(t),""],!1,!0);return tp(e).ti(s).next(i=>{for(const o of i){if(o.collectionId!==t)break;n.push(Ot(o.parent))}return n})}addFieldIndex(e,t){const n=ti(e),s=function(c){return{indexId:c.indexId,collectionGroup:c.collectionGroup,fields:c.fields.map(u=>[u.fieldPath.canonicalString(),u.kind])}}(t);delete s.indexId;const i=n.add(s);if(t.indexState){const o=Kr(e);return i.next(c=>{o.put(Kf(c,this.uid,t.indexState.sequenceNumber,t.indexState.offset))})}return i.next()}deleteFieldIndex(e,t){const n=ti(e),s=Kr(e),i=Gr(e);return n.delete(t.indexId).next(()=>s.delete(IDBKeyRange.bound([t.indexId],[t.indexId+1],!1,!0))).next(()=>i.delete(IDBKeyRange.bound([t.indexId],[t.indexId+1],!1,!0)))}deleteAllFieldIndexes(e){const t=ti(e),n=Gr(e),s=Kr(e);return t.ii().next(()=>n.ii()).next(()=>s.ii())}createTargetIndexes(e,t){return A.forEach(this.p_(t),n=>this.getIndexType(e,n).next(s=>{if(s===0||s===1){const i=new Xf(n).V_();if(i!=null)return this.addFieldIndex(e,i)}}))}getDocumentsMatchingTarget(e,t){const n=Gr(e);let s=!0;const i=new Map;return A.forEach(this.p_(t),o=>this.g_(e,o).next(c=>{s&&(s=!!c),i.set(o,c)})).next(()=>{if(s){let o=X();const c=[];return A.forEach(i,(u,l)=>{N(ep,`Using index ${function(H){return`id=${H.indexId}|cg=${H.collectionGroup}|f=${H.fields.map(ee=>`${ee.fieldPath}:${ee.kind}`).join(",")}`}(u)} to execute ${ya(t)}`);const f=function(H,ee){const oe=Nu(ee);if(oe===void 0)return null;for(const te of Ia(H,oe.fieldPath))switch(te.op){case"array-contains-any":return te.value.arrayValue.values||[];case"array-contains":return[te.value]}return null}(l,u),p=function(H,ee){const oe=new Map;for(const te of rr(ee))for(const w of Ia(H,te.fieldPath))switch(w.op){case"==":case"in":oe.set(te.fieldPath.canonicalString(),w.value);break;case"not-in":case"!=":return oe.set(te.fieldPath.canonicalString(),w.value),Array.from(oe.values())}return null}(l,u),_=function(H,ee){const oe=[];let te=!0;for(const w of rr(ee)){const g=w.kind===0?wf(H,w.fieldPath,H.startAt):Tf(H,w.fieldPath,H.startAt);oe.push(g.value),te&&(te=g.inclusive)}return new gs(oe,te)}(l,u),P=function(H,ee){const oe=[];let te=!0;for(const w of rr(ee)){const g=w.kind===0?Tf(H,w.fieldPath,H.endAt):wf(H,w.fieldPath,H.endAt);oe.push(g.value),te&&(te=g.inclusive)}return new gs(oe,te)}(l,u),x=this.y_(u,l,_),O=this.y_(u,l,P),D=this.w_(u,l,p),K=this.b_(u.indexId,f,x,_.inclusive,O,P.inclusive,D);return A.forEach(K,J=>n.ri(J,t.limit).next(H=>{H.forEach(ee=>{const oe=U.fromSegments(ee.documentKey);o.has(oe)||(o=o.add(oe),c.push(oe))})}))}).next(()=>c)}return A.resolve(null)})}p_(e){let t=this.m_.get(e);return t||(e.filters.length===0?t=[e]:t=ub(ue.create(e.filters,"and")).map(n=>ku(e.path,e.collectionGroup,e.orderBy,n.getFilters(),e.limit,e.startAt,e.endAt)),this.m_.set(e,t),t)}b_(e,t,n,s,i,o,c){const u=(t!=null?t.length:1)*Math.max(n.length,i.length),l=u/(t!=null?t.length:1),f=[];for(let p=0;p<u;++p){const _=t?this.S_(t[p/l]):$o,P=this.x_(e,_,n[p%l],s),x=this.v_(e,_,i[p%l],o),O=c.map(D=>this.x_(e,_,D,!0));f.push(...this.createRange(P,x,O))}return f}x_(e,t,n,s){const i=new ur(e,U.empty(),t,n);return s?i:i.a_()}v_(e,t,n,s){const i=new ur(e,U.empty(),t,n);return s?i.a_():i}g_(e,t){const n=new Xf(t),s=t.collectionGroup!=null?t.collectionGroup:t.path.lastSegment();return this.getFieldIndexes(e,s).next(i=>{let o=null;for(const c of i)n.P_(c)&&(!o||c.fields.length>o.fields.length)&&(o=c);return o})}getIndexType(e,t){let n=2;const s=this.p_(t);return A.forEach(s,i=>this.g_(e,i).next(o=>{o?n!==0&&o.fields.length<function(u){let l=new ce(be.comparator),f=!1;for(const p of u.filters)for(const _ of p.getFlattenedFilters())_.field.isKeyField()||(_.op==="array-contains"||_.op==="array-contains-any"?f=!0:l=l.add(_.field));for(const p of u.orderBy)p.field.isKeyField()||(l=l.add(p.field));return l.size+(f?1:0)}(i)&&(n=1):n=0})).next(()=>function(o){return o.limit!==null}(t)&&s.length>1&&n===2?1:n)}D_(e,t){const n=new ei;for(const s of rr(e)){const i=t.data.field(s.fieldPath);if(i==null)return null;const o=n.r_(s.kind);cr.Ls.Ts(i,o)}return n.t_()}S_(e){const t=new ei;return cr.Ls.Ts(e,t.r_(0)),t.t_()}C_(e,t){const n=new ei;return cr.Ls.Ts(ma(this.databaseId,t),n.r_(function(i){const o=rr(i);return o.length===0?0:o[o.length-1].kind}(e))),n.t_()}w_(e,t,n){if(n===null)return[];let s=[];s.push(new ei);let i=0;for(const o of rr(e)){const c=n[i++];for(const u of s)if(this.F_(t,o.fieldPath)&&Ln(c))s=this.O_(s,o,c);else{const l=u.r_(o.kind);cr.Ls.Ts(c,l)}}return this.M_(s)}y_(e,t,n){return this.w_(e,t,n.position)}M_(e){const t=[];for(let n=0;n<e.length;++n)t[n]=e[n].t_();return t}O_(e,t,n){const s=[...e],i=[];for(const o of n.arrayValue.values||[])for(const c of s){const u=new ei;u.seed(c.t_()),cr.Ls.Ts(o,u.r_(t.kind)),i.push(u)}return i}F_(e,t){return!!e.filters.find(n=>n instanceof se&&n.field.isEqual(t)&&(n.op==="in"||n.op==="not-in"))}getFieldIndexes(e,t){const n=ti(e),s=Kr(e);return(t?n.ti($u,IDBKeyRange.bound(t,t)):n.ti()).next(i=>{const o=[];return A.forEach(i,c=>s.get([c.indexId,this.uid]).next(u=>{o.push(function(f,p){const _=p?new Li(p.sequenceNumber,new ut(Vr(p.readTime),new U(Ot(p.documentKey)),p.largestBatchId)):Li.empty(),P=f.fields.map(([x,O])=>new Jo(be.fromServerFormat(x),O));return new _a(f.indexId,f.collectionGroup,P,_)}(c,u))})).next(()=>o)})}getNextCollectionGroupToUpdate(e){return this.getFieldIndexes(e).next(t=>t.length===0?null:(t.sort((n,s)=>{const i=n.indexState.sequenceNumber-s.indexState.sequenceNumber;return i!==0?i:Q(n.collectionGroup,s.collectionGroup)}),t[0].collectionGroup))}updateCollectionGroup(e,t,n){const s=ti(e),i=Kr(e);return this.N_(e).next(o=>s.ti($u,IDBKeyRange.bound(t,t)).next(c=>A.forEach(c,u=>i.put(Kf(u.indexId,this.uid,o,n)))))}updateIndexEntries(e,t){const n=new Map;return A.forEach(t,(s,i)=>{const o=n.get(s.collectionGroup);return(o?A.resolve(o):this.getFieldIndexes(e,s.collectionGroup)).next(c=>(n.set(s.collectionGroup,c),A.forEach(c,u=>this.B_(e,s,u).next(l=>{const f=this.L_(i,u);return l.isEqual(f)?A.resolve():this.U_(e,i,u,l,f)}))))})}k_(e,t,n,s){return Gr(e).put(s.u_(this.uid,this.C_(n,t.key),t.key))}Q_(e,t,n,s){return Gr(e).delete(s.c_(this.uid,this.C_(n,t.key),t.key))}B_(e,t,n){const s=Gr(e);let i=new ce(wn);return s._i({index:b_,range:IDBKeyRange.only([n.indexId,this.uid,ra(this.C_(n,t))])},(o,c)=>{i=i.add(new ur(n.indexId,t,Jf(c.arrayValue),Jf(c.directionalValue)))}).next(()=>i)}L_(e,t){let n=new ce(wn);const s=this.D_(t,e);if(s==null)return n;const i=Nu(t);if(i!=null){const o=e.data.field(i.fieldPath);if(Ln(o))for(const c of o.arrayValue.values||[])n=n.add(new ur(t.indexId,e.key,this.S_(c),s))}else n=n.add(new ur(t.indexId,e.key,$o,s));return n}U_(e,t,n,s,i){N(ep,"Updating index entries for document '%s'",t.key);const o=[];return function(u,l,f,p,_){const P=u.getIterator(),x=l.getIterator();let O=qr(P),D=qr(x);for(;O||D;){let K=!1,J=!1;if(O&&D){const H=f(O,D);H<0?J=!0:H>0&&(K=!0)}else O!=null?J=!0:K=!0;K?(p(D),D=qr(x)):J?(_(O),O=qr(P)):(O=qr(P),D=qr(x))}}(s,i,wn,c=>{o.push(this.k_(e,t,n,c))},c=>{o.push(this.Q_(e,t,n,c))}),A.waitFor(o)}N_(e){let t=1;return Kr(e)._i({index:A_,reverse:!0,range:IDBKeyRange.upperBound([this.uid,Number.MAX_SAFE_INTEGER])},(n,s,i)=>{i.done(),t=s.sequenceNumber+1}).next(()=>t)}createRange(e,t,n){n=n.sort((o,c)=>wn(o,c)).filter((o,c,u)=>!c||wn(o,u[c-1])!==0);const s=[];s.push(e);for(const o of n){const c=wn(o,e),u=wn(o,t);if(c===0)s[0]=e.a_();else if(c>0&&u<0)s.push(o),s.push(o.a_());else if(u>0)break}s.push(t);const i=[];for(let o=0;o<s.length;o+=2){if(this.q_(s[o],s[o+1]))return[];const c=s[o].c_(this.uid,$o,U.empty()),u=s[o+1].c_(this.uid,$o,U.empty());i.push(IDBKeyRange.bound(c,u))}return i}q_(e,t){return wn(e,t)>0}getMinOffsetFromCollectionGroup(e,t){return this.getFieldIndexes(e,t).next(np)}getMinOffset(e,t){return A.mapArray(this.p_(t),n=>this.g_(e,n).next(s=>s||B(44426))).next(np)}}function tp(r){return Pe(r,Hi)}function Gr(r){return Pe(r,Ii)}function ti(r){return Pe(r,Zl)}function Kr(r){return Pe(r,yi)}function np(r){k(r.length!==0,28825);let e=r[0].indexState.offset,t=e.largestBatchId;for(let n=1;n<r.length;n++){const s=r[n].indexState.offset;vl(s,e)<0&&(e=s),t<s.largestBatchId&&(t=s.largestBatchId)}return new ut(e.readTime,e.documentKey,t)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class cn{constructor(e){this.K_=e}next(){return this.K_+=2,this.K_}static W_(){return new cn(0)}static G_(){return new cn(-1)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class db{constructor(e,t){this.referenceDelegate=e,this.serializer=t}allocateTargetId(e){return this.j_(e).next(t=>{const n=new cn(t.highestTargetId);return t.highestTargetId=n.next(),this.z_(e,t).next(()=>t.highestTargetId)})}getLastRemoteSnapshotVersion(e){return this.j_(e).next(t=>j.fromTimestamp(new ae(t.lastRemoteSnapshotVersion.seconds,t.lastRemoteSnapshotVersion.nanoseconds)))}getHighestSequenceNumber(e){return this.j_(e).next(t=>t.highestListenSequenceNumber)}setTargetsMetadata(e,t,n){return this.j_(e).next(s=>(s.highestListenSequenceNumber=t,n&&(s.lastRemoteSnapshotVersion=n.toTimestamp()),t>s.highestListenSequenceNumber&&(s.highestListenSequenceNumber=t),this.z_(e,s)))}addTargetData(e,t){return this.H_(e,t).next(()=>this.j_(e).next(n=>(n.targetCount+=1,this.J_(t,n),this.z_(e,n))))}updateTargetData(e,t){return this.H_(e,t)}removeTargetData(e,t){return this.removeMatchingKeysForTargetId(e,t.targetId).next(()=>Hr(e).delete(t.targetId)).next(()=>this.j_(e)).next(n=>(k(n.targetCount>0,8065),n.targetCount-=1,this.z_(e,n)))}removeTargets(e,t,n){let s=0;const i=[];return Hr(e)._i((o,c)=>{const u=ci(this.serializer,c);u.sequenceNumber<=t&&n.get(u.targetId)===null&&(s++,i.push(this.removeTargetData(e,u)))}).next(()=>A.waitFor(i)).next(()=>s)}forEachTarget(e,t){return Hr(e)._i((n,s)=>{const i=ci(this.serializer,s);t(i)})}j_(e){return rp(e).get(Pa).next(t=>(k(t!==null,2888),t))}z_(e,t){return rp(e).put(Pa,t)}H_(e,t){return Hr(e).put(k_(this.serializer,t))}J_(e,t){let n=!1;return e.targetId>t.highestTargetId&&(t.highestTargetId=e.targetId,n=!0),e.sequenceNumber>t.highestListenSequenceNumber&&(t.highestListenSequenceNumber=e.sequenceNumber,n=!0),n}getTargetCount(e){return this.j_(e).next(t=>t.targetCount)}getTargetData(e,t){const n=mc(t),s=IDBKeyRange.bound([n,Number.NEGATIVE_INFINITY],[n,Number.POSITIVE_INFINITY]);let i=null;return Hr(e)._i({range:s,index:v_},(o,c,u)=>{const l=ci(this.serializer,c);Ql(t,l.target)&&(i=l,u.done())}).next(()=>i)}addMatchingKeys(e,t,n){const s=[],i=An(e);return t.forEach(o=>{const c=qe(o.path);s.push(i.put({targetId:n,path:c})),s.push(this.referenceDelegate.addReference(e,n,o))}),A.waitFor(s)}removeMatchingKeys(e,t,n){const s=An(e);return A.forEach(t,i=>{const o=qe(i.path);return A.waitFor([s.delete([n,o]),this.referenceDelegate.removeReference(e,n,i)])})}removeMatchingKeysForTargetId(e,t){const n=An(e),s=IDBKeyRange.bound([t],[t+1],!1,!0);return n.delete(s)}getMatchingKeysForTargetId(e,t){const n=IDBKeyRange.bound([t],[t+1],!1,!0),s=An(e);let i=X();return s._i({range:n,si:!0},(o,c,u)=>{const l=Ot(o[1]),f=new U(l);i=i.add(f)}).next(()=>i)}containsKey(e,t){const n=qe(t.path),s=IDBKeyRange.bound([n],[Fm(n)],!1,!0);let i=0;return An(e)._i({index:Xl,si:!0,range:s},([o,c],u,l)=>{o!==0&&(i++,l.done())}).next(()=>i>0)}Mt(e,t){return Hr(e).get(t).next(n=>n?ci(this.serializer,n):null)}}function Hr(r){return Pe(r,ws)}function rp(r){return Pe(r,_r)}function An(r){return Pe(r,Ts)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fb{constructor(e,t){this.db=e,this.garbageCollector=Xg(this,t)}Pi(e){const t=this.Y_(e);return this.db.getTargetCache().getTargetCount(e).next(n=>t.next(s=>n+s))}Y_(e){let t=0;return this.Ii(e,n=>{t++}).next(()=>t)}forEachTarget(e,t){return this.db.getTargetCache().forEachTarget(e,t)}Ii(e,t){return this.Z_(e,(n,s)=>t(s))}addReference(e,t,n){return jo(e,n)}removeReference(e,t,n){return jo(e,n)}removeTargets(e,t,n){return this.db.getTargetCache().removeTargets(e,t,n)}markPotentiallyOrphaned(e,t){return jo(e,t)}X_(e,t){return function(s,i){let o=!1;return L_(s).oi(c=>O_(s,c,i).next(u=>(u&&(o=!0),A.resolve(!u)))).next(()=>o)}(e,t)}removeOrphanedDocuments(e,t){const n=this.db.getRemoteDocumentCache().newChangeBuffer(),s=[];let i=0;return this.Z_(e,(o,c)=>{if(c<=t){const u=this.X_(e,o).next(l=>{if(!l)return i++,n.getEntry(e,o).next(()=>(n.removeEntry(o,j.min()),An(e).delete(function(p){return[0,qe(p.path)]}(o))))});s.push(u)}}).next(()=>A.waitFor(s)).next(()=>n.apply(e)).next(()=>i)}removeTarget(e,t){const n=t.withSequenceNumber(e.currentSequenceNumber);return this.db.getTargetCache().updateTargetData(e,n)}updateLimboDocument(e,t){return jo(e,t)}Z_(e,t){const n=An(e);let s,i=Je.Br;return n._i({index:Xl},([o,c],{path:u,sequenceNumber:l})=>{o===0?(i!==Je.Br&&t(new U(Ot(s)),i),i=l,s=u):i=Je.Br}).next(()=>{i!==Je.Br&&t(new U(Ot(s)),i)})}getCacheSize(e){return this.db.getRemoteDocumentCache().getSize(e)}}function jo(r,e){return An(r).put(function(n,s){return{targetId:0,path:qe(n.path),sequenceNumber:s}}(e,r.currentSequenceNumber))}// Copyright 2024 Google LLC* @license
function F_(r,e){let t=e;for(const n of r.stages)t=pb({serializer:r.serializer,serverTimestampBehavior:r.listenOptions?.serverTimestampBehavior},n,t);return t}function Tc(r,e){return F_(r,[e]).length>0}function B_(r,e){return _e(r)?Tc(r,e):oc(r,e)}function pb(r,e,t){if(e instanceof ao)return function(s,i,o){return o.filter(c=>c.isFoundDocument()&&`/${c.key.getCollectionPath().canonicalString()}`===i.pi)}(0,e,t);if(e instanceof uo)return function(s,i,o){return o.filter(c=>{const u=_i(W(i.condition).evaluate(s,c));return u!==void 0&&yt(u,tt)})}(r,e,t);if(e instanceof co)return function(s,i,o){return o.filter(c=>c.isFoundDocument()&&c.key.getCollectionPath().lastSegment()===i.collectionId)}(0,e,t);if(e instanceof hc)return function(s,i,o){return o.filter(c=>c.isFoundDocument())}(0,0,t);if(e instanceof dc)return function(s,i,o){return o.filter(c=>c.isFoundDocument()&&i.yi.has(c.key.path.toStringWithLeadingSlash()))}(0,e,t);if(e instanceof Un)return function(s,i,o){return o.slice(0,i.limit)}(0,e,t);if(e instanceof Dt)return function(s,i,o){const c=i.orderings.map(u=>({eo:W(u.expr),direction:u.direction}));return[...o].sort((u,l)=>{for(const{eo:f,direction:p}of c){const _=_i(f.evaluate(s,u)),P=_i(f.evaluate(s,l)),x=je(_??sn,P??sn);if(x!==0)return p==="ascending"?x:-x}return 0})}(r,e,t);throw new Error(`Unknown stage: ${e._name}`)}function Qu(r){const e=function(n){for(let s=n.stages.length-1;s>=0;s--){const i=n.stages[s];if(i instanceof Dt)return i.orderings}throw new Error("Pipeline must contain at least one Sort stage")}(r);return(t,n)=>{for(const s of e){const i=_i(W(s.expr).evaluate({serializer:r.serializer},t)),o=_i(W(s.expr).evaluate({serializer:r.serializer},n)),c=je(i||sn,o||sn);if(c!==0)return s.direction==="ascending"?c:-c}return 0}}function uu(r){for(let e=r.stages.length-1;e>=0;e--){const t=r.stages[e];if(t instanceof Un)return{limit:t.limit}}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class q_{constructor(){this.changes=new dn(e=>e.toString(),(e,t)=>e.isEqual(t)),this.changesApplied=!1}addEntry(e){this.assertNotApplied(),this.changes.set(e.key,e)}removeEntry(e,t){this.assertNotApplied(),this.changes.set(e,ge.newInvalidDocument(e).setReadTime(t))}getEntry(e,t){this.assertNotApplied();const n=this.changes.get(t);return n!==void 0?A.resolve(n):this.getFromCache(e,t)}getEntries(e,t){return this.getAllFromCache(e,t)}apply(e){return this.assertNotApplied(),this.changesApplied=!0,this.applyChanges(e)}assertNotApplied(){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class mb{constructor(e){this.serializer=e}setIndexManager(e){this.indexManager=e}addEntry(e,t,n){return Tn(e).put(n)}removeEntry(e,t,n){return Tn(e).delete(function(i,o){const c=i.path.toArray();return[c.slice(0,c.length-2),c[c.length-2],Va(o),c[c.length-1]]}(t,n))}updateMetadata(e,t){return this.getMetadata(e).next(n=>(n.byteSize+=t,this.no(e,n)))}getEntry(e,t){let n=ge.newInvalidDocument(t);return Tn(e)._i({index:na,range:IDBKeyRange.only(ni(t))},(s,i)=>{n=this.ro(t,i)}).next(()=>n)}io(e,t){let n={size:0,document:ge.newInvalidDocument(t)};return Tn(e)._i({index:na,range:IDBKeyRange.only(ni(t))},(s,i)=>{n={document:this.ro(t,i),size:Sa(i)}}).next(()=>n)}getEntries(e,t){let n=Ae();return this.so(e,t,(s,i)=>{const o=this.ro(s,i);n=n.insert(s,o)}).next(()=>n)}getAllEntries(e){let t=Ae();return Tn(e)._i((n,s)=>{const i=this.ro(U.fromSegments(s.prefixPath.concat(s.collectionGroup,s.documentId)),s);t=t.insert(i.key,i)}).next(()=>t)}_o(e,t){let n=Ae(),s=new de(U.comparator);return this.so(e,t,(i,o)=>{const c=this.ro(i,o);n=n.insert(i,c),s=s.insert(i,Sa(o))}).next(()=>({documents:n,oo:s}))}so(e,t,n){if(t.isEmpty())return A.resolve();let s=new ce(op);t.forEach(u=>s=s.add(u));const i=IDBKeyRange.bound(ni(s.first()),ni(s.last())),o=s.getIterator();let c=o.getNext();return Tn(e)._i({index:na,range:i},(u,l,f)=>{const p=U.fromSegments([...l.prefixPath,l.collectionGroup,l.documentId]);for(;c&&op(c,p)<0;)n(c,null),c=o.getNext();c&&c.isEqual(p)&&(n(c,l),c=o.hasNext()?o.getNext():null),c?f.ei(ni(c)):f.done()}).next(()=>{for(;c;)n(c,null),c=o.hasNext()?o.getNext():null})}getDocumentsMatchingQuery(e,t,n,s,i){const o=_e(t)?re.fromString(lo(t)):t.path,c=[o.popLast().toArray(),o.lastSegment(),Va(n.readTime),n.documentKey.path.isEmpty()?"":n.documentKey.path.lastSegment()],u=[o.popLast().toArray(),o.lastSegment(),[Number.MAX_SAFE_INTEGER,Number.MAX_SAFE_INTEGER],""];return Tn(e).ti(IDBKeyRange.bound(c,u,!0)).next(l=>{i?.incrementDocumentReadCount(l.length);let f=Ae();for(const p of l){const _=this.ro(U.fromSegments(p.prefixPath.concat(p.collectionGroup,p.documentId)),p);_.isFoundDocument()&&(B_(t,_)||s.has(_.key))&&(f=f.insert(_.key,_))}return f})}getAllFromCollectionGroup(e,t,n,s){let i=Ae();const o=ip(t,n),c=ip(t,ut.max());return Tn(e)._i({index:E_,range:IDBKeyRange.bound(o,c,!0)},(u,l,f)=>{const p=this.ro(U.fromSegments(l.prefixPath.concat(l.collectionGroup,l.documentId)),l);i=i.insert(p.key,p),i.size===s&&f.done()}).next(()=>i)}newChangeBuffer(e){return new gb(this,!!e&&e.trackRemovals)}getSize(e){return this.getMetadata(e).next(t=>t.byteSize)}getMetadata(e){return sp(e).get(qu).next(t=>(k(!!t,20021),t))}no(e,t){return sp(e).put(qu,t)}ro(e,t){if(t){const n=tb(this.serializer,t);if(!(n.isNoDocument()&&n.version.isEqual(j.min())))return n}return ge.newInvalidDocument(e)}}function $_(r){return new mb(r)}class gb extends q_{constructor(e,t){super(),this.ao=e,this.trackRemovals=t,this.uo=new dn(n=>n.toString(),(n,s)=>n.isEqual(s))}applyChanges(e){const t=[];let n=0,s=new ce((i,o)=>Q(i.canonicalString(),o.canonicalString()));return this.changes.forEach((i,o)=>{const c=this.uo.get(i);if(t.push(this.ao.removeEntry(e,i,c.readTime)),o.isValidDocument()){const u=zf(this.ao.serializer,o);s=s.add(i.path.popLast());const l=Sa(u);n+=l-c.size,t.push(this.ao.addEntry(e,i,u))}else if(n-=c.size,this.trackRemovals){const u=zf(this.ao.serializer,o.convertToNoDocument(j.min()));t.push(this.ao.addEntry(e,i,u))}}),s.forEach(i=>{t.push(this.ao.indexManager.addToCollectionParentIndex(e,i))}),t.push(this.ao.updateMetadata(e,n)),A.waitFor(t)}getFromCache(e,t){return this.ao.io(e,t).next(n=>(this.uo.set(t,{size:n.size,readTime:n.document.readTime}),n.document))}getAllFromCache(e,t){return this.ao._o(e,t).next(({documents:n,oo:s})=>(s.forEach((i,o)=>{this.uo.set(i,{size:o,readTime:n.get(i).readTime})}),n))}}function sp(r){return Pe(r,Ki)}function Tn(r){return Pe(r,Ra)}function ni(r){const e=r.path.toArray();return[e.slice(0,e.length-2),e[e.length-2],e[e.length-1]]}function ip(r,e){const t=e.documentKey.path.toArray();return[r,Va(e.readTime),t.slice(0,t.length-2),t.length>0?t[t.length-1]:""]}function op(r,e){const t=r.path.toArray(),n=e.path.toArray();let s=0;for(let i=0;i<t.length-2&&i<n.length-2;++i)if(s=Q(t[i],n[i]),s)return s;return s=Q(t.length,n.length),s||(s=Q(t[t.length-2],n[n.length-2]),s||Q(t[t.length-1],n[n.length-1]))}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 *//**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class _b{constructor(e,t){this.overlayedDocument=e,this.mutatedFields=t}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class j_{constructor(e,t,n,s){this.remoteDocumentCache=e,this.mutationQueue=t,this.documentOverlayCache=n,this.indexManager=s}getDocument(e,t){let n=null;return this.documentOverlayCache.getOverlay(e,t).next(s=>(n=s,this.remoteDocumentCache.getEntry(e,t))).next(s=>(n!==null&&hi(n.mutation,s,pt.empty(),ae.now()),s))}getDocuments(e,t){return this.remoteDocumentCache.getEntries(e,t).next(n=>this.getLocalViewOfDocuments(e,n,X()).next(()=>n))}getLocalViewOfDocuments(e,t,n=X()){const s=ft();return this.populateOverlays(e,s,t).next(()=>this.computeViews(e,t,s,n).next(i=>{let o=ir();return i.forEach((c,u)=>{o=o.insert(c,u.overlayedDocument)}),o}))}getOverlayedDocuments(e,t){const n=ft();return this.populateOverlays(e,n,t).next(()=>this.computeViews(e,t,n,X()))}populateOverlays(e,t,n){const s=[];return n.forEach(i=>{t.has(i)||s.push(i)}),this.documentOverlayCache.getOverlays(e,s).next(i=>{i.forEach((o,c)=>{t.set(o,c)})})}computeViews(e,t,n,s){let i=Ae();const o=pi(),c=function(){return pi()}();return t.forEach((u,l)=>{const f=n.get(l.key);s.has(l.key)&&(f===void 0||f.mutation instanceof Gn)?i=i.insert(l.key,l):f!==void 0?(o.set(l.key,f.mutation.getFieldMask()),hi(f.mutation,l,f.mutation.getFieldMask(),ae.now())):o.set(l.key,pt.empty())}),this.recalculateAndSaveOverlays(e,i).next(u=>(u.forEach((l,f)=>o.set(l,f)),t.forEach((l,f)=>c.set(l,new _b(f,o.get(l)??null))),c))}recalculateAndSaveOverlays(e,t){const n=pi();let s=new de((o,c)=>o-c),i=X();return this.mutationQueue.getAllMutationBatchesAffectingDocumentKeys(e,t).next(o=>{for(const c of o)c.keys().forEach(u=>{const l=t.get(u);if(l===null)return;let f=n.get(u)||pt.empty();f=c.applyToLocalView(l,f),n.set(u,f);const p=(s.get(c.batchId)||X()).add(u);s=s.insert(c.batchId,p)})}).next(()=>{const o=[],c=s.getReverseIterator();for(;c.hasNext();){const u=c.getNext(),l=u.key,f=u.value,p=Rg();f.forEach(_=>{if(!i.has(_)){const P=lg(t.get(_),n.get(_));P!==null&&p.set(_,P),i=i.add(_)}}),o.push(this.documentOverlayCache.saveOverlays(e,l,p))}return A.waitFor(o)}).next(()=>n)}recalculateAndSaveOverlaysForDocumentKeys(e,t){return this.remoteDocumentCache.getEntries(e,t).next(n=>this.recalculateAndSaveOverlays(e,n))}getDocumentsMatchingQuery(e,t,n,s){return _e(t)?this.getDocumentsMatchingPipeline(e,t,n,s):JE(t)?this.getDocumentsMatchingDocumentQuery(e,t.path):XE(t)?this.getDocumentsMatchingCollectionGroupQuery(e,t,n,s):this.getDocumentsMatchingCollectionQuery(e,t,n,s)}getNextDocuments(e,t,n,s){return this.remoteDocumentCache.getAllFromCollectionGroup(e,t,n,s).next(i=>{const o=s-i.size>0?this.documentOverlayCache.getOverlaysForCollectionGroup(e,t,n.largestBatchId,s-i.size):A.resolve(ft());let c=ys,u=i;return o.next(l=>A.forEach(l,(f,p)=>(c<p.largestBatchId&&(c=p.largestBatchId),i.get(f)?A.resolve():this.remoteDocumentCache.getEntry(e,f).next(_=>{u=u.insert(f,_)}))).next(()=>this.populateOverlays(e,l,i)).next(()=>this.computeViews(e,u,l,X())).next(f=>({batchId:c,changes:bg(f)})))})}getDocumentsMatchingDocumentQuery(e,t){return this.getDocument(e,new U(t)).next(n=>{let s=ir();return n.isFoundDocument()&&(s=s.insert(n.key,n)),s})}getDocumentsMatchingCollectionGroupQuery(e,t,n,s){const i=t.collectionGroup;let o=ir();return this.indexManager.getCollectionParents(e,i).next(c=>A.forEach(c,u=>{const l=function(p,_){return new ic(_,null,p.explicitOrderBy.slice(),p.filters.slice(),p.limit,p.limitType,p.startAt,p.endAt)}(t,u.child(i));return this.getDocumentsMatchingCollectionQuery(e,l,n,s).next(f=>{f.forEach((p,_)=>{o=o.insert(p,_)})})}).next(()=>o))}getDocumentsMatchingCollectionQuery(e,t,n,s){let i;return this.documentOverlayCache.getOverlaysForCollection(e,t.path,n.largestBatchId).next(o=>(i=o,this.remoteDocumentCache.getDocumentsMatchingQuery(e,t,n,i,s))).next(o=>this.retrieveMatchingLocalDocuments(i,o,c=>oc(t,c)))}getDocumentsMatchingPipeline(e,t,n,s){if(Zt(t)==="collection_group"){const i=$l(t);let o=ir();return this.indexManager.getCollectionParents(e,i).next(c=>A.forEach(c,u=>{const l=function(p,_){const P=p.stages.map(x=>x instanceof co?new ao(_.canonicalString(),{}):x);return new Be(p.serializer,P)}(t,u.child(i));return this.getDocumentsMatchingPipeline(e,l,n,s).next(f=>{f.forEach((p,_)=>{o=o.insert(p,_)})})}).next(()=>o))}{let i;return this.getOverlaysForPipeline(e,t,n.largestBatchId).next(o=>{switch(i=o,Zt(t)){case"collection":return this.remoteDocumentCache.getDocumentsMatchingQuery(e,t,n,i,s);case"documents":let c=X();for(const u of va(t))c=c.add(U.fromPath(u));return this.remoteDocumentCache.getEntries(e,c);case"database":return this.remoteDocumentCache.getAllEntries(e);default:throw new M("invalid-argument",`Invalid pipeline source to execute offline: ${en(t)}`)}}).next(o=>this.retrieveMatchingLocalDocuments(i,o,c=>Tc(t,c)))}}retrieveMatchingLocalDocuments(e,t,n){e.forEach((i,o)=>{const c=o.getKey();t.get(c)===null&&(t=t.insert(c,ge.newInvalidDocument(c)))});let s=ir();return t.forEach((i,o)=>{const c=e.get(i);c!==void 0&&hi(c.mutation,o,pt.empty(),ae.now()),n(o)&&(s=s.insert(i,o))}),s}getOverlaysForPipeline(e,t,n){switch(Zt(t)){case"collection":return this.documentOverlayCache.getOverlaysForCollection(e,re.fromString(lo(t)),n);case"collection_group":throw new M("invalid-argument",`Unexpected collection group pipeline: ${en(t)}`);case"documents":return this.documentOverlayCache.getOverlays(e,va(t).map(s=>U.fromPath(s)));case"database":return this.documentOverlayCache.getAllOverlays(e,n);default:throw new M("invalid-argument",`Failed to get overlays for pipeline: ${en(t)}`)}}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yb{constructor(e){this.serializer=e,this.co=new Map,this.lo=new Map}getBundleMetadata(e,t){return A.resolve(this.co.get(t))}saveBundleMetadata(e,t){return this.co.set(t.id,function(s){return{id:s.id,version:s.version,createTime:We(s.createTime)}}(t)),A.resolve()}getNamedQuery(e,t){return A.resolve(this.lo.get(t))}saveNamedQuery(e,t){return this.lo.set(t.name,function(s){return{name:s.name,query:D_(s.bundledQuery),readTime:We(s.readTime)}}(t)),A.resolve()}}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ib{constructor(){this.overlays=new de(U.comparator),this.Eo=new Map}getOverlay(e,t){return A.resolve(this.overlays.get(t))}getOverlays(e,t){const n=ft();return A.forEach(t,s=>this.getOverlay(e,s).next(i=>{i!==null&&n.set(s,i)})).next(()=>n)}getAllOverlays(e,t){const n=ft();return this.overlays.forEach((s,i)=>{i.largestBatchId>t&&n.set(s,i)}),A.resolve(n)}saveOverlays(e,t,n){return n.forEach((s,i)=>{this.Es(e,t,i)}),A.resolve()}removeOverlaysForBatchId(e,t,n){const s=this.Eo.get(n);return s!==void 0&&(s.forEach(i=>this.overlays=this.overlays.remove(i)),this.Eo.delete(n)),A.resolve()}getOverlaysForCollection(e,t,n){const s=ft(),i=t.length+1,o=new U(t.child("")),c=this.overlays.getIteratorFrom(o);for(;c.hasNext();){const u=c.getNext().value,l=u.getKey();if(!t.isPrefixOf(l.path))break;l.path.length===i&&u.largestBatchId>n&&s.set(u.getKey(),u)}return A.resolve(s)}getOverlaysForCollectionGroup(e,t,n,s){let i=new de((l,f)=>l-f);const o=this.overlays.getIterator();for(;o.hasNext();){const l=o.getNext().value;if(l.getKey().getCollectionGroup()===t&&l.largestBatchId>n){let f=i.get(l.largestBatchId);f===null&&(f=ft(),i=i.insert(l.largestBatchId,f)),f.set(l.getKey(),l)}}const c=ft(),u=i.getIterator();for(;u.hasNext()&&(u.getNext().value.forEach((l,f)=>c.set(l,f)),!(c.size()>=s)););return A.resolve(c)}Es(e,t,n){const s=this.overlays.get(n.key);if(s!==null){const o=this.Eo.get(s.largestBatchId).delete(n.key);this.Eo.set(s.largestBatchId,o)}this.overlays=this.overlays.insert(n.key,new nh(t,n));let i=this.Eo.get(t);i===void 0&&(i=X(),this.Eo.set(t,i)),this.Eo.set(t,i.add(n.key))}}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class wb{constructor(){this.sessionToken=le.EMPTY_BYTE_STRING}getSessionToken(e){return A.resolve(this.sessionToken)}setSessionToken(e,t){return this.sessionToken=t,A.resolve()}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ih{constructor(){this.ho=new ce(xe.To),this.Po=new ce(xe.Io)}isEmpty(){return this.ho.isEmpty()}addReference(e,t){const n=new xe(e,t);this.ho=this.ho.add(n),this.Po=this.Po.add(n)}Ro(e,t){e.forEach(n=>this.addReference(n,t))}removeReference(e,t){this.Ao(new xe(e,t))}Vo(e,t){e.forEach(n=>this.removeReference(n,t))}fo(e){const t=new U(new re([])),n=new xe(t,e),s=new xe(t,e+1),i=[];return this.Po.forEachInRange([n,s],o=>{this.Ao(o),i.push(o.key)}),i}mo(){this.ho.forEach(e=>this.Ao(e))}Ao(e){this.ho=this.ho.delete(e),this.Po=this.Po.delete(e)}po(e){const t=new U(new re([])),n=new xe(t,e),s=new xe(t,e+1);let i=X();return this.Po.forEachInRange([n,s],o=>{i=i.add(o.key)}),i}containsKey(e){const t=new xe(e,0),n=this.ho.firstAfterOrEqual(t);return n!==null&&e.isEqual(n.key)}}class xe{constructor(e,t){this.key=e,this.yo=t}static To(e,t){return U.comparator(e.key,t.key)||Q(e.yo,t.yo)}static Io(e,t){return Q(e.yo,t.yo)||U.comparator(e.key,t.key)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Tb{constructor(e,t){this.indexManager=e,this.referenceDelegate=t,this.mutationQueue=[],this.rs=1,this.wo=new ce(xe.To)}checkEmpty(e){return A.resolve(this.mutationQueue.length===0)}addMutationBatch(e,t,n,s){const i=this.rs;this.rs++,this.mutationQueue.length>0&&this.mutationQueue[this.mutationQueue.length-1];const o=new Yl(i,t,n,s);this.mutationQueue.push(o);for(const c of s)this.wo=this.wo.add(new xe(c.key,i)),this.indexManager.addToCollectionParentIndex(e,c.key.path.popLast());return A.resolve(o)}lookupMutationBatch(e,t){return A.resolve(this.bo(t))}getNextMutationBatchAfterBatchId(e,t){const n=t+1,s=this.So(n),i=s<0?0:s;return A.resolve(this.mutationQueue.length>i?this.mutationQueue[i]:null)}getHighestUnacknowledgedBatchId(){return A.resolve(this.mutationQueue.length===0?fr:this.rs-1)}getAllMutationBatches(e){return A.resolve(this.mutationQueue.slice())}getAllMutationBatchesAffectingDocumentKey(e,t){const n=new xe(t,0),s=new xe(t,Number.POSITIVE_INFINITY),i=[];return this.wo.forEachInRange([n,s],o=>{const c=this.bo(o.yo);i.push(c)}),A.resolve(i)}getAllMutationBatchesAffectingDocumentKeys(e,t){let n=new ce(Q);return t.forEach(s=>{const i=new xe(s,0),o=new xe(s,Number.POSITIVE_INFINITY);this.wo.forEachInRange([i,o],c=>{n=n.add(c.yo)})}),A.resolve(this.xo(n))}getAllMutationBatchesAffectingQuery(e,t){const n=t.path,s=n.length+1;let i=n;U.isDocumentKey(i)||(i=i.child(""));const o=new xe(new U(i),0);let c=new ce(Q);return this.wo.forEachWhile(u=>{const l=u.key.path;return!!n.isPrefixOf(l)&&(l.length===s&&(c=c.add(u.yo)),!0)},o),A.resolve(this.xo(c))}xo(e){const t=[];return e.forEach(n=>{const s=this.bo(n);s!==null&&t.push(s)}),t}removeMutationBatch(e,t){k(this.vo(t.batchId,"removed")===0,55003),this.mutationQueue.shift();let n=this.wo;return A.forEach(t.mutations,s=>{const i=new xe(s.key,t.batchId);return n=n.delete(i),this.referenceDelegate.markPotentiallyOrphaned(e,s.key)}).next(()=>{this.wo=n})}us(e){}containsKey(e,t){const n=new xe(t,0),s=this.wo.firstAfterOrEqual(n);return A.resolve(t.isEqual(s&&s.key))}performConsistencyCheck(e){return this.mutationQueue.length,A.resolve()}vo(e,t){return this.So(e)}So(e){return this.mutationQueue.length===0?0:e-this.mutationQueue[0].batchId}bo(e){const t=this.So(e);return t<0||t>=this.mutationQueue.length?null:this.mutationQueue[t]}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Eb{constructor(e){this.Do=e,this.docs=function(){return new de(U.comparator)}(),this.size=0}setIndexManager(e){this.indexManager=e}addEntry(e,t){const n=t.key,s=this.docs.get(n),i=s?s.size:0,o=this.Do(t);return this.docs=this.docs.insert(n,{document:t.mutableCopy(),size:o}),this.size+=o-i,this.indexManager.addToCollectionParentIndex(e,n.path.popLast())}removeEntry(e){const t=this.docs.get(e);t&&(this.docs=this.docs.remove(e),this.size-=t.size)}getEntry(e,t){const n=this.docs.get(t);return A.resolve(n?n.document.mutableCopy():ge.newInvalidDocument(t))}getEntries(e,t){let n=Ae();return t.forEach(s=>{const i=this.docs.get(s);n=n.insert(s,i?i.document.mutableCopy():ge.newInvalidDocument(s))}),A.resolve(n)}getAllEntries(e){let t=Ae();return this.docs.forEach((n,s)=>{t=t.insert(n,s.document)}),A.resolve(t)}getDocumentsMatchingQuery(e,t,n,s){let i,o;_e(t)?(i=re.fromString(lo(t)),o=f=>Tc(t,f)):(i=t.path,o=f=>oc(t,f));let c=Ae();const u=new U(i.child("__id-9223372036854775808__")),l=this.docs.getIteratorFrom(u);for(;l.hasNext();){const{key:f,value:{document:p}}=l.getNext();if(!i.isPrefixOf(f.path))break;f.path.length>i.length+1||vl(Tg(p),n)<=0||(s.has(p.key)||o(p))&&(c=c.insert(p.key,p.mutableCopy()))}return A.resolve(c)}getAllFromCollectionGroup(e,t,n,s){B(9500)}Co(e,t){return A.forEach(this.docs,n=>t(n))}newChangeBuffer(e){return new vb(this)}getSize(e){return A.resolve(this.size)}}class vb extends q_{constructor(e){super(),this.ao=e}applyChanges(e){const t=[];return this.changes.forEach((n,s)=>{s.isValidDocument()?t.push(this.ao.addEntry(e,s)):this.ao.removeEntry(n)}),A.waitFor(t)}getFromCache(e,t){return this.ao.getEntry(e,t)}getAllFromCache(e,t){return this.ao.getEntries(e,t)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ab{constructor(e){this.persistence=e,this.Fo=new dn(t=>mc(t),Ql),this.lastRemoteSnapshotVersion=j.min(),this.highestTargetId=0,this.Oo=0,this.Mo=new ih,this.targetCount=0,this.No=cn.W_()}forEachTarget(e,t){return this.Fo.forEach((n,s)=>t(s)),A.resolve()}getLastRemoteSnapshotVersion(e){return A.resolve(this.lastRemoteSnapshotVersion)}getHighestSequenceNumber(e){return A.resolve(this.Oo)}allocateTargetId(e){return this.highestTargetId=this.No.next(),A.resolve(this.highestTargetId)}setTargetsMetadata(e,t,n){return n&&(this.lastRemoteSnapshotVersion=n),t>this.Oo&&(this.Oo=t),A.resolve()}H_(e){this.Fo.set(e.target,e);const t=e.targetId;t>this.highestTargetId&&(this.No=new cn(t),this.highestTargetId=t),e.sequenceNumber>this.Oo&&(this.Oo=e.sequenceNumber)}addTargetData(e,t){return this.H_(t),this.targetCount+=1,A.resolve()}updateTargetData(e,t){return this.H_(t),A.resolve()}removeTargetData(e,t){return this.Fo.delete(t.target),this.Mo.fo(t.targetId),this.targetCount-=1,A.resolve()}removeTargets(e,t,n){let s=0;const i=[];return this.Fo.forEach((o,c)=>{c.sequenceNumber<=t&&n.get(c.targetId)===null&&(this.Fo.delete(o),i.push(this.removeMatchingKeysForTargetId(e,c.targetId)),s++)}),A.waitFor(i).next(()=>s)}getTargetCount(e){return A.resolve(this.targetCount)}getTargetData(e,t){const n=this.Fo.get(t)||null;return A.resolve(n)}addMatchingKeys(e,t,n){return this.Mo.Ro(t,n),A.resolve()}removeMatchingKeys(e,t,n){this.Mo.Vo(t,n);const s=this.persistence.referenceDelegate,i=[];return s&&t.forEach(o=>{i.push(s.markPotentiallyOrphaned(e,o))}),A.waitFor(i)}removeMatchingKeysForTargetId(e,t){return this.Mo.fo(t),A.resolve()}getMatchingKeysForTargetId(e,t){const n=this.Mo.po(t);return A.resolve(n)}containsKey(e,t){return A.resolve(this.Mo.containsKey(t))}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class oh{constructor(e,t){this.Bo={},this.overlays={},this.Lo=new Je(0),this.$o=!1,this.$o=!0,this.Uo=new wb,this.referenceDelegate=e(this),this.ko=new Ab(this),this.indexManager=new lb,this.remoteDocumentCache=function(s){return new Eb(s)}(n=>this.referenceDelegate.Qo(n)),this.serializer=new N_(t),this.qo=new yb(this.serializer)}start(){return Promise.resolve()}shutdown(){return this.$o=!1,Promise.resolve()}get started(){return this.$o}setDatabaseDeletedListener(){}setNetworkEnabled(){}getIndexManager(e){return this.indexManager}getDocumentOverlayCache(e){let t=this.overlays[e.toKey()];return t||(t=new Ib,this.overlays[e.toKey()]=t),t}getMutationQueue(e,t){let n=this.Bo[e.toKey()];return n||(n=new Tb(t,this.referenceDelegate),this.Bo[e.toKey()]=n),n}getGlobalsCache(){return this.Uo}getTargetCache(){return this.ko}getRemoteDocumentCache(){return this.remoteDocumentCache}getBundleCache(){return this.qo}runTransaction(e,t,n){N("MemoryPersistence","Starting transaction:",e);const s=new bb(this.Lo.next());return this.referenceDelegate.Ko(),n(s).next(i=>this.referenceDelegate.Wo(s).next(()=>i)).toPromise().then(i=>(s.raiseOnCommittedEvent(),i))}Go(e,t){return A.or(Object.values(this.Bo).map(n=>()=>n.containsKey(e,t)))}}class bb extends Wg{constructor(e){super(),this.currentSequenceNumber=e}}class Ec{constructor(e){this.persistence=e,this.jo=new ih,this.zo=null}static Ho(e){return new Ec(e)}get Jo(){if(this.zo)return this.zo;throw B(60996)}addReference(e,t,n){return this.jo.addReference(n,t),this.Jo.delete(n.toString()),A.resolve()}removeReference(e,t,n){return this.jo.removeReference(n,t),this.Jo.add(n.toString()),A.resolve()}markPotentiallyOrphaned(e,t){return this.Jo.add(t.toString()),A.resolve()}removeTarget(e,t){this.jo.fo(t.targetId).forEach(s=>this.Jo.add(s.toString()));const n=this.persistence.getTargetCache();return n.getMatchingKeysForTargetId(e,t.targetId).next(s=>{s.forEach(i=>this.Jo.add(i.toString()))}).next(()=>n.removeTargetData(e,t))}Ko(){this.zo=new Set}Wo(e){const t=this.persistence.getRemoteDocumentCache().newChangeBuffer();return A.forEach(this.Jo,n=>{const s=U.fromPath(n);return this.Yo(e,s).next(i=>{i||t.removeEntry(s,j.min())})}).next(()=>(this.zo=null,t.apply(e)))}updateLimboDocument(e,t){return this.Yo(e,t).next(n=>{n?this.Jo.delete(t.toString()):this.Jo.add(t.toString())})}Qo(e){return 0}Yo(e,t){return A.or([()=>A.resolve(this.jo.containsKey(t)),()=>this.persistence.getTargetCache().containsKey(e,t),()=>this.persistence.Go(e,t)])}}class Ca{constructor(e,t){this.persistence=e,this.Zo=new dn(n=>qe(n.path),(n,s)=>n.isEqual(s)),this.garbageCollector=Xg(this,t)}static Ho(e,t){return new Ca(e,t)}Ko(){}Wo(e){return A.resolve()}forEachTarget(e,t){return this.persistence.getTargetCache().forEachTarget(e,t)}Pi(e){const t=this.Y_(e);return this.persistence.getTargetCache().getTargetCount(e).next(n=>t.next(s=>n+s))}Y_(e){let t=0;return this.Ii(e,n=>{t++}).next(()=>t)}Ii(e,t){return A.forEach(this.Zo,(n,s)=>this.X_(e,n,s).next(i=>i?A.resolve():t(s)))}removeTargets(e,t,n){return this.persistence.getTargetCache().removeTargets(e,t,n)}removeOrphanedDocuments(e,t){let n=0;const s=this.persistence.getRemoteDocumentCache(),i=s.newChangeBuffer();return s.Co(e,o=>this.X_(e,o,t).next(c=>{c||(n++,i.removeEntry(o,j.min()))})).next(()=>i.apply(e)).next(()=>n)}markPotentiallyOrphaned(e,t){return this.Zo.set(t,e.currentSequenceNumber),A.resolve()}removeTarget(e,t){const n=t.withSequenceNumber(e.currentSequenceNumber);return this.persistence.getTargetCache().updateTargetData(e,n)}addReference(e,t,n){return this.Zo.set(n,e.currentSequenceNumber),A.resolve()}removeReference(e,t,n){return this.Zo.set(n,e.currentSequenceNumber),A.resolve()}updateLimboDocument(e,t){return this.Zo.set(t,e.currentSequenceNumber),A.resolve()}Qo(e){let t=e.key.toString().length;return e.isFoundDocument()&&(t+=pa(e.data.value)),t}X_(e,t,n){return A.or([()=>this.persistence.Go(e,t),()=>this.persistence.getTargetCache().containsKey(e,t),()=>{const s=this.Zo.get(t);return A.resolve(s!==void 0&&s>n)}])}getCacheSize(e){return this.persistence.getRemoteDocumentCache().getSize(e)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Rb{constructor(e){this.serializer=e}jr(e,t,n,s){const i=new cc("createOrUpgrade",t);n<1&&s>=1&&(function(u){u.createObjectStore(fo)}(e),function(u){u.createObjectStore(Gi,{keyPath:xA}),u.createObjectStore(Tt,{keyPath:$f,autoIncrement:!0}).createIndex(dr,jf,{unique:!0}),u.createObjectStore(Is)}(e),ap(e),function(u){u.createObjectStore(sr)}(e));let o=A.resolve();return n<3&&s>=3&&(n!==0&&(function(u){u.deleteObjectStore(Ts),u.deleteObjectStore(ws),u.deleteObjectStore(_r)}(e),ap(e)),o=o.next(()=>function(u){const l=u.store(_r),f={highestTargetId:0,highestListenSequenceNumber:0,lastRemoteSnapshotVersion:j.min().toTimestamp(),targetCount:0};return l.put(Pa,f)}(i))),n<4&&s>=4&&(n!==0&&(o=o.next(()=>function(u,l){return l.store(Tt).ti().next(p=>{u.deleteObjectStore(Tt),u.createObjectStore(Tt,{keyPath:$f,autoIncrement:!0}).createIndex(dr,jf,{unique:!0});const _=l.store(Tt),P=p.map(x=>_.put(x));return A.waitFor(P)})}(e,i))),o=o.next(()=>{(function(u){u.createObjectStore(Es,{keyPath:FA})})(e)})),n<5&&s>=5&&(o=o.next(()=>this.Xo(i))),n<6&&s>=6&&(o=o.next(()=>(function(u){u.createObjectStore(Ki)}(e),this.ea(i)))),n<7&&s>=7&&(o=o.next(()=>this.ta(i))),n<8&&s>=8&&(o=o.next(()=>this.na(e,i))),n<9&&s>=9&&(o=o.next(()=>{(function(u){u.objectStoreNames.contains("remoteDocumentChanges")&&u.deleteObjectStore("remoteDocumentChanges")})(e)})),n<10&&s>=10&&(o=o.next(()=>this.ra(i))),n<11&&s>=11&&(o=o.next(()=>{(function(u){u.createObjectStore(gc,{keyPath:BA})})(e),function(u){u.createObjectStore(_c,{keyPath:qA})}(e)})),n<12&&s>=12&&(o=o.next(()=>{(function(u){const l=u.createObjectStore(yc,{keyPath:WA});l.createIndex(ju,QA,{unique:!1}),l.createIndex(R_,YA,{unique:!1})})(e)})),n<13&&s>=13&&(o=o.next(()=>function(u){const l=u.createObjectStore(Ra,{keyPath:NA});l.createIndex(na,kA),l.createIndex(E_,DA)}(e)).next(()=>this.ia(e,i)).next(()=>e.deleteObjectStore(sr))),n<14&&s>=14&&(o=o.next(()=>this.sa(e,i))),n<15&&s>=15&&(o=o.next(()=>function(u){u.createObjectStore(Zl,{keyPath:$A,autoIncrement:!0}).createIndex($u,jA,{unique:!1}),u.createObjectStore(yi,{keyPath:zA}).createIndex(A_,GA,{unique:!1}),u.createObjectStore(Ii,{keyPath:KA}).createIndex(b_,HA,{unique:!1})}(e))),n<16&&s>=16&&(o=o.next(()=>{t.objectStore(yi).clear()}).next(()=>{t.objectStore(Ii).clear()})),n<17&&s>=17&&(o=o.next(()=>{(function(u){u.createObjectStore(eh,{keyPath:JA})})(e)})),n<18&&s>=18&&rm()&&(o=o.next(()=>{t.objectStore(yi).clear()}).next(()=>{t.objectStore(Ii).clear()})),o}ea(e){let t=0;return e.store(sr)._i((n,s)=>{t+=Sa(s)}).next(()=>{const n={byteSize:t};return e.store(Ki).put(qu,n)})}Xo(e){const t=e.store(Gi),n=e.store(Tt);return t.ti().next(s=>A.forEach(s,i=>{const o=IDBKeyRange.bound([i.userId,fr],[i.userId,i.lastAcknowledgedBatchId]);return n.ti(dr,o).next(c=>A.forEach(c,u=>{k(u.userId===i.userId,18650,"Cannot process batch from unexpected user",{batchId:u.batchId});const l=ar(this.serializer,u);return C_(e,i.userId,l).next(()=>{})}))}))}ta(e){const t=e.store(Ts),n=e.store(sr);return e.store(_r).get(Pa).next(s=>{const i=[];return n._i((o,c)=>{const u=new re(o),l=function(p){return[0,qe(p)]}(u);i.push(t.get(l).next(f=>f?A.resolve():(p=>t.put({targetId:0,path:qe(p),sequenceNumber:s.highestListenSequenceNumber}))(u)))}).next(()=>A.waitFor(i))})}na(e,t){e.createObjectStore(Hi,{keyPath:UA});const n=t.store(Hi),s=new sh,i=o=>{if(s.add(o)){const c=o.lastSegment(),u=o.popLast();return n.put({collectionId:c,parent:qe(u)})}};return t.store(sr)._i({si:!0},(o,c)=>{const u=new re(o);return i(u.popLast())}).next(()=>t.store(Is)._i({si:!0},([o,c,u],l)=>{const f=Ot(c);return i(f.popLast())}))}ra(e){const t=e.store(ws);return t._i((n,s)=>{const i=ci(this.serializer,s),o=k_(this.serializer,i);return t.put(o)})}ia(e,t){const n=t.store(sr),s=[];return n._i((i,o)=>{const c=t.store(Ra),u=function(p){return p.document?new U(re.fromString(p.document.name).popFirst(5)):p.noDocument?U.fromSegments(p.noDocument.path):p.unknownDocument?U.fromSegments(p.unknownDocument.path):B(36783)}(o).path.toArray(),l={prefixPath:u.slice(0,u.length-2),collectionGroup:u[u.length-2],documentId:u[u.length-1],readTime:o.readTime||[0,0],unknownDocument:o.unknownDocument,noDocument:o.noDocument,document:o.document,hasCommittedMutations:!!o.hasCommittedMutations};s.push(c.put(l))}).next(()=>A.waitFor(s))}sa(e,t){const n=t.store(Tt),s=$_(this.serializer),i=new oh(Ec.Ho,this.serializer.Xi);return n.ti().next(o=>{const c=new Map;return o.forEach(u=>{let l=c.get(u.userId)??X();ar(this.serializer,u).keys().forEach(f=>l=l.add(f)),c.set(u.userId,l)}),A.forEach(c,(u,l)=>{const f=new Ce(l),p=wc.ts(this.serializer,f),_=i.getIndexManager(f),P=Ic.ts(f,this.serializer,_,i.referenceDelegate);return new j_(s,P,p,_).recalculateAndSaveOverlaysForDocumentKeys(new zu(t,Je.Br),u).next()})})}}function ap(r){r.createObjectStore(Ts,{keyPath:LA}).createIndex(Xl,MA,{unique:!0}),r.createObjectStore(ws,{keyPath:"targetId"}).createIndex(v_,OA,{unique:!0}),r.createObjectStore(_r)}const En="IndexedDbPersistence",lu=18e5,hu=5e3,du="Failed to obtain exclusive access to the persistence layer. To allow shared access, multi-tab synchronization has to be enabled in all tabs. If you are using `experimentalForceOwningTab:true`, make sure that only one tab has persistence enabled at any given time.",Pb="main";class ah{constructor(e,t,n,s,i,o,c,u,l,f,p=18){if(this.allowTabSynchronization=e,this.persistenceKey=t,this.clientId=n,this.qn=i,this.window=o,this.document=c,this._a=l,this.oa=f,this.aa=p,this.Lo=null,this.$o=!1,this.isPrimary=!1,this.networkEnabled=!0,this.ua=null,this.inForeground=!1,this.ca=null,this.la=null,this.Ea=Number.NEGATIVE_INFINITY,this.ha=_=>Promise.resolve(),!ah.cn())throw new M(C.UNIMPLEMENTED,"This platform is either missing IndexedDB or is known to have an incomplete implementation. Offline persistence has been disabled.");this.referenceDelegate=new fb(this,s),this.Ta=t+Pb,this.serializer=new N_(u),this.Pa=new xn(this.Ta,this.aa,new Rb(this.serializer)),this.Uo=new sb,this.ko=new db(this.referenceDelegate,this.serializer),this.remoteDocumentCache=$_(this.serializer),this.qo=new rb,this.window&&this.window.localStorage?this.Ia=this.window.localStorage:(this.Ia=null,f===!1&&Ie(En,"LocalStorage is unavailable. As a result, persistence may not work reliably. In particular enablePersistence() could fail immediately after refreshing the page."))}start(){return this.Ra().then(()=>{if(!this.isPrimary&&!this.allowTabSynchronization)throw new M(C.FAILED_PRECONDITION,du);return this.Aa(),this.Va(),this.da(),this.runTransaction("getHighestListenSequenceNumber","readonly",e=>this.ko.getHighestSequenceNumber(e))}).then(e=>{this.Lo=new Je(e,this._a)}).then(()=>{this.$o=!0}).catch(e=>(this.Pa&&this.Pa.close(),Promise.reject(e)))}fa(e){return this.ha=async t=>{if(this.started)return e(t)},e(this.isPrimary)}setDatabaseDeletedListener(e){this.Pa.Hr(async t=>{t.newVersion===null&&await e()})}setNetworkEnabled(e){this.networkEnabled!==e&&(this.networkEnabled=e,this.qn.enqueueAndForget(async()=>{this.started&&await this.Ra()}))}Ra(){return this.runTransaction("updateClientMetadataAndTryBecomePrimary","readwrite",e=>zo(e).put({clientId:this.clientId,updateTimeMs:Date.now(),networkEnabled:this.networkEnabled,inForeground:this.inForeground}).next(()=>{if(this.isPrimary)return this.ma(e).next(t=>{t||(this.isPrimary=!1,this.qn.enqueueRetryable(()=>this.ha(!1)))})}).next(()=>this.pa(e)).next(t=>this.isPrimary&&!t?this.ga(e).next(()=>!1):!!t&&this.ya(e).next(()=>!0))).catch(e=>{if(Hn(e))return N(En,"Failed to extend owner lease: ",e),this.isPrimary;if(!this.allowTabSynchronization)throw e;return N(En,"Releasing owner lease after error during lease refresh",e),!1}).then(e=>{this.isPrimary!==e&&this.qn.enqueueRetryable(()=>this.ha(e)),this.isPrimary=e})}ma(e){return ri(e).get($r).next(t=>A.resolve(this.wa(t)))}ba(e){return zo(e).delete(this.clientId)}async Sa(){if(this.isPrimary&&!this.xa(this.Ea,lu)){this.Ea=Date.now();const e=await this.runTransaction("maybeGarbageCollectMultiClientState","readwrite-primary",t=>{const n=Pe(t,Es);return n.ti().next(s=>{const i=this.va(s,lu),o=s.filter(c=>i.indexOf(c)===-1);return A.forEach(o,c=>n.delete(c.clientId)).next(()=>o)})}).catch(()=>[]);if(this.Ia)for(const t of e)this.Ia.removeItem(this.Da(t.clientId))}}da(){this.la=this.qn.enqueueAfterDelay("client_metadata_refresh",4e3,()=>this.Ra().then(()=>this.Sa()).then(()=>this.da()))}wa(e){return!!e&&e.ownerId===this.clientId}pa(e){return this.oa?A.resolve(!0):ri(e).get($r).next(t=>{if(t!==null&&this.xa(t.leaseTimestampMs,hu)&&!this.Ca(t.ownerId)){if(this.wa(t)&&this.networkEnabled)return!0;if(!this.wa(t)){if(!t.allowTabSynchronization)throw new M(C.FAILED_PRECONDITION,du);return!1}}return!(!this.networkEnabled||!this.inForeground)||zo(e).ti().next(n=>this.va(n,hu).find(s=>{if(this.clientId!==s.clientId){const i=!this.networkEnabled&&s.networkEnabled,o=!this.inForeground&&s.inForeground,c=this.networkEnabled===s.networkEnabled;if(i||o&&c)return!0}return!1})===void 0)}).next(t=>(this.isPrimary!==t&&N(En,`Client ${t?"is":"is not"} eligible for a primary lease.`),t))}async shutdown(){this.$o=!1,this.Fa(),this.la&&(this.la.cancel(),this.la=null),this.Oa(),this.Ma(),await this.Pa.runTransaction("shutdown","readwrite",[fo,Es],e=>{const t=new zu(e,Je.Br);return this.ga(t).next(()=>this.ba(t))}),this.Pa.close(),this.Na()}va(e,t){return e.filter(n=>this.xa(n.updateTimeMs,t)&&!this.Ca(n.clientId))}Ba(){return this.runTransaction("getActiveClients","readonly",e=>zo(e).ti().next(t=>this.va(t,lu).map(n=>n.clientId)))}get started(){return this.$o}getGlobalsCache(){return this.Uo}getMutationQueue(e,t){return Ic.ts(e,this.serializer,t,this.referenceDelegate)}getTargetCache(){return this.ko}getRemoteDocumentCache(){return this.remoteDocumentCache}getIndexManager(e){return new hb(e,this.serializer.Xi.databaseId)}getDocumentOverlayCache(e){return wc.ts(this.serializer,e)}getBundleCache(){return this.qo}runTransaction(e,t,n){N(En,"Starting transaction:",e);const s=t==="readonly"?"readonly":"readwrite",i=function(u){return u===18?eb:u===17?x_:u===16?ZA:u===15?th:u===14?V_:u===13?S_:u===12?XA:u===11?P_:void B(60245)}(this.aa);let o;return this.Pa.runTransaction(e,s,i,c=>(o=new zu(c,this.Lo?this.Lo.next():Je.Br),t==="readwrite-primary"?this.ma(o).next(u=>!!u||this.pa(o)).next(u=>{if(!u)throw Ie(`Failed to obtain primary lease for action '${e}'.`),this.isPrimary=!1,this.qn.enqueueRetryable(()=>this.ha(!1)),new M(C.FAILED_PRECONDITION,Hg);return n(o)}).next(u=>this.ya(o).next(()=>u)):this.La(o).next(()=>n(o)))).then(c=>(o.raiseOnCommittedEvent(),c))}La(e){return ri(e).get($r).next(t=>{if(t!==null&&this.xa(t.leaseTimestampMs,hu)&&!this.Ca(t.ownerId)&&!this.wa(t)&&!(this.oa||this.allowTabSynchronization&&t.allowTabSynchronization))throw new M(C.FAILED_PRECONDITION,du)})}ya(e){const t={ownerId:this.clientId,allowTabSynchronization:this.allowTabSynchronization,leaseTimestampMs:Date.now()};return ri(e).put($r,t)}static cn(){return xn.cn()}ga(e){const t=ri(e);return t.get($r).next(n=>this.wa(n)?(N(En,"Releasing primary lease."),t.delete($r)):A.resolve())}xa(e,t){const n=Date.now();return!(e<n-t)&&(!(e>n)||(Ie(`Detected an update time that is in the future: ${e} > ${n}`),!1))}Aa(){this.document!==null&&typeof this.document.addEventListener=="function"&&(this.ca=()=>{this.qn.enqueueAndForget(()=>(this.inForeground=this.document.visibilityState==="visible",this.Ra()))},this.document.addEventListener("visibilitychange",this.ca),this.inForeground=this.document.visibilityState==="visible")}Oa(){this.ca&&(this.document.removeEventListener("visibilitychange",this.ca),this.ca=null)}Va(){typeof this.window?.addEventListener=="function"&&(this.ua=()=>{this.Fa();const e=/(?:Version|Mobile)\/1[456]/;nm()&&(navigator.appVersion.match(e)||navigator.userAgent.match(e))&&this.qn.enterRestrictedMode(!0),this.qn.enqueueAndForget(()=>this.shutdown())},this.window.addEventListener("pagehide",this.ua))}Ma(){this.ua&&(this.window.removeEventListener("pagehide",this.ua),this.ua=null)}Ca(e){try{const t=this.Ia?.getItem(this.Da(e))!==null;return N(En,`Client '${e}' ${t?"is":"is not"} zombied in LocalStorage`),t}catch(t){return Ie(En,"Failed to get zombied client id.",t),!1}}Fa(){if(this.Ia)try{this.Ia.setItem(this.Da(this.clientId),String(Date.now()))}catch(e){Ie("Failed to set zombie client id.",e)}}Na(){if(this.Ia)try{this.Ia.removeItem(this.Da(this.clientId))}catch{}}Da(e){return`firestore_zombie_${this.persistenceKey}_${e}`}}function ri(r){return Pe(r,fo)}function zo(r){return Pe(r,Es)}function z_(r,e){let t=r.projectId;return r.isDefaultDatabase||(t+="."+r.database),"firestore/"+e+"/"+t+"/"}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ch{constructor(e,t,n,s){this.targetId=e,this.fromCache=t,this.$a=n,this.Ua=s}static ka(e,t){let n=X(),s=X();for(const i of t.docChanges)switch(i.type){case 0:n=n.add(i.doc.key);break;case 1:s=s.add(i.doc.key)}return new ch(e,t.fromCache,n,s)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Sb(r,e){return U.comparator(r.key,e.key)}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Vb{constructor(){this._documentReadCount=0}get documentReadCount(){return this._documentReadCount}incrementDocumentReadCount(e){this._documentReadCount+=e}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class G_{constructor(){this.Qa=!1,this.qa=!1,this.Ka=100,this.Wa=function(){return nm()?8:Qg(Re())>0?6:4}()}initialize(e,t){this.Ga=e,this.indexManager=t,this.Qa=!0}getDocumentsMatchingQuery(e,t,n,s){const i={result:null};return this.ja(e,t).next(o=>{i.result=o}).next(()=>{if(!i.result)return this.za(e,t,s,n).next(o=>{i.result=o})}).next(()=>{if(i.result)return;const o=new Vb;return this.Ha(e,t,o).next(c=>{if(i.result=c,this.qa)return this.Ja(e,t,o,c.size)})}).next(()=>i.result)}Ja(e,t,n,s){return _e(t)?A.resolve():n.documentReadCount<this.Ka?(Wr()<=ne.DEBUG&&N("QueryEngine","SDK will not create cache indexes for query:",fi(t),"since it only creates cache indexes for collection contains","more than or equal to",this.Ka,"documents"),A.resolve()):(Wr()<=ne.DEBUG&&N("QueryEngine","Query:",fi(t),"scans",n.documentReadCount,"local documents and returns",s,"documents as results."),n.documentReadCount>this.Wa*s?(Wr()<=ne.DEBUG&&N("QueryEngine","The SDK decides to create cache indexes for query:",fi(t),"as using cache indexes may help improve performance."),this.indexManager.createTargetIndexes(e,ct(t))):A.resolve())}ja(e,t){if(_e(t))return A.resolve(null);let n=t;if(Ef(n))return A.resolve(null);let s=ct(n);return this.indexManager.getIndexType(e,s).next(i=>i===0?null:(n.limit!==null&&i===1&&(n=Du(n,null,"F"),s=ct(n)),this.indexManager.getDocumentsMatchingTarget(e,s).next(o=>{const c=X(...o);return this.Ga.getDocuments(e,c).next(u=>this.indexManager.getMinOffset(e,s).next(l=>{const f=this.Ya(n,u);return this.Za(n,f,c,l.readTime)?this.ja(e,Du(n,null,"F")):this.Xa(e,f,n,l)}))})))}za(e,t,n,s){return(_e(t)?function(o){for(const c of o.stages){if(c instanceof Un||c instanceof Ff)return!1;if(c instanceof uo){if(c.condition instanceof a_&&c.condition._expr.name==="exists"&&c.condition._expr.params[0]instanceof Or&&c.condition._expr.params[0].fieldName===xt)continue;return!1}}return!0}(t):Ef(t))||s.isEqual(j.min())?A.resolve(null):this.Ga.getDocuments(e,n).next(i=>{const o=this.Ya(t,i);return this.Za(t,o,n,s)?A.resolve(null):(Wr()<=ne.DEBUG&&N("QueryEngine","Re-using previous result from %s to execute query: %s",s.toString(),Bf(t)),this.Xa(e,o,t,wg(s,ys)).next(c=>c))})}Ya(e,t){let n,s;return _e(e)?(n=new ce(Sb),s=i=>Tc(e,i)):(n=new ce(Rl(e)),s=i=>oc(e,i)),t.forEach((i,o)=>{s(o)&&(n=n.add(o))}),n}Za(e,t,n,s){if(_e(e))return function(c){return c.stages.some(u=>u instanceof Un||u instanceof Ff)}(e);if(e.limit===null)return!1;if(n.size!==t.size)return!0;const i=e.limitType==="F"?t.last():t.first();return!!i&&(i.hasPendingWrites||i.version.compareTo(s)>0)}Ha(e,t,n){return Wr()<=ne.DEBUG&&N("QueryEngine","Using full collection scan to execute query:",Bf(t)),this.Ga.getDocumentsMatchingQuery(e,t,ut.min(),n)}Xa(e,t,n,s){return this.Ga.getDocumentsMatchingQuery(e,n,s).next(i=>(t.forEach(o=>{i=i.insert(o.key,o)}),i))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const uh="LocalStore",xb=3e8;class Cb{constructor(e,t,n,s){this.persistence=e,this.eu=t,this.serializer=s,this.tu=new de(Q),this.nu=new dn(i=>mc(i),Ql),this.ru=new Map,this.iu=e.getRemoteDocumentCache(),this.ko=e.getTargetCache(),this.qo=e.getBundleCache(),this.su(n)}su(e){this.documentOverlayCache=this.persistence.getDocumentOverlayCache(e),this.indexManager=this.persistence.getIndexManager(e),this.mutationQueue=this.persistence.getMutationQueue(e,this.indexManager),this.localDocuments=new j_(this.iu,this.mutationQueue,this.documentOverlayCache,this.indexManager),this.iu.setIndexManager(this.indexManager),this.eu.initialize(this.localDocuments,this.indexManager)}collectGarbage(e){return this.persistence.runTransaction("Collect garbage","readwrite-primary",t=>e.collect(t,this.tu))}}function K_(r,e,t,n){return new Cb(r,e,t,n)}async function H_(r,e){const t=q(r);return await t.persistence.runTransaction("Handle user change","readonly",n=>{let s;return t.mutationQueue.getAllMutationBatches(n).next(i=>(s=i,t.su(e),t.mutationQueue.getAllMutationBatches(n))).next(i=>{const o=[],c=[];let u=X();for(const l of s){o.push(l.batchId);for(const f of l.mutations)u=u.add(f.key)}for(const l of i){c.push(l.batchId);for(const f of l.mutations)u=u.add(f.key)}return t.localDocuments.getDocuments(n,u).next(l=>({_u:l,removedBatchIds:o,addedBatchIds:c}))})})}function Nb(r,e){const t=q(r);return t.persistence.runTransaction("Acknowledge batch","readwrite-primary",n=>{const s=e.batch.keys(),i=t.iu.newChangeBuffer({trackRemovals:!0});return function(c,u,l,f){const p=l.batch,_=p.keys();let P=A.resolve();return _.forEach(x=>{P=P.next(()=>f.getEntry(u,x)).next(O=>{const D=l.docVersions.get(x);k(D!==null,48541),O.version.compareTo(D)<0&&(p.applyToRemoteDocument(O,l),O.isValidDocument()&&(O.setReadTime(l.commitVersion),f.addEntry(O)))})}),P.next(()=>c.mutationQueue.removeMutationBatch(u,p))}(t,n,e,i).next(()=>i.apply(n)).next(()=>t.mutationQueue.performConsistencyCheck(n)).next(()=>t.documentOverlayCache.removeOverlaysForBatchId(n,s,e.batch.batchId)).next(()=>t.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(n,function(c){let u=X();for(let l=0;l<c.mutationResults.length;++l)c.mutationResults[l].transformResults.length>0&&(u=u.add(c.batch.mutations[l].key));return u}(e))).next(()=>t.localDocuments.getDocuments(n,s))})}function W_(r){const e=q(r);return e.persistence.runTransaction("Get last remote snapshot version","readonly",t=>e.ko.getLastRemoteSnapshotVersion(t))}function kb(r,e){const t=q(r),n=e.snapshotVersion;let s=t.tu;return t.persistence.runTransaction("Apply remote event","readwrite-primary",i=>{const o=t.iu.newChangeBuffer({trackRemovals:!0});s=t.tu;const c=[];e.targetChanges.forEach((f,p)=>{const _=s.get(p);if(!_)return;c.push(t.ko.removeMatchingKeys(i,f.removedDocuments,p).next(()=>t.ko.addMatchingKeys(i,f.addedDocuments,p)));let P=_.withSequenceNumber(i.currentSequenceNumber);e.targetMismatches.get(p)!==null?P=P.withResumeToken(le.EMPTY_BYTE_STRING,j.min()).withLastLimboFreeSnapshotVersion(j.min()):f.resumeToken.approximateByteSize()>0&&(P=P.withResumeToken(f.resumeToken,n)),s=s.insert(p,P),function(O,D,K){return O.resumeToken.approximateByteSize()===0||D.snapshotVersion.toMicroseconds()-O.snapshotVersion.toMicroseconds()>=xb?!0:K.addedDocuments.size+K.modifiedDocuments.size+K.removedDocuments.size>0}(_,P,f)&&c.push(t.ko.updateTargetData(i,P))});let u=Ae(),l=X();if(e.documentUpdates.forEach(f=>{e.resolvedLimboDocuments.has(f)&&c.push(t.persistence.referenceDelegate.updateLimboDocument(i,f))}),c.push(Db(i,o,e.documentUpdates).next(f=>{u=f.ou,l=f.au})),!n.isEqual(j.min())){const f=t.ko.getLastRemoteSnapshotVersion(i).next(p=>t.ko.setTargetsMetadata(i,i.currentSequenceNumber,n));c.push(f)}return A.waitFor(c).next(()=>o.apply(i)).next(()=>t.localDocuments.getLocalViewOfDocuments(i,u,l)).next(()=>u)}).then(i=>(t.tu=s,i))}function Db(r,e,t){let n=X(),s=X();return t.forEach(i=>n=n.add(i)),e.getEntries(r,n).next(i=>{let o=Ae();return t.forEach((c,u)=>{const l=i.get(c);u.isFoundDocument()!==l.isFoundDocument()&&(s=s.add(c)),u.isNoDocument()&&u.version.isEqual(j.min())?(e.removeEntry(c,u.readTime),o=o.insert(c,u)):!l.isValidDocument()||u.version.compareTo(l.version)>0||u.version.compareTo(l.version)===0&&l.hasPendingWrites?(e.addEntry(u),o=o.insert(c,u)):N(uh,"Ignoring outdated watch update for ",c,". Current version:",l.version," Watch version:",u.version)}),{ou:o,au:s}})}function Ob(r,e){const t=q(r);return t.persistence.runTransaction("Get next mutation batch","readonly",n=>(e===void 0&&(e=fr),t.mutationQueue.getNextMutationBatchAfterBatchId(n,e)))}function Na(r,e){const t=q(r);return t.persistence.runTransaction("Allocate target","readwrite",n=>{let s;return t.ko.getTargetData(n,e).next(i=>i?(s=i,A.resolve(s)):t.ko.allocateTargetId(n).next(o=>(s=new Lt(e,o,"TargetPurposeListen",n.currentSequenceNumber),t.ko.addTargetData(n,s).next(()=>s))))}).then(n=>{const s=t.tu.get(n.targetId);return(s===null||n.snapshotVersion.compareTo(s.snapshotVersion)>0)&&(t.tu=t.tu.insert(n.targetId,n),t.nu.set(e,n.targetId)),n})}async function vs(r,e,t){const n=q(r),s=n.tu.get(e),i=t?"readwrite":"readwrite-primary";try{t||await n.persistence.runTransaction("Release target",i,o=>n.persistence.referenceDelegate.removeTarget(o,s))}catch(o){if(!Hn(o))throw o;N(uh,`Failed to update sequence numbers for target ${e}: ${o}`)}n.tu=n.tu.remove(e),n.nu.delete(s.target)}function Yu(r,e,t){const n=q(r);let s=j.min(),i=X();return n.persistence.runTransaction("Execute query","readwrite",o=>function(u,l,f){const p=q(u),_=p.nu.get(f);return _!==void 0?A.resolve(p.tu.get(_)):p.ko.getTargetData(l,f)}(n,o,_e(e)?e:ct(e)).next(c=>{if(c)return s=c.lastLimboFreeSnapshotVersion,n.ko.getMatchingKeysForTargetId(o,c.targetId).next(u=>{i=u})}).next(()=>n.eu.getDocumentsMatchingQuery(o,e,t?s:j.min(),t?i:X())).next(c=>(Y_(n,c),{documents:c,uu:i})))}function Q_(r,e){const t=q(r),n=q(t.ko),s=t.tu.get(e);return s?Promise.resolve(s.target??null):t.persistence.runTransaction("Get target data","readonly",i=>n.Mt(i,e).next(o=>o?.target??null))}function Ju(r,e){const t=q(r),n=t.ru.get(e)||j.min();return t.persistence.runTransaction("Get new document changes","readonly",s=>t.iu.getAllFromCollectionGroup(s,e,wg(n,ys),Number.MAX_SAFE_INTEGER)).then(s=>(Y_(t,s),s))}function Y_(r,e){e.forEach((t,n)=>{const s=n.key.getCollectionGroup(),i=r.ru.get(s)||j.min();n.readTime.compareTo(i)>0&&r.ru.set(s,n.readTime)})}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Lb{constructor(e,t){this.asyncQueue=e,this.onlineStateHandler=t,this.state="Unknown",this.Pu=0,this.Iu=null,this.Ru=!0}Au(){this.Pu===0&&(this.Vu("Unknown"),this.Iu=this.asyncQueue.enqueueAfterDelay("online_state_timeout",1e4,()=>(this.Iu=null,this.du("Backend didn't respond within 10 seconds."),this.Vu("Offline"),Promise.resolve())))}fu(e){this.state==="Online"?this.Vu("Unknown"):(this.Pu++,this.Pu>=1&&(this.mu(),this.du(`Connection failed 1 times. Most recent error: ${e.toString()}`),this.Vu("Offline")))}set(e){this.mu(),this.Pu=0,e==="Online"&&(this.Ru=!1),this.Vu(e)}Vu(e){e!==this.state&&(this.state=e,this.onlineStateHandler(e))}du(e){const t=`Could not reach Cloud Firestore backend. ${e}
This typically indicates that your device does not have a healthy Internet connection at the moment. The client will operate in offline mode until it is able to successfully connect to the backend.`;this.Ru?(Ie(t),this.Ru=!1):N("OnlineStateTracker",t)}mu(){this.Iu!==null&&(this.Iu.cancel(),this.Iu=null)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const jt="RemoteStore";class Mb{constructor(e,t,n,s,i){this.localStore=e,this.datastore=t,this.asyncQueue=n,this.remoteSyncer={},this.pu=[],this.gu=new Map,this.yu=new Map,this.wu=new Map,this.bu=new cn(1e3),this.Su=new cn(1001),this.xu=new Set,this.vu=[],this.Du=i,this.Du.tn(o=>{n.enqueueAndForget(async()=>{Mr(this)&&(N(jt,"Restarting streams for network reachability change."),await async function(u){const l=q(u);l.xu.add(4),await po(l),l.Cu.set("Unknown"),l.xu.delete(4),await vc(l)}(this))})}),this.Cu=new Lb(n,s)}}async function vc(r){if(Mr(r))for(const e of r.vu)await e(!0)}async function po(r){for(const e of r.vu)await e(!1)}function Xu(r,e){return r.yu.get(e)||void 0}function Ac(r,e){const t=q(r),n=Xu(t,e.targetId);if(n!==void 0&&t.gu.has(n))return;const s=function(c,u){const l=Xu(c,u);l!==void 0&&c.wu.delete(l);const f=function(_,P){return P%2!=0?_.Su.next():_.bu.next()}(c,u);return c.yu.set(u,f),c.wu.set(f,u),f}(t,e.targetId);N(jt,"remoteStoreListen mapping SDK target ID to remote",e.targetId,s);const i=new Lt(e.target,s,e.purpose,e.sequenceNumber,e.snapshotVersion,e.lastLimboFreeSnapshotVersion,e.resumeToken);t.gu.set(s,i),dh(t)?hh(t):ks(t).ur()&&lh(t,i)}function As(r,e){const t=q(r),n=ks(t),s=Xu(t,e);N(jt,"remoteStoreUnlisten removing mapping of SDK target ID to remote",e,s),t.gu.delete(s),t.yu.delete(e),t.wu.delete(s),n.ur()&&J_(t,s),t.gu.size===0&&(n.ur()?n.Er():Mr(t)&&t.Cu.set("Unknown"))}function lh(r,e){if(r.Fu.rt(e.targetId),e.resumeToken.approximateByteSize()>0||e.snapshotVersion.compareTo(j.min())>0){const t=r.wu.get(e.targetId);if(t===void 0)return void N(jt,"SDK target ID not found for remote ID: "+e.targetId);const n=r.remoteSyncer.getRemoteKeysForTarget(t).size;e=e.withExpectedCount(n)}ks(r).yr(e)}function J_(r,e){r.Fu.rt(e),ks(r).wr(e)}function hh(r){r.Fu=new l0({getRemoteKeysForTarget:e=>{const t=r.wu.get(e);return t!==void 0?r.remoteSyncer.getRemoteKeysForTarget(t):X()},Mt:e=>r.gu.get(e)||null,xt:()=>r.datastore.serializer.databaseId}),ks(r).start(),r.Cu.Au()}function dh(r){return Mr(r)&&!ks(r).ar()&&r.gu.size>0}function Mr(r){return q(r).xu.size===0}function X_(r){r.Fu=void 0}async function Ub(r){r.Cu.set("Online")}async function Fb(r){r.gu.forEach((e,t)=>{lh(r,e)})}async function Bb(r,e){X_(r),dh(r)?(r.Cu.fu(e),hh(r)):r.Cu.set("Unknown")}async function qb(r,e,t){if(r.Cu.set("Online"),e instanceof Sg&&e.state===2&&e.cause)try{await async function(s,i){const o=i.cause;for(const c of i.targetIds){if(s.gu.has(c)){const u=s.wu.get(c);u!==void 0&&(await s.remoteSyncer.rejectListen(u,o),s.yu.delete(u),s.wu.delete(c)),s.gu.delete(c)}s.Fu.removeTarget(c)}}(r,e)}catch(n){N(jt,"Failed to remove targets %s: %s ",e.targetIds.join(","),n),await ka(r,n)}else if(e instanceof Xo?r.Fu.Tt(e):e instanceof Pg?r.Fu.ft(e):r.Fu.Rt(e),!t.isEqual(j.min()))try{const n=await W_(r.localStore);t.compareTo(n)>=0&&await function(i,o){const c=i.Fu.Dt(o);c.targetChanges.forEach((l,f)=>{if(l.resumeToken.approximateByteSize()>0){const p=i.gu.get(f);p&&i.gu.set(f,p.withResumeToken(l.resumeToken,o))}}),c.targetMismatches.forEach((l,f)=>{const p=i.gu.get(l);if(!p)return;i.gu.set(l,p.withResumeToken(le.EMPTY_BYTE_STRING,p.snapshotVersion)),J_(i,l);const _=new Lt(p.target,l,f,p.sequenceNumber);lh(i,_)});const u=function(f,p){const _=new Map;p.targetChanges.forEach((x,O)=>{const D=f.wu.get(O);D!==void 0&&_.set(D,x)});let P=new de(Q);return p.targetMismatches.forEach((x,O)=>{const D=f.wu.get(x);D!==void 0&&(P=P.insert(D,O))}),new Vs(p.snapshotVersion,_,P,p.documentUpdates,p.augmentedDocumentUpdates,p.resolvedLimboDocuments)}(i,c);return i.remoteSyncer.applyRemoteEvent(u)}(r,t)}catch(n){N(jt,"Failed to raise snapshot:",n),await ka(r,n)}}async function ka(r,e,t){if(!Hn(e))throw e;r.xu.add(1),await po(r),r.Cu.set("Offline"),t||(t=()=>W_(r.localStore)),r.asyncQueue.enqueueRetryable(async()=>{N(jt,"Retrying IndexedDB access"),await t(),r.xu.delete(1),await vc(r)})}function Z_(r,e){return e().catch(t=>ka(r,t,e))}async function Ns(r){const e=q(r),t=Bn(e);let n=e.pu.length>0?e.pu[e.pu.length-1].batchId:fr;for(;$b(e);)try{const s=await Ob(e.localStore,n);if(s===null){e.pu.length===0&&t.Er();break}n=s.batchId,jb(e,s)}catch(s){await ka(e,s)}ey(e)&&ty(e)}function $b(r){return Mr(r)&&r.pu.length<10}function jb(r,e){r.pu.push(e);const t=Bn(r);t.ur()&&t.br&&t.Sr(e.mutations)}function ey(r){return Mr(r)&&!Bn(r).ar()&&r.pu.length>0}function ty(r){Bn(r).start()}async function zb(r){Bn(r).Cr()}async function Gb(r){const e=Bn(r);for(const t of r.pu)e.Sr(t.mutations)}async function Kb(r,e,t){const n=r.pu.shift(),s=Jl.from(n,e,t);await Z_(r,()=>r.remoteSyncer.applySuccessfulWrite(s)),await Ns(r)}async function Hb(r,e){e&&Bn(r).br&&await async function(n,s){if(function(o){return r0(o)&&o!==C.ABORTED}(s.code)){const i=n.pu.shift();Bn(n).lr(),await Z_(n,()=>n.remoteSyncer.rejectFailedWrite(i.batchId,s)),await Ns(n)}}(r,e),ey(r)&&ty(r)}async function cp(r,e){const t=q(r);t.asyncQueue.verifyOperationInProgress(),N(jt,"RemoteStore received new credentials");const n=Mr(t);t.xu.add(3),await po(t),n&&t.Cu.set("Unknown"),await t.remoteSyncer.handleCredentialChange(e),t.xu.delete(3),await vc(t)}async function Zu(r,e){const t=q(r);e?(t.xu.delete(2),await vc(t)):e||(t.xu.add(2),await po(t),t.Cu.set("Unknown"))}function ks(r){return r.Ou||(r.Ou=function(t,n,s){const i=q(t);return i.Or(),new O0(n,i.connection,i.authCredentials,i.appCheckCredentials,i.serializer,s)}(r.datastore,r.asyncQueue,{pn:Ub.bind(null,r),yn:Fb.bind(null,r),bn:Bb.bind(null,r),gr:qb.bind(null,r)}),r.vu.push(async e=>{e?(r.Ou.lr(),dh(r)?hh(r):r.Cu.set("Unknown")):(await r.Ou.stop(),X_(r))})),r.Ou}function Bn(r){return r.Mu||(r.Mu=function(t,n,s){const i=q(t);return i.Or(),new L0(n,i.connection,i.authCredentials,i.appCheckCredentials,i.serializer,s)}(r.datastore,r.asyncQueue,{pn:()=>Promise.resolve(),yn:zb.bind(null,r),bn:Hb.bind(null,r),vr:Gb.bind(null,r),Dr:Kb.bind(null,r)}),r.vu.push(async e=>{e?(r.Mu.lr(),await Ns(r)):(await r.Mu.stop(),r.pu.length>0&&(N(jt,`Stopping write stream with ${r.pu.length} pending writes`),r.pu=[]))})),r.Mu}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class fh{constructor(e){this.observer=e,this.muted=!1}next(e){this.muted||this.observer.next&&this.Nu(this.observer.next,e)}error(e){this.muted||(this.observer.error?this.Nu(this.observer.error,e):Ie("Uncaught Error in snapshot listener:",e.toString()))}Bu(){this.muted=!0}Nu(e,t){setTimeout(()=>{this.muted||e(t)},0)}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ph{constructor(e,t,n,s,i){this.asyncQueue=e,this.timerId=t,this.targetTimeMs=n,this.op=s,this.removalCallback=i,this.deferred=new Ut,this.then=this.deferred.promise.then.bind(this.deferred.promise),this.deferred.promise.catch(o=>{})}get promise(){return this.deferred.promise}static createAndSchedule(e,t,n,s,i){const o=Date.now()+n,c=new ph(e,t,o,s,i);return c.start(n),c}start(e){this.timerHandle=setTimeout(()=>this.handleDelayElapsed(),e)}skipDelay(){return this.handleDelayElapsed()}cancel(e){this.timerHandle!==null&&(this.clearTimeout(),this.deferred.reject(new M(C.CANCELLED,"Operation cancelled"+(e?": "+e:""))))}handleDelayElapsed(){this.asyncQueue.enqueueAndForget(()=>this.timerHandle!==null?(this.clearTimeout(),this.op().then(e=>this.deferred.resolve(e))):Promise.resolve())}clearTimeout(){this.timerHandle!==null&&(this.removalCallback(this),clearTimeout(this.timerHandle),this.timerHandle=null)}}function mh(r,e){if(Ie("AsyncQueue",`${e}: ${r}`),Hn(r))return new M(C.UNAVAILABLE,`${e}: ${r}`);throw r}const wi="IndexBackfiller";class Wb{constructor(e,t){this.asyncQueue=e,this.zu=t,this.task=null}start(){this.Hu(15e3)}stop(){this.task&&(this.task.cancel(),this.task=null)}get started(){return this.task!==null}Hu(e){N(wi,`Scheduled in ${e}ms`),this.task=this.asyncQueue.enqueueAfterDelay("index_backfill",e,async()=>{this.task=null;try{const t=await this.zu.Ju();N(wi,`Documents written: ${t}`)}catch(t){Hn(t)?N(wi,"Ignoring IndexedDB error during index backfill: ",t):await Kn(t)}await this.Hu(6e4)})}}class Qb{constructor(e,t){this.localStore=e,this.persistence=t}async Ju(e=50){return this.persistence.runTransaction("Backfill Indexes","readwrite-primary",t=>this.Yu(t,e))}Yu(e,t){const n=new Set;let s=t,i=!0;return A.doWhile(()=>i===!0&&s>0,()=>this.localStore.indexManager.getNextCollectionGroupToUpdate(e).next(o=>{if(o!==null&&!n.has(o))return N(wi,`Processing collection: ${o}`),this.Zu(e,o,s).next(c=>{s-=c,n.add(o)});i=!1})).next(()=>t-s)}Zu(e,t,n){return this.localStore.indexManager.getMinOffsetFromCollectionGroup(e,t).next(s=>this.localStore.localDocuments.getNextDocuments(e,t,s,n).next(i=>{const o=i.changes;return this.localStore.indexManager.updateIndexEntries(e,o).next(()=>this.Xu(s,i)).next(c=>(N(wi,`Updating offset: ${c}`),this.localStore.indexManager.updateCollectionGroup(e,t,c))).next(()=>o.size)}))}Xu(e,t){let n=e;return t.changes.forEach((s,i)=>{const o=Tg(i);vl(o,n)>0&&(n=o)}),new ut(n.readTime,n.documentKey,Math.max(t.batchId,e.largestBatchId))}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const ny="firestore_clients";function up(r,e){return`${ny}_${r}_${e}`}const ry="firestore_mutations";function lp(r,e,t){let n=`${ry}_${r}_${t}`;return e.isAuthenticated()&&(n+=`_${e.uid}`),n}const sy="firestore_targets";function fu(r,e){return`${sy}_${r}_${e}`}/**
 * @license
 * Copyright 2018 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Vt="SharedClientState";class Da{constructor(e,t,n,s){this.user=e,this.batchId=t,this.state=n,this.error=s}static ec(e,t,n){const s=JSON.parse(n);let i,o=typeof s=="object"&&["pending","acknowledged","rejected"].indexOf(s.state)!==-1&&(s.error===void 0||typeof s.error=="object");return o&&s.error&&(o=typeof s.error.message=="string"&&typeof s.error.code=="string",o&&(i=new M(s.error.code,s.error.message))),o?new Da(e,t,s.state,i):(Ie(Vt,`Failed to parse mutation state for ID '${t}': ${n}`),null)}tc(){const e={state:this.state,updateTimeMs:Date.now()};return this.error&&(e.error={code:this.error.code,message:this.error.message}),JSON.stringify(e)}}class Ti{constructor(e,t,n){this.targetId=e,this.state=t,this.error=n}static ec(e,t){const n=JSON.parse(t);let s,i=typeof n=="object"&&["not-current","current","rejected"].indexOf(n.state)!==-1&&(n.error===void 0||typeof n.error=="object");return i&&n.error&&(i=typeof n.error.message=="string"&&typeof n.error.code=="string",i&&(s=new M(n.error.code,n.error.message))),i?new Ti(e,n.state,s):(Ie(Vt,`Failed to parse target state for ID '${e}': ${t}`),null)}tc(){const e={state:this.state,updateTimeMs:Date.now()};return this.error&&(e.error={code:this.error.code,message:this.error.message}),JSON.stringify(e)}}class Oa{constructor(e,t){this.clientId=e,this.activeTargetIds=t}static ec(e,t){const n=JSON.parse(t);let s=typeof n=="object"&&n.activeTargetIds instanceof Array,i=Pl();for(let o=0;s&&o<n.activeTargetIds.length;++o)s=Hm(n.activeTargetIds[o]),i=i.add(n.activeTargetIds[o]);return s?new Oa(e,i):(Ie(Vt,`Failed to parse client data for instance '${e}': ${t}`),null)}}class gh{constructor(e,t){this.clientId=e,this.onlineState=t}static ec(e){const t=JSON.parse(e);return typeof t=="object"&&["Unknown","Online","Offline"].indexOf(t.onlineState)!==-1&&typeof t.clientId=="string"?new gh(t.clientId,t.onlineState):(Ie(Vt,`Failed to parse online state: ${e}`),null)}}class el{constructor(){this.activeTargetIds=Pl()}nc(e){this.activeTargetIds=this.activeTargetIds.add(e)}rc(e){this.activeTargetIds=this.activeTargetIds.delete(e)}tc(){const e={activeTargetIds:this.activeTargetIds.toArray(),updateTimeMs:Date.now()};return JSON.stringify(e)}}class pu{constructor(e,t,n,s,i){this.window=e,this.qn=t,this.persistenceKey=n,this.sc=s,this.syncEngine=null,this.onlineStateHandler=null,this.sequenceNumberHandler=null,this._c=this.oc.bind(this),this.ac=new de(Q),this.started=!1,this.uc=[];const o=n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");this.storage=this.window.localStorage,this.currentUser=i,this.cc=up(this.persistenceKey,this.sc),this.lc=function(u){return`firestore_sequence_number_${u}`}(this.persistenceKey),this.ac=this.ac.insert(this.sc,new el),this.Ec=new RegExp(`^${ny}_${o}_([^_]*)$`),this.hc=new RegExp(`^${ry}_${o}_(\\d+)(?:_(.*))?$`),this.Tc=new RegExp(`^${sy}_${o}_(\\d+)$`),this.Pc=function(u){return`firestore_online_state_${u}`}(this.persistenceKey),this.Ic=function(u){return`firestore_bundle_loaded_v2_${u}`}(this.persistenceKey),this.window.addEventListener("storage",this._c)}static cn(e){return!(!e||!e.localStorage)}async start(){const e=await this.syncEngine.Ba();for(const n of e){if(n===this.sc)continue;const s=this.getItem(up(this.persistenceKey,n));if(s){const i=Oa.ec(n,s);i&&(this.ac=this.ac.insert(i.clientId,i))}}this.Rc();const t=this.storage.getItem(this.Pc);if(t){const n=this.Ac(t);n&&this.Vc(n)}for(const n of this.uc)this.oc(n);this.uc=[],this.window.addEventListener("pagehide",()=>this.shutdown()),this.started=!0}writeSequenceNumber(e){this.setItem(this.lc,JSON.stringify(e))}getAllActiveQueryTargets(){return this.dc(this.ac)}isActiveQueryTarget(e){let t=!1;return this.ac.forEach((n,s)=>{s.activeTargetIds.has(e)&&(t=!0)}),t}addPendingMutation(e){this.fc(e,"pending")}updateMutationState(e,t,n){this.fc(e,t,n),this.mc(e)}addLocalQueryTarget(e,t=!0){let n="not-current";if(this.isActiveQueryTarget(e)){const s=this.storage.getItem(fu(this.persistenceKey,e));if(s){const i=Ti.ec(e,s);i&&(n=i.state)}}return t&&this.gc.nc(e),this.Rc(),n}removeLocalQueryTarget(e){this.gc.rc(e),this.Rc()}isLocalQueryTarget(e){return this.gc.activeTargetIds.has(e)}clearQueryState(e){this.removeItem(fu(this.persistenceKey,e))}updateQueryState(e,t,n){this.yc(e,t,n)}handleUserChange(e,t,n){t.forEach(s=>{this.mc(s)}),this.currentUser=e,n.forEach(s=>{this.addPendingMutation(s)})}setOnlineState(e){this.wc(e)}notifyBundleLoaded(e){this.bc(e)}shutdown(){this.started&&(this.window.removeEventListener("storage",this._c),this.removeItem(this.cc),this.started=!1)}getItem(e){const t=this.storage.getItem(e);return N(Vt,"READ",e,t),t}setItem(e,t){N(Vt,"SET",e,t),this.storage.setItem(e,t)}removeItem(e){N(Vt,"REMOVE",e),this.storage.removeItem(e)}oc(e){const t=e;if(t.storageArea===this.storage){if(N(Vt,"EVENT",t.key,t.newValue),t.key===this.cc)return void Ie("Received WebStorage notification for local change. Another client might have garbage-collected our state");this.qn.enqueueRetryable(async()=>{if(this.started){if(t.key!==null){if(this.Ec.test(t.key)){if(t.newValue==null){const n=this.Sc(t.key);return this.xc(n,null)}{const n=this.vc(t.key,t.newValue);if(n)return this.xc(n.clientId,n)}}else if(this.hc.test(t.key)){if(t.newValue!==null){const n=this.Dc(t.key,t.newValue);if(n)return this.Cc(n)}}else if(this.Tc.test(t.key)){if(t.newValue!==null){const n=this.Fc(t.key,t.newValue);if(n)return this.Oc(n)}}else if(t.key===this.Pc){if(t.newValue!==null){const n=this.Ac(t.newValue);if(n)return this.Vc(n)}}else if(t.key===this.lc){const n=function(i){let o=Je.Br;if(i!=null)try{const c=JSON.parse(i);k(typeof c=="number",30636,{Mc:i}),o=c}catch(c){Ie(Vt,"Failed to read sequence number from WebStorage",c)}return o}(t.newValue);n!==Je.Br&&this.sequenceNumberHandler(n)}else if(t.key===this.Ic){const n=this.Nc(t.newValue);await Promise.all(n.map(s=>this.syncEngine.Bc(s)))}}}else this.uc.push(t)})}}get gc(){return this.ac.get(this.sc)}Rc(){this.setItem(this.cc,this.gc.tc())}fc(e,t,n){const s=new Da(this.currentUser,e,t,n),i=lp(this.persistenceKey,this.currentUser,e);this.setItem(i,s.tc())}mc(e){const t=lp(this.persistenceKey,this.currentUser,e);this.removeItem(t)}wc(e){const t={clientId:this.sc,onlineState:e};this.storage.setItem(this.Pc,JSON.stringify(t))}yc(e,t,n){const s=fu(this.persistenceKey,e),i=new Ti(e,t,n);this.setItem(s,i.tc())}bc(e){const t=JSON.stringify(Array.from(e));this.setItem(this.Ic,t)}Sc(e){const t=this.Ec.exec(e);return t?t[1]:null}vc(e,t){const n=this.Sc(e);return Oa.ec(n,t)}Dc(e,t){const n=this.hc.exec(e),s=Number(n[1]),i=n[2]!==void 0?n[2]:null;return Da.ec(new Ce(i),s,t)}Fc(e,t){const n=this.Tc.exec(e),s=Number(n[1]);return Ti.ec(s,t)}Ac(e){return gh.ec(e)}Nc(e){return JSON.parse(e)}async Cc(e){if(e.user.uid===this.currentUser.uid)return this.syncEngine.Lc(e.batchId,e.state,e.error);N(Vt,`Ignoring mutation for non-active user ${e.user.uid}`)}Oc(e){return this.syncEngine.$c(e.targetId,e.state,e.error)}xc(e,t){const n=t?this.ac.insert(e,t):this.ac.remove(e),s=this.dc(this.ac),i=this.dc(n),o=[],c=[];return i.forEach(u=>{s.has(u)||o.push(u)}),s.forEach(u=>{i.has(u)||c.push(u)}),this.syncEngine.Uc(o,c).then(()=>{this.ac=n})}Vc(e){this.ac.get(e.clientId)&&this.onlineStateHandler(e.onlineState)}dc(e){let t=Pl();return e.forEach((n,s)=>{t=t.unionWith(s.activeTargetIds)}),t}}class iy{constructor(){this.kc=new el,this.Qc={},this.onlineStateHandler=null,this.sequenceNumberHandler=null}addPendingMutation(e){}updateMutationState(e,t,n){}addLocalQueryTarget(e,t=!0){return t&&this.kc.nc(e),this.Qc[e]||"not-current"}updateQueryState(e,t,n){this.Qc[e]=t}removeLocalQueryTarget(e){this.kc.rc(e)}isLocalQueryTarget(e){return this.kc.activeTargetIds.has(e)}clearQueryState(e){delete this.Qc[e]}getAllActiveQueryTargets(){return this.kc.activeTargetIds}isActiveQueryTarget(e){return this.kc.activeTargetIds.has(e)}start(){return this.kc=new el,Promise.resolve()}handleUserChange(e,t,n){}setOnlineState(e){}shutdown(){}writeSequenceNumber(e){}notifyBundleLoaded(e){}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function oy(){return typeof window<"u"?window:null}function sa(){return typeof document<"u"?document:null}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class yr{static emptySet(e){return new yr(e.comparator)}constructor(e){this.comparator=e?(t,n)=>e(t,n)||U.comparator(t.key,n.key):(t,n)=>U.comparator(t.key,n.key),this.keyedMap=ir(),this.sortedSet=new de(this.comparator)}has(e){return this.keyedMap.get(e)!=null}get(e){return this.keyedMap.get(e)}first(){return this.sortedSet.minKey()}last(){return this.sortedSet.maxKey()}isEmpty(){return this.sortedSet.isEmpty()}indexOf(e){const t=this.keyedMap.get(e);return t?this.sortedSet.indexOf(t):-1}get size(){return this.sortedSet.size}forEach(e){this.sortedSet.inorderTraversal((t,n)=>(e(t),!1))}add(e){const t=this.delete(e.key);return t.copy(t.keyedMap.insert(e.key,e),t.sortedSet.insert(e,null))}delete(e){const t=this.get(e);return t?this.copy(this.keyedMap.remove(e),this.sortedSet.remove(t)):this}isEqual(e){if(!(e instanceof yr)||this.size!==e.size)return!1;const t=this.sortedSet.getIterator(),n=e.sortedSet.getIterator();for(;t.hasNext();){const s=t.getNext().key,i=n.getNext().key;if(!s.isEqual(i))return!1}return!0}toString(){const e=[];return this.forEach(t=>{e.push(t.toString())}),e.length===0?"DocumentSet ()":`DocumentSet (
  `+e.join(`  
`)+`
)`}copy(e,t){const n=new yr;return n.comparator=this.comparator,n.keyedMap=e,n.sortedSet=t,n}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class hp{constructor(){this.qc=new de(U.comparator)}track(e){const t=e.doc.key,n=this.qc.get(t);n?e.type!==0&&n.type===3?this.qc=this.qc.insert(t,e):e.type===3&&n.type!==1?this.qc=this.qc.insert(t,{type:n.type,doc:e.doc}):e.type===2&&n.type===2?this.qc=this.qc.insert(t,{type:2,doc:e.doc}):e.type===2&&n.type===0?this.qc=this.qc.insert(t,{type:0,doc:e.doc}):e.type===1&&n.type===0?this.qc=this.qc.remove(t):e.type===1&&n.type===2?this.qc=this.qc.insert(t,{type:1,doc:n.doc}):e.type===0&&n.type===1?this.qc=this.qc.insert(t,{type:2,doc:e.doc}):B(63341,{Nt:e,Kc:n}):this.qc=this.qc.insert(t,e)}Wc(){const e=[];return this.qc.inorderTraversal((t,n)=>{e.push(n)}),e}}class bs{constructor(e,t,n,s,i,o,c,u,l){this.query=e,this.docs=t,this.oldDocs=n,this.docChanges=s,this.mutatedKeys=i,this.fromCache=o,this.syncStateChanged=c,this.excludesMetadataChanges=u,this.hasCachedResults=l}static fromInitialDocuments(e,t,n,s,i){const o=[];return t.forEach(c=>{o.push({type:0,doc:c})}),new bs(e,t,yr.emptySet(t),o,n,s,!0,!1,i)}get hasPendingWrites(){return!this.mutatedKeys.isEmpty()}isEqual(e){if(!(this.fromCache===e.fromCache&&this.hasCachedResults===e.hasCachedResults&&this.syncStateChanged===e.syncStateChanged&&this.mutatedKeys.isEqual(e.mutatedKeys)&&pc(this.query,e.query)&&this.docs.isEqual(e.docs)&&this.oldDocs.isEqual(e.oldDocs)))return!1;const t=this.docChanges,n=e.docChanges;if(t.length!==n.length)return!1;for(let s=0;s<t.length;s++)if(t[s].type!==n[s].type||!t[s].doc.isEqual(n[s].doc))return!1;return!0}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Yb{constructor(){this.Gc=void 0,this.jc=[]}zc(){return this.jc.some(e=>e.Hc())}}class Jb{constructor(){this.queries=dp(),this.onlineState="Unknown",this.Jc=new Set}terminate(){(function(t,n){const s=q(t),i=s.queries;s.queries=dp(),i.forEach((o,c)=>{for(const u of c.jc)u.onError(n)})})(this,new M(C.ABORTED,"Firestore shutting down"))}}function dp(){return new dn(r=>w_(r),pc)}async function _h(r,e){const t=q(r);let n=3;const s=e.query;let i=t.queries.get(s);i?!i.zc()&&e.Hc()&&(n=2):(i=new Yb,n=e.Hc()?0:1);try{switch(n){case 0:i.Gc=await t.onListen(s,!0);break;case 1:i.Gc=await t.onListen(s,!1);break;case 2:await t.onFirstRemoteStoreListen(s)}}catch(o){const c=mh(o,`Initialization of query '${_e(e.query)?en(e.query):fi(e.query)}' failed`);return void e.onError(c)}t.queries.set(s,i),i.jc.push(e),e.Yc(t.onlineState),i.Gc&&e.Zc(i.Gc)&&Ih(t)}async function yh(r,e){const t=q(r),n=e.query;let s=3;const i=t.queries.get(n);if(i){const o=i.jc.indexOf(e);o>=0&&(i.jc.splice(o,1),i.jc.length===0?s=e.Hc()?0:1:!i.zc()&&e.Hc()&&(s=2))}switch(s){case 0:return t.queries.delete(n),t.onUnlisten(n,!0);case 1:return t.queries.delete(n),t.onUnlisten(n,!1);case 2:return t.onLastRemoteStoreUnlisten(n);default:return}}function Xb(r,e){const t=q(r);let n=!1;for(const s of e){const i=s.query,o=t.queries.get(i);if(o){for(const c of o.jc)c.Zc(s)&&(n=!0);o.Gc=s}}n&&Ih(t)}function Zb(r,e,t){const n=q(r),s=n.queries.get(e);if(s)for(const i of s.jc)i.onError(t);n.queries.delete(e)}function Ih(r){r.Jc.forEach(e=>{e.next()})}var tl;(function(r){r.Default="default",r.Cache="cache"})(tl||(tl={}));class wh{constructor(e,t,n){this.query=e,this.Xc=t,this.el=!1,this.tl=null,this.onlineState="Unknown",this.options=n||{}}Zc(e){if(!this.options.includeMetadataChanges){const n=[];for(const s of e.docChanges)s.type!==3&&n.push(s);e=new bs(e.query,e.docs,e.oldDocs,n,e.mutatedKeys,e.fromCache,e.syncStateChanged,!0,e.hasCachedResults)}let t=!1;return this.el?this.nl(e)&&(this.Xc.next(e),t=!0):this.rl(e,this.onlineState)&&(this.il(e),t=!0),this.tl=e,t}onError(e){this.Xc.error(e)}Yc(e){this.onlineState=e;let t=!1;return this.tl&&!this.el&&this.rl(this.tl,e)&&(this.il(this.tl),t=!0),t}rl(e,t){if(!e.fromCache||!this.Hc())return!0;const n=t!=="Offline";return(!this.options.waitForSyncWhenOnline||!n)&&(!e.docs.isEmpty()||e.hasCachedResults||t==="Offline")}nl(e){if(e.docChanges.length>0)return!0;const t=this.tl&&this.tl.hasPendingWrites!==e.hasPendingWrites;return!(!e.syncStateChanged&&!t)&&this.options.includeMetadataChanges===!0}il(e){e=bs.fromInitialDocuments(e.query,e.docs,e.mutatedKeys,e.fromCache,e.hasCachedResults),this.el=!0,this.Xc.next(e)}Hc(){return this.options.source!==tl.Cache}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ay{constructor(e){this.key=e}}class cy{constructor(e){this.key=e}}class eR{constructor(e,t){this.query=e,this.hl=t,this.Tl=null,this.hasCachedResults=!1,this.current=!1,this.Pl=X(),this.mutatedKeys=X(),this.Il=_e(e)?Qu(e):Rl(e),this.Rl=new yr(this.Il)}get Al(){return this.hl}Vl(e,t){const n=t?t.dl:new hp,s=t?t.Rl:this.Rl;let i=t?t.mutatedKeys:this.mutatedKeys,o=s,c=!1;const[u,l]=this.fl(this.query,s);e.inorderTraversal((p,_)=>{const P=s.get(p),x=B_(this.query,_)?_:null,O=!!P&&this.mutatedKeys.has(P.key),D=!!x&&(x.hasLocalMutations||this.mutatedKeys.has(x.key)&&x.hasCommittedMutations);let K=!1;P&&x?P.data.isEqual(x.data)?O!==D&&(n.track({type:3,doc:x}),K=!0):this.ml(P,x)||(n.track({type:2,doc:x}),K=!0,(u&&this.Il(x,u)>0||l&&this.Il(x,l)<0)&&(c=!0)):!P&&x?(n.track({type:0,doc:x}),K=!0):P&&!x&&(n.track({type:1,doc:P}),K=!0,(u||l)&&(c=!0)),K&&(x?(o=o.add(x),i=D?i.add(p):i.delete(p)):(o=o.delete(p),i=i.delete(p)))});const f=this.pl(this.query);if(f)if(_e(this.query)){const p=[];o.forEach(x=>p.push(x));const _=F_(this.query,p);let P=new yr(Qu(this.query));for(const x of _)P=P.add(x);o.forEach(x=>{P.has(x.key)||(i=i.delete(x.key),n.track({type:1,doc:x}))}),o=P}else{const p=this.gl(this.query);for(;o.size>f;){const _=p==="F"?o.last():o.first();o=o.delete(_.key),i=i.delete(_.key),n.track({type:1,doc:_})}}return{Rl:o,dl:n,Za:c,mutatedKeys:i}}pl(e){return _e(e)?uu(e)?.limit:e.limit||void 0}gl(e){if(_e(e)){const t=uu(e);return t&&t.limit<0?"L":"F"}return e.limitType}fl(e,t){if(_e(e)){const n=uu(e)?.limit;return[t.size===n?t.last():null,null]}return[e.limitType==="F"&&t.size===this.pl(this.query)?t.last():null,e.limitType==="L"&&t.size===this.pl(this.query)?t.first():null]}ml(e,t){return e.hasLocalMutations&&t.hasCommittedMutations&&!t.hasLocalMutations}applyChanges(e,t,n,s){const i=this.Rl;this.Rl=e.Rl,this.mutatedKeys=e.mutatedKeys;const o=e.dl.Wc();o.sort((f,p)=>function(P,x){const O=D=>{switch(D){case 0:return 1;case 2:case 3:return 2;case 1:return 0;default:return B(20277,{Nt:D})}};return O(P)-O(x)}(f.type,p.type)||this.Il(f.doc,p.doc)),this.yl(n),s=s??!1;const c=t&&!s?this.wl():[],u=this.Pl.size===0&&this.current&&!s?1:0,l=u!==this.Tl;return this.Tl=u,o.length!==0||l?{snapshot:new bs(this.query,e.Rl,i,o,e.mutatedKeys,u===0,l,!1,!!n&&n.resumeToken.approximateByteSize()>0),bl:c}:{bl:c}}Yc(e){return this.current&&e==="Offline"?(this.current=!1,this.applyChanges({Rl:this.Rl,dl:new hp,mutatedKeys:this.mutatedKeys,Za:!1},!1)):{bl:[]}}Sl(e){return!this.hl.has(e)&&!!this.Rl.has(e)&&!this.Rl.get(e).hasLocalMutations}yl(e){e&&(e.addedDocuments.forEach(t=>this.hl=this.hl.add(t)),e.modifiedDocuments.forEach(t=>{}),e.removedDocuments.forEach(t=>this.hl=this.hl.delete(t)),this.current=e.current)}wl(){if(!this.current)return[];const e=this.Pl;this.Pl=X(),this.Rl.forEach(n=>{this.Sl(n.key)&&(this.Pl=this.Pl.add(n.key))});const t=[];return e.forEach(n=>{this.Pl.has(n)||t.push(new cy(n))}),this.Pl.forEach(n=>{e.has(n)||t.push(new ay(n))}),t}xl(e){this.hl=e.uu,this.Pl=X();const t=this.Vl(e.documents);return this.applyChanges(t,!0)}vl(){return bs.fromInitialDocuments(this.query,this.Rl,this.mutatedKeys,this.Tl===0,this.hasCachedResults)}}const Ds="SyncEngine";class tR{constructor(e,t,n){this.query=e,this.targetId=t,this.view=n}}class nR{constructor(e){this.key=e,this.Dl=!1}}class rR{constructor(e,t,n,s,i,o){this.localStore=e,this.remoteStore=t,this.eventManager=n,this.sharedClientState=s,this.currentUser=i,this.maxConcurrentLimboResolutions=o,this.Cl={},this.Fl=new dn(c=>w_(c),pc),this.Ol=new Map,this.Ml=new Set,this.Nl=new de(U.comparator),this.Bl=new Map,this.Ll=new ih,this.$l={},this.Ul=new Map,this.kl=cn.G_(),this.onlineState="Unknown",this.Ql=void 0}get isPrimaryClient(){return this.Ql===!0}}async function sR(r,e,t=!0){const n=bc(r);let s;const i=n.Fl.get(e);return i?(n.sharedClientState.addLocalQueryTarget(i.targetId),s=i.view.vl()):s=await uy(n,e,t,!0),s}async function iR(r,e){const t=bc(r);await uy(t,e,!0,!1)}async function uy(r,e,t,n){const s=await Na(r.localStore,_e(e)?e:ct(e)),i=s.targetId,o=r.sharedClientState.addLocalQueryTarget(i,t);let c;return n&&(c=await Th(r,e,i,o==="current",s.resumeToken)),r.isPrimaryClient&&t&&Ac(r.remoteStore,s),c}async function Th(r,e,t,n,s){r.ql=(p,_,P)=>async function(O,D,K,J){let H=D.view.Vl(K);H.Za&&(H=await Yu(O.localStore,D.query,!1).then(({documents:w})=>D.view.Vl(w,H)));const ee=J&&J.targetChanges.get(D.targetId),oe=J&&J.targetMismatches.get(D.targetId)!=null,te=D.view.applyChanges(H,O.isPrimaryClient,ee,oe);return nl(O,D.targetId,te.bl),te.snapshot}(r,p,_,P);const i=await Yu(r.localStore,e,!0),o=new eR(e,i.uu),c=o.Vl(i.documents),u=so.createSynthesizedTargetChangeForCurrentChange(t,n&&r.onlineState!=="Offline",s),l=o.applyChanges(c,r.isPrimaryClient,u);nl(r,t,l.bl);const f=new tR(e,t,o);return r.Fl.set(e,f),r.Ol.has(t)?r.Ol.get(t).push(e):r.Ol.set(t,[e]),l.snapshot}async function oR(r,e,t){const n=q(r),s=n.Fl.get(e),i=n.Ol.get(s.targetId);if(i.length>1)return n.Ol.set(s.targetId,i.filter(o=>!pc(o,e))),void n.Fl.delete(e);n.isPrimaryClient?(n.sharedClientState.removeLocalQueryTarget(s.targetId),n.sharedClientState.isActiveQueryTarget(s.targetId)||await vs(n.localStore,s.targetId,!1).then(()=>{n.sharedClientState.clearQueryState(s.targetId),t&&As(n.remoteStore,s.targetId),Rs(n,s.targetId)}).catch(Kn)):(Rs(n,s.targetId),await vs(n.localStore,s.targetId,!0))}async function aR(r,e){const t=q(r),n=t.Fl.get(e),s=t.Ol.get(n.targetId);t.isPrimaryClient&&s.length===1&&(t.sharedClientState.removeLocalQueryTarget(n.targetId),As(t.remoteStore,n.targetId))}async function cR(r,e,t){const n=bh(r);try{const s=await function(o,c){const u=q(o),l=ae.now(),f=c.reduce((P,x)=>P.add(x.key),X());let p,_;return u.persistence.runTransaction("Locally write mutations","readwrite",P=>{let x=Ae(),O=X();return u.iu.getEntries(P,f).next(D=>{x=D,x.forEach((K,J)=>{J.isValidDocument()||(O=O.add(K))})}).next(()=>u.localDocuments.getOverlayedDocuments(P,x)).next(D=>{p=D;const K=[];for(const J of c){const H=$E(J,p.get(J.key).overlayedDocument);H!=null&&K.push(new Gn(J.key,H,ig(H.value.mapValue),Ye.exists(!0)))}return u.mutationQueue.addMutationBatch(P,l,K,c)}).next(D=>{_=D;const K=D.applyToLocalDocumentSet(p,O);return u.documentOverlayCache.saveOverlays(P,D.batchId,K)})}).then(()=>({batchId:_.batchId,changes:bg(p)}))}(n.localStore,e);n.sharedClientState.addPendingMutation(s.batchId),function(o,c,u){let l=o.$l[o.currentUser.toKey()];l||(l=new de(Q)),l=l.insert(c,u),o.$l[o.currentUser.toKey()]=l}(n,s.batchId,t),await Qn(n,s.changes),await Ns(n.remoteStore)}catch(s){const i=mh(s,"Failed to persist write");t.reject(i)}}async function ly(r,e){const t=q(r);try{const n=await kb(t.localStore,e);e.targetChanges.forEach((s,i)=>{const o=t.Bl.get(i);o&&(k(s.addedDocuments.size+s.modifiedDocuments.size+s.removedDocuments.size<=1,22616),s.addedDocuments.size>0?o.Dl=!0:s.modifiedDocuments.size>0?k(o.Dl,14607):s.removedDocuments.size>0&&(k(o.Dl,42227),o.Dl=!1))}),await Qn(t,n,e)}catch(n){await Kn(n)}}function fp(r,e,t){const n=q(r);if(n.isPrimaryClient&&t===0||!n.isPrimaryClient&&t===1){const s=[];n.Fl.forEach((i,o)=>{const c=o.view.Yc(e);c.snapshot&&s.push(c.snapshot)}),function(o,c){const u=q(o);u.onlineState=c;let l=!1;u.queries.forEach((f,p)=>{for(const _ of p.jc)_.Yc(c)&&(l=!0)}),l&&Ih(u)}(n.eventManager,e),s.length&&n.Cl.gr(s),n.onlineState=e,n.isPrimaryClient&&n.sharedClientState.setOnlineState(e)}}async function uR(r,e,t){const n=q(r);n.sharedClientState.updateQueryState(e,"rejected",t);const s=n.Bl.get(e),i=s&&s.key;if(i){let o=new de(U.comparator);o=o.insert(i,ge.newNoDocument(i,j.min()));const c=X().add(i),u=new Vs(j.min(),new Map,new de(Q),o,Ae(),c);await ly(n,u),n.Nl=n.Nl.remove(i),n.Bl.delete(e),Ah(n)}else await vs(n.localStore,e,!1).then(()=>Rs(n,e,t)).catch(Kn)}async function lR(r,e){const t=q(r),n=e.batch.batchId;try{const s=await Nb(t.localStore,e);vh(t,n,null),Eh(t,n),t.sharedClientState.updateMutationState(n,"acknowledged"),await Qn(t,s)}catch(s){await Kn(s)}}async function hR(r,e,t){const n=q(r);try{const s=await function(o,c){const u=q(o);return u.persistence.runTransaction("Reject batch","readwrite-primary",l=>{let f;return u.mutationQueue.lookupMutationBatch(l,c).next(p=>(k(p!==null,37113),f=p.keys(),u.mutationQueue.removeMutationBatch(l,p))).next(()=>u.mutationQueue.performConsistencyCheck(l)).next(()=>u.documentOverlayCache.removeOverlaysForBatchId(l,f,c)).next(()=>u.localDocuments.recalculateAndSaveOverlaysForDocumentKeys(l,f)).next(()=>u.localDocuments.getDocuments(l,f))})}(n.localStore,e);vh(n,e,t),Eh(n,e),n.sharedClientState.updateMutationState(e,"rejected",t),await Qn(n,s)}catch(s){await Kn(s)}}function Eh(r,e){(r.Ul.get(e)||[]).forEach(t=>{t.resolve()}),r.Ul.delete(e)}function vh(r,e,t){const n=q(r);let s=n.$l[n.currentUser.toKey()];if(s){const i=s.get(e);i&&(t?i.reject(t):i.resolve(),s=s.remove(e)),n.$l[n.currentUser.toKey()]=s}}function Rs(r,e,t=null){r.sharedClientState.removeLocalQueryTarget(e);for(const n of r.Ol.get(e))r.Fl.delete(n),t&&r.Cl.Kl(n,t);r.Ol.delete(e),r.isPrimaryClient&&r.Ll.fo(e).forEach(n=>{r.Ll.containsKey(n)||hy(r,n)})}function hy(r,e){r.Ml.delete(e.path.canonicalString());const t=r.Nl.get(e);t!==null&&(As(r.remoteStore,t),r.Nl=r.Nl.remove(e),r.Bl.delete(t),Ah(r))}function nl(r,e,t){for(const n of t)n instanceof ay?(r.Ll.addReference(n.key,e),dR(r,n)):n instanceof cy?(N(Ds,"Document no longer in limbo: "+n.key),r.Ll.removeReference(n.key,e),r.Ll.containsKey(n.key)||hy(r,n.key)):B(19791,{Wl:n})}function dR(r,e){const t=e.key,n=t.path.canonicalString();r.Nl.get(t)||r.Ml.has(n)||(N(Ds,"New document in limbo: "+t),r.Ml.add(n),Ah(r))}function Ah(r){for(;r.Ml.size>0&&r.Nl.size<r.maxConcurrentLimboResolutions;){const e=r.Ml.values().next().value;r.Ml.delete(e);const t=new U(re.fromString(e)),n=r.kl.next();r.Bl.set(n,new nR(t)),r.Nl=r.Nl.insert(t,n),Ac(r.remoteStore,new Lt(ct(ro(t.path)),n,"TargetPurposeLimboResolution",Je.Br))}}async function Qn(r,e,t){const n=q(r),s=[],i=[],o=[];n.Fl.isEmpty()||(n.Fl.forEach((c,u)=>{o.push(n.ql(u,e,t).then(l=>{if((l||t)&&n.isPrimaryClient){const f=l?!l.fromCache:t?.targetChanges.get(u.targetId)?.current;n.sharedClientState.updateQueryState(u.targetId,f?"current":"not-current")}if(l){s.push(l);const f=ch.ka(u.targetId,l);i.push(f)}}))}),await Promise.all(o),n.Cl.gr(s),await async function(u,l){const f=q(u);try{await f.persistence.runTransaction("notifyLocalViewChanges","readwrite",p=>A.forEach(l,_=>A.forEach(_.$a,P=>f.persistence.referenceDelegate.addReference(p,_.targetId,P)).next(()=>A.forEach(_.Ua,P=>f.persistence.referenceDelegate.removeReference(p,_.targetId,P)))))}catch(p){if(!Hn(p))throw p;N(uh,"Failed to update sequence numbers: "+p)}for(const p of l){const _=p.targetId;if(!p.fromCache){const P=f.tu.get(_),x=P.snapshotVersion,O=P.withLastLimboFreeSnapshotVersion(x);f.tu=f.tu.insert(_,O)}}}(n.localStore,i))}async function fR(r,e){const t=q(r);if(!t.currentUser.isEqual(e)){N(Ds,"User change. New user:",e.toKey());const n=await H_(t.localStore,e);t.currentUser=e,function(i,o){i.Ul.forEach(c=>{c.forEach(u=>{u.reject(new M(C.CANCELLED,o))})}),i.Ul.clear()}(t,"'waitForPendingWrites' promise is rejected due to a user change."),t.sharedClientState.handleUserChange(e,n.removedBatchIds,n.addedBatchIds),await Qn(t,n._u)}}function pR(r,e){const t=q(r),n=t.Bl.get(e);if(n&&n.Dl)return X().add(n.key);{let s=X();const i=t.Ol.get(e);if(!i)return s;for(const o of i??[]){const c=t.Fl.get(o);s=s.unionWith(c.view.Al)}return s}}async function mR(r,e){const t=q(r),n=await Yu(t.localStore,e.query,!0),s=e.view.xl(n);return t.isPrimaryClient&&nl(t,e.targetId,s.bl),s}async function gR(r,e){const t=q(r);return Ju(t.localStore,e).then(n=>Qn(t,n))}async function _R(r,e,t,n){const s=q(r),i=await function(c,u){const l=q(c),f=q(l.mutationQueue);return l.persistence.runTransaction("Lookup mutation documents","readonly",p=>f.ns(p,u).next(_=>_?l.localDocuments.getDocuments(p,_):A.resolve(null)))}(s.localStore,e);i!==null?(t==="pending"?await Ns(s.remoteStore):t==="acknowledged"||t==="rejected"?(vh(s,e,n||null),Eh(s,e),function(c,u){q(q(c).mutationQueue).us(u)}(s.localStore,e)):B(6720,"Unknown batchState",{Gl:t}),await Qn(s,i)):N(Ds,"Cannot apply mutation batch with id: "+e)}async function yR(r,e){const t=q(r);if(bc(t),bh(t),e===!0&&t.Ql!==!0){const n=t.sharedClientState.getAllActiveQueryTargets(),s=await pp(t,n.toArray());t.Ql=!0,await Zu(t.remoteStore,!0);for(const i of s)Ac(t.remoteStore,i)}else if(e===!1&&t.Ql!==!1){const n=[];let s=Promise.resolve();t.Ol.forEach((i,o)=>{t.sharedClientState.isLocalQueryTarget(o)?n.push(o):s=s.then(()=>(Rs(t,o),vs(t.localStore,o,!0))),As(t.remoteStore,o)}),await s,await pp(t,n),function(o){const c=q(o);c.Bl.forEach((u,l)=>{As(c.remoteStore,l)}),c.Ll.mo(),c.Bl=new Map,c.Nl=new de(U.comparator)}(t),t.Ql=!1,await Zu(t.remoteStore,!1)}}async function pp(r,e,t){const n=q(r),s=[],i=[];for(const o of e){let c;const u=n.Ol.get(o);if(u&&u.length!==0){c=await Na(n.localStore,_e(u[0])?u[0]:ct(u[0]));for(const l of u){const f=n.Fl.get(l),p=await mR(n,f);p.snapshot&&i.push(p.snapshot)}}else{const l=await Q_(n.localStore,o);c=await Na(n.localStore,l),await Th(n,dy(l),o,!1,c.resumeToken)}s.push(c)}return n.Cl.gr(i),s}function dy(r){return Kt(r)?r:Eg(r.path,r.collectionGroup,r.orderBy,r.filters,r.limit,"F",r.startAt,r.endAt)}function IR(r){return function(t){return q(q(t).persistence).Ba()}(q(r).localStore)}async function wR(r,e,t,n){const s=q(r);if(s.Ql)return void N(Ds,"Ignoring unexpected query state notification.");const i=s.Ol.get(e);if(i&&i.length>0)switch(t){case"current":case"not-current":{let o;if(_e(i[0]))switch(Zt(i[0])){case"collection_group":case"collection":o=await Ju(s.localStore,f_(i[0]));break;case"documents":o=await function(l,f){const p=q(l),_=X(...va(f).map(P=>U.fromPath(P)));return p.persistence.runTransaction("Get documents for pipeline","readonly",P=>p.iu.getEntries(P,_)).then(P=>P)}(s.localStore,i[0]);break;default:_t(""),o=ir()}else o=await Ju(s.localStore,function(l){return l.collectionGroup||(l.path.length%2==1?l.path.lastSegment():l.path.get(l.path.length-2))}(i[0]));const c=Vs.createSynthesizedRemoteEventForCurrentChange(e,t==="current",le.EMPTY_BYTE_STRING);await Qn(s,o,c);break}case"rejected":await vs(s.localStore,e,!0),Rs(s,e,n);break;default:B(64155,t)}}async function TR(r,e,t){const n=bc(r);if(n.Ql){for(const s of e){if(n.Ol.has(s)&&n.sharedClientState.isActiveQueryTarget(s)){N(Ds,"Adding an already active target "+s);continue}const i=await Q_(n.localStore,s),o=await Na(n.localStore,i);await Th(n,dy(i),o.targetId,!1,o.resumeToken),Ac(n.remoteStore,o)}for(const s of t)n.Ol.has(s)&&await vs(n.localStore,s,!1).then(()=>{As(n.remoteStore,s),Rs(n,s)}).catch(Kn)}}function bc(r){const e=q(r);return e.remoteStore.remoteSyncer.applyRemoteEvent=ly.bind(null,e),e.remoteStore.remoteSyncer.getRemoteKeysForTarget=pR.bind(null,e),e.remoteStore.remoteSyncer.rejectListen=uR.bind(null,e),e.Cl.gr=Xb.bind(null,e.eventManager),e.Cl.Kl=Zb.bind(null,e.eventManager),e}function bh(r){const e=q(r);return e.remoteStore.remoteSyncer.applySuccessfulWrite=lR.bind(null,e),e.remoteStore.remoteSyncer.rejectFailedWrite=hR.bind(null,e),e}class Wi{constructor(){this.kind="memory",this.synchronizeTabs=!1}async initialize(e){this.serializer=ac(e.databaseInfo.databaseId),this.sharedClientState=this.jl(e),this.persistence=this.zl(e),await this.persistence.start(),this.localStore=this.Hl(e),this.gcScheduler=this.Jl(e,this.localStore),this.indexBackfillerScheduler=this.Yl(e,this.localStore)}Jl(e,t){return null}Yl(e,t){return null}Hl(e){return K_(this.persistence,new G_,e.initialUser,this.serializer)}zl(e){return new oh(Ec.Ho,this.serializer)}jl(e){return new iy}async terminate(){this.gcScheduler?.stop(),this.indexBackfillerScheduler?.stop(),this.sharedClientState.shutdown(),await this.persistence.shutdown()}}Wi.provider={build:()=>new Wi};class ER extends Wi{constructor(e){super(),this.cacheSizeBytes=e}Jl(e,t){k(this.persistence.referenceDelegate instanceof Ca,46915);const n=this.persistence.referenceDelegate.garbageCollector;return new Jg(n,e.asyncQueue,t)}zl(e){const t=this.cacheSizeBytes!==void 0?Fe.withCacheSize(this.cacheSizeBytes):Fe.DEFAULT;return new oh(n=>Ca.Ho(n,t),this.serializer)}}class fy extends Wi{constructor(e,t,n){super(),this.Zl=e,this.cacheSizeBytes=t,this.forceOwnership=n,this.kind="persistent",this.synchronizeTabs=!1}async initialize(e){await super.initialize(e),await this.Zl.initialize(this,e),await bh(this.Zl.syncEngine),await Ns(this.Zl.remoteStore),await this.persistence.fa(()=>(this.gcScheduler&&!this.gcScheduler.started&&this.gcScheduler.start(),this.indexBackfillerScheduler&&!this.indexBackfillerScheduler.started&&this.indexBackfillerScheduler.start(),Promise.resolve()))}Hl(e){return K_(this.persistence,new G_,e.initialUser,this.serializer)}Jl(e,t){const n=this.persistence.referenceDelegate.garbageCollector;return new Jg(n,e.asyncQueue,t)}Yl(e,t){const n=new Qb(t,this.persistence);return new Wb(e.asyncQueue,n)}zl(e){const t=z_(e.databaseInfo.databaseId,e.databaseInfo.persistenceKey),n=this.cacheSizeBytes!==void 0?Fe.withCacheSize(this.cacheSizeBytes):Fe.DEFAULT;return new ah(this.synchronizeTabs,t,e.clientId,n,e.asyncQueue,oy(),sa(),this.serializer,this.sharedClientState,!!this.forceOwnership)}jl(e){return new iy}}class vR extends fy{constructor(e,t){super(e,t,!1),this.Zl=e,this.cacheSizeBytes=t,this.synchronizeTabs=!0}async initialize(e){await super.initialize(e);const t=this.Zl.syncEngine;this.sharedClientState instanceof pu&&(this.sharedClientState.syncEngine={Lc:_R.bind(null,t),$c:wR.bind(null,t),Uc:TR.bind(null,t),Ba:IR.bind(null,t),Bc:gR.bind(null,t)},await this.sharedClientState.start()),await this.persistence.fa(async n=>{await yR(this.Zl.syncEngine,n),this.gcScheduler&&(n&&!this.gcScheduler.started?this.gcScheduler.start():n||this.gcScheduler.stop()),this.indexBackfillerScheduler&&(n&&!this.indexBackfillerScheduler.started?this.indexBackfillerScheduler.start():n||this.indexBackfillerScheduler.stop())})}jl(e){const t=oy();if(!pu.cn(t))throw new M(C.UNIMPLEMENTED,"IndexedDB persistence is only available on platforms that support LocalStorage.");const n=z_(e.databaseInfo.databaseId,e.databaseInfo.persistenceKey);return new pu(t,e.asyncQueue,n,e.clientId,e.initialUser)}}class Qi{async initialize(e,t){this.localStore||(this.localStore=e.localStore,this.sharedClientState=e.sharedClientState,this.datastore=this.createDatastore(t),this.remoteStore=this.createRemoteStore(t),this.eventManager=this.createEventManager(t),this.syncEngine=this.createSyncEngine(t,!e.synchronizeTabs),this.sharedClientState.onlineStateHandler=n=>fp(this.syncEngine,n,1),this.remoteStore.remoteSyncer.handleCredentialChange=fR.bind(null,this.syncEngine),await Zu(this.remoteStore,this.syncEngine.isPrimaryClient))}createEventManager(e){return function(){return new Jb}()}createDatastore(e){const t=ac(e.databaseInfo.databaseId),n=D0(e.databaseInfo);return F0(e.authCredentials,e.appCheckCredentials,n,t)}createRemoteStore(e){return function(n,s,i,o,c){return new Mb(n,s,i,o,c)}(this.localStore,this.datastore,e.asyncQueue,t=>fp(this.syncEngine,t,0),function(){return xf.cn()?new xf:new x0}())}createSyncEngine(e,t){return function(s,i,o,c,u,l,f){const p=new rR(s,i,o,c,u,l);return f&&(p.Ql=!0),p}(this.localStore,this.remoteStore,this.eventManager,this.sharedClientState,e.initialUser,e.maxConcurrentLimboResolutions,t)}async terminate(){await async function(t){const n=q(t);N(jt,"RemoteStore shutting down."),n.xu.add(5),await po(n),n.Du.shutdown(),n.Cu.set("Unknown")}(this.remoteStore),this.datastore?.terminate(),this.eventManager?.terminate()}}Qi.provider={build:()=>new Qi};/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const qn="FirestoreClient";class AR{constructor(e,t,n,s,i){this.authCredentials=e,this.appCheckCredentials=t,this.asyncQueue=n,this._databaseInfo=s,this.user=Ce.UNAUTHENTICATED,this.clientId=pl.newId(),this.authCredentialListener=()=>Promise.resolve(),this.appCheckCredentialListener=()=>Promise.resolve(),this._uninitializedComponentsProvider=i,this.authCredentials.start(n,async o=>{N(qn,"Received user=",o.uid),await this.authCredentialListener(o),this.user=o}),this.appCheckCredentials.start(n,o=>(N(qn,"Received new app check token=",o),this.appCheckCredentialListener(o,this.user)))}get configuration(){return{asyncQueue:this.asyncQueue,databaseInfo:this._databaseInfo,clientId:this.clientId,authCredentials:this.authCredentials,appCheckCredentials:this.appCheckCredentials,initialUser:this.user,maxConcurrentLimboResolutions:100}}setCredentialChangeListener(e){this.authCredentialListener=e}setAppCheckTokenChangeListener(e){this.appCheckCredentialListener=e}terminate(){this.asyncQueue.enterRestrictedMode();const e=new Ut;return this.asyncQueue.enqueueAndForgetEvenWhileRestricted(async()=>{try{this._onlineComponents&&await this._onlineComponents.terminate(),this._offlineComponents&&await this._offlineComponents.terminate(),this.authCredentials.shutdown(),this.appCheckCredentials.shutdown(),e.resolve()}catch(t){const n=mh(t,"Failed to shutdown persistence");e.reject(n)}}),e.promise}}async function mu(r,e){r.asyncQueue.verifyOperationInProgress(),N(qn,"Initializing OfflineComponentProvider");const t=r.configuration;await e.initialize(t);let n=t.initialUser;r.setCredentialChangeListener(async s=>{n.isEqual(s)||(await H_(e.localStore,s),n=s)}),e.persistence.setDatabaseDeletedListener(()=>r.terminate()),r._offlineComponents=e}async function mp(r,e){r.asyncQueue.verifyOperationInProgress();const t=await bR(r);N(qn,"Initializing OnlineComponentProvider"),await e.initialize(t,r.configuration),r.setCredentialChangeListener(n=>cp(e.remoteStore,n)),r.setAppCheckTokenChangeListener((n,s)=>cp(e.remoteStore,s)),r._onlineComponents=e}async function bR(r){if(!r._offlineComponents)if(r._uninitializedComponentsProvider){N(qn,"Using user provided OfflineComponentProvider");try{await mu(r,r._uninitializedComponentsProvider._offline)}catch(e){const t=e;if(!function(s){return s.name==="FirebaseError"?s.code===C.FAILED_PRECONDITION||s.code===C.UNIMPLEMENTED:!(typeof DOMException<"u"&&s instanceof DOMException)||s.code===22||s.code===20||s.code===11}(t))throw t;_t("Error using user provided cache. Falling back to memory cache: "+t),await mu(r,new Wi)}}else N(qn,"Using default OfflineComponentProvider"),await mu(r,new ER(void 0));return r._offlineComponents}async function py(r){return r._onlineComponents||(r._uninitializedComponentsProvider?(N(qn,"Using user provided OnlineComponentProvider"),await mp(r,r._uninitializedComponentsProvider._online)):(N(qn,"Using default OnlineComponentProvider"),await mp(r,new Qi))),r._onlineComponents}function RR(r){return py(r).then(e=>e.syncEngine)}async function La(r){const e=await py(r),t=e.eventManager;return t.onListen=sR.bind(null,e.syncEngine),t.onUnlisten=oR.bind(null,e.syncEngine),t.onFirstRemoteStoreListen=iR.bind(null,e.syncEngine),t.onLastRemoteStoreUnlisten=aR.bind(null,e.syncEngine),t}function PR(r,e,t,n){const s=new fh(n),i=new wh(e,s,t);return r.asyncQueue.enqueueAndForget(async()=>_h(await La(r),i)),()=>{s.Bu(),r.asyncQueue.enqueueAndForget(async()=>yh(await La(r),i))}}function my(r,e,t={}){const n=new Ut;return r.asyncQueue.enqueueAndForget(async()=>function(i,o,c,u,l){const f=new fh({next:_=>{f.Bu(),o.enqueueAndForget(()=>yh(i,p));const P=_.docs.has(c);!P&&_.fromCache?l.reject(new M(C.UNAVAILABLE,"Failed to get document because the client is offline.")):P&&_.fromCache&&u&&u.source==="server"?l.reject(new M(C.UNAVAILABLE,'Failed to get document from server. (However, this document does exist in the local cache. Run again without setting source to "server" to retrieve the cached document.)')):l.resolve(_)},error:_=>l.reject(_)}),p=new wh(ro(c.path),f,{includeMetadataChanges:!0,waitForSyncWhenOnline:!0});return _h(i,p)}(await La(r),r.asyncQueue,e,t,n)),n.promise}function SR(r,e,t={}){const n=new Ut;return r.asyncQueue.enqueueAndForget(async()=>function(i,o,c,u,l){const f=new fh({next:_=>{f.Bu(),o.enqueueAndForget(()=>yh(i,p)),_.fromCache&&u.source==="server"?l.reject(new M(C.UNAVAILABLE,'Failed to get documents from server. (However, these documents may exist in the local cache. Run again without setting source to "server" to retrieve the cached documents.)')):l.resolve(_)},error:_=>l.reject(_)}),p=new wh(c instanceof gi?SA(c):c,f,{includeMetadataChanges:!0,waitForSyncWhenOnline:!0});return _h(i,p)}(await La(r),r.asyncQueue,e,t,n)),n.promise}function VR(r,e){const t=new Ut;return r.asyncQueue.enqueueAndForget(async()=>cR(await RR(r),e,t)),t.promise}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let gy=class{constructor(e,t,n,s,i){this._firestore=e,this._userDataWriter=t,this._key=n,this._document=s,this._converter=i}get id(){return this._key.path.lastSegment()}get ref(){return new ye(this._firestore,this._converter,this._key)}exists(){return this._document!==null}data(){if(this._document){if(this._converter){const e=new xR(this._firestore,this._userDataWriter,this._key,this._document,null);return this._converter.fromFirestore(e)}return this._userDataWriter.convertValue(this._document.data.value)}}_fieldsProto(){return this._document?.data.clone().value.mapValue.fields??void 0}get(e){if(this._document){const t=this._document.data.field(oo("DocumentSnapshot.get",e));if(t!==null)return this._userDataWriter.convertValue(t)}}},xR=class extends gy{data(){return super.data()}};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class CR{convertValue(e,t="none"){switch(Ee(e)){case 0:return null;case 2:return e.booleanValue;case 3:if("mapValue"in e){if(On(e))return this.convertToInt32Value(e.mapValue);if(It(e))return this.convertToDecimal128Value(e.mapValue)}return fe(e.integerValue||e.doubleValue);case 4:return this.convertTimestamp(e.timestampValue);case 6:return this.convertServerTimestamp(e,t);case 7:return e.stringValue;case 8:return"bytesValue"in e?this.convertBytes(Et(e.bytesValue)):this.convertToBytesWithSubtype(e.mapValue);case 9:return this.convertReference(e.referenceValue);case 11:return this.convertGeoPoint(e.geoPointValue);case 13:return this.convertArray(e.arrayValue,t);case 15:return this.convertObject(e.mapValue,t);case 14:return this.convertVectorValue(e.mapValue);case 12:return this.convertToRegexValue(e.mapValue);case 10:return this.convertToBsonObjectId(e.mapValue);case 5:return this.convertToBsonTimestamp(e.mapValue);case 16:return Qt.instance();case 1:return Yt.instance();default:throw B(62114,{value:e})}}convertObject(e,t){return this.convertObjectMap(e.fields,t)}convertObjectMap(e,t="none"){const n={};return Dr(e,(s,i)=>{n[s]=this.convertValue(i,t)}),n}convertVectorValue(e){const t=e.fields?.[Rr].arrayValue?.values?.map(n=>fe(n.doubleValue));return new et(t)}convertToBsonObjectId(e){const t=e.fields?.[Pr]?.stringValue??"";return new Cl(t)}convertToBytesWithSubtype(e){const t=e.fields?.[hs],n=t?.bytesValue;if(!n)throw new Error("Received incorrect bytesValue for Bytes with subtype");const s=Et(n).toUint8Array();if(s.length===0)throw new Error("Received empty bytesValue for Bytes with subtype");const i=s[0],o=s.slice(1);return new it(le.fromUint8Array(o),i)}convertToBsonTimestamp(e){const t=e.fields?.[Wt],n=Number(t?.mapValue?.fields?.[Si]?.integerValue),s=Number(t?.mapValue?.fields?.[Vi]?.integerValue);return new Nl(n,s)}convertToRegexValue(e){const t=e.fields?.[Ct]?.mapValue?.fields?.[us]?.stringValue??"",n=e.fields?.[Ct]?.mapValue?.fields?.[ls]?.stringValue??"";return new Ml(t,n)}convertToInt32Value(e){const t=Number(e.fields?.[zn]?.integerValue);return new Ol(t)}convertToDecimal128Value(e){const t=e.fields?.[rn]?.stringValue??"";return new kl(t)}convertGeoPoint(e){return new Mt(fe(e.latitude),fe(e.longitude))}convertArray(e,t){return(e.values||[]).map(n=>this.convertValue(n,t))}convertServerTimestamp(e,t){switch(t){case"previous":const n=eo(e);return n==null?null:this.convertValue(n,t);case"estimate":return this.convertTimestamp(as(e));default:return null}}convertTimestamp(e){const t=nn(e);return new ae(t.seconds,t.nanos)}convertDocumentKey(e,t){const n=re.fromString(e);k(Fg(n),9688,{name:e});const s=new Dn(n.get(1),n.get(3)),i=new U(n.popFirst(5));return s.isEqual(t)||Ie(`A document reference to ${i} refers to a different database (${s.projectId}/${s.database}), which is not supported. It will be treated as a reference in the current database (${t.projectId}/${t.database}) instead.`),i}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function NR(r,e,t){let n;return n=r?t&&(t.merge||t.mergeFields)?r.toFirestore(e,t):r.toFirestore(e):e,n}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const gp="AsyncQueue";class _p{constructor(e=Promise.resolve()){this._E=[],this.oE=!1,this.aE=[],this.uE=null,this.cE=!1,this.lE=!1,this.EE=[],this._r=new zg(this,"async_queue_retry"),this.hE=()=>{const n=sa();n&&N(gp,"Visibility state changed to "+n.visibilityState),this._r.Xn()},this.TE=e;const t=sa();t&&typeof t.addEventListener=="function"&&t.addEventListener("visibilitychange",this.hE)}get isShuttingDown(){return this.oE}enqueueAndForget(e){this.enqueue(e)}enqueueAndForgetEvenWhileRestricted(e){this.PE(),this.IE(e)}enterRestrictedMode(e){if(!this.oE){this.oE=!0,this.lE=e||!1;const t=sa();t&&typeof t.removeEventListener=="function"&&t.removeEventListener("visibilitychange",this.hE)}}enqueue(e){if(this.PE(),this.oE)return new Promise(()=>{});const t=new Ut;return this.IE(()=>this.oE&&this.lE?Promise.resolve():(e().then(t.resolve,t.reject),t.promise)).then(()=>t.promise)}enqueueRetryable(e){this.enqueueAndForget(()=>(this._E.push(e),this.RE()))}async RE(){if(this._E.length!==0){try{await this._E[0](),this._E.shift(),this._r.reset()}catch(e){if(!Hn(e))throw e;N(gp,"Operation failed with retryable error: "+e)}this._E.length>0&&this._r.Yn(()=>this.RE())}}IE(e){const t=this.TE.then(()=>(this.cE=!0,e().catch(n=>{throw this.uE=n,this.cE=!1,Ie("INTERNAL UNHANDLED ERROR: ",yp(n)),n}).then(n=>(this.cE=!1,n))));return this.TE=t,t}enqueueAfterDelay(e,t,n){this.PE(),this.EE.indexOf(e)>-1&&(t=0);const s=ph.createAndSchedule(this,e,t,n,i=>this.AE(i));return this.aE.push(s),s}PE(){this.uE&&B(47125,{VE:yp(this.uE)})}verifyOperationInProgress(){}async dE(){let e;do e=this.TE,await e;while(e!==this.TE)}fE(e){for(const t of this.aE)if(t.timerId===e)return!0;return!1}mE(e){return this.dE().then(()=>{this.aE.sort((t,n)=>t.targetTimeMs-n.targetTimeMs);for(const t of this.aE)if(t.skipDelay(),e!=="all"&&t.timerId===e)break;return this.dE()})}pE(e){this.EE.push(e)}AE(e){const t=this.aE.indexOf(e);this.aE.splice(t,1)}}function yp(r){let e=r.message||"";return r.stack&&(e=r.stack.includes(r.message)?r.stack:r.message+`
`+r.stack),e}class $n extends uc{constructor(e,t,n,s){super(e,t,n,s),this.type="firestore",this._queue=new _p,this._persistenceKey=s?.name||"[DEFAULT]"}async _terminate(){if(this._firestoreClient){const e=this._firestoreClient.terminate();this._queue=new _p(e),this._firestoreClient=void 0,await e}}}function IV(r,e,t){t||(t=Pi);const n=hn(r,"firestore");if(n.isInitialized(t)){const s=n.getImmediate({identifier:t}),i=n.getOptions(t);if(tn(i,e))return s;throw new M(C.FAILED_PRECONDITION,"initializeFirestore() has already been called with different options. To avoid this error, call initializeFirestore() with the same options as when it was originally called, or call getFirestore() to return the already initialized instance.")}if(e.cacheSizeBytes!==void 0&&e.localCache!==void 0)throw new M(C.INVALID_ARGUMENT,"cache and cacheSizeBytes cannot be specified at the same time as cacheSizeBytes willbe deprecated. Instead, specify the cache size in the cache object");if(e.cacheSizeBytes!==void 0&&e.cacheSizeBytes!==-1&&e.cacheSizeBytes<Yg)throw new M(C.INVALID_ARGUMENT,"cacheSizeBytes must be at least 1048576");return e.host&&Nr(e.host)&&Ha(e.host),n.initialize({options:e,instanceIdentifier:t})}function wV(r,e){const t=typeof r=="object"?r:Qa(),n=typeof r=="string"?r:Pi,s=hn(t,"firestore").getImmediate({identifier:n});if(!s._initialized){const i=Jp("firestore");i&&K0(s,...i)}return s}function mo(r){if(r._terminated)throw new M(C.FAILED_PRECONDITION,"The client has already been terminated.");return r._firestoreClient||kR(r),r._firestoreClient}function kR(r){const e=r._freezeSettings(),t=q0(r._databaseId,r._app?.options.appId||"",r._persistenceKey,r._app?.options.apiKey,e);r._componentsProvider||e.localCache?._offlineComponentProvider&&e.localCache?._onlineComponentProvider&&(r._componentsProvider={_offline:e.localCache._offlineComponentProvider,_online:e.localCache._onlineComponentProvider}),r._firestoreClient=new AR(r._authCredentials,r._appCheckCredentials,r._queue,t,r._componentsProvider&&function(s){const i=s?._online.build();return{_offline:s?._offline.build(i),_online:i}}(r._componentsProvider))}/**
 * @license
 * Copyright 2024 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Rh extends CR{constructor(e){super(),this.firestore=e}convertBytes(e){return new it(e)}convertReference(e){const t=this.convertDocumentKey(e,this.firestore._databaseId);return new ye(this.firestore,null,t)}}class ui{constructor(e,t){this.hasPendingWrites=e,this.fromCache=t}isEqual(e){return this.hasPendingWrites===e.hasPendingWrites&&this.fromCache===e.fromCache}}class Ir extends gy{constructor(e,t,n,s,i,o){super(e,t,n,s,o),this._firestore=e,this._firestoreImpl=e,this.metadata=i}exists(){return super.exists()}data(e={}){if(this._document){if(this._converter){const t=new ia(this._firestore,this._userDataWriter,this._key,this._document,this.metadata,null);return this._converter.fromFirestore(t,e)}return this._userDataWriter.convertValue(this._document.data.value,e.serverTimestamps)}}get(e,t={}){if(this._document){const n=this._document.data.field(oo("DocumentSnapshot.get",e));if(n!==null)return this._userDataWriter.convertValue(n,t.serverTimestamps)}}toJSON(){if(this.metadata.hasPendingWrites)throw new M(C.FAILED_PRECONDITION,"DocumentSnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e=this._document,t={};return t.type=Ir._jsonSchemaVersion,t.bundle="",t.bundleSource="DocumentSnapshot",t.bundleName=this._key.toString(),!e||!e.isValidDocument()||!e.isFoundDocument()?t:(this._userDataWriter.convertObjectMap(e.data.value.mapValue.fields,"previous"),t.bundle=(this._firestore,this.ref.path,"NOT SUPPORTED"),t)}}Ir._jsonSchemaVersion="firestore/documentSnapshot/1.0",Ir._jsonSchema={type:we("string",Ir._jsonSchemaVersion),bundleSource:we("string","DocumentSnapshot"),bundleName:we("string"),bundle:we("string")};class ia extends Ir{data(e={}){return super.data(e)}}class wr{constructor(e,t,n,s){this._firestore=e,this._userDataWriter=t,this._snapshot=s,this.metadata=new ui(s.hasPendingWrites,s.fromCache),this.query=n}get docs(){const e=[];return this.forEach(t=>e.push(t)),e}get size(){return this._snapshot.docs.size}get empty(){return this.size===0}forEach(e,t){this._snapshot.docs.forEach(n=>{e.call(t,new ia(this._firestore,this._userDataWriter,n.key,n,new ui(this._snapshot.mutatedKeys.has(n.key),this._snapshot.fromCache),this.query.converter))})}docChanges(e={}){const t=!!e.includeMetadataChanges;if(t&&this._snapshot.excludesMetadataChanges)throw new M(C.INVALID_ARGUMENT,"To include metadata changes with your document changes, you must also pass { includeMetadataChanges:true } to onSnapshot().");return this._cachedChanges&&this._cachedChangesIncludeMetadataChanges===t||(this._cachedChanges=function(s,i){if(s._snapshot.oldDocs.isEmpty()){let o=0;return s._snapshot.docChanges.map(c=>{_e(s._snapshot.query)?Qu(s._snapshot.query):Rl(s.query._query);const u=new ia(s._firestore,s._userDataWriter,c.doc.key,c.doc,new ui(s._snapshot.mutatedKeys.has(c.doc.key),s._snapshot.fromCache),s.query.converter);return c.doc,{type:"added",doc:u,oldIndex:-1,newIndex:o++}})}{let o=s._snapshot.oldDocs;return s._snapshot.docChanges.filter(c=>i||c.type!==3).map(c=>{const u=new ia(s._firestore,s._userDataWriter,c.doc.key,c.doc,new ui(s._snapshot.mutatedKeys.has(c.doc.key),s._snapshot.fromCache),s.query.converter);let l=-1,f=-1;return c.type!==0&&(l=o.indexOf(c.doc.key),o=o.delete(c.doc.key)),c.type!==1&&(o=o.add(c.doc),f=o.indexOf(c.doc.key)),{type:DR(c.type),doc:u,oldIndex:l,newIndex:f}})}}(this,t),this._cachedChangesIncludeMetadataChanges=t),this._cachedChanges}toJSON(){if(this.metadata.hasPendingWrites)throw new M(C.FAILED_PRECONDITION,"QuerySnapshot.toJSON() attempted to serialize a document with pending writes. Await waitForPendingWrites() before invoking toJSON().");const e={};e.type=wr._jsonSchemaVersion,e.bundleSource="QuerySnapshot",e.bundleName=pl.newId(),this._firestore._databaseId.database,this._firestore._databaseId.projectId;const t=[],n=[],s=[];return this.docs.forEach(i=>{i._document!==null&&(t.push(i._document),n.push(this._userDataWriter.convertObjectMap(i._document.data.value.mapValue.fields,"previous")),s.push(i.ref.path))}),e.bundle=(this._firestore,this.query._query,e.bundleName,"NOT SUPPORTED"),e}}function DR(r){switch(r){case 0:return"added";case 2:case 3:return"modified";case 1:return"removed";default:return B(61501,{type:r})}}/**
 * @license
 * Copyright 2025 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */wr._jsonSchemaVersion="firestore/querySnapshot/1.0",wr._jsonSchema={type:we("string",wr._jsonSchemaVersion),bundleSource:we("string","QuerySnapshot"),bundleName:we("string"),bundle:we("string")};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function _y(r){if(r.limitType==="L"&&r.explicitOrderBy.length===0)throw new M(C.UNIMPLEMENTED,"limitToLast() queries require specifying at least one orderBy() clause")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ip(r){return function(t,n){if(typeof t!="object"||t===null)return!1;const s=t;for(const i of n)if(i in s&&typeof s[i]=="function")return!0;return!1}(r,["next","error","complete"])}class OR{constructor(e){let t;this.kind="persistent",e?.tabManager?(e.tabManager._initialize(e),t=e.tabManager):(t=UR(void 0),t._initialize(e)),this._onlineComponentProvider=t._onlineComponentProvider,this._offlineComponentProvider=t._offlineComponentProvider}toJSON(){return{kind:this.kind}}}function TV(r){return new OR(r)}class LR{constructor(e){this.forceOwnership=e,this.kind="persistentSingleTab"}toJSON(){return{kind:this.kind}}_initialize(e){this._onlineComponentProvider=Qi.provider,this._offlineComponentProvider={build:t=>new fy(t,e?.cacheSizeBytes,this.forceOwnership)}}}class MR{constructor(){this.kind="PersistentMultipleTab"}toJSON(){return{kind:this.kind}}_initialize(e){this._onlineComponentProvider=Qi.provider,this._offlineComponentProvider={build:t=>new vR(t,e?.cacheSizeBytes)}}}function UR(r){return new LR(r?.forceOwnership)}function EV(){return new MR}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vV(r){r=at(r,ye);const e=at(r.firestore,$n),t=mo(e);return my(t,r._key).then(n=>Ph(e,r,n))}function AV(r){r=at(r,ye);const e=at(r.firestore,$n),t=mo(e);return my(t,r._key,{source:"server"}).then(n=>Ph(e,r,n))}function bV(r){r=at(r,io);const e=at(r.firestore,$n),t=mo(e),n=new Rh(e);return _y(r._query),SR(t,r._query).then(s=>new wr(e,n,r,s))}function RV(r,e,t){r=at(r,ye);const n=at(r.firestore,$n),s=NR(r.converter,e,t),i=Y0(n);return yy(n,[J0(i,"setDoc",r._key,s,r.converter!==null,t).toMutation(r._key,Ye.none())])}function PV(r){return yy(at(r.firestore,$n),[new sc(r._key,Ye.none())])}function SV(r,...e){r=$e(r);let t={includeMetadataChanges:!1,source:"default"},n=0;typeof e[n]!="object"||Ip(e[n])||(t=e[n++]);const s={includeMetadataChanges:t.includeMetadataChanges,source:t.source};if(Ip(e[n])){const l=e[n];e[n]=l.next?.bind(l),e[n+1]=l.error?.bind(l),e[n+2]=l.complete?.bind(l)}let i,o,c;if(r instanceof ye)o=at(r.firestore,$n),c=ro(r._key.path),i={next:l=>{e[n]&&e[n](Ph(o,r,l))},error:e[n+1],complete:e[n+2]};else{const l=at(r,io);o=at(l.firestore,$n),c=l._query;const f=new Rh(o);i={next:p=>{e[n]&&e[n](new wr(o,f,l,p))},error:e[n+1],complete:e[n+2]},_y(r._query)}const u=mo(o);return PR(u,c,s,i)}function yy(r,e){const t=mo(r);return VR(t,e)}function Ph(r,e,t){const n=t.docs.get(e._key),s=new Rh(r);return new Ir(r,s,e._key,n,new ui(t.hasPendingWrites,t.fromCache),e.converter)}const wp="@firebase/firestore",Tp="4.20.0";(function(e,t=!0){EE(kr),bt(new gt("firestore",(n,{instanceIdentifier:s,options:i})=>{const o=n.getProvider("app").getImmediate(),c=new $n(new R0(n.getProvider("auth-internal")),new V0(o,n.getProvider("app-check-internal")),CE(o,s),o);return i={useFetchStreams:t,...i},c._setSettings(i),c},"PUBLIC").setMultipleInstances(!0)),Xe(wp,Tp,e),Xe(wp,Tp,"esm2020")})();function Iy(){return{"dependent-sdk-initialized-before-auth":"Another Firebase SDK was initialized and is trying to use Auth before Auth is initialized. Please be sure to call `initializeAuth` or `getAuth` before starting any other Firebase SDK."}}const FR=Iy,wy=new Cr("auth","Firebase",Iy());/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ma=new Wa("@firebase/auth");function oa(r,...e){Ma.logLevel<=ne.WARN&&Ma.warn(`Auth (${kr}): ${r}`,...e)}function aa(r,...e){Ma.logLevel<=ne.ERROR&&Ma.error(`Auth (${kr}): ${r}`,...e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function un(r,...e){throw Vh(r,...e)}function Ft(r,...e){return Vh(r,...e)}function Sh(r,e,t){const n={...FR(),[e]:t};return new Cr("auth","Firebase",n).create(e,{appName:r.name})}function kn(r){return Sh(r,"operation-not-supported-in-this-environment","Operations that alter the current user are not supported in conjunction with FirebaseServerApp")}function Vh(r,...e){if(typeof r!="string"){const t=e[0],n=[...e.slice(1)];return n[0]&&(n[0].appName=r.name),r._errorFactory.create(t,...n)}return wy.create(r,...e)}function Y(r,e,...t){if(!r)throw Vh(e,...t)}function Jt(r){const e="INTERNAL ASSERTION FAILED: "+r;throw aa(e),new Error(e)}function ln(r,e){r||Jt(e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function rl(){return typeof self<"u"&&self.location?.href||""}function BR(){return Ep()==="http:"||Ep()==="https:"}function Ep(){return typeof self<"u"&&self.location?.protocol||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function qR(){return typeof navigator<"u"&&navigator&&"onLine"in navigator&&typeof navigator.onLine=="boolean"&&(BR()||ol()||"connection"in navigator)?navigator.onLine:!0}function $R(){if(typeof navigator>"u")return null;const r=navigator;return r.languages&&r.languages[0]||r.language||null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class go{constructor(e,t){this.shortDelay=e,this.longDelay=t,ln(t>e,"Short delay should be less than long delay!"),this.isMobile=qI()||jI()}get(){return qR()?this.isMobile?this.longDelay:this.shortDelay:Math.min(5e3,this.shortDelay)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function xh(r,e){ln(r.emulator,"Emulator should always be set here");const{url:t}=r.emulator;return e?`${t}${e.startsWith("/")?e.slice(1):e}`:t}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ty{static initialize(e,t,n){this.fetchImpl=e,t&&(this.headersImpl=t),n&&(this.responseImpl=n)}static fetch(){if(this.fetchImpl)return this.fetchImpl;if(typeof self<"u"&&"fetch"in self)return self.fetch;if(typeof globalThis<"u"&&globalThis.fetch)return globalThis.fetch;if(typeof fetch<"u")return fetch;Jt("Could not find fetch implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static headers(){if(this.headersImpl)return this.headersImpl;if(typeof self<"u"&&"Headers"in self)return self.Headers;if(typeof globalThis<"u"&&globalThis.Headers)return globalThis.Headers;if(typeof Headers<"u")return Headers;Jt("Could not find Headers implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}static response(){if(this.responseImpl)return this.responseImpl;if(typeof self<"u"&&"Response"in self)return self.Response;if(typeof globalThis<"u"&&globalThis.Response)return globalThis.Response;if(typeof Response<"u")return Response;Jt("Could not find Response implementation, make sure you call FetchProvider.initialize() with an appropriate polyfill")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const jR={CREDENTIAL_MISMATCH:"custom-token-mismatch",MISSING_CUSTOM_TOKEN:"internal-error",INVALID_IDENTIFIER:"invalid-email",MISSING_CONTINUE_URI:"internal-error",INVALID_PASSWORD:"wrong-password",MISSING_PASSWORD:"missing-password",INVALID_LOGIN_CREDENTIALS:"invalid-credential",EMAIL_EXISTS:"email-already-in-use",PASSWORD_LOGIN_DISABLED:"operation-not-allowed",INVALID_IDP_RESPONSE:"invalid-credential",INVALID_PENDING_TOKEN:"invalid-credential",FEDERATED_USER_ID_ALREADY_LINKED:"credential-already-in-use",MISSING_REQ_TYPE:"internal-error",EMAIL_NOT_FOUND:"user-not-found",RESET_PASSWORD_EXCEED_LIMIT:"too-many-requests",EXPIRED_OOB_CODE:"expired-action-code",INVALID_OOB_CODE:"invalid-action-code",MISSING_OOB_CODE:"internal-error",CREDENTIAL_TOO_OLD_LOGIN_AGAIN:"requires-recent-login",INVALID_ID_TOKEN:"invalid-user-token",TOKEN_EXPIRED:"user-token-expired",USER_NOT_FOUND:"user-token-expired",TOO_MANY_ATTEMPTS_TRY_LATER:"too-many-requests",PASSWORD_DOES_NOT_MEET_REQUIREMENTS:"password-does-not-meet-requirements",INVALID_CODE:"invalid-verification-code",INVALID_SESSION_INFO:"invalid-verification-id",INVALID_TEMPORARY_PROOF:"invalid-credential",MISSING_SESSION_INFO:"missing-verification-id",SESSION_EXPIRED:"code-expired",MISSING_ANDROID_PACKAGE_NAME:"missing-android-pkg-name",UNAUTHORIZED_DOMAIN:"unauthorized-continue-uri",INVALID_OAUTH_CLIENT_ID:"invalid-oauth-client-id",ADMIN_ONLY_OPERATION:"admin-restricted-operation",INVALID_MFA_PENDING_CREDENTIAL:"invalid-multi-factor-session",MFA_ENROLLMENT_NOT_FOUND:"multi-factor-info-not-found",MISSING_MFA_ENROLLMENT_ID:"missing-multi-factor-info",MISSING_MFA_PENDING_CREDENTIAL:"missing-multi-factor-session",SECOND_FACTOR_EXISTS:"second-factor-already-in-use",SECOND_FACTOR_LIMIT_EXCEEDED:"maximum-second-factor-count-exceeded",BLOCKING_FUNCTION_ERROR_RESPONSE:"internal-error",RECAPTCHA_NOT_ENABLED:"recaptcha-not-enabled",MISSING_RECAPTCHA_TOKEN:"missing-recaptcha-token",INVALID_RECAPTCHA_TOKEN:"invalid-recaptcha-token",INVALID_RECAPTCHA_ACTION:"invalid-recaptcha-action",MISSING_CLIENT_TYPE:"missing-client-type",MISSING_RECAPTCHA_VERSION:"missing-recaptcha-version",INVALID_RECAPTCHA_VERSION:"invalid-recaptcha-version",INVALID_REQ_TYPE:"invalid-req-type"};/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const zR=["/v1/accounts:signInWithCustomToken","/v1/accounts:signInWithEmailLink","/v1/accounts:signInWithIdp","/v1/accounts:signInWithPassword","/v1/accounts:signInWithPhoneNumber","/v1/token"],GR=new go(3e4,6e4);function Rc(r,e){return r.tenantId&&!e.tenantId?{...e,tenantId:r.tenantId}:e}async function Os(r,e,t,n,s={}){return Ey(r,s,async()=>{let i={},o={};n&&(e==="GET"?o=n:i={body:JSON.stringify(n)});const c=Ji({...o,key:r.config.apiKey}).slice(1),u=await r._getAdditionalHeaders();u["Content-Type"]="application/json",r.languageCode&&(u["X-Firebase-Locale"]=r.languageCode);const l={method:e,headers:u,...i};return $I()||(l.referrerPolicy="strict-origin-when-cross-origin"),r.emulatorConfig&&Nr(r.emulatorConfig.host)&&(l.credentials="include"),Ty.fetch()(await Ay(r,r.config.apiHost,t,c),l)})}async function Ey(r,e,t){r._canInitEmulator=!1;const n={...jR,...e};try{const s=new KR(r),i=await Promise.race([t(),s.promise]);s.clearNetworkTimeout();const o=await i.json();if("needConfirmation"in o)throw Go(r,"account-exists-with-different-credential",o);if(i.ok&&!("errorMessage"in o))return o;{const c=i.ok?o.errorMessage:o.error.message,[u,l]=c.split(" : ");if(u==="FEDERATED_USER_ID_ALREADY_LINKED")throw Go(r,"credential-already-in-use",o);if(u==="EMAIL_EXISTS")throw Go(r,"email-already-in-use",o);if(u==="USER_DISABLED")throw Go(r,"user-disabled",o);const f=n[u]||u.toLowerCase().replace(/[_\s]+/g,"-");if(l)throw Sh(r,f,l);un(r,f)}}catch(s){if(s instanceof wt)throw s;un(r,"network-request-failed",{message:String(s)})}}async function vy(r,e,t,n,s={}){const i=await Os(r,e,t,n,s);return"mfaPendingCredential"in i&&un(r,"multi-factor-auth-required",{_serverResponse:i}),i}async function Ay(r,e,t,n){const s=`${e}${t}?${n}`,i=r,o=i.config.emulator?xh(r.config,s):`${r.config.apiScheme}://${s}`;return zR.includes(t)&&(await i._persistenceManagerAvailable,i._getPersistenceType()==="COOKIE")?i._getPersistence()._getFinalTarget(o).toString():o}class KR{clearNetworkTimeout(){clearTimeout(this.timer)}constructor(e){this.auth=e,this.timer=null,this.promise=new Promise((t,n)=>{this.timer=setTimeout(()=>n(Ft(this.auth,"network-request-failed")),GR.get())})}}function Go(r,e,t){const n={appName:r.name};t.email&&(n.email=t.email),t.phoneNumber&&(n.phoneNumber=t.phoneNumber);const s=Ft(r,e,n);return s.customData._tokenResponse=t,s}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function HR(r,e){return Os(r,"POST","/v1/accounts:delete",e)}async function Ua(r,e){return Os(r,"POST","/v1/accounts:lookup",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ei(r){if(r)try{const e=new Date(Number(r));if(!isNaN(e.getTime()))return e.toUTCString()}catch{}}async function WR(r,e=!1){const t=$e(r),n=await t.getIdToken(e),s=Ch(n);Y(s&&s.exp&&s.auth_time&&s.iat,t.auth,"internal-error");const i=typeof s.firebase=="object"?s.firebase:void 0,o=i?.sign_in_provider;return{claims:s,token:n,authTime:Ei(gu(s.auth_time)),issuedAtTime:Ei(gu(s.iat)),expirationTime:Ei(gu(s.exp)),signInProvider:o||null,signInSecondFactor:i?.sign_in_second_factor||null}}function gu(r){return Number(r)*1e3}function Ch(r){const[e,t,n]=r.split(".");if(e===void 0||t===void 0||n===void 0)return aa("JWT malformed, contained fewer than 3 sections"),null;try{const s=Wp(t);return s?JSON.parse(s):(aa("Failed to decode base64 JWT payload"),null)}catch(s){return aa("Caught error parsing JWT payload as JSON",s?.toString()),null}}function vp(r){const e=Ch(r);return Y(e,"internal-error"),Y(typeof e.exp<"u","internal-error"),Y(typeof e.iat<"u","internal-error"),Number(e.exp)-Number(e.iat)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Yi(r,e,t=!1){if(t)return e;try{return await e}catch(n){throw by(n)&&r.auth.currentUser===r&&await r.auth.signOut(),n}}function by(r){return r instanceof wt?r.code==="auth/user-disabled"||r.code==="auth/user-token-expired":!1}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class QR{constructor(e){this.user=e,this.isRunning=!1,this.timerId=null,this.errorBackoff=3e4}_start(){this.isRunning||(this.isRunning=!0,this.schedule())}_stop(){this.isRunning&&(this.isRunning=!1,this.timerId!==null&&clearTimeout(this.timerId))}getInterval(e){if(e){const t=this.errorBackoff;return this.errorBackoff=Math.min(this.errorBackoff*2,96e4),t}else{this.errorBackoff=3e4;const n=(this.user.stsTokenManager.expirationTime??0)-Date.now()-3e5;return Math.max(0,n)}}schedule(e=!1){if(!this.isRunning)return;const t=this.getInterval(e);this.timerId=setTimeout(async()=>{await this.iteration()},t)}async iteration(){try{await this.user.getIdToken(!0)}catch(e){e?.code==="auth/network-request-failed"&&this.schedule(!0);return}this.schedule()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class sl{constructor(e,t){this.createdAt=e,this.lastLoginAt=t,this._initializeTime()}_initializeTime(){this.lastSignInTime=Ei(this.lastLoginAt),this.creationTime=Ei(this.createdAt)}_copy(e){this.createdAt=e.createdAt,this.lastLoginAt=e.lastLoginAt,this._initializeTime()}toJSON(){return{createdAt:this.createdAt,lastLoginAt:this.lastLoginAt}}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function Fa(r){const e=r.auth,t=await r.getIdToken(),n=await Yi(r,Ua(e,{idToken:t}));Y(n?.users.length,e,"internal-error");const s=n.users[0];r._notifyReloadListener(s);const i=s.providerUserInfo?.length?Ry(s.providerUserInfo):[],o=JR(r.providerData,i),c=r.isAnonymous,u=!(r.email&&s.passwordHash)&&!o?.length,l=c?u:!1,f={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:o,metadata:new sl(s.createdAt,s.lastLoginAt),isAnonymous:l};Object.assign(r,f)}async function YR(r){const e=$e(r);await Fa(e),await e.auth._persistUserIfCurrent(e),e.auth._notifyListenersIfCurrent(e)}function JR(r,e){return[...r.filter(n=>!e.some(s=>s.providerId===n.providerId)),...e]}function Ry(r){return r.map(({providerId:e,...t})=>({providerId:e,uid:t.rawId||"",displayName:t.displayName||null,email:t.email||null,phoneNumber:t.phoneNumber||null,photoURL:t.photoUrl||null}))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function XR(r,e){const t=await Ey(r,{},async()=>{const n=Ji({grant_type:"refresh_token",refresh_token:e}).slice(1),{tokenApiHost:s,apiKey:i}=r.config,o=await Ay(r,s,"/v1/token",`key=${i}`),c=await r._getAdditionalHeaders();c["Content-Type"]="application/x-www-form-urlencoded";const u={method:"POST",headers:c,body:n};return r.emulatorConfig&&Nr(r.emulatorConfig.host)&&(u.credentials="include"),Ty.fetch()(o,u)});return{accessToken:t.access_token,expiresIn:t.expires_in,refreshToken:t.refresh_token}}async function ZR(r,e){return Os(r,"POST","/v2/accounts:revokeToken",Rc(r,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class ss{constructor(){this.refreshToken=null,this.accessToken=null,this.expirationTime=null}get isExpired(){return!this.expirationTime||Date.now()>this.expirationTime-3e5}updateFromServerResponse(e){Y(e.idToken,"internal-error"),Y(typeof e.idToken<"u","internal-error"),Y(typeof e.refreshToken<"u","internal-error");const t="expiresIn"in e&&typeof e.expiresIn<"u"?Number(e.expiresIn):vp(e.idToken);this.updateTokensAndExpiration(e.idToken,e.refreshToken,t)}updateFromIdToken(e){Y(e.length!==0,"internal-error");const t=vp(e);this.updateTokensAndExpiration(e,null,t)}async getToken(e,t=!1){return!t&&this.accessToken&&!this.isExpired?this.accessToken:(Y(this.refreshToken,e,"user-token-expired"),this.refreshToken?(await this.refresh(e,this.refreshToken),this.accessToken):null)}clearRefreshToken(){this.refreshToken=null}async refresh(e,t){const{accessToken:n,refreshToken:s,expiresIn:i}=await XR(e,t);this.updateTokensAndExpiration(n,s,Number(i))}updateTokensAndExpiration(e,t,n){this.refreshToken=t||null,this.accessToken=e||null,this.expirationTime=Date.now()+n*1e3}static fromJSON(e,t){const{refreshToken:n,accessToken:s,expirationTime:i}=t,o=new ss;return n&&(Y(typeof n=="string","internal-error",{appName:e}),o.refreshToken=n),s&&(Y(typeof s=="string","internal-error",{appName:e}),o.accessToken=s),i&&(Y(typeof i=="number","internal-error",{appName:e}),o.expirationTime=i),o}toJSON(){return{refreshToken:this.refreshToken,accessToken:this.accessToken,expirationTime:this.expirationTime}}_assign(e){this.accessToken=e.accessToken,this.refreshToken=e.refreshToken,this.expirationTime=e.expirationTime}_clone(){return Object.assign(new ss,this.toJSON())}_performRefresh(){return Jt("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function vn(r,e){Y(typeof r=="string"||typeof r>"u","internal-error",{appName:e})}class vt{constructor({uid:e,auth:t,stsTokenManager:n,...s}){this.providerId="firebase",this.proactiveRefresh=new QR(this),this.reloadUserInfo=null,this.reloadListener=null,this.uid=e,this.auth=t,this.stsTokenManager=n,this.accessToken=n.accessToken,this.displayName=s.displayName||null,this.email=s.email||null,this.emailVerified=s.emailVerified||!1,this.phoneNumber=s.phoneNumber||null,this.photoURL=s.photoURL||null,this.isAnonymous=s.isAnonymous||!1,this.tenantId=s.tenantId||null,this.providerData=s.providerData?[...s.providerData]:[],this.metadata=new sl(s.createdAt||void 0,s.lastLoginAt||void 0)}async getIdToken(e){const t=await Yi(this,this.stsTokenManager.getToken(this.auth,e));return Y(t,this.auth,"internal-error"),this.accessToken!==t&&(this.accessToken=t,await this.auth._persistUserIfCurrent(this),this.auth._notifyListenersIfCurrent(this)),t}getIdTokenResult(e){return WR(this,e)}reload(){return YR(this)}_assign(e){this!==e&&(Y(this.uid===e.uid,this.auth,"internal-error"),this.displayName=e.displayName,this.photoURL=e.photoURL,this.email=e.email,this.emailVerified=e.emailVerified,this.phoneNumber=e.phoneNumber,this.isAnonymous=e.isAnonymous,this.tenantId=e.tenantId,this.providerData=e.providerData.map(t=>({...t})),this.metadata._copy(e.metadata),this.stsTokenManager._assign(e.stsTokenManager))}_clone(e){const t=new vt({...this,auth:e,stsTokenManager:this.stsTokenManager._clone()});return t.metadata._copy(this.metadata),t}_onReload(e){Y(!this.reloadListener,this.auth,"internal-error"),this.reloadListener=e,this.reloadUserInfo&&(this._notifyReloadListener(this.reloadUserInfo),this.reloadUserInfo=null)}_notifyReloadListener(e){this.reloadListener?this.reloadListener(e):this.reloadUserInfo=e}_startProactiveRefresh(){this.proactiveRefresh._start()}_stopProactiveRefresh(){this.proactiveRefresh._stop()}async _updateTokensIfNecessary(e,t=!1){let n=!1;e.idToken&&e.idToken!==this.stsTokenManager.accessToken&&(this.stsTokenManager.updateFromServerResponse(e),n=!0),t&&await Fa(this),await this.auth._persistUserIfCurrent(this),n&&this.auth._notifyListenersIfCurrent(this)}async delete(){if(dt(this.auth.app))return Promise.reject(kn(this.auth));const e=await this.getIdToken();return await Yi(this,HR(this.auth,{idToken:e})),this.stsTokenManager.clearRefreshToken(),this.auth.signOut()}toJSON(){return{uid:this.uid,email:this.email||void 0,emailVerified:this.emailVerified,displayName:this.displayName||void 0,isAnonymous:this.isAnonymous,photoURL:this.photoURL||void 0,phoneNumber:this.phoneNumber||void 0,tenantId:this.tenantId||void 0,providerData:this.providerData.map(e=>({...e})),stsTokenManager:this.stsTokenManager.toJSON(),_redirectEventId:this._redirectEventId,...this.metadata.toJSON(),apiKey:this.auth.config.apiKey,appName:this.auth.name}}get refreshToken(){return this.stsTokenManager.refreshToken||""}static _fromJSON(e,t){const n=t.displayName??void 0,s=t.email??void 0,i=t.phoneNumber??void 0,o=t.photoURL??void 0,c=t.tenantId??void 0,u=t._redirectEventId??void 0,l=t.createdAt??void 0,f=t.lastLoginAt??void 0,{uid:p,emailVerified:_,isAnonymous:P,providerData:x,stsTokenManager:O}=t;Y(p&&O,e,"internal-error");const D=ss.fromJSON(this.name,O);Y(typeof p=="string",e,"internal-error"),vn(n,e.name),vn(s,e.name),Y(typeof _=="boolean",e,"internal-error"),Y(typeof P=="boolean",e,"internal-error"),vn(i,e.name),vn(o,e.name),vn(c,e.name),vn(u,e.name),vn(l,e.name),vn(f,e.name);const K=new vt({uid:p,auth:e,email:s,emailVerified:_,displayName:n,isAnonymous:P,photoURL:o,phoneNumber:i,tenantId:c,stsTokenManager:D,createdAt:l,lastLoginAt:f});return x&&Array.isArray(x)&&(K.providerData=x.map(J=>({...J}))),u&&(K._redirectEventId=u),K}static async _fromIdTokenResponse(e,t,n=!1){const s=new ss;s.updateFromServerResponse(t);const i=new vt({uid:t.localId,auth:e,stsTokenManager:s,isAnonymous:n});return await Fa(i),i}static async _fromGetAccountInfoResponse(e,t,n){const s=t.users[0];Y(s.localId!==void 0,"internal-error");const i=s.providerUserInfo!==void 0?Ry(s.providerUserInfo):[],o=!(s.email&&s.passwordHash)&&!i?.length,c=new ss;c.updateFromIdToken(n);const u=new vt({uid:s.localId,auth:e,stsTokenManager:c,isAnonymous:o}),l={uid:s.localId,displayName:s.displayName||null,photoURL:s.photoUrl||null,email:s.email||null,emailVerified:s.emailVerified||!1,phoneNumber:s.phoneNumber||null,tenantId:s.tenantId||null,providerData:i,metadata:new sl(s.createdAt,s.lastLoginAt),isAnonymous:!(s.email&&s.passwordHash)&&!i?.length};return Object.assign(u,l),u}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ap=new Map;function Xt(r){ln(r instanceof Function,"Expected a class definition");let e=Ap.get(r);return e?(ln(e instanceof r,"Instance stored in cache mismatched with class"),e):(e=new r,Ap.set(r,e),e)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Py{constructor(){this.type="NONE",this.storage={}}async _isAvailable(){return!0}async _set(e,t){this.storage[e]=t}async _get(e){const t=this.storage[e];return t===void 0?null:t}async _remove(e){delete this.storage[e]}_addListener(e,t){}_removeListener(e,t){}}Py.type="NONE";const bp=Py;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function ca(r,e,t){return`firebase:${r}:${e}:${t}`}class Tr{constructor(e,t,n){this.persistence=e,this.auth=t,this.userKey=n;const{config:s,name:i}=this.auth;this.fullUserKey=ca(this.userKey,s.apiKey,i),this.fullPersistenceKey=ca("persistence",s.apiKey,i),this.boundEventHandler=t._onStorageEvent.bind(t);try{this.persistence._addListener(this.fullUserKey,this.boundEventHandler)}catch{}}setCurrentUser(e){return this.persistence._set(this.fullUserKey,e.toJSON())}async getCurrentUser(){const e=await this.persistence._get(this.fullUserKey);if(!e)return null;if(typeof e=="string"){const t=await Ua(this.auth,{idToken:e}).catch(()=>{});return t?vt._fromGetAccountInfoResponse(this.auth,t,e):null}return vt._fromJSON(this.auth,e)}removeCurrentUser(){return this.persistence._remove(this.fullUserKey)}savePersistenceForRedirect(){return this.persistence._set(this.fullPersistenceKey,this.persistence.type)}async setPersistence(e){if(this.persistence===e)return;const t=await this.getCurrentUser();if(await this.removeCurrentUser(),this.persistence=e,t)return this.setCurrentUser(t)}delete(){try{this.persistence._removeListener(this.fullUserKey,this.boundEventHandler)}catch{}}static async create(e,t,n="authUser"){if(!t.length)return new Tr(Xt(bp),e,n);const s=ca(n,e.config.apiKey,e.name);let i=null,o=null;const c=new Set;for(const _ of t){let P=null;try{P=await _._get(s)}catch{c.add(_);continue}try{if(P){let x;if(typeof P=="string"){const O=await Ua(e,{idToken:P}).catch(()=>{});if(!O)break;x=await vt._fromGetAccountInfoResponse(e,O,P)}else x=vt._fromJSON(e,P);i=x,o=_;break}}catch{}}const u=(await Promise.all(t.map(async _=>{try{if(await _._isAvailable())return _;_._lastProbeTimedOut&&c.add(_)}catch{return}}))).filter(_=>_);let l=u[0]||Xt(bp),f=null;o&&i&&(o!==l&&(f=i),l=o);const p=u.filter(_=>_._shouldAllowMigration);return!l._shouldAllowMigration||!p.length?new Tr(l,e,n):(l=p[0],f&&await l._set(s,f.toJSON()),await Promise.all(t.map(async _=>{if(_!==l&&!c.has(_))try{await _._remove(s)}catch{}})),new Tr(l,e,n))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Rp(r){const e=r.toLowerCase();if(e.includes("opera/")||e.includes("opr/")||e.includes("opios/"))return"Opera";if(Cy(e))return"IEMobile";if(e.includes("msie")||e.includes("trident/"))return"IE";if(e.includes("edge/"))return"Edge";if(Sy(e))return"Firefox";if(e.includes("silk/"))return"Silk";if(ky(e))return"Blackberry";if(Dy(e))return"Webos";if(Vy(e))return"Safari";if((e.includes("chrome/")||xy(e))&&!e.includes("edge/"))return"Chrome";if(Ny(e))return"Android";{const t=/([a-zA-Z\d\.]+)\/[a-zA-Z\d\.]*$/,n=r.match(t);if(n?.length===2)return n[1]}return"Other"}function Sy(r=Re()){return/firefox\//i.test(r)}function Vy(r=Re()){const e=r.toLowerCase();return e.includes("safari/")&&!e.includes("chrome/")&&!e.includes("crios/")&&!e.includes("android")}function xy(r=Re()){return/crios\//i.test(r)}function Cy(r=Re()){return/iemobile/i.test(r)}function Ny(r=Re()){return/android/i.test(r)}function ky(r=Re()){return/blackberry/i.test(r)}function Dy(r=Re()){return/webos/i.test(r)}function Nh(r=Re()){return/iphone|ipad|ipod/i.test(r)||/macintosh/i.test(r)&&/mobile/i.test(r)}function eP(r=Re()){return Nh(r)&&!!window.navigator?.standalone}function tP(){return zI()&&document.documentMode===10}function Oy(r=Re()){return Nh(r)||Ny(r)||Dy(r)||ky(r)||/windows phone/i.test(r)||Cy(r)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Ly(r,e=[]){let t;switch(r){case"Browser":t=Rp(Re());break;case"Worker":t=`${Rp(Re())}-${r}`;break;default:t=r}const n=e.length?e.join(","):"FirebaseCore-web";return`${t}/JsCore/${kr}/${n}`}/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class nP{constructor(e){this.auth=e,this.queue=[]}pushCallback(e,t){const n=i=>new Promise((o,c)=>{try{const u=e(i);o(u)}catch(u){c(u)}});n.onAbort=t,this.queue.push(n);const s=this.queue.length-1;return()=>{this.queue[s]=()=>Promise.resolve()}}async runMiddleware(e){if(this.auth.currentUser===e)return;const t=[];try{for(const n of this.queue)await n(e),n.onAbort&&t.push(n.onAbort)}catch(n){t.reverse();for(const s of t)try{s()}catch{}throw this.auth._errorFactory.create("login-blocked",{originalMessage:n?.message})}}}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function rP(r,e={}){return Os(r,"GET","/v2/passwordPolicy",Rc(r,e))}/**
 * @license
 * Copyright 2023 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sP=6;class iP{constructor(e){const t=e.customStrengthOptions;this.customStrengthOptions={},this.customStrengthOptions.minPasswordLength=t.minPasswordLength??sP,t.maxPasswordLength&&(this.customStrengthOptions.maxPasswordLength=t.maxPasswordLength),t.containsLowercaseCharacter!==void 0&&(this.customStrengthOptions.containsLowercaseLetter=t.containsLowercaseCharacter),t.containsUppercaseCharacter!==void 0&&(this.customStrengthOptions.containsUppercaseLetter=t.containsUppercaseCharacter),t.containsNumericCharacter!==void 0&&(this.customStrengthOptions.containsNumericCharacter=t.containsNumericCharacter),t.containsNonAlphanumericCharacter!==void 0&&(this.customStrengthOptions.containsNonAlphanumericCharacter=t.containsNonAlphanumericCharacter),this.enforcementState=e.enforcementState,this.enforcementState==="ENFORCEMENT_STATE_UNSPECIFIED"&&(this.enforcementState="OFF"),this.allowedNonAlphanumericCharacters=e.allowedNonAlphanumericCharacters?.join("")??"",this.forceUpgradeOnSignin=e.forceUpgradeOnSignin??!1,this.schemaVersion=e.schemaVersion}validatePassword(e){const t={isValid:!0,passwordPolicy:this};return this.validatePasswordLengthOptions(e,t),this.validatePasswordCharacterOptions(e,t),t.isValid&&(t.isValid=t.meetsMinPasswordLength??!0),t.isValid&&(t.isValid=t.meetsMaxPasswordLength??!0),t.isValid&&(t.isValid=t.containsLowercaseLetter??!0),t.isValid&&(t.isValid=t.containsUppercaseLetter??!0),t.isValid&&(t.isValid=t.containsNumericCharacter??!0),t.isValid&&(t.isValid=t.containsNonAlphanumericCharacter??!0),t}validatePasswordLengthOptions(e,t){const n=this.customStrengthOptions.minPasswordLength,s=this.customStrengthOptions.maxPasswordLength;n&&(t.meetsMinPasswordLength=e.length>=n),s&&(t.meetsMaxPasswordLength=e.length<=s)}validatePasswordCharacterOptions(e,t){this.updatePasswordCharacterOptionsStatuses(t,!1,!1,!1,!1);let n;for(let s=0;s<e.length;s++)n=e.charAt(s),this.updatePasswordCharacterOptionsStatuses(t,n>="a"&&n<="z",n>="A"&&n<="Z",n>="0"&&n<="9",this.allowedNonAlphanumericCharacters.includes(n))}updatePasswordCharacterOptionsStatuses(e,t,n,s,i){this.customStrengthOptions.containsLowercaseLetter&&(e.containsLowercaseLetter||(e.containsLowercaseLetter=t)),this.customStrengthOptions.containsUppercaseLetter&&(e.containsUppercaseLetter||(e.containsUppercaseLetter=n)),this.customStrengthOptions.containsNumericCharacter&&(e.containsNumericCharacter||(e.containsNumericCharacter=s)),this.customStrengthOptions.containsNonAlphanumericCharacter&&(e.containsNonAlphanumericCharacter||(e.containsNonAlphanumericCharacter=i))}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class oP{constructor(e,t,n,s){this.app=e,this.heartbeatServiceProvider=t,this.appCheckServiceProvider=n,this.config=s,this.currentUser=null,this.emulatorConfig=null,this.operations=Promise.resolve(),this.authStateSubscription=new Pp(this),this.idTokenSubscription=new Pp(this),this.beforeStateQueue=new nP(this),this.redirectUser=null,this.isProactiveRefreshEnabled=!1,this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION=1,this._canInitEmulator=!0,this._isInitialized=!1,this._deleted=!1,this._initializationPromise=null,this._popupRedirectResolver=null,this._errorFactory=wy,this._agentRecaptchaConfig=null,this._tenantRecaptchaConfigs={},this._projectPasswordPolicy=null,this._tenantPasswordPolicies={},this._resolvePersistenceManagerAvailable=void 0,this.lastNotifiedUid=void 0,this.languageCode=null,this.tenantId=null,this.settings={appVerificationDisabledForTesting:!1},this.frameworks=[],this.name=e.name,this.clientVersion=s.sdkClientVersion,this._persistenceManagerAvailable=new Promise(i=>this._resolvePersistenceManagerAvailable=i)}_initializeWithPersistence(e,t){return t&&(this._popupRedirectResolver=Xt(t)),this._initializationPromise=this.queue(async()=>{if(!this._deleted){try{this.persistenceManager=await Tr.create(this,e)}catch(n){oa(`Failed to initialize persistence: ${n}`),this.persistenceManager=await Tr.create(this,[])}finally{this._resolvePersistenceManagerAvailable?.()}if(!this._deleted){if(this._popupRedirectResolver?._shouldInitProactively)try{await this._popupRedirectResolver._initialize(this)}catch{}try{await this.initializeCurrentUser(t)}catch(n){oa(`Failed to initialize current user: ${n}`)}this.lastNotifiedUid=this.currentUser?.uid||null,!this._deleted&&(this._isInitialized=!0)}}}),this._initializationPromise}async _onStorageEvent(){if(this._deleted)return;const e=await this.assertedPersistence.getCurrentUser();if(!(!this.currentUser&&!e)){if(this.currentUser&&e&&this.currentUser.uid===e.uid){this._currentUser._assign(e),await this.currentUser.getIdToken();return}await this._updateCurrentUser(e,!0)}}async initializeCurrentUserFromIdToken(e){try{const t=await Ua(this,{idToken:e}),n=await vt._fromGetAccountInfoResponse(this,t,e);await this.directlySetCurrentUser(n)}catch(t){console.warn("FirebaseServerApp could not login user with provided authIdToken: ",t),await this.directlySetCurrentUser(null)}}async initializeCurrentUser(e){if(dt(this.app)){const i=this.app.settings.authIdToken;return i?new Promise(o=>{setTimeout(()=>this.initializeCurrentUserFromIdToken(i).then(o,o))}):this.directlySetCurrentUser(null)}const t=await this.assertedPersistence.getCurrentUser();let n=t,s=!1;if(e&&this.config.authDomain){await this.getOrInitRedirectPersistenceManager();const i=this.redirectUser?._redirectEventId,o=n?._redirectEventId,c=await this.tryRedirectSignIn(e);(!i||i===o)&&c?.user&&(n=c.user,s=!0)}if(!n)return this.directlySetCurrentUser(null);if(!n._redirectEventId){if(s)try{await this.beforeStateQueue.runMiddleware(n)}catch(i){n=t,this._popupRedirectResolver._overrideRedirectResult(this,()=>Promise.reject(i))}return n?this.reloadAndSetCurrentUserOrClear(n):this.directlySetCurrentUser(null)}return Y(this._popupRedirectResolver,this,"argument-error"),await this.getOrInitRedirectPersistenceManager(),this.redirectUser&&this.redirectUser._redirectEventId===n._redirectEventId?this.directlySetCurrentUser(n):this.reloadAndSetCurrentUserOrClear(n)}async tryRedirectSignIn(e){let t=null;try{t=await this._popupRedirectResolver._completeRedirectFn(this,e,!0)}catch{await this._setRedirectUser(null)}return t}async reloadAndSetCurrentUserOrClear(e){try{await Fa(e)}catch(t){if(by(t))return this.directlySetCurrentUser(null)}return this.directlySetCurrentUser(e)}useDeviceLanguage(){this.languageCode=$R()}async _delete(){this._deleted=!0}async updateCurrentUser(e){if(dt(this.app))return Promise.reject(kn(this));const t=e?$e(e):null;return t&&Y(t.auth.config.apiKey===this.config.apiKey,this,"invalid-user-token"),this._updateCurrentUser(t&&t._clone(this))}async _updateCurrentUser(e,t=!1){if(!this._deleted)return e&&Y(this.tenantId===e.tenantId,this,"tenant-id-mismatch"),t||await this.beforeStateQueue.runMiddleware(e),this.queue(async()=>{await this.directlySetCurrentUser(e),this.notifyAuthListeners()})}async signOut(){return dt(this.app)?Promise.reject(kn(this)):(await this.beforeStateQueue.runMiddleware(null),(this.redirectPersistenceManager||this._popupRedirectResolver)&&await this._setRedirectUser(null),this._updateCurrentUser(null,!0))}setPersistence(e){return dt(this.app)?Promise.reject(kn(this)):this.queue(async()=>{await this.assertedPersistence.setPersistence(Xt(e))})}_getRecaptchaConfig(){return this.tenantId==null?this._agentRecaptchaConfig:this._tenantRecaptchaConfigs[this.tenantId]}async validatePassword(e){this._getPasswordPolicyInternal()||await this._updatePasswordPolicy();const t=this._getPasswordPolicyInternal();return t.schemaVersion!==this.EXPECTED_PASSWORD_POLICY_SCHEMA_VERSION?Promise.reject(this._errorFactory.create("unsupported-password-policy-schema-version",{})):t.validatePassword(e)}_getPasswordPolicyInternal(){return this.tenantId===null?this._projectPasswordPolicy:this._tenantPasswordPolicies[this.tenantId]}async _updatePasswordPolicy(){const e=await rP(this),t=new iP(e);this.tenantId===null?this._projectPasswordPolicy=t:this._tenantPasswordPolicies[this.tenantId]=t}_getPersistenceType(){return this.assertedPersistence.persistence.type}_getPersistence(){return this.assertedPersistence.persistence}_updateErrorMap(e){this._errorFactory=new Cr("auth","Firebase",e())}onAuthStateChanged(e,t,n){return this.registerStateListener(this.authStateSubscription,e,t,n)}beforeAuthStateChanged(e,t){return this.beforeStateQueue.pushCallback(e,t)}onIdTokenChanged(e,t,n){return this.registerStateListener(this.idTokenSubscription,e,t,n)}authStateReady(){return new Promise((e,t)=>{if(this.currentUser)e();else{const n=this.onAuthStateChanged(()=>{n(),e()},t)}})}async revokeAccessToken(e){if(this.currentUser){const t=await this.currentUser.getIdToken(),n={providerId:"apple.com",tokenType:"ACCESS_TOKEN",token:e,idToken:t};this.tenantId!=null&&(n.tenantId=this.tenantId),await ZR(this,n)}}toJSON(){return{apiKey:this.config.apiKey,authDomain:this.config.authDomain,appName:this.name,currentUser:this._currentUser?.toJSON()}}async _setRedirectUser(e,t){const n=await this.getOrInitRedirectPersistenceManager(t);return e===null?n.removeCurrentUser():n.setCurrentUser(e)}async getOrInitRedirectPersistenceManager(e){if(!this.redirectPersistenceManager){const t=e&&Xt(e)||this._popupRedirectResolver;Y(t,this,"argument-error"),this.redirectPersistenceManager=await Tr.create(this,[Xt(t._redirectPersistence)],"redirectUser"),this.redirectUser=await this.redirectPersistenceManager.getCurrentUser()}return this.redirectPersistenceManager}async _redirectUserForId(e){return this._isInitialized&&await this.queue(async()=>{}),this._currentUser?._redirectEventId===e?this._currentUser:this.redirectUser?._redirectEventId===e?this.redirectUser:null}async _persistUserIfCurrent(e){if(e===this.currentUser)return this.queue(async()=>this.directlySetCurrentUser(e))}_notifyListenersIfCurrent(e){e===this.currentUser&&this.notifyAuthListeners()}_key(){return`${this.config.authDomain}:${this.config.apiKey}:${this.name}`}_startProactiveRefresh(){this.isProactiveRefreshEnabled=!0,this.currentUser&&this._currentUser._startProactiveRefresh()}_stopProactiveRefresh(){this.isProactiveRefreshEnabled=!1,this.currentUser&&this._currentUser._stopProactiveRefresh()}get _currentUser(){return this.currentUser}notifyAuthListeners(){if(!this._isInitialized)return;this.idTokenSubscription.next(this.currentUser);const e=this.currentUser?.uid??null;this.lastNotifiedUid!==e&&(this.lastNotifiedUid=e,this.authStateSubscription.next(this.currentUser))}registerStateListener(e,t,n,s){if(this._deleted)return()=>{};const i=typeof t=="function"?t:t.next.bind(t);let o=!1;const c=this._isInitialized?Promise.resolve():this._initializationPromise;if(Y(c,this,"internal-error"),c.then(()=>{o||i(this.currentUser)}).catch(u=>{if(!o)if(typeof t!="function"&&t.error)t.error(u);else if(n)n(u);else throw u}),typeof t=="function"){const u=e.addObserver(t,n,s);return()=>{o=!0,u()}}else{const u=e.addObserver(t);return()=>{o=!0,u()}}}async directlySetCurrentUser(e){if(this.currentUser&&this.currentUser!==e&&this._currentUser._stopProactiveRefresh(),e&&this.isProactiveRefreshEnabled&&e._startProactiveRefresh(),this.currentUser=e,this.persistenceManager)try{e?await this.persistenceManager.setCurrentUser(e):await this.persistenceManager.removeCurrentUser()}catch(t){const n=t?.message||String(t),s=Sh(this,"internal-error",`An internal AuthError has occurred: ${n}`);throw s.customData={originalError:t},s}}queue(e){return this.operations=this.operations.then(e,e),this.operations}get assertedPersistence(){return Y(this.persistenceManager,this,"internal-error"),this.persistenceManager}_logFramework(e){!e||this.frameworks.includes(e)||(this.frameworks.push(e),this.frameworks.sort(),this.clientVersion=Ly(this.config.clientPlatform,this._getFrameworks()))}_getFrameworks(){return this.frameworks}async _getAdditionalHeaders(){const e={"X-Client-Version":this.clientVersion};this.app.options.appId&&(e["X-Firebase-gmpid"]=this.app.options.appId);const t=await this.heartbeatServiceProvider.getImmediate({optional:!0})?.getHeartbeatsHeader();t&&(e["X-Firebase-Client"]=t);const n=await this._getAppCheckToken();return n&&(e["X-Firebase-AppCheck"]=n),e}async _getAppCheckToken(){if(dt(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const e=await this.appCheckServiceProvider.getImmediate({optional:!0})?.getToken();return e?.error&&oa(`Error while retrieving App Check token: ${e.error}`),e?.token}}function Pc(r){return $e(r)}class Pp{constructor(e){this.auth=e,this.observer=null,this.addObserver=WI(t=>this.observer=t)}get next(){return Y(this.observer,this.auth,"internal-error"),this.observer.next.bind(this.observer)}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */let kh={async loadJS(){throw new Error("Unable to load external scripts")},recaptchaV2Script:"",recaptchaEnterpriseScript:"",gapiScript:""};function aP(r){kh=r}function cP(r){return kh.loadJS(r)}function uP(){return kh.gapiScript}function lP(r){return`__${r}${Math.floor(Math.random()*1e6)}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function hP(r,e){const t=hn(r,"auth");if(t.isInitialized()){const s=t.getImmediate(),i=t.getOptions();if(tn(i,e??{}))return s;un(s,"already-initialized")}return t.initialize({options:e})}function dP(r,e){const t=e?.persistence||[],n=(Array.isArray(t)?t:[t]).map(Xt);e?.errorMap&&r._updateErrorMap(e.errorMap),r._initializeWithPersistence(n,e?.popupRedirectResolver)}function fP(r,e,t){const n=Pc(r);Y(/^https?:\/\//.test(e),n,"invalid-emulator-scheme");const s=!1,i=My(e),{host:o,port:c}=pP(e),u=c===null?"":`:${c}`,l={url:`${i}//${o}${u}/`},f=Object.freeze({host:o,port:c,protocol:i.replace(":",""),options:Object.freeze({disableWarnings:s})});if(!n._canInitEmulator){Y(n.config.emulator&&n.emulatorConfig,n,"emulator-config-failed"),Y(tn(l,n.config.emulator)&&tn(f,n.emulatorConfig),n,"emulator-config-failed");return}n.config.emulator=l,n.emulatorConfig=f,n.settings.appVerificationDisabledForTesting=!0,Nr(o)?Ha(`${i}//${o}${u}`):mP()}function My(r){const e=r.indexOf(":");return e<0?"":r.substr(0,e+1)}function pP(r){const e=My(r),t=/(\/\/)?([^?#/]+)/.exec(r.substr(e.length));if(!t)return{host:"",port:null};const n=t[2].split("@").pop()||"",s=/^(\[[^\]]+\])(:|$)/.exec(n);if(s){const i=s[1];return{host:i,port:Sp(n.substr(i.length+1))}}else{const[i,o]=n.split(":");return{host:i,port:Sp(o)}}}function Sp(r){if(!r)return null;const e=Number(r);return isNaN(e)?null:e}function mP(){function r(){const e=document.createElement("p"),t=e.style;e.innerText="Running in emulator mode. Do not use with production credentials.",t.position="fixed",t.width="100%",t.backgroundColor="#ffffff",t.border=".1em solid #000000",t.color="#b50000",t.bottom="0px",t.left="0px",t.margin="0px",t.zIndex="10000",t.textAlign="center",e.classList.add("firebase-emulator-warning"),document.body.appendChild(e)}typeof console<"u"&&typeof console.info=="function"&&console.info("WARNING: You are using the Auth Emulator, which is intended for local testing only.  Do not use with production credentials."),typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?window.addEventListener("DOMContentLoaded",r):r())}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Uy{constructor(e,t){this.providerId=e,this.signInMethod=t}toJSON(){return Jt("not implemented")}_getIdTokenResponse(e){return Jt("not implemented")}_linkToIdToken(e,t){return Jt("not implemented")}_getReauthenticationResolver(e){return Jt("not implemented")}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function is(r,e){return vy(r,"POST","/v1/accounts:signInWithIdp",Rc(r,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const gP="http://localhost";class xr extends Uy{constructor(){super(...arguments),this.pendingToken=null}static _fromParams(e){const t=new xr(e.providerId,e.signInMethod);return e.idToken||e.accessToken?(e.idToken&&(t.idToken=e.idToken),e.accessToken&&(t.accessToken=e.accessToken),e.nonce&&!e.pendingToken&&(t.nonce=e.nonce),e.pendingToken&&(t.pendingToken=e.pendingToken)):e.oauthToken&&e.oauthTokenSecret?(t.accessToken=e.oauthToken,t.secret=e.oauthTokenSecret):un("argument-error"),t}toJSON(){return{idToken:this.idToken,accessToken:this.accessToken,secret:this.secret,nonce:this.nonce,pendingToken:this.pendingToken,providerId:this.providerId,signInMethod:this.signInMethod}}static fromJSON(e){const t=typeof e=="string"?JSON.parse(e):e,{providerId:n,signInMethod:s,...i}=t;if(!n||!s)return null;const o=new xr(n,s);return o.idToken=i.idToken||void 0,o.accessToken=i.accessToken||void 0,o.secret=i.secret,o.nonce=i.nonce,o.pendingToken=i.pendingToken||null,o}_getIdTokenResponse(e){const t=this.buildRequest();return is(e,t)}_linkToIdToken(e,t){const n=this.buildRequest();return n.idToken=t,is(e,n)}_getReauthenticationResolver(e){const t=this.buildRequest();return t.autoCreate=!1,is(e,t)}buildRequest(){const e={requestUri:gP,returnSecureToken:!0};if(this.pendingToken)e.pendingToken=this.pendingToken;else{const t={};this.idToken&&(t.id_token=this.idToken),this.accessToken&&(t.access_token=this.accessToken),this.secret&&(t.oauth_token_secret=this.secret),t.providerId=this.providerId,this.nonce&&!this.pendingToken&&(t.nonce=this.nonce),e.postBody=Ji(t)}return e}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Fy{constructor(e){this.providerId=e,this.defaultLanguageCode=null,this.customParameters={}}setDefaultLanguage(e){this.defaultLanguageCode=e}setCustomParameters(e){return this.customParameters=e,this}getCustomParameters(){return this.customParameters}}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class _o extends Fy{constructor(){super(...arguments),this.scopes=[]}addScope(e){return this.scopes.includes(e)||this.scopes.push(e),this}getScopes(){return[...this.scopes]}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class bn extends _o{constructor(){super("facebook.com")}static credential(e){return xr._fromParams({providerId:bn.PROVIDER_ID,signInMethod:bn.FACEBOOK_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return bn.credentialFromTaggedObject(e)}static credentialFromError(e){return bn.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return bn.credential(e.oauthAccessToken)}catch{return null}}}bn.FACEBOOK_SIGN_IN_METHOD="facebook.com";bn.PROVIDER_ID="facebook.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Rn extends _o{constructor(){super("google.com"),this.addScope("profile")}static credential(e,t){return xr._fromParams({providerId:Rn.PROVIDER_ID,signInMethod:Rn.GOOGLE_SIGN_IN_METHOD,idToken:e,accessToken:t})}static credentialFromResult(e){return Rn.credentialFromTaggedObject(e)}static credentialFromError(e){return Rn.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthIdToken:t,oauthAccessToken:n}=e;if(!t&&!n)return null;try{return Rn.credential(t,n)}catch{return null}}}Rn.GOOGLE_SIGN_IN_METHOD="google.com";Rn.PROVIDER_ID="google.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Pn extends _o{constructor(){super("github.com")}static credential(e){return xr._fromParams({providerId:Pn.PROVIDER_ID,signInMethod:Pn.GITHUB_SIGN_IN_METHOD,accessToken:e})}static credentialFromResult(e){return Pn.credentialFromTaggedObject(e)}static credentialFromError(e){return Pn.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e||!("oauthAccessToken"in e)||!e.oauthAccessToken)return null;try{return Pn.credential(e.oauthAccessToken)}catch{return null}}}Pn.GITHUB_SIGN_IN_METHOD="github.com";Pn.PROVIDER_ID="github.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Sn extends _o{constructor(){super("twitter.com")}static credential(e,t){return xr._fromParams({providerId:Sn.PROVIDER_ID,signInMethod:Sn.TWITTER_SIGN_IN_METHOD,oauthToken:e,oauthTokenSecret:t})}static credentialFromResult(e){return Sn.credentialFromTaggedObject(e)}static credentialFromError(e){return Sn.credentialFromTaggedObject(e.customData||{})}static credentialFromTaggedObject({_tokenResponse:e}){if(!e)return null;const{oauthAccessToken:t,oauthTokenSecret:n}=e;if(!t||!n)return null;try{return Sn.credential(t,n)}catch{return null}}}Sn.TWITTER_SIGN_IN_METHOD="twitter.com";Sn.PROVIDER_ID="twitter.com";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function _P(r,e){return vy(r,"POST","/v1/accounts:signUp",Rc(r,e))}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class jn{constructor(e){this.user=e.user,this.providerId=e.providerId,this._tokenResponse=e._tokenResponse,this.operationType=e.operationType}static async _fromIdTokenResponse(e,t,n,s=!1){const i=await vt._fromIdTokenResponse(e,n,s),o=Vp(n);return new jn({user:i,providerId:o,_tokenResponse:n,operationType:t})}static async _forOperation(e,t,n){await e._updateTokensIfNecessary(n,!0);const s=Vp(n);return new jn({user:e,providerId:s,_tokenResponse:n,operationType:t})}}function Vp(r){return r.providerId?r.providerId:"phoneNumber"in r?"phone":null}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function VV(r){if(dt(r.app))return Promise.reject(kn(r));const e=Pc(r);if(await e._initializationPromise,e.currentUser?.isAnonymous)return new jn({user:e.currentUser,providerId:null,operationType:"signIn"});const t=await _P(e,{returnSecureToken:!0}),n=await jn._fromIdTokenResponse(e,"signIn",t,!0);return await e._updateCurrentUser(n.user),n}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Ba extends wt{constructor(e,t,n,s){super(t.code,t.message),this.operationType=n,this.user=s,Object.setPrototypeOf(this,Ba.prototype),this.customData={appName:e.name,tenantId:e.tenantId??void 0,_serverResponse:t.customData._serverResponse,operationType:n}}static _fromErrorAndOperation(e,t,n,s){return new Ba(e,t,n,s)}}function By(r,e,t,n){return(e==="reauthenticate"?t._getReauthenticationResolver(r):t._getIdTokenResponse(r)).catch(i=>{throw i.code==="auth/multi-factor-auth-required"?Ba._fromErrorAndOperation(r,i,e,n):i})}async function yP(r,e,t=!1){const n=await Yi(r,e._linkToIdToken(r.auth,await r.getIdToken()),t);return jn._forOperation(r,"link",n)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function IP(r,e,t=!1){const{auth:n}=r;if(dt(n.app))return Promise.reject(kn(n));const s="reauthenticate";try{const i=await Yi(r,By(n,s,e,r),t);Y(i.idToken,n,"internal-error");const o=Ch(i.idToken);Y(o,n,"internal-error");const{sub:c}=o;return Y(r.uid===c,n,"user-mismatch"),jn._forOperation(r,s,i)}catch(i){throw i?.code==="auth/user-not-found"&&un(n,"user-mismatch"),i}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function wP(r,e,t=!1){if(dt(r.app))return Promise.reject(kn(r));const n="signIn",s=await By(r,n,e),i=await jn._fromIdTokenResponse(r,n,s);return t||await r._updateCurrentUser(i.user),i}function TP(r,e,t,n){return $e(r).onIdTokenChanged(e,t,n)}function EP(r,e,t){return $e(r).beforeAuthStateChanged(e,t)}const qa="__sak";/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class qy{constructor(e,t){this.storageRetriever=e,this.type=t}_isAvailable(){try{return this.storage?(this.storage.setItem(qa,"1"),this.storage.removeItem(qa),Promise.resolve(!0)):Promise.resolve(!1)}catch{return Promise.resolve(!1)}}_set(e,t){return this.storage.setItem(e,JSON.stringify(t)),Promise.resolve()}_get(e){const t=this.storage.getItem(e);return Promise.resolve(t?JSON.parse(t):null)}_remove(e){return this.storage.removeItem(e),Promise.resolve()}get storage(){return this.storageRetriever()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const vP=1e3,AP=10;class $y extends qy{constructor(){super(()=>window.localStorage,"LOCAL"),this.boundEventHandler=(e,t)=>this.onStorageEvent(e,t),this.listeners={},this.localCache={},this.pollTimer=null,this.fallbackToPolling=Oy(),this._shouldAllowMigration=!0}forAllChangedKeys(e){for(const t of Object.keys(this.listeners)){const n=this.storage.getItem(t),s=this.localCache[t];n!==s&&e(t,s,n)}}onStorageEvent(e,t=!1){if(!e.key){this.forAllChangedKeys((o,c,u)=>{this.notifyListeners(o,u)});return}const n=e.key;t?this.detachListener():this.stopPolling();const s=()=>{const o=this.storage.getItem(n);!t&&this.localCache[n]===o||this.notifyListeners(n,o)},i=this.storage.getItem(n);tP()&&i!==e.newValue&&e.newValue!==e.oldValue?setTimeout(s,AP):s()}notifyListeners(e,t){this.localCache[e]=t;const n=this.listeners[e];if(n)for(const s of Array.from(n))s(t&&JSON.parse(t))}startPolling(){this.stopPolling(),this.pollTimer=setInterval(()=>{this.forAllChangedKeys((e,t,n)=>{this.onStorageEvent(new StorageEvent("storage",{key:e,oldValue:t,newValue:n}),!0)})},vP)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}attachListener(){window.addEventListener("storage",this.boundEventHandler)}detachListener(){window.removeEventListener("storage",this.boundEventHandler)}_addListener(e,t){Object.keys(this.listeners).length===0&&(this.fallbackToPolling?this.startPolling():this.attachListener()),this.listeners[e]||(this.listeners[e]=new Set,this.localCache[e]=this.storage.getItem(e)),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.detachListener(),this.stopPolling())}async _set(e,t){await super._set(e,t),this.localCache[e]=JSON.stringify(t)}async _get(e){const t=await super._get(e);return this.localCache[e]=JSON.stringify(t),t}async _remove(e){await super._remove(e),delete this.localCache[e]}}$y.type="LOCAL";const bP=$y;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class jy extends qy{constructor(){super(()=>window.sessionStorage,"SESSION")}_addListener(e,t){}_removeListener(e,t){}}jy.type="SESSION";const zy=jy;/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function RP(r){return Promise.all(r.map(async e=>{try{return{fulfilled:!0,value:await e}}catch(t){return{fulfilled:!1,reason:t}}}))}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Sc{constructor(e){this.eventTarget=e,this.handlersMap={},this.boundEventHandler=this.handleEvent.bind(this)}static _getInstance(e){const t=this.receivers.find(s=>s.isListeningto(e));if(t)return t;const n=new Sc(e);return this.receivers.push(n),n}isListeningto(e){return this.eventTarget===e}async handleEvent(e){const t=e,{eventId:n,eventType:s,data:i}=t.data,o=this.handlersMap[s];if(!o?.size)return;t.ports[0].postMessage({status:"ack",eventId:n,eventType:s});const c=Array.from(o).map(async l=>l(t.origin,i)),u=await RP(c);t.ports[0].postMessage({status:"done",eventId:n,eventType:s,response:u})}_subscribe(e,t){Object.keys(this.handlersMap).length===0&&this.eventTarget.addEventListener("message",this.boundEventHandler),this.handlersMap[e]||(this.handlersMap[e]=new Set),this.handlersMap[e].add(t)}_unsubscribe(e,t){this.handlersMap[e]&&t&&this.handlersMap[e].delete(t),(!t||this.handlersMap[e].size===0)&&delete this.handlersMap[e],Object.keys(this.handlersMap).length===0&&this.eventTarget.removeEventListener("message",this.boundEventHandler)}}Sc.receivers=[];/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Dh(r="",e=10){let t="";for(let n=0;n<e;n++)t+=Math.floor(Math.random()*10);return r+t}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class PP{constructor(e){this.target=e,this.handlers=new Set}removeMessageHandler(e){e.messageChannel&&(e.messageChannel.port1.removeEventListener("message",e.onMessage),e.messageChannel.port1.close()),this.handlers.delete(e)}async _send(e,t,n=50){const s=typeof MessageChannel<"u"?new MessageChannel:null;if(!s)throw new Error("connection_unavailable");let i,o;return new Promise((c,u)=>{const l=Dh("",20);s.port1.start();const f=setTimeout(()=>{u(new Error("unsupported_event"))},n);o={messageChannel:s,onMessage(p){const _=p;if(_.data.eventId===l)switch(_.data.status){case"ack":clearTimeout(f),i=setTimeout(()=>{u(new Error("timeout"))},3e3);break;case"done":clearTimeout(i),c(_.data.response);break;default:clearTimeout(f),clearTimeout(i),u(new Error("invalid_response"));break}}},this.handlers.add(o),s.port1.addEventListener("message",o.onMessage),this.target.postMessage({eventType:e,eventId:l,data:t},[s.port2])}).finally(()=>{o&&this.removeMessageHandler(o)})}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Bt(){return window}function SP(r){Bt().location.href=r}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function Gy(){return typeof Bt().WorkerGlobalScope<"u"&&typeof Bt().importScripts=="function"}async function VP(){if(!navigator?.serviceWorker)return null;try{return(await navigator.serviceWorker.ready).active}catch{return null}}function xP(){return navigator?.serviceWorker?.controller||null}function CP(){return Gy()?self:null}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Ky="firebaseLocalStorageDb",NP=1,$a="firebaseLocalStorage",Hy="fbase_key",kP=800,DP=3,xp=800,Vc=2500,vi="DB_TIMEOUT";class yo{constructor(e){this.request=e}toPromise(e=Vc){return new Promise((t,n)=>{let s=!1;const i=setTimeout(()=>{if(!s){s=!0;try{this.request.transaction?.abort()}catch{}n(new Error(vi))}},e);this.request.addEventListener("success",()=>{s||(s=!0,clearTimeout(i),t(this.request.result))}),this.request.addEventListener("error",()=>{s||(s=!0,clearTimeout(i),n(this.request.error))})})}}function xc(r,e){return r.transaction([$a],e?"readwrite":"readonly").objectStore($a)}function OP(){const r=indexedDB.deleteDatabase(Ky);return new yo(r).toPromise()}function Wy(){const r=indexedDB.open(Ky,NP);return new Promise((e,t)=>{let n=!1;const s=setTimeout(()=>{n||(n=!0,t(new Error(vi)))},Vc);r.addEventListener("error",()=>{n||(n=!0,clearTimeout(s),t(r.error))}),r.addEventListener("upgradeneeded",()=>{const i=r.result;try{i.createObjectStore($a,{keyPath:Hy})}catch(o){n||(n=!0,clearTimeout(s),t(o))}}),r.addEventListener("success",async()=>{const i=r.result;if(n){i.close();return}if(clearTimeout(s),i.objectStoreNames.contains($a))n=!0,e(i);else{i.close();try{await OP();const o=await Wy();n=!0,e(o)}catch(o){n||(n=!0,t(o))}}})})}async function Cp(r,e,t,n=Vc){const s=xc(r,!0).put({[Hy]:e,value:t});return new yo(s).toPromise(n)}async function LP(r,e){const t=xc(r,!1).get(e),n=await new yo(t).toPromise();return n===void 0?null:n.value}function Np(r,e,t=Vc){const n=xc(r,!0).delete(e);return new yo(n).toPromise(t)}class Qy{registerLifecycleListeners(){typeof window<"u"&&typeof window.addEventListener=="function"&&(window.addEventListener("pagehide",this.onPageHide),window.addEventListener("pageshow",this.onPageShow))}unregisterLifecycleListeners(){typeof window<"u"&&typeof window.removeEventListener=="function"&&(window.removeEventListener("pagehide",this.onPageHide),window.removeEventListener("pageshow",this.onPageShow))}constructor(){this.type="LOCAL",this.dbPromise=null,this._shouldAllowMigration=!0,this.listeners={},this.localCache={},this.pollTimer=null,this.isClosing=!1,this.pendingWrites=0,this._lastProbeTimedOut=!1,this.receiver=null,this.sender=null,this.serviceWorkerReceiverAvailable=!1,this.activeServiceWorker=null,this.onPageHide=()=>{this.isClosing=!0,this.stopPolling(),this.dbPromise&&(this.dbPromise.then(e=>e.close()).catch(()=>{}),this.dbPromise=null)},this.onPageShow=()=>{this.isClosing&&(this.isClosing=!1,Object.keys(this.listeners).length>0&&this.startPolling())},this._workerInitializationPromise=this.initializeServiceWorkerMessaging().then(()=>{},()=>{})}async _openDb(){if(this.dbPromise)return this.dbPromise;const e=Wy();return this.dbPromise=e,e.catch(()=>{this.dbPromise===e&&(this.dbPromise=null)}),e}async _withRetries(e){let t=0;for(;;){let n,s=null;try{const i=this._openDb();return s=this.dbPromise,n=await i,await e(n)}catch(i){if(n)n.close(),s&&this.dbPromise===s&&(this.dbPromise=null);else if(this.dbPromise&&this.dbPromise===s){const c=this.dbPromise;this.dbPromise=null;try{(await c).close()}catch{}}if(i instanceof Error&&i.message===vi||t++>DP)throw i}}}async initializeServiceWorkerMessaging(){return Gy()?this.initializeReceiver():this.initializeSender()}async initializeReceiver(){this.receiver=Sc._getInstance(CP()),this.receiver._subscribe("keyChanged",async(e,t)=>({keyProcessed:(await this._poll()).includes(t.key)})),this.receiver._subscribe("ping",async(e,t)=>["keyChanged"])}async initializeSender(){if(this.activeServiceWorker=await VP(),!this.activeServiceWorker)return;this.sender=new PP(this.activeServiceWorker);const e=await this.sender._send("ping",{},800);e&&e[0]?.fulfilled&&e[0]?.value.includes("keyChanged")&&(this.serviceWorkerReceiverAvailable=!0)}async notifyServiceWorker(e){if(!(!this.sender||!this.activeServiceWorker||xP()!==this.activeServiceWorker))try{await this.sender._send("keyChanged",{key:e},this.serviceWorkerReceiverAvailable?800:50)}catch{}}async _isAvailable(){this._lastProbeTimedOut=!1;try{return indexedDB?(await this._withRetries(async e=>{await Cp(e,qa,"1",xp),await Np(e,qa,xp)}),!0):!1}catch(e){this._lastProbeTimedOut=e instanceof Error&&e.message===vi}return!1}async _withPendingWrite(e){this.pendingWrites++;try{await e()}finally{this.pendingWrites--}}async _set(e,t){return this._withPendingWrite(async()=>(await this._withRetries(n=>Cp(n,e,t)),this.localCache[e]=t,this.notifyServiceWorker(e)))}async _get(e){try{const t=await this._withRetries(n=>LP(n,e));return this.localCache[e]=t,t}catch(t){if(t instanceof Error&&t.message===vi&&this.localCache[e]!=null)return this.localCache[e];throw t}}async _remove(e){return this._withPendingWrite(async()=>(await this._withRetries(t=>Np(t,e)),delete this.localCache[e],this.notifyServiceWorker(e)))}async _poll(){if(this.isClosing)return[];try{const e=await this._withRetries(s=>{const i=xc(s,!1).getAll();return new yo(i).toPromise()});if(this.isClosing)return[];if(!e)return[];if(this.pendingWrites!==0)return[];const t=[],n=new Set;if(e.length!==0)for(const{fbase_key:s,value:i}of e)n.add(s),JSON.stringify(this.localCache[s])!==JSON.stringify(i)&&(this.notifyListeners(s,i),t.push(s));for(const s of Object.keys(this.localCache))this.localCache[s]&&!n.has(s)&&(this.notifyListeners(s,null),t.push(s));return t}catch(e){return this.isClosing||oa(`Firebase Auth cross-tab polling failed with error: ${e}`),[]}}notifyListeners(e,t){this.localCache[e]=t;const n=this.listeners[e];if(n)for(const s of Array.from(n))s(t)}startPolling(){this.stopPolling(),this.pollTimer=setInterval(async()=>this._poll(),kP)}stopPolling(){this.pollTimer&&(clearInterval(this.pollTimer),this.pollTimer=null)}_addListener(e,t){Object.keys(this.listeners).length===0&&(this.startPolling(),this.registerLifecycleListeners()),this.listeners[e]||(this.listeners[e]=new Set,e in this.localCache||this._get(e).catch(()=>{})),this.listeners[e].add(t)}_removeListener(e,t){this.listeners[e]&&(this.listeners[e].delete(t),this.listeners[e].size===0&&delete this.listeners[e]),Object.keys(this.listeners).length===0&&(this.stopPolling(),this.unregisterLifecycleListeners())}}Qy.type="LOCAL";const MP=Qy;new go(3e4,6e4);/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function UP(r,e){return e?Xt(e):(Y(r._popupRedirectResolver,r,"argument-error"),r._popupRedirectResolver)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Oh extends Uy{constructor(e){super("custom","custom"),this.params=e}_getIdTokenResponse(e){return is(e,this._buildIdpRequest())}_linkToIdToken(e,t){return is(e,this._buildIdpRequest(t))}_getReauthenticationResolver(e){return is(e,this._buildIdpRequest())}_buildIdpRequest(e){const t={requestUri:this.params.requestUri,sessionId:this.params.sessionId,postBody:this.params.postBody,tenantId:this.params.tenantId,pendingToken:this.params.pendingToken,returnSecureToken:!0,returnIdpCredential:!0};return e&&(t.idToken=e),t}}function FP(r){return wP(r.auth,new Oh(r),r.bypassAuthState)}function BP(r){const{auth:e,user:t}=r;return Y(t,e,"internal-error"),IP(t,new Oh(r),r.bypassAuthState)}async function qP(r){const{auth:e,user:t}=r;return Y(t,e,"internal-error"),yP(t,new Oh(r),r.bypassAuthState)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Yy{constructor(e,t,n,s,i=!1){this.auth=e,this.resolver=n,this.user=s,this.bypassAuthState=i,this.pendingPromise=null,this.eventManager=null,this.filter=Array.isArray(t)?t:[t]}execute(){return new Promise(async(e,t)=>{this.pendingPromise={resolve:e,reject:t};try{if(this.eventManager=await this.resolver._initialize(this.auth),!this.pendingPromise||(await this.onExecution(),!this.pendingPromise))return;this.eventManager.registerConsumer(this)}catch(n){this.pendingPromise&&this.reject(n)}})}async onAuthEvent(e){if(!this.pendingPromise)return;const{urlResponse:t,sessionId:n,postBody:s,tenantId:i,error:o,type:c}=e;if(o){this.reject(o);return}const u={auth:this.auth,requestUri:t,sessionId:n,tenantId:i||void 0,postBody:s||void 0,user:this.user,bypassAuthState:this.bypassAuthState};try{this.resolve(await this.getIdpTask(c)(u))}catch(l){this.reject(l)}}onError(e){this.reject(e)}getIdpTask(e){switch(e){case"signInViaPopup":case"signInViaRedirect":return FP;case"linkViaPopup":case"linkViaRedirect":return qP;case"reauthViaPopup":case"reauthViaRedirect":return BP;default:un(this.auth,"internal-error")}}resolve(e){ln(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.resolve(e),this.unregisterAndCleanUp()}reject(e){ln(this.pendingPromise,"Pending promise was never set"),this.pendingPromise.reject(e),this.unregisterAndCleanUp()}unregisterAndCleanUp(){this.eventManager&&this.eventManager.unregisterConsumer(this),this.pendingPromise=null,this.cleanUp()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const $P=new go(2e3,1e4);class es extends Yy{constructor(e,t,n,s,i){super(e,t,s,i),this.provider=n,this.authWindow=null,this.pollId=null,es.currentPopupAction&&es.currentPopupAction.cancel(),es.currentPopupAction=this}async executeNotNull(){const e=await this.execute();return Y(e,this.auth,"internal-error"),e}async onExecution(){ln(this.filter.length===1,"Popup operations only handle one event");const e=Dh();this.authWindow=await this.resolver._openPopup(this.auth,this.provider,this.filter[0],e),this.authWindow.associatedEvent=e,this.resolver._originValidation(this.auth).catch(t=>{this.reject(t)}),this.resolver._isIframeWebStorageSupported(this.auth,t=>{t||this.reject(Ft(this.auth,"web-storage-unsupported"))}),this.pollUserCancellation()}get eventId(){return this.authWindow?.associatedEvent||null}cancel(){this.reject(Ft(this.auth,"cancelled-popup-request"))}cleanUp(){this.authWindow&&this.authWindow.close(),this.pollId&&window.clearTimeout(this.pollId),this.authWindow=null,this.pollId=null,es.currentPopupAction=null}pollUserCancellation(){const e=()=>{if(this.authWindow?.window?.closed){this.pollId=window.setTimeout(()=>{this.pollId=null,this.reject(Ft(this.auth,"popup-closed-by-user"))},8e3);return}this.pollId=window.setTimeout(e,$P.get())};e()}}es.currentPopupAction=null;/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const jP="pendingRedirect",ua=new Map;class zP extends Yy{constructor(e,t,n=!1){super(e,["signInViaRedirect","linkViaRedirect","reauthViaRedirect","unknown"],t,void 0,n),this.eventId=null}async execute(){let e=ua.get(this.auth._key());if(!e){try{const n=await GP(this.resolver,this.auth)?await super.execute():null;e=()=>Promise.resolve(n)}catch(t){e=()=>Promise.reject(t)}ua.set(this.auth._key(),e)}return this.bypassAuthState||ua.set(this.auth._key(),()=>Promise.resolve(null)),e()}async onAuthEvent(e){if(e.type==="signInViaRedirect")return super.onAuthEvent(e);if(e.type==="unknown"){this.resolve(null);return}if(e.eventId){const t=await this.auth._redirectUserForId(e.eventId);if(t)return this.user=t,super.onAuthEvent(e);this.resolve(null)}}async onExecution(){}cleanUp(){}}async function GP(r,e){const t=WP(e),n=HP(r);if(!await n._isAvailable())return!1;const s=await n._get(t)==="true";return await n._remove(t),s}function KP(r,e){ua.set(r._key(),e)}function HP(r){return Xt(r._redirectPersistence)}function WP(r){return ca(jP,r.config.apiKey,r.name)}async function QP(r,e,t=!1){if(dt(r.app))return Promise.reject(kn(r));const n=Pc(r),s=UP(n,e),o=await new zP(n,s,t).execute();return o&&!t&&(delete o.user._redirectEventId,await n._persistUserIfCurrent(o.user),await n._setRedirectUser(null,e)),o}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const YP=10*60*1e3;class JP{constructor(e){this.auth=e,this.cachedEventUids=new Set,this.consumers=new Set,this.queuedRedirectEvent=null,this.hasHandledPotentialRedirect=!1,this.lastProcessedEventTime=Date.now()}registerConsumer(e){this.consumers.add(e),this.queuedRedirectEvent&&this.isEventForConsumer(this.queuedRedirectEvent,e)&&(this.sendToConsumer(this.queuedRedirectEvent,e),this.saveEventToCache(this.queuedRedirectEvent),this.queuedRedirectEvent=null)}unregisterConsumer(e){this.consumers.delete(e)}onEvent(e){if(this.hasEventBeenHandled(e))return!1;let t=!1;return this.consumers.forEach(n=>{this.isEventForConsumer(e,n)&&(t=!0,this.sendToConsumer(e,n),this.saveEventToCache(e))}),this.hasHandledPotentialRedirect||!XP(e)||(this.hasHandledPotentialRedirect=!0,t||(this.queuedRedirectEvent=e,t=!0)),t}sendToConsumer(e,t){if(e.error&&!Jy(e)){const n=e.error.code?.split("auth/")[1]||"internal-error";t.onError(Ft(this.auth,n))}else t.onAuthEvent(e)}isEventForConsumer(e,t){const n=t.eventId===null||!!e.eventId&&e.eventId===t.eventId;return t.filter.includes(e.type)&&n}hasEventBeenHandled(e){return Date.now()-this.lastProcessedEventTime>=YP&&this.cachedEventUids.clear(),this.cachedEventUids.has(kp(e))}saveEventToCache(e){this.cachedEventUids.add(kp(e)),this.lastProcessedEventTime=Date.now()}}function kp(r){return[r.type,r.eventId,r.sessionId,r.tenantId].filter(e=>e).join("-")}function Jy({type:r,error:e}){return r==="unknown"&&e?.code==="auth/no-auth-event"}function XP(r){switch(r.type){case"signInViaRedirect":case"linkViaRedirect":case"reauthViaRedirect":return!0;case"unknown":return Jy(r);default:return!1}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */async function ZP(r,e={}){return Os(r,"GET","/v1/projects",e)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const eS=/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/,tS=/^https?/;async function nS(r){if(r.config.emulator)return;const{authorizedDomains:e}=await ZP(r);for(const t of e)try{if(rS(t))return}catch{}un(r,"unauthorized-domain")}function rS(r){const e=rl(),{protocol:t,hostname:n}=new URL(e);if(r.startsWith("chrome-extension://")){const o=new URL(r);return o.hostname===""&&n===""?t==="chrome-extension:"&&r.replace("chrome-extension://","")===e.replace("chrome-extension://",""):t==="chrome-extension:"&&o.hostname===n}if(!tS.test(t))return!1;if(eS.test(r))return n===r;const s=r.replace(/\./g,"\\.");return new RegExp("^(.+\\."+s+"|"+s+")$","i").test(n)}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const sS=new go(3e4,6e4);function Dp(){const r=Bt().___jsl;if(r?.H){for(const e of Object.keys(r.H))if(r.H[e].r=r.H[e].r||[],r.H[e].L=r.H[e].L||[],r.H[e].r=[...r.H[e].L],r.CP)for(let t=0;t<r.CP.length;t++)r.CP[t]=null}}function iS(r){return new Promise((e,t)=>{function n(){Dp(),gapi.load("gapi.iframes",{callback:()=>{e(gapi.iframes.getContext())},ontimeout:()=>{Dp(),t(Ft(r,"network-request-failed"))},timeout:sS.get()})}if(Bt().gapi?.iframes?.Iframe)e(gapi.iframes.getContext());else if(Bt().gapi?.load)n();else{const s=lP("iframefcb");return Bt()[s]=()=>{gapi.load?n():t(Ft(r,"network-request-failed"))},cP(`${uP()}?onload=${s}`).catch(i=>t(i))}}).catch(e=>{throw la=null,e})}let la=null;function oS(r){return la=la||iS(r),la}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const aS=new go(5e3,15e3),cS="__/auth/iframe",uS="emulator/auth/iframe",lS={style:{position:"absolute",top:"-100px",width:"1px",height:"1px"},"aria-hidden":"true",tabindex:"-1"},hS=new Map([["identitytoolkit.googleapis.com","p"],["staging-identitytoolkit.sandbox.googleapis.com","s"],["test-identitytoolkit.sandbox.googleapis.com","t"]]);function dS(r){const e=r.config;Y(e.authDomain,r,"auth-domain-config-required");const t=e.emulator?xh(e,uS):`https://${r.config.authDomain}/${cS}`,n={apiKey:e.apiKey,appName:r.name,v:kr},s=hS.get(r.config.apiHost);s&&(n.eid=s);const i=r._getFrameworks();return i.length&&(n.fw=i.join(",")),`${t}?${Ji(n).slice(1)}`}async function fS(r){const e=await oS(r),t=Bt().gapi;return Y(t,r,"internal-error"),e.open({where:document.body,url:dS(r),messageHandlersFilter:t.iframes.CROSS_ORIGIN_IFRAMES_FILTER,attributes:lS,dontclear:!0},n=>new Promise(async(s,i)=>{await n.restyle({setHideOnLeave:!1});const o=Ft(r,"network-request-failed"),c=Bt().setTimeout(()=>{i(o)},aS.get());function u(){Bt().clearTimeout(c),s(n)}n.ping(u).then(u,()=>{i(o)})}))}/**
 * @license
 * Copyright 2020 Google LLC.
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const pS={location:"yes",resizable:"yes",statusbar:"yes",toolbar:"no"},mS=500,gS=600,_S="_blank",yS="http://localhost";class Op{constructor(e){this.window=e,this.associatedEvent=null}close(){if(this.window)try{this.window.close()}catch{}}}function IS(r,e,t,n=mS,s=gS){const i=Math.max((window.screen.availHeight-s)/2,0).toString(),o=Math.max((window.screen.availWidth-n)/2,0).toString();let c="";const u={...pS,width:n.toString(),height:s.toString(),top:i,left:o},l=Re().toLowerCase();t&&(c=xy(l)?_S:t),Sy(l)&&(e=e||yS,u.scrollbars="yes");const f=Object.entries(u).reduce((_,[P,x])=>`${_}${P}=${x},`,"");if(eP(l)&&c!=="_self")return wS(e||"",c),new Op(null);const p=window.open(e||"",c,f);Y(p,r,"popup-blocked");try{p.focus()}catch{}return new Op(p)}function wS(r,e){const t=document.createElement("a");t.href=r,t.target=e;const n=document.createEvent("MouseEvent");n.initMouseEvent("click",!0,!0,window,1,0,0,0,0,!1,!1,!1,!1,1,null),t.dispatchEvent(n)}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const TS="__/auth/handler",ES="emulator/auth/handler",vS=encodeURIComponent("fac");async function Lp(r,e,t,n,s,i){Y(r.config.authDomain,r,"auth-domain-config-required"),Y(r.config.apiKey,r,"invalid-api-key");const o={apiKey:r.config.apiKey,appName:r.name,authType:t,redirectUrl:n,v:kr,eventId:s};if(e instanceof Fy){e.setDefaultLanguage(r.languageCode),o.providerId=e.providerId||"",HI(e.getCustomParameters())||(o.customParameters=JSON.stringify(e.getCustomParameters()));for(const[f,p]of Object.entries({}))o[f]=p}if(e instanceof _o){const f=e.getScopes().filter(p=>p!=="");f.length>0&&(o.scopes=f.join(","))}r.tenantId&&(o.tid=r.tenantId);const c=o;for(const f of Object.keys(c))c[f]===void 0&&delete c[f];const u=await r._getAppCheckToken(),l=u?`#${vS}=${encodeURIComponent(u)}`:"";return`${AS(r)}?${Ji(c).slice(1)}${l}`}function AS({config:r}){return r.emulator?xh(r,ES):`https://${r.authDomain}/${TS}`}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const _u="webStorageSupport";class bS{constructor(){this.eventManagers={},this.iframes={},this.originValidationPromises={},this._redirectPersistence=zy,this._completeRedirectFn=QP,this._overrideRedirectResult=KP}async _openPopup(e,t,n,s){ln(this.eventManagers[e._key()]?.manager,"_initialize() not called before _openPopup()");const i=await Lp(e,t,n,rl(),s);return IS(e,i,Dh())}async _openRedirect(e,t,n,s){await this._originValidation(e);const i=await Lp(e,t,n,rl(),s);return SP(i),new Promise(()=>{})}_initialize(e){const t=e._key();if(this.eventManagers[t]){const{manager:s,promise:i}=this.eventManagers[t];return s?Promise.resolve(s):(ln(i,"If manager is not set, promise should be"),i)}const n=this.initAndGetManager(e);return this.eventManagers[t]={promise:n},n.catch(()=>{delete this.eventManagers[t]}),n}async initAndGetManager(e){const t=await fS(e),n=new JP(e);return t.register("authEvent",s=>(Y(s?.authEvent,e,"invalid-auth-event"),{status:n.onEvent(s.authEvent)?"ACK":"ERROR"}),gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER),this.eventManagers[e._key()]={manager:n},this.iframes[e._key()]=t,n}_isIframeWebStorageSupported(e,t){this.iframes[e._key()].send(_u,{type:_u},s=>{const i=s?.[0]?.[_u];i!==void 0&&t(!!i),un(e,"internal-error")},gapi.iframes.CROSS_ORIGIN_IFRAMES_FILTER)}_originValidation(e){const t=e._key();return this.originValidationPromises[t]||(this.originValidationPromises[t]=nS(e)),this.originValidationPromises[t]}get _shouldInitProactively(){return Oy()||Vy()||Nh()}}const RS=bS;var Mp="@firebase/auth",Up="1.13.11";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class PS{constructor(e){this.auth=e,this.internalListeners=new Map}getUid(){return this.assertAuthConfigured(),this.auth.currentUser?.uid||null}async getToken(e){return this.assertAuthConfigured(),await this.auth._initializationPromise,this.auth.currentUser?{accessToken:await this.auth.currentUser.getIdToken(e)}:null}addAuthTokenListener(e){if(this.assertAuthConfigured(),this.internalListeners.has(e))return;const t=this.auth.onIdTokenChanged(n=>{e(n?.stsTokenManager.accessToken||null)});this.internalListeners.set(e,t),this.updateProactiveRefresh()}removeAuthTokenListener(e){this.assertAuthConfigured();const t=this.internalListeners.get(e);t&&(this.internalListeners.delete(e),t(),this.updateProactiveRefresh())}assertAuthConfigured(){Y(this.auth._initializationPromise,"dependent-sdk-initialized-before-auth")}updateProactiveRefresh(){this.internalListeners.size>0?this.auth._startProactiveRefresh():this.auth._stopProactiveRefresh()}}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function SS(r){switch(r){case"Node":return"node";case"ReactNative":return"rn";case"Worker":return"webworker";case"Cordova":return"cordova";case"WebExtension":return"web-extension";default:return}}function VS(r){bt(new gt("auth",(e,{options:t})=>{const n=e.getProvider("app").getImmediate(),s=e.getProvider("heartbeat"),i=e.getProvider("app-check-internal"),{apiKey:o,authDomain:c}=n.options;Y(o&&!o.includes(":"),"invalid-api-key",{appName:n.name});const u={apiKey:o,authDomain:c,clientPlatform:r,apiHost:"identitytoolkit.googleapis.com",tokenApiHost:"securetoken.googleapis.com",apiScheme:"https",sdkClientVersion:Ly(r)},l=new oP(n,s,i,u);return dP(l,t),l},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,n)=>{e.getProvider("auth-internal").initialize()})),bt(new gt("auth-internal",e=>{const t=Pc(e.getProvider("auth").getImmediate());return(n=>new PS(n))(t)},"PRIVATE").setInstantiationMode("EXPLICIT")),Xe(Mp,Up,SS(r)),Xe(Mp,Up,"esm2020")}/**
 * @license
 * Copyright 2026 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function xS(){return document.getElementsByTagName("head")?.[0]??document}function CS(r){return new Promise((e,t)=>{const n=document.createElement("script");try{um(n,r)}catch(s){t(s);return}n.onload=e,n.onerror=s=>{const i=Ft("internal-error");i.customData=s,t(i)},n.type="text/javascript",n.charset="UTF-8",xS().appendChild(n)})}/**
 * @license
 * Copyright 2021 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const NS=5*60,kS=Zp("authIdTokenMaxAge")||NS;let Fp=null;const DS=r=>async e=>{const t=e&&await e.getIdTokenResult(),n=t&&(new Date().getTime()-Date.parse(t.issuedAtTime))/1e3;if(n&&n>kS)return;const s=t?.token;Fp!==s&&(Fp=s,await fetch(r,{method:s?"POST":"DELETE",headers:s?{Authorization:`Bearer ${s}`}:{}}))};function xV(r=Qa()){const e=hn(r,"auth");if(e.isInitialized())return e.getImmediate();const t=hP(r,{popupRedirectResolver:RS,persistence:[MP,bP,zy]}),n=Zp("authTokenSyncURL");if(n&&typeof isSecureContext=="boolean"&&isSecureContext){const i=new URL(n,location.origin);if(location.origin===i.origin){const o=DS(i.toString());EP(t,o,()=>o(t.currentUser)),TP(t,c=>o(c))}}const s=Yp("auth");return s&&fP(t,`http://${s}`),t}aP({loadJS:CS,gapiScript:"https://apis.google.com/js/api.js",recaptchaV2Script:"https://www.google.com/recaptcha/api.js",recaptchaEnterpriseScript:"https://www.google.com/recaptcha/enterprise.js?render="});VS("Browser");/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const Xy="firebasestorage.googleapis.com",OS="storageBucket",LS=2*60*1e3,MS=10*60*1e3;/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class Gt extends wt{constructor(e,t,n=0){super(yu(e),`Firebase Storage: ${t} (${yu(e)})`),this.status_=n,this.customData={serverResponse:null},this._baseMessage=this.message,Object.setPrototypeOf(this,Gt.prototype)}get status(){return this.status_}set status(e){this.status_=e}_codeEquals(e){return yu(e)===this.code}get serverResponse(){return this.customData.serverResponse}set serverResponse(e){this.customData.serverResponse=e,this.customData.serverResponse?this.message=`${this._baseMessage}
${this.customData.serverResponse}`:this.message=this._baseMessage}}var zt;(function(r){r.UNKNOWN="unknown",r.OBJECT_NOT_FOUND="object-not-found",r.BUCKET_NOT_FOUND="bucket-not-found",r.PROJECT_NOT_FOUND="project-not-found",r.QUOTA_EXCEEDED="quota-exceeded",r.UNAUTHENTICATED="unauthenticated",r.UNAUTHORIZED="unauthorized",r.UNAUTHORIZED_APP="unauthorized-app",r.RETRY_LIMIT_EXCEEDED="retry-limit-exceeded",r.INVALID_CHECKSUM="invalid-checksum",r.CANCELED="canceled",r.INVALID_EVENT_NAME="invalid-event-name",r.INVALID_URL="invalid-url",r.INVALID_DEFAULT_BUCKET="invalid-default-bucket",r.NO_DEFAULT_BUCKET="no-default-bucket",r.CANNOT_SLICE_BLOB="cannot-slice-blob",r.SERVER_FILE_WRONG_SIZE="server-file-wrong-size",r.NO_DOWNLOAD_URL="no-download-url",r.INVALID_ARGUMENT="invalid-argument",r.INVALID_ARGUMENT_COUNT="invalid-argument-count",r.APP_DELETED="app-deleted",r.INVALID_ROOT_OPERATION="invalid-root-operation",r.INVALID_FORMAT="invalid-format",r.INTERNAL_ERROR="internal-error",r.UNSUPPORTED_ENVIRONMENT="unsupported-environment"})(zt||(zt={}));function yu(r){return"storage/"+r}function US(){const r="An unknown error occurred, please check the error payload for server response.";return new Gt(zt.UNKNOWN,r)}function FS(){return new Gt(zt.RETRY_LIMIT_EXCEEDED,"Max retry time for operation exceeded, please try again.")}function BS(){return new Gt(zt.CANCELED,"User canceled the upload/download.")}function qS(r){return new Gt(zt.INVALID_URL,"Invalid URL '"+r+"'.")}function $S(r){return new Gt(zt.INVALID_DEFAULT_BUCKET,"Invalid default bucket '"+r+"'.")}function Bp(r){return new Gt(zt.INVALID_ARGUMENT,r)}function Zy(){return new Gt(zt.APP_DELETED,"The Firebase app was deleted.")}function jS(r){return new Gt(zt.INVALID_ROOT_OPERATION,"The operation '"+r+"' cannot be performed on a root reference, create a non-root reference using child, such as .child('file.png').")}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class At{constructor(e,t){this.bucket=e,this.path_=t}get path(){return this.path_}get isRoot(){return this.path.length===0}fullServerUrl(){const e=encodeURIComponent;return"/b/"+e(this.bucket)+"/o/"+e(this.path)}bucketOnlyServerUrl(){return"/b/"+encodeURIComponent(this.bucket)+"/o"}static makeFromBucketSpec(e,t){let n;try{n=At.makeFromUrl(e,t)}catch{return new At(e,"")}if(n.path==="")return n;throw $S(e)}static makeFromUrl(e,t){let n=null;const s="([A-Za-z0-9.\\-_]+)";function i(ee){ee.path.charAt(ee.path.length-1)==="/"&&(ee.path_=ee.path_.slice(0,-1))}const o="(/(.*))?$",c=new RegExp("^gs://"+s+o,"i"),u={bucket:1,path:3};function l(ee){ee.path_=decodeURIComponent(ee.path)}const f="v[A-Za-z0-9_]+",p=t.replace(/[.]/g,"\\."),_="(/([^?#]*).*)?$",P=new RegExp(`^https?://${p}/${f}/b/${s}/o${_}`,"i"),x={bucket:1,path:3},O=t===Xy?"(?:storage.googleapis.com|storage.cloud.google.com)":t,D="([^?#]*)",K=new RegExp(`^https?://${O}/${s}/${D}`,"i"),H=[{regex:c,indices:u,postModify:i},{regex:P,indices:x,postModify:l},{regex:K,indices:{bucket:1,path:2},postModify:l}];for(let ee=0;ee<H.length;ee++){const oe=H[ee],te=oe.regex.exec(e);if(te){const w=te[oe.indices.bucket];let g=te[oe.indices.path];g||(g=""),n=new At(w,g),oe.postModify(n);break}}if(n==null)throw qS(e);return n}}class zS{constructor(e){this.promise_=Promise.reject(e)}getPromise(){return this.promise_}cancel(e=!1){}}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function GS(r,e,t){let n=1,s=null,i=null,o=!1,c=0;function u(){return c===2}let l=!1;function f(...D){l||(l=!0,e.apply(null,D))}function p(D){s=setTimeout(()=>{s=null,r(P,u())},D)}function _(){i&&clearTimeout(i)}function P(D,...K){if(l){_();return}if(D){_(),f.call(null,D,...K);return}if(u()||o){_(),f.call(null,D,...K);return}n<64&&(n*=2);let H;c===1?(c=2,H=0):H=(n+Math.random())*1e3,p(H)}let x=!1;function O(D){x||(x=!0,_(),!l&&(s!==null?(D||(c=2),clearTimeout(s),p(0)):D||(c=1)))}return p(0),i=setTimeout(()=>{o=!0,O(!0)},t),O}function KS(r){r(!1)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function HS(r){return r!==void 0}function qp(r,e,t,n){if(n<e)throw Bp(`Invalid value for '${r}'. Expected ${e} or greater.`);if(n>t)throw Bp(`Invalid value for '${r}'. Expected ${t} or less.`)}function WS(r){const e=encodeURIComponent;let t="?";for(const n in r)if(r.hasOwnProperty(n)){const s=e(n)+"="+e(r[n]);t=t+s+"&"}return t=t.slice(0,-1),t}var ja;(function(r){r[r.NO_ERROR=0]="NO_ERROR",r[r.NETWORK_ERROR=1]="NETWORK_ERROR",r[r.ABORT=2]="ABORT"})(ja||(ja={}));/**
 * @license
 * Copyright 2022 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function QS(r,e){const t=r>=500&&r<600,s=[408,429].indexOf(r)!==-1,i=e.indexOf(r)!==-1;return t||s||i}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class YS{constructor(e,t,n,s,i,o,c,u,l,f,p,_=!0,P=!1){this.url_=e,this.method_=t,this.headers_=n,this.body_=s,this.successCodes_=i,this.additionalRetryCodes_=o,this.callback_=c,this.errorCallback_=u,this.timeout_=l,this.progressCallback_=f,this.connectionFactory_=p,this.retry=_,this.isUsingEmulator=P,this.pendingConnection_=null,this.backoffId_=null,this.canceled_=!1,this.appDelete_=!1,this.promise_=new Promise((x,O)=>{this.resolve_=x,this.reject_=O,this.start_()})}start_(){const e=(n,s)=>{if(s){n(!1,new Ko(!1,null,!0));return}const i=this.connectionFactory_();this.pendingConnection_=i;const o=c=>{const u=c.loaded,l=c.lengthComputable?c.total:-1;this.progressCallback_!==null&&this.progressCallback_(u,l)};this.progressCallback_!==null&&i.addUploadProgressListener(o),i.send(this.url_,this.method_,this.isUsingEmulator,this.body_,this.headers_).then(()=>{this.progressCallback_!==null&&i.removeUploadProgressListener(o),this.pendingConnection_=null;const c=i.getErrorCode()===ja.NO_ERROR,u=i.getStatus();if(!c||QS(u,this.additionalRetryCodes_)&&this.retry){const f=i.getErrorCode()===ja.ABORT;n(!1,new Ko(!1,null,f));return}const l=this.successCodes_.indexOf(u)!==-1;n(!0,new Ko(l,i))})},t=(n,s)=>{const i=this.resolve_,o=this.reject_,c=s.connection;if(s.wasSuccessCode)try{const u=this.callback_(c,c.getResponse());HS(u)?i(u):i()}catch(u){o(u)}else if(c!==null){const u=US();u.serverResponse=c.getErrorText(),this.errorCallback_?o(this.errorCallback_(c,u)):o(u)}else if(s.canceled){const u=this.appDelete_?Zy():BS();o(u)}else{const u=FS();o(u)}};this.canceled_?t(!1,new Ko(!1,null,!0)):this.backoffId_=GS(e,t,this.timeout_)}getPromise(){return this.promise_}cancel(e){this.canceled_=!0,this.appDelete_=e||!1,this.backoffId_!==null&&KS(this.backoffId_),this.pendingConnection_!==null&&this.pendingConnection_.abort()}}class Ko{constructor(e,t,n){this.wasSuccessCode=e,this.connection=t,this.canceled=!!n}}function JS(r,e){e!==null&&e.length>0&&(r.Authorization="Firebase "+e)}function XS(r,e){r["X-Firebase-Storage-Version"]="webjs/"+(e??"AppManager")}function ZS(r,e){e&&(r["X-Firebase-GMPID"]=e)}function eV(r,e){e!==null&&(r["X-Firebase-AppCheck"]=e)}function tV(r,e,t,n,s,i,o=!0,c=!1){const u=WS(r.urlParams),l=r.url+u,f=Object.assign({},r.headers);return ZS(f,e),JS(f,t),XS(f,i),eV(f,n),new YS(l,r.method,f,r.body,r.successCodes,r.additionalRetryCodes,r.handler,r.errorHandler,r.timeout,r.progressCallback,s,o,c)}/**
 * @license
 * Copyright 2017 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function nV(r){if(r.length===0)return null;const e=r.lastIndexOf("/");return e===-1?"":r.slice(0,e)}function rV(r){const e=r.lastIndexOf("/",r.length-2);return e===-1?r:r.slice(e+1)}/**
 * @license
 * Copyright 2019 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */class za{constructor(e,t){this._service=e,t instanceof At?this._location=t:this._location=At.makeFromUrl(t,e.host)}toString(){return"gs://"+this._location.bucket+"/"+this._location.path}_newRef(e,t){return new za(e,t)}get root(){const e=new At(this._location.bucket,"");return this._newRef(this._service,e)}get bucket(){return this._location.bucket}get fullPath(){return this._location.path}get name(){return rV(this._location.path)}get storage(){return this._service}get parent(){const e=nV(this._location.path);if(e===null)return null;const t=new At(this._location.bucket,e);return new za(this._service,t)}_throwIfRoot(e){if(this._location.path==="")throw jS(e)}}function $p(r,e){const t=e?.[OS];return t==null?null:At.makeFromBucketSpec(t,r)}function sV(r,e,t,n={}){r.host=`${e}:${t}`;const s=Nr(e);s&&Ha(`https://${r.host}/b`).catch(()=>{}),r._isUsingEmulator=!0,r._protocol=s?"https":"http";const{mockUserToken:i}=n;i&&(r._overrideAuthToken=typeof i=="string"?i:em(i,r.app.options.projectId))}class iV{constructor(e,t,n,s,i,o=!1){this.app=e,this._authProvider=t,this._appCheckProvider=n,this._url=s,this._firebaseVersion=i,this._isUsingEmulator=o,this._bucket=null,this._host=Xy,this._protocol="https",this._appId=null,this._deleted=!1,this._maxOperationRetryTime=LS,this._maxUploadRetryTime=MS,this._requests=new Set,s!=null?this._bucket=At.makeFromBucketSpec(s,this._host):this._bucket=$p(this._host,this.app.options)}get host(){return this._host}set host(e){this._host=e,this._url!=null?this._bucket=At.makeFromBucketSpec(this._url,e):this._bucket=$p(e,this.app.options)}get maxUploadRetryTime(){return this._maxUploadRetryTime}set maxUploadRetryTime(e){qp("time",0,Number.POSITIVE_INFINITY,e),this._maxUploadRetryTime=e}get maxOperationRetryTime(){return this._maxOperationRetryTime}set maxOperationRetryTime(e){qp("time",0,Number.POSITIVE_INFINITY,e),this._maxOperationRetryTime=e}async _getAuthToken(){if(this._overrideAuthToken)return this._overrideAuthToken;const e=this._authProvider.getImmediate({optional:!0});if(e){const t=await e.getToken();if(t!==null)return t.accessToken}return null}async _getAppCheckToken(){if(dt(this.app)&&this.app.settings.appCheckToken)return this.app.settings.appCheckToken;const e=this._appCheckProvider.getImmediate({optional:!0});return e?(await e.getToken()).token:null}_delete(){return this._deleted||(this._deleted=!0,this._requests.forEach(e=>e.cancel()),this._requests.clear()),Promise.resolve()}_makeStorageReference(e){return new za(this,e)}_makeRequest(e,t,n,s,i=!0){if(this._deleted)return new zS(Zy());{const o=tV(e,this._appId,n,s,t,this._firebaseVersion,i,this._isUsingEmulator);return this._requests.add(o),o.getPromise().then(()=>this._requests.delete(o),()=>this._requests.delete(o)),o}}async makeRequestWithTokens(e,t){const[n,s]=await Promise.all([this._getAuthToken(),this._getAppCheckToken()]);return this._makeRequest(e,t,n,s).getPromise()}}const jp="@firebase/storage",zp="0.14.6";/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */const eI="storage";function CV(r=Qa(),e){r=$e(r);const n=hn(r,eI).getImmediate({identifier:e}),s=Jp("storage");return s&&oV(n,...s),n}function oV(r,e,t,n={}){sV(r,e,t,n)}/**
 * @license
 * Copyright 2020 Google LLC
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */function aV(r,{instanceIdentifier:e}){const t=r.getProvider("app").getImmediate(),n=r.getProvider("auth-internal"),s=r.getProvider("app-check-internal");return new iV(t,n,s,e,kr)}function cV(){bt(new gt(eI,aV,"PUBLIC").setMultipleInstances(!0)),Xe(jp,zp,""),Xe(jp,zp,"esm2020")}cV();export{Qa as a,IV as b,EV as c,wV as d,xV as e,CV as f,lV as g,dV as h,jw as i,hV as j,gV as k,AV as l,vV as m,mV as n,SV as o,TV as p,bV as q,RV as r,VV as s,PV as t};
