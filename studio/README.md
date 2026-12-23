# 그림 만들기

게임의 그림은 Codex CLI의 이미지 생성으로 만들고, 여기 있는 도구로 자르고 합쳤습니다. 게임을 실행하는 데는 필요 없습니다.

| 파일 | 하는 일 |
|---|---|
| `prompts/j1.json` | 병사 7종, 배, 전투 장면 배경 |
| `prompts/j2.json` | 초상화 105명 (한 장에 네 명), `faces.json`은 자르는 순서 |
| `prompts/j3.json` | 땅 질감, 나무·바위·건물 소품, 장수 45명 |
| `prompts/j4.json` | 제목 그림, 이야기 그림 22장, 천하도, 화면 질감 |
| `prompts/fx.json` | 불, 물결, 칼빛, 흙먼지 여덟 장짜리 동작 |
| `codex_run.py` | 목록을 읽어 `codex exec`로 그림을 만든다. 이미 있는 그림은 건너뛴다 |
| `faces.py` `sprites.py` `fx.py` | 시트를 자르고, 배경을 지우고, 나라 색으로 물들여 `assets/`에 넣는다 |
| `paint.py` | 지도 글자에 맞춰 질감과 소품을 놓아 전장 28장을 그린다: `python3 studio/paint.py 12` |

지도를 고치면 `paint.py`만 다시 돌리면 됩니다. 원본 시트의 위치는 환경 변수 `ART`로 알려 주세요. `faces.py`와 `codex_run.py`의 경로는 파일 위쪽에서 고칩니다. 원본 시트는 용량이 커서 저장소에 넣지 않았습니다.
