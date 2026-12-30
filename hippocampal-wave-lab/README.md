# Hippocampal waves and replay lab

Public educational page: https://thealexkchen.github.io/hippocampal-wave-lab.html

21 interactive labs, including one real-data browser and twenty independently implemented synthetic models. Not a reproduction of the authors’ code or exact animation. The video title index contains 51 indexed titles and one title supplied by the requester, with primary watch links where verified and channel search links otherwise. Reading/workflow entries are not represented as scientific simulations.

## Actual data provenance

Huszár, Kirsanov et al., Neuron (2026), https://doi.org/10.1016/j.neuron.2026.07.023. DANDI 001880, version 0.261007.1849 (dataset citation https://doi.org/10.48324/dandi.001880/0.261007.1849), exact asset 67a90fac-4acd-40f6-9199-9a7668686121. Source asset: 65,694,959 bytes. `recording.json` stores the original file SHA-256, actual 49 unit labels, 12 documented event selections, 759 ripple-window spike timestamps, first learning trial 775 positions and 7,788 spike timestamps; rounding as recorded in the extractor. No post-learning NREM interval is annotated in the selected session. No claim of replay decoding for the recorded events; raw waveform shown against sample index with native units as supplied. No fabricated timestamps.

To reproduce with Python 3, NumPy and h5py:

```sh
curl -fL https://api.dandiarchive.org/api/assets/67a90fac-4acd-40f6-9199-9a7668686121/download/ -o session.nwb
python extract_recording.py session.nwb recording.json
```

CC0 dataset, cite source and original authors. See the page for mathematical model definitions, limitations and per-module references. The included synthetic engine has no external dependencies. Run a local static HTTP server from the repository root to use fetch-based real data import: `python -m http.server 8080`. Then open `/hippocampal-wave-lab.html`.

Validation: 21 lab initializations and 177 parameter interactions checked in a DOM/canvas-API harness, no errors/non-finite metrics; forward/reverse/shuffle behavior tested from fixed seed, recorded unit/file/event counts checked and readback verified. Browser deployment separately verified after publication.
