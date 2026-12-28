const drawings = {
  drain: `<path d="M30 5Q38 15 38 20A8 8 0 0 1 22 20Q22 15 30 5Z" fill="#38aef0" stroke="#1b4c6a" stroke-width="2.2"/><path d="M26 20Q27 24 30 24" stroke="#d9f8ff" stroke-width="2.2" fill="none"/>
    <path d="M12 9Q17 16 17 19A5 5 0 0 1 7 19Q7 16 12 9Z" fill="#7ed0fa" stroke="#1b4c6a" stroke-width="2"/>
    <path d="M8 30H40L46 44H2Z" fill="#8d9a94" stroke="#2b3f38" stroke-width="2.6"/><path d="M14 34 11 40M21 34 20 40M27 34 28 40M34 34 37 40" stroke="#1d2c27" stroke-width="3.4"/>`,
  care: `<g stroke="#1b4c6a" stroke-width="2.2"><path d="M2 33Q9 26 16 32T30 32T46 30V41Q38 46 30 42T16 42T2 42Z" fill="#38aef0"/></g><path d="M5 37Q11 33 16 37T29 37T43 36" stroke="#d9f8ff" stroke-width="2.2" fill="none"/>
    <path d="M41 4 20 25" stroke="#5b3312" stroke-width="6"/><path d="M41 4 20 25" stroke="#d8913f" stroke-width="2.8"/>
    <path d="M12 19 26 33M12 19 7 24M17 24 12 29M21 28 16 33M26 33 21 38" stroke="#2b3f38" stroke-width="3.6" fill="none"/>
    <path d="M32 29 43 23M38 26 38 20" stroke="#6b3d18" stroke-width="4"/>`,
  cup: `<g stroke="#784513" fill="#ffb01c" stroke-width="2.4">
    <path d="M12 9H3Q2 24 16 24M36 9H45Q46 24 32 24" fill="none" stroke-width="5.8"/>
    <path d="M12 9H3Q2 24 16 24M36 9H45Q46 24 32 24" fill="none" stroke="#ffd649" stroke-width="2.2"/>
    <path d="M21 25V31Q21 36 15 37V40H33V37Q27 36 27 31V25Z"/>
    <path d="M10 5H38Q38 28 24 29Q10 28 10 5Z" fill="#ffcf35"/>
    <path d="M34 10Q33 24 19 26Q36 32 37 10" stroke="none"/>
    <path d="M14 9L15 15" stroke="#fff9bd" stroke-width="3"/>
    <path fill="#fff5a9" stroke="#b36105" stroke-width="1.3" d="m24 10 2.2 4.4 4.7.7-3.5 3.3.8 4.8-4.2-2.3-4.2 2.3.8-4.8-3.5-3.3 4.7-.7Z"/>
    <path d="M10 5H38" stroke-width="6"/><path d="M10 5H38" stroke-width="2.4" stroke="#ffed87"/>
    <path d="M13 38H35L37 44H11Z" fill="#ab6732"/></g>`,
  leaf: `<path d="M9 35Q-2 12 26 10Q37 9 42 3Q47 47 12 39" stroke="#17572b" stroke-width="2.6" fill="#86ce4b"/><path d="M11 37Q36 37 40 11Q29 28 11 37Z" fill="#3ba557"/><path d="M5 43Q13 30 33 18M16 31 16 22M22 27 31 27" stroke="#1b6331" fill="none" stroke-width="3"/>`,
  storm: `<path fill="#87accb" stroke="#203e52" stroke-width="2.3" d="M10 29a8.6 8.6 0 0 1-1.6-16A12 12 0 0 1 31 10a8 8 0 0 1 10 7.5c8.5 2.4 6 11.5-.6 11.5Z"/>
    <path fill="#e6f4ff" d="M5 24Q1 14 12 15Q16 0 30 12Q37 11 39 17Q35 15 29 18Q24 23 19 20Q11 18 5 24Z"/>
    <path d="m22 22-7 14 7-1-3 11 15-17-8 1 5-8Z" stroke="#975311" stroke-width="2.1" fill="#ffdf4d"/>
    <path d="M10 34 7 39M40 33 37 39" stroke-width="4" stroke="#2186bd"/>`,
  moon: `<path fill="#ffda50" stroke="#80571c" stroke-width="2.3" d="M22 5Q15 35 43 29A20 20 0 1 1 22 5Z"/><path fill="#ffb22b" d="M35 2 37 10 44 12 37 15 35 22 32 15 26 12 32 10Z"/><path d="M10 28Q10 34 17 36" stroke="#fffadd" fill="none" stroke-width="3"/>`,
  coin: `<circle cx="24" cy="24" r="21.4" fill="#ed901d" stroke="#804213" stroke-width="2.7"/>
    <circle cx="23" cy="22.2" r="19.6" fill="#ffcc25" stroke="#fff094" stroke-width="1.8"/>
    <circle cx="23" cy="22" r="15.2" fill="#f3a710" stroke="#d97d10" stroke-width="1.7"/>
    <path d="M23 9.5 26.9 17.1 35.5 18.4 29.25 24.3 30.7 32.9 23 28.9 15.3 32.9 16.8 24.3 10.55 18.4 19.1 17.1Z" fill="#ffe750" stroke="#c66b12" stroke-width="1.15"/>
    <path d="M7.5 16Q11 8 19 6M14 19 20 18 23 12" fill="none" stroke="#fff9b4" stroke-width="3"/>`,
  calendar: `<g stroke="#313e38" stroke-width="2.6"><rect x="4" y="8" width="40" height="36" rx="6" fill="#d7ccb7"/><rect x="4" y="7" width="40" height="33" rx="6" fill="#fffdf3"/><path d="M4 19V13Q4 7 11 7H37Q44 7 44 14V19Z" fill="#ff7456"/>
    <rect x="12" y="2" width="5.2" height="10.6" rx="2.6" fill="#fff"/><rect x="30.6" y="2" width="5.2" height="10.6" rx="2.6" fill="#fff"/></g>
    <path d="M13 25H16M22 25H25M31 25H34M13 32H16M22 32H25" stroke="#526353" stroke-width="3.6"/><path d="M31 32H34" stroke="#ff7456" stroke-width="3.6"/>`,
  rain: `<g stroke="#233f54" stroke-width="2.2">
    <path fill="#90b5d3" d="M10 31a8.6 8.6 0 0 1-1.6-17A12 12 0 0 1 31 11a8 8 0 0 1 10 7.5c8.5 2.4 6 12.5-.6 12.5Z"/>
    <path fill="#ecf8ff" stroke="none" d="M6 27Q1 23 4 19T12 15Q14 5 23 6Q29 7 31 13Q39 9 40 19Q35 15 30 18Q25 23 20 20Q16 18 13 22Q12 25 6 27Z"/>
    <path d="M14 34 10 41M25 35 20 45M36 34 32 41" stroke-width="5.4"/><path d="M14 34 10 41M25 35 20 45M36 34 32 41" stroke="#3dbbff" stroke-width="2.7"/>
    </g>`,
  flood: `<g stroke="#1b4c6a" stroke-width="2.3">
    <path d="M3 32Q8 31 12 19Q15 7 27 7Q38 6 42 17Q35 13 31 17Q26 23 36 28L44 31 43 39Q32 37 26 41Q17 36 6 41Z" fill="#2599ee"/>
    <path d="M4 30Q11 25 12 17Q18 3 32 7Q42 9 43 19Q39 16 35 18Q31 20 30 24Q22 21 24 15Q19 21 16 20Q13 27 4 30Z" fill="#c6f5ff"/>
    <path d="M3 33Q8 35 15 31Q22 36 29 31Q37 35 45 30L45 40Q38 44 30 40Q22 45 14 40Q7 44 3 40Z" fill="#4fcafa"/>
    </g><path d="M5 35Q10 37 15 34Q22 38 29 34Q35 37 43 33" stroke="#efffff" stroke-width="2" fill="none"/>`,
  wave: `<g stroke="#1b4c6a" stroke-width="2.3"><path d="M24 6 41 20V38H7V20Z" fill="#fff5df" stroke="#5d352d"/><path d="M3 21 24 4 45 21" fill="none" stroke="#b5452c" stroke-width="5"/><path d="M20 27V21H28V27Z" fill="#87accb" stroke="#5d352d"/>
    <path d="M2 30Q8 24 13 30T24 30T35 30T46 30V40Q40 46 35 41T24 41T13 41T2 41Z" fill="#2599ee"/></g><path d="M5 35Q10 31 14 35T24 35T34 35T43 35" stroke="#c6f5ff" stroke-width="2.4" fill="none"/>`,
  dry: `<g stroke="#744019" stroke-width="2.2">
    <path stroke="#f59113" stroke-width="3.4" d="M23 3V6M5 20H8M10 8L12 10M36 8L34 11M39 20H42"/>
    <circle cx="23" cy="20" r="10.5" fill="#ffcb29"/><path d="M6 28Q24 21 42 28L46 39Q44 43 25 43T2 40Z" fill="#e7943b"/><path fill="#ffd675" d="M6 28Q24 21 42 28L45 35Q25 40 3 35Z"/>
    <path fill="none" d="M22 25L16 30 22 33 16 37V42M22 33L29 32 36 37V42M29 32L35 26M16 30L6 30"/><path d="M15 17Q17 13 21 13" fill="none" stroke="#fff2a1"/></g>`,
  heat: `<path d="M32 3V6M42 8 39 11M42 18H46M42 28 39 25M25 8 23 6" stroke="#f77721" stroke-width="3.5"/>
    <circle fill="#ffba23" stroke="#b94d19" stroke-width="2.2" cx="30" cy="18" r="9.5"/>
    <path fill="#fff5df" stroke="#5d352d" stroke-width="2.6" d="M10 27V9a6 6 0 0 1 12 0V27a10 10 0 1 1-12 0Z"/>
    <path d="M16 14V34" stroke="#f4442e" stroke-width="5.3"/><circle cx="16" cy="35" r="6.6" fill="#ff4b32"/><path d="M12 35l1-2" stroke="white" stroke-width="2.5"/><path d="M30 33q-3 3 0 6M36 31q-3 3 0 6" fill="none" stroke="#ff6927" stroke-width="2.8"/>`,
  sun: `<path d="M24 3V7M24 41V45M41 24H45M3 24H7M9 9l3 3m24 24 3 3M9 39l3-3M36 12l3-3" stroke="#e9801c" stroke-width="4"/><circle cx="24" cy="24" r="13" stroke="#8c471d" stroke-width="2" fill="#ffce34"/><path d="M14 23q2-8 9-9" fill="none" stroke="#fff590" stroke-width="3"/>`,
  star: `<path fill="#ffcd3f" stroke="#ac6616" stroke-width="2.4" d="m24 3 6.5 13.3 14.5 2-10.5 10.2L37 43l-13-7-13 7 2.5-14.5L3 18.3l14.5-2Z"/><path d="m12 21 8-1 4-9" fill="none" stroke="#fff9c1" stroke-width="2.8"/>`
}
const lines = {
  target:'<circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="5.6"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>',
  info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5m0-9v.25"/>',
  talk:'<path d="M4 4.5h16a1.5 1.5 0 0 1 1.5 1.5v9.5A1.5 1.5 0 0 1 20 17h-8l-5 4v-4H4a1.5 1.5 0 0 1-1.5-1.5V6A1.5 1.5 0 0 1 4 4.5ZM7.5 9h9M7.5 12.5h6"/>',
  help:'<circle cx="12" cy="12" r="9.3"/><path d="M9.3 9a2.8 2.8 0 1 1 4 2.6Q12 12.2 12 13.7M12 17v.1"/>',
  gear:'<path d="m10 2-.8 2.3-2 .95-2.5-.45-2 3.45 1.65 2V13l-1.65 2.3 2 3.5 2.6-.6 1.85 1L10 22h4l.85-2.8 1.85-1 2.6.6 2-3.5-1.65-2.3v-2.75l1.65-2-2-3.45-2.5.45-2-.95L14 2Z"/><circle cx="12" cy="12" r="3.2"/>',
  sound:'<path d="M2 9h4l6-5v16l-6-5H2Z" fill="currentColor"/><path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>',
  muted:'<path d="M2 9h4l6-5v16l-6-5H2Z" fill="currentColor"/><path d="m16 10 5 5m0-5-5 5"/>',
  pin:'<path d="M12 22S3.8 14.1 3.8 9a8.2 8.2 0 1 1 16.4 0C20.2 14.1 12 22 12 22Z" fill="currentColor" stroke="none"/><circle cx="12" cy="9" r="3.3" stroke="none" fill="#fffbee"/>',
  shovel:'<path d="m15 4 5 5q-5 3-6 1t1-6Zm-1 6-7 7M3 17l5-5 5 5-5 5H2Z"/>',
  next:'<path d="m3.3 5.2 7.7 6.8-7.7 6.8ZM13.5 5.2l7.7 6.8-7.7 6.8Z" stroke-width="2.7" fill="currentColor"/>',
  check:'<path d="m4 12 5 5L20 6"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  plus:'<path d="M4.6 12h14.8M12 4.6v14.8" stroke-width="3.3"/>',
  minus:'<path d="M4.6 12h14.8" stroke-width="3.3"/>',
  fit:'<path d="M8 3H3v5M16 3h5v5M3 16v5h5m8 0h5v-5"/><circle cx="12" cy="12" r="3"/>',
  back:'<path d="M4 10h10q6 0 6 5.3T14 21M9 5l-5 5 5 5"/>',
  replay:'<path d="M4 5v6h6M4 11a8.5 8.5 0 1 1 2 7"/>',
  left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
  book:'<path d="M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14"/>'
}
function icon(name, cls='') {
  return `<svg aria-hidden="true" focusable="false" class="icon ${cls}" viewBox="0 0 ${drawings[name]?'48 48':'24 24'}" stroke-linecap="round" stroke-linejoin="round" ${drawings[name]?'':'fill="none" stroke="currentColor" stroke-width="2.4"'}>${drawings[name]||lines[name]}</svg>`
}
const riskIcon = i => icon(['flood','dry','heat'][i])
const weatherIcon = e => icon(e.icon||['rain','dry','sun'][e.type])
const price = n => `<span class="price">${icon('coin')}${n}</span>`
const art = i => `<span aria-hidden="true" class="art a${i}">${i>5?icon(['care','drain'][i-6]):''}</span>`
