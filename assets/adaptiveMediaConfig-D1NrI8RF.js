import{a as s}from"./index-C5o39LwZ.js";/**
 * @license lucide-react v0.487.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u=[["path",{d:"m12 14 4-4",key:"9kzdfg"}],["path",{d:"M3.34 19a10 10 0 1 1 17.32 0",key:"19p75a"}]],m=s("gauge",u);/**
 * @license lucide-react v0.487.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const d=[["polyline",{points:"15 3 21 3 21 9",key:"mznyad"}],["polyline",{points:"9 21 3 21 3 15",key:"1avn1i"}],["line",{x1:"21",x2:"14",y1:"3",y2:"10",key:"ota7mn"}],["line",{x1:"3",x2:"10",y1:"21",y2:"14",key:"1atl0r"}]],k=s("maximize-2",d);/**
 * @license lucide-react v0.487.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const f=[["polyline",{points:"4 14 10 14 10 20",key:"11kfnr"}],["polyline",{points:"20 10 14 10 14 4",key:"rlmsce"}],["line",{x1:"14",x2:"21",y1:"10",y2:"3",key:"o5lafz"}],["line",{x1:"3",x2:"10",y1:"21",y2:"14",key:"1atl0r"}]],p=s("minimize-2",f),c="fp_network_playback_profile";function x(){try{const a=localStorage.getItem(c);if(a==="low_data"||a==="hd"||a==="auto")return a}catch{}return"auto"}function L(a){try{localStorage.setItem(c,a)}catch{}}function y(a){const e=typeof navigator<"u"?navigator.connection:void 0,t=String((e==null?void 0:e.effectiveType)||"4g"),n=typeof(e==null?void 0:e.downlink)=="number"?e.downlink:void 0,o=typeof(e==null?void 0:e.rtt)=="number"?e.rtt:void 0,i=!!(e!=null&&e.saveData);let r=!1;a==="low_data"?r=!0:a==="auto"&&(r=i||t==="slow-2g"||t==="2g"||t==="3g"||n!==void 0&&n<2||o!==void 0&&o>280);const l=a==="low_data"?"Low-Data Saver (Starts Lowest Quality, Sync-Lock ON)":a==="hd"?"High Definition (Fast Buffer)":r?`Auto Slow-Net (${t}${o?` • ${o}ms`:""}) — Low Bitrate + A/V Sync Guard`:`Auto Smooth (${t}${n?` • ${n} Mbps`:""})`;return{profile:a,effectiveType:t,downlinkMbps:n,rttMs:o,constrainedMode:r,label:l}}function h(a){const e=y(a),t=e.constrainedMode;return{hlsConfig:{enableWorker:!0,lowLatencyMode:!1,capLevelToPlayerSize:!0,startLevel:t?0:-1,abrEwmaDefaultEstimate:t?28e4:18e5,abrBandWidthFactor:t?.7:.9,abrBandWidthUpFactor:t?.5:.7,maxBufferLength:t?45:24,maxMaxBufferLength:t?90:48,backBufferLength:15,maxBufferHole:2.5,nudgeOffset:.25,nudgeMaxRetry:8,maxFragLookUpTolerance:.4,manifestLoadingTimeOut:t?16e3:1e4,manifestLoadingMaxRetry:4,fragLoadingTimeOut:t?24e3:14e3,fragLoadingMaxRetry:6,fragLoadingRetryDelay:1200,levelLoadingTimeOut:t?15e3:1e4,levelLoadingMaxRetry:4},stallTimeoutMs:t?14e3:8500,diagnostics:e}}function v(a){try{const e=a.currentTime||0,t=a.buffered;for(let n=0;n<t.length;n++){const o=t.start(n),i=t.end(n);if(o>e&&o-e<=4&&i>o+.3){const r=o+.08;return a.currentTime=r,{nudged:!0,targetSec:r}}}if(t.length>0&&e>0)return a.currentTime=Math.max(0,e-.05),{nudged:!0,targetSec:a.currentTime}}catch{}return{nudged:!1}}export{m as G,p as M,k as a,h as b,x as g,v as r,L as s};
