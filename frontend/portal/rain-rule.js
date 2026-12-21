// SEAS5 stores tenths of a millimetre, with one monthly total before each triplet.
// Only the first dasarian must be inside the selected planting period.
function firstWetSequence(values,first=0,end=values.length){
 if(first<0||first>=end)return {start:null,outside:true};
 for(let i=first;i<end;i++){
  const group=values.slice(i,i+3);
  if(group.some(v=>Number.isFinite(v)&&v>=0&&v<500))continue;
  if(group.some(v=>!Number.isFinite(v)||v<0))return {start:null,missing:true};
  if(group.length<3)return {start:null,pending:group.length};
  return {start:i,continued:i===first&&i>0&&values[i-1]>=500};
 }
 return {start:null};
}
