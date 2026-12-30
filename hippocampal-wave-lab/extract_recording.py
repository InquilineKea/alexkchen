import h5py,numpy as np,json,hashlib,sys
from pathlib import Path
input_nwb=Path(sys.argv[1]); output_json=Path(sys.argv[2])
f=h5py.File(input_nwb); b=f['processing/behavior']; r=f['processing/ecephys/Ripples'];u=f['units']
decode=lambda x:x.decode() if isinstance(x,bytes) else str(x)
units=[{'id':int(u['id'][i]),'region':decode(u['location'][i]),'type':decode(u['cell_type'][i]),'CA1_optoTag':int(u['CA1_optoTag'][i]),'CA3_optoTag':int(u['CA3_optoTag'][i])} for i in range(len(u['id']))]
ends=u['spike_times_index'][:].astype(int); starts=np.r_[0,ends[:-1]]; ts=[u['spike_times'][s:e] for s,e in zip(starts,ends)]
states=list(zip(b['SleepStates']['start_time'][:],b['SleepStates']['stop_time'][:],[decode(v) for v in b['SleepStates']['label'][:]]))
subs=list(zip(b['subSessions']['start_time'][:],b['subSessions']['stop_time'][:],[decode(v) for v in b['subSessions']['label'][:]]))
state=lambda t:next((v for s,e,v in states if s<=t<e),'unscored')
epoch=lambda t:next((v for s,e,v in subs if s<=t<e),'between maze subsessions')
peaks=r['peaks'][:]; all_starts=r['start_time'][:]; all_stops=r['stop_time'][:]
sel=[]
for st in ['Awake','Non-REM']:
 ids=[i for i,t in enumerate(peaks) if state(t)==st]
 for q in np.linspace(0,1,6):
  if ids: sel.append(ids[round(q*(len(ids)-1))])
events=[]
for i in sorted(set(sel)):
 p=float(peaks[i]);l=p-.15;h=p+.15
 spikes=[[j,round(float(s-p),5)] for j,v in enumerate(ts) for s in v[(v>=l)&(v<=h)]]
 raw=r['ripple_raw'][i]; raw=[round(float(x),3) if np.isfinite(x) else None for x in raw]
 events.append({'id':int(r['id'][i]),'peak_s':round(p,5),'start_rel_s':round(float(all_starts[i]-p),5),'stop_rel_s':round(float(all_stops[i]-p),5),'duration_ms':round(float((all_stops[i]-all_starts[i])*1000),3),'peak_hz':round(float(r['peak_frequencies'][i]),2),'state':state(p),'epoch':epoch(p),'spikes':spikes,'raw':raw})
t=b['SubjectPosition/PositionSeries/timestamps'][:]; xy=b['SubjectPosition/PositionSeries/data'][:]
a0=float(b['LearningTrials']['onMaze_start_time'][0]); a1=float(b['LearningTrials']['rewardTime'][0,1]);ix=(t>=a0)&(t<=a1)&np.all(np.isfinite(xy),axis=1)
path=[[round(float(tt-a0),4),round(float(x),3),round(float(y),3)] for tt,(x,y) in zip(t[ix],xy[ix])]
maze_ix=np.zeros(len(t),bool)
for s,e in zip(b['onMaze']['start_time'][:],b['onMaze']['stop_time'][:]): maze_ix|=(t>=s)&(t<=e)
cent=np.mean(np.nanpercentile(xy[maze_ix],[.5,99.5],axis=0),axis=0)
sp=[[j,round(float(s-a0),5)] for j,v in enumerate(ts) for s in v[(v>=a0)&(v<=a1)]]
statecounts={s:sum(state(x)==s for x in peaks) for s in set(state(x) for x in peaks)}
d={'dataset':'DANDI:001880 version 0.261007.1849; CC0-1.0 (archive documentation)','dataset_url':'https://doi.org/10.48324/dandi.001880/0.261007.1849','asset_id':'67a90fac-4acd-40f6-9199-9a7668686121','asset_path':'sub-iuvE14-cagCre-ef1aDIOchr2-3/sub-iuvE14-cagCre-ef1aDIOchr2-3_ses-iuvE14-cagCre-ef1aDIOchr2-3-221208_behavior+ecephys.nwb','sha256':hashlib.sha256(input_nwb.read_bytes()).hexdigest(),'units':units,'session_events':len(peaks),'state_counts':statecounts,'events':events,'trial':{'start_s':a0,'stop_s':a1,'duration_s':round(a1-a0,5),'path':path,'spikes':sp,'reward_coords':list(zip(b['rewardCoordinates/x'][:].tolist(),b['rewardCoordinates/y'][:].tolist())),'reward_times_rel_s':[round(float(x-a0),5) for x in b['LearningTrials/rewardTime'][0]],'center_cm':cent.tolist(),'maze_diameter_cm':90},'selection':'Six events per recorded Awake and Non-REM state, equally spaced by event index within state. No outcomes selected. This session has no scored post-learning Non-REM interval; do not label a post-learning sleep replay. Spike time zero is ripple peak; raw stored waveform by sample index, units/time calibration not inferred. First learning trial on-maze start through second recorded reward; camera coordinates in cm. These are event rasters, not decoded replay.','paper':'https://doi.org/10.1016/j.neuron.2026.07.023'}
assert len(units)==49 and len(peaks)==2118 and len(events)==12 and len(path)>0
print('units',len(units),'events',len(events),'spikes in events',sum(len(x['spikes']) for x in events),'path',len(path),'trial spikes',len(sp),'state counts',statecounts,'trial dur',d['trial']['duration_s'])
json.dump(d,open(output_json,'w'),separators=(',',':'),allow_nan=False)
