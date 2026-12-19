import{a as s}from"./index-CNYLtE3z.js";/**
 * @license lucide-react v0.487.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u=[["rect",{width:"18",height:"11",x:"3",y:"11",rx:"2",ry:"2",key:"1w4ew1"}],["path",{d:"M7 11V7a5 5 0 0 1 10 0v4",key:"fwvmzm"}]],m=s("lock",u),n="fp_device_admin_pin_hash",c="fp_vault_admin_unlocked_v1",d="1234";async function o(t){const e=`fp-device-pin:${t.trim()}`;if(typeof crypto<"u"&&crypto.subtle){const a=new TextEncoder().encode(e),r=await crypto.subtle.digest("SHA-256",a);return Array.from(new Uint8Array(r)).map(i=>i.toString(16).padStart(2,"0")).join("")}return e}function l(){try{return!!localStorage.getItem(n)}catch{return!1}}async function y(t){try{const e=localStorage.getItem(n);return e?await o(t)===e:t.trim()===d}catch{return!1}}function _(){try{return sessionStorage.getItem(c)==="1"}catch{return!1}}function h(t){try{t&&sessionStorage.setItem(c,"1")}catch{}}async function p(t){const e=await o(t);localStorage.setItem(n,e)}function v(){localStorage.removeItem(n)}export{m as L,p as a,v as c,l as h,_ as i,h as s,y as v};
