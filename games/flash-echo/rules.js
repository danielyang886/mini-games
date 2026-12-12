export function sequence(seed, length=12){
  let n=seed>>>0
  return Array.from({length},()=>{
    n=(Math.imul(n,1664525)+1013904223)>>>0
    return n>>>30
  })
}
export function judge(pattern,input){
  if(input.length>pattern.length||input.some((v,i)=>v!==pattern[i]))return 'miss'
  return input.length===pattern.length?'clear':'continue'
}
