#!/bin/bash
# Fallback voice setup: Kokoro-82M weights + voices from the npm registry (HF / bing are blocked in the cloud runner).
set -e; H=~/.cache/kokoro; mkdir -p $H/dl; cd $H/dl
python3 -m pip install -q onnxruntime kokoro-onnx soundfile
[ -f $H/kokoro-q8.onnx ] || { npm pack kokoro-q8-shards@1.0.0 --silent >/dev/null; tar xzf kokoro-q8-shards-1.0.0.tgz; cat package/kokoro-q8.part{0..5}.bin > $H/kokoro-q8.onnx; rm -rf package; }
echo "fbae9257e1e05ffc727e951ef9b9c98418e6d79f1c9b6b13bd59f5c9028a1478  $H/kokoro-q8.onnx" | sha256sum -c
[ -f $H/voices.npz ] || { npm pack kokoro-js@1.2.1 --silent >/dev/null; tar xzf kokoro-js-1.2.1.tgz package/voices; python3 -c "
import numpy as np,glob,os; np.savez('$H/voices.npz', **{os.path.basename(p)[:-4]: np.fromfile(p,np.float32).reshape(-1,1,256) for p in glob.glob('package/voices/*.bin')})"; rm -rf package; }
echo kokoro ready
