// Pure set operations for the source-derived MitoCarta pathway map.
// No annotation inference; hierarchical prefixes include their descendants.
export function pathwayLabels(row) {
  return String(row[6] || '').split('|').map(x=>x.trim().replace(/;$/,'')).filter(x=>x && x.toLowerCase() !== 'none');
}
export function pathwayMembers(rows, label) {
  if (!label) return [];
  return rows.filter(row=>pathwayLabels(row).some(x=>x===label || x.startsWith(label+' > ')));
}
export function pairStats(rows,a,b) {
  const A = pathwayMembers(rows,a), B=pathwayMembers(rows,b);
  const idsA=new Set(A.map(r=>r[0])),idsB=new Set(B.map(r=>r[0]));
  const both=A.filter(r=>idsB.has(r[0]));
  const onlyA=A.filter(r=>!idsB.has(r[0])),onlyB=B.filter(r=>!idsA.has(r[0]));
  const union=onlyA.length+onlyB.length+both.length;
  const neither=rows.length-union;
  return {a: A.length,b:B.length,both,onlyA,onlyB,union,neither,
    jaccard:union?both.length/union:null,
    fractionA:A.length?both.length/A.length:null,
    fractionB:B.length?both.length/B.length:null,
    expected:rows.length?A.length*B.length/rows.length:null};
}
