/**
 * On a slow connection the welcome screen is readable before its JavaScript
 * arrives. This remembers a tap on "Begin writing" so that it is not ignored.
 */
declare global {
  interface Window {
    __beganEarly?: boolean;
  }
}

export const REMEMBER_EARLY_BEGIN = `addEventListener("click",function(e){if(e.target.closest&&e.target.closest("[data-begin]"))window.__beganEarly=true},true)`;

export function takeEarlyBegin() {
  const began = window.__beganEarly === true;
  window.__beganEarly = false;
  return began;
}
