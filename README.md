# 붉은 두건 (kkrpg)

[![붉은 두건](docs/shots/01-title.jpg)](https://raondaon-kim.github.io/kkrpg/)

**바로 하기:** https://raondaon-kim.github.io/kkrpg/ (설치 없음, PC와 휴대폰)

191년 현산. 손견은 북소리가 닿지 않는 곳까지 홀로 달려가 돌아오지 못했다. 열일곱 손책은 아버지의 붉은 두건을 물려받으며 배운다. **대장은 홀로 달리지 않는다.**

역사에서는 손책도 스물여섯에 죽는다. 이 이야기는 거기서 갈라진다. 손책이 살아남아 벗 주유와 아우 손권과 함께 나이 들어 갔다면, 삼국지는 어떻게 되었을까.

| | |
|---|---|
| ![이야기](docs/shots/02-story.jpg) | ![전장](docs/shots/03-battlefield.jpg) |
| ![부대 전투](docs/shots/04-clash.jpg) | ![화공](docs/shots/06-fire.jpg) |
| ![군기고](docs/shots/07-armory.jpg) | ![부대 편성](docs/shots/08-party.jpg) |

자세한 소개: [docs/INTRO.md](docs/INTRO.md)

## 내용

- 191년 양인부터 238년 검각까지 **28화, 결말까지** 플레이
- 점령, 방어, 추격, 호위, 탈출, 화공 등 전투마다 다른 목표와 사건
- 움직일 수 있는 장수 18명과 병사 7종, 책략 18종, 아이템 81종, 전직, 이야기 선택지
- 손으로 그린 듯한 초상화 105명, 전장 28장, 이야기 그림 22장, 10 대 10 전투 장면, 장면마다 다른 음악
- 진행은 브라우저에 자동 저장 (전투 단위)

나라 색: 오 붉은색, 위 파란색, 촉 초록색, 그 밖의 세력 갈색

## 조작

| 동작 | 마우스·터치 | 키보드 |
|---|---|---|
| 부대 선택, 이동 | 부대를 누르고 갈 칸을 누른다 | `N` 다음 부대 |
| 명령 | 부대 옆 메뉴 | `↑` `↓` `Enter` |
| 바로 공격 | 부대를 고른 뒤 적을 누른다 | |
| 취소 | 오른쪽 클릭, 또는 취소 | `Esc` |
| 턴 종료 | 턴 종료 버튼 | `E` |

## 구조

빌드 단계가 없습니다. 폴더를 웹 서버로 열면 실행됩니다: `python3 -m http.server`

| 파일 | 역할 |
|---|---|
| `data.js` | 지형, 병종, 기본 책략, 1~4화, 전체 줄거리 |
| `cast.js` | 5화 이후의 인물, 병과, 책략, 합류와 전직 시기 |
| `act2.js` ~ `act6.js` | 5~28화 전투와 대사, 결말. `act6.js` 끝의 `TUNE`에서 난이도와 군자금을 조절 |
| `land.js` | 지도를 붓질하듯 만드는 도구 (`hill`, `wood`, `river`, `road`, `city` …) |
| `core.js` | 전투 규칙과 AI. 화면을 모르는 순수 로직 |
| `balance.js` | 5~28화 난이도: 이야기에 얽힌 적장과 증원, 상대 레벨 |
| `items.js` | 아이템 81종: 효과, 가격, 장착과 보관 규칙 |
| `bgm.js` | 장면마다 정해진 배경 음악과 곡 이어 붙이기 |
| `art.js` `ui.js` | 그림 불러오기 / 화면, 입력, 연출, 소리 |
| `assets/` | 초상화, 병사, 전장, 배경, 이야기 그림, 효과, 음악, 글꼴 |
| `tools/sim.js` | 자동 대전으로 난이도 점검: `node tools/sim.js 40 12 13` |
| `tools/play.py` | 브라우저에서 처음부터 끝까지 자동 플레이하며 오류 찾기 |
| `tools/docs.js` `tools/fonts.sh` | 문서 만들기 / 대사를 고친 뒤 글꼴 줄이기 |
| `studio/` | 그림을 만들고 합치는 도구 |

### 사건 쓰는 법

```js
{ id: 'wind', when: 'P', turn: 4, do: [
  { say: T(`zhouyu: 바람이 돌았네. 불을 놓게!`) },
  { burn: { on: 'w', dmg: 4 } },                 // 강 위의 적을 태운다
] }
```

- 조건: `when`+`turn`, `dead`, `on`(본영 점령), `enter`+`box`(구역에 들어감), `hurt`, `lost`, `any`(여럿 중 하나), `need`/`not`(선택 결과)
- 결과: `say`, `spawn`, `leave`, `deb`, `burn`, `hp`, `order`(AI 바꾸기), `turncoat`, `goal`, `gold`, `flag`, `fall`, `trap`
- 승리: `kill`, `turns`, `seize`, `exit`
- 대사 안에서 `?물음|답=깃발|답=깃발` 은 선택지, `!duel a b` 는 일기토, `@그림이름` 은 이야기 그림

## 배포

`main`에 올리면 GitHub Actions가 문법과 자동 대전을 점검한 뒤 GitHub Pages로 배포합니다.

## 음악, 그림, 글꼴

- 음악: Tabuk, Ishikari Lore, Mountain Emperor, Five Armies, For the Fallen, Senbazuru. Kevin MacLeod (incompetech.com), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). 음량과 끝부분을 다듬었습니다. 다른 곳에 옮겨 쓸 때도 이 출처 표시가 필요합니다.
- 초상화, 병사, 배경, 소품, 이야기 그림은 **이미지 생성 AI(OpenAI Codex)로 만들었습니다.** 전장은 그 소품을 지도에 맞춰 프로그램으로 합성했습니다.
- 글꼴: 고운바탕, 송명 (SIL OFL 1.1). 라이선스는 `assets/font/`에 있습니다.
