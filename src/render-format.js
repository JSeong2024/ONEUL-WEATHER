export const escapeXml = value => String(value).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
export function cloudCondition(code) {
  return Number.isInteger(code) && code >= 0 && code <= 3
    ? ['clear','partly-cloudy','mostly-cloudy','overcast'][code]
    : null;
}

export function condition(code) {
  if (code===0) return 0;
  if ([1,2].includes(code)) return 1;
  if (code===3) return 2;
  if ([45,48].includes(code)) return 3;
  if ([51,53,55,56,57].includes(code)) return 4;
  if ([61,63,65,66,67,80,81,82].includes(code)) return 5;
  if ([71,73,75,77,85,86].includes(code)) return 6;
  if ([95,96,99].includes(code)) return 7;
  return -1;
}
export function short(s,n){return [...s].length>n?[...s].slice(0,n-1).join('')+'…':s;}
export function temp(v,unit,decimal=false){if(!Number.isFinite(v))return '—';const n=unit==='f'?v*9/5+32:v;return `${decimal?n.toFixed(1):Math.round(n)}°`;}
export function percent(v){return !Number.isFinite(v)?'—':`${Math.round(v)}%`;}

