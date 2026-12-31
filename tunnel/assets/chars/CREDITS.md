# 캐릭터 모델 크레딧 / Character model credits

`assets/chars/*.vrm` 은 아래 공개 샘플 VRM 을 웹용으로 줄인 것이다 (`tools/char_opt.mjs`).
`assets/chars/var/*.webp` 는 그 모델들의 옷/머리 텍스처를 색만 바꿔 만든 파생물이다 (`tools/char_variants.py`, `tools/char_outfits.py`).

| id | 원본 / Original title | 출처 / Source | 라이선스 / License |
|----|----|----|----|
| shino | Sendagaya Shino | https://github.com/madjin/vrm-samples — `vroid/beta/Sendagaya_Shino.vrm` | CC0 |
| shibu | Sendagaya Shibu | https://github.com/madjin/vrm-samples — `vroid/beta/Sendagaya_Shibu.vrm` | CC0 |
| fumi | Sakurada Fumiriya | https://github.com/madjin/vrm-samples — `vroid/beta/Sakurada_Fumiriya.vrm` | CC0 |
| hairf | HairSample_Female | https://github.com/madjin/vrm-samples — `vroid/beta/HairSample_Female.vrm` | CC0 |
| hairm | HairSample_Male | https://github.com/madjin/vrm-samples — `vroid/beta/HairSample_Male.vrm` | CC0 |
| dark | Darkness Shibu | https://github.com/madjin/vrm-samples — `vroid/beta/Darkness_Shibu.vrm` | CC0 |
| sampa | AvatarSample_A | https://github.com/madjin/vrm-samples — `vroid/stable/AvatarSample_A.vrm` | VRoid sample model terms (pixiv Inc.) — free use incl. commercial, modification and redistribution allowed: https://vroid.pixiv.help/hc/en-us/articles/4402394424089 |
| sampc | AvatarSample_C | https://github.com/madjin/vrm-samples — `vroid/stable/AvatarSample_C.vrm` | VRoid sample model terms (pixiv Inc.), same as above |
| twist | VRM1_Constraint_Twist_Sample | https://github.com/pixiv/three-vrm — `packages/three-vrm/examples/models/VRM1_Constraint_Twist_Sample.vrm` | VRM Public License 1.0 (https://vrm.dev/licenses/1.0/), (c) 2022 pixiv Inc. — credit unnecessary, modification + redistribution allowed |

License as recorded in each file's own VRM meta: the six `vroid/beta` models say `licenseName: "CC0"`; `twist` says
`licenseUrl: https://vrm.dev/licenses/1.0/`, `copyrightInformation: "(c) 2022 pixiv Inc."`, `creditNotation: "unnecessary"`,
`modification: "allowModificationRedistribution"`. The VRM meta blocks are kept unchanged inside the optimised files.

## 원본에서 바꾼 것 / Modifications

- 텍스처를 줄이고 WebP 로 다시 인코딩 (베이스 1024, 눈/눈썹 512, 노멀 512, 매트캡 256, 썸네일 64).
- 모프 타깃의 NORMAL 삭제, POSITION 은 sparse accessor 로 변환 (표정은 그대로 동작).
- 머리카락/눈썹: 재질 색 계수(`_Color`)와 emission 하이라이트를 베이스 텍스처에 구워 넣고 계수를 흰색/0 으로 바꿈
  (텍스처 교체만으로 머리색을 바꾸기 위해. 어두운 터널에서 머리가 스스로 빛나지 않게 하는 효과도 있다).
- `hairf`: 고양이 귀 프리미티브 6개 제거.
- `sampc`, `shibu`, `hairf`: 홍채를 빨강/주황에서 갈색 계열로 보정.
- 의상/머리색 변형 텍스처: 색만 변경 (교복 조끼·리본/넥타이 색, 사복 색, 체육복 저지 색 + 흰 줄). 피부 텍스처는 손대지 않음.

게임 속 학생은 모두 17세 고등학생이며, 모든 의상은 원본의 단정한 형태를 유지한다.
