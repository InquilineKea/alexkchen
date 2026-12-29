
/* Independent educational calibration relations. No fitted cellular kinetic parameters. */
export const R=8.314462618,F=96485.33212;
export function thermalBudget(power,radiusMicrometres,conductivity,referencePower=1e-10,targetK=10){
 if(!(power>=0&&radiusMicrometres>0&&conductivity>0&&referencePower>0&&targetK>0)) throw new RangeError('positive geometry, conductivity and reference required');
 const resistance=1/(4*Math.PI*conductivity*radiusMicrometres*1e-6);
 return {deltaK:power*resistance,referenceDeltaK:referencePower*resistance,requiredWatts:targetK/resistance,ratio:targetK/(resistance*referencePower)};
}
export function voltageScale(Tc=37){return 1e3*R*(Tc+273.15)/F;}
export function contrastMix(deltaMV,isolation,Tc=37){
 if(!(isolation>=0&&isolation<=1))throw new RangeError('isolation fraction must be between 0 and 1');
 const scale=voltageScale(Tc),ideal=Math.exp(deltaMV/scale),observed=1+isolation*(ideal-1);
 return {ideal,observed,apparentMV:scale*Math.log(observed)};
}
export function dyeVolume(voltageMV,actualFraction,assumedFraction,Tc=37){
 if(!(actualFraction>0&&actualFraction<=1&&assumedFraction>0&&assumedFraction<=1))throw new RangeError('volume fractions must be in (0,1]');
 const k=voltageScale(Tc),enrichment=Math.exp(voltageMV/k);
 const signal=1+actualFraction*(enrichment-1);
 const inferredEnrichment=1+(signal-1)/assumedFraction;
 return {signal,enrichment,inferredMV:k*Math.log(inferredEnrichment),biasMV:k*Math.log(inferredEnrichment)-voltageMV};
}
export function finiteTube(diameterNM,lengthUM,D,volumeUM3,seconds){
 if(!(diameterNM>0&&lengthUM>0&&D>0&&volumeUM3>0&&seconds>=0))throw new RangeError('positive geometry, diffusion and volume required');
 const area=Math.PI*(diameterNM/2000)**2,G=D*area/lengthUM,tHalf=Math.log(2)*volumeUM3/(2*G);
 return {area,G,tHalf,exchange:-Math.expm1(-2*G*seconds/volumeUM3)};
}
