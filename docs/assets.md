# 가져다 쓴 것과 만드는 법

| 것 | 어디서 | 라이선스 |
|---|---|---|
| `assets/p` 사람 몸과 동작, `assets/a` 동물 | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox) | MIT (아래 전문) |
| `assets/mat-a.webp`, `mat-b.webp` 땅·벽·기와·나무 재질 | [Poly Haven](https://polyhaven.com) | CC0 |
| `assets/leaf.webp`, `fir.webp` 잎 뭉치, `assets/n` 꽃·고사리·바위 | Poly Haven 스캔 모델을 줄이거나 구운 것 | CC0 |
| `vendor/fflate.js` | fflate | MIT |

`tools/assets`의 파이썬(bpy, numpy, pillow)으로 다시 만든다. Rocketbox는 저장소를 내려받아 경로를 맞춘다.
- `mats.py` 재질 15장을 두 장으로 묶는다. a는 평균을 뺀 색 배수, b는 기울기와 높이. 색은 게임의 점 색이 정한다.
- `cast.py`, `kids.py` 사람과 동물. 뼈를 22개로 줄이고 3천 삼각형으로 줄여 `bin`(zlib)으로 쓴다. 주인공은 방호복 색을 바꾼 것.
- `clips.py` 모션캡처 16개를 한 파일로. 동물은 동작 파일이 없어 `js/actors.js`의 `gait`가 걸음을 셈한다.
- `clus.py` 스캔 나무에서 가지 한 뭉치를 카드 그림으로 굽는다. `still.py` 꽃과 바위.

## Microsoft Rocketbox

MIT License. Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
