# 붉은 두건 (kkrpg)

삼국지 오나라 손가의 이야기를 다룬 웹 턴제 전략 RPG입니다. 손견의 죽음까지는 역사 그대로, 그 뒤로는 손책이 살아남아 천하통일에 이르는 가상 역사입니다.

**바로 실행:** https://raondaon-kim.github.io/kkrpg/

## 지금 할 수 있는 것

- 전투 4개: 양인, 현산, 우저, 신정·곡아
- 병사 7종 고용, 10 대 10 전투 장면, 이동한 자리 옆에 뜨는 명령 메뉴
- 책략 11종, 손책과 주유의 전직 2갈래씩
- 28전 전체 시나리오와 인물 소개 (게임 안과 `docs/`에서)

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

빌드 단계가 없습니다. `index.html`을 열면 바로 실행됩니다.

| 파일 | 역할 |
|---|---|
| `data.js` | 병종, 장수, 책략, 맵, 이벤트, 대사, 전체 시나리오. **내용은 여기만 고치면 됩니다** |
| `core.js` | 전투 규칙과 AI. 화면을 모르는 순수 로직 |
| `art.js` | 모든 그래픽. `unit`, `face`, `map`을 바꾸면 이미지 에셋으로 교체 가능 |
| `ui.js` | 화면, 입력, 연출, 소리 |
| `tools/sim.js` | 자동 대전으로 난이도 점검: `node tools/sim.js 200` |
| `tools/docs.js` | `docs/` 문서 생성: `node tools/docs.js` |
| `tools/fonts.sh` | 대사를 고친 뒤 글꼴 다시 줄이기 |

### 전투 추가하기

`data.js`에 전투 객체를 하나 만들고 `STAGES`에 넣습니다. 이벤트는 조건과 결과로 씁니다.

```js
{ id: 'lb', when: 'P', turn: 3, do: [
  { say: [['lubu', '성에서 손견이 쏟아져 나온다!']] },
  { leave: 'lubu' },                            // 퇴장
  { deb: { cmd: 'huzhen', mute: 1, slow: 2 } }, // 혼란
] }
```

조건: `when`+`turn`, `dead`, `on`(타일 점령), `zone`, `any`(여럿 중 하나)
결과: `say`, `spawn`, `leave`, `fall`(전사와 부대 승계), `deb`, `goal`(목표 변경), `gold`, `flag`, `trap`

새 글자가 들어가면 `tools/fonts.sh`를 한 번 실행하세요. 실행하지 않아도 게임은 되지만 새 글자가 다른 글꼴로 보입니다.

## 배포

`main`에 올리면 GitHub Actions가 데이터와 규칙을 점검한 뒤 GitHub Pages로 배포합니다.

## 글꼴

[Galmuri](https://github.com/quiple/galmuri) (SIL OFL 1.1). 라이선스는 `assets/GALMURI-LICENSE.txt`에 있습니다.
