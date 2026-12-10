MediaPipe Tasks Vision 0.10.21 (npm @mediapipe/tasks-vision, Apache 2.0) i model hand_landmarker (float16/1).
Ovde su lokalno da igra prepoznaje ruke i bez interneta. Putanje su u src/config.js (HAND.lib, HAND.wasm, HAND.model).
wasm/ ima samo SIMD verziju (svi noviji browseri je podržavaju); nosimd verzija je izostavljena da repo bude manji.
