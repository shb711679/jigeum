# 지금 가도 돼요?

**AI가 추천한 축제가 그날 정말 여는지 봅니다.** 주말에 가족과 축제에 가려는 사람이 출발하기 전에 엽니다. 아직 안 여는지, 끝났는지, 열지만 얼음썰매만 쉬는지를 현수막 한 장으로 알려 주고, 아니면 그날 여는 가까운 축제로 이어 줍니다.

**[바로 쓰기](https://shb711679.github.io/jigeum/)** | [시연 영상 59초](https://youtube.com/shorts/jhk-ssjni6U)

| 아직 안 열어요 | 날짜를 바꾸면 | 일부만 열어요 | 그날 여는 다른 축제 |
|---|---|---|---|
| ![얼음 조각이 뜬 강과 ‘아직 안 열어요’ 현수막](docs/1.png) | ![얼어붙은 강에서 낚시하는 사람들과 ‘열 예정이에요’ 현수막](docs/2.png) | ![눈썰매는 타지만 얼음판은 막아 둔 그림과 ‘일부만 열어요’ 현수막](docs/3.png) | ![출발하는 도시에서 가까운 순서로 본 지도와 목록](docs/4.png) |

## 찾은 사실
AI는 축제를 권하면서 언제 여는지 빠뜨리거나, 그 뒤에 바뀐 일정을 알지 못합니다. 평창송어축제는 강이 얼지 않아 개막이 2027년 1월 1일에서 8일로 밀렸고([기사](https://news.jkn.co.kr/post/1184482)), 포천 동장군축제는 열었지만 얼음썰매를 멈췄습니다([정리 글](https://homesinkor.com/ko/blog/january-festivals-korea-2027-from-seoul)). 2026년 12월 AI 답 1,859편을 읽어 보니, 평창송어축제를 추천한 답 35편 중 12편이 바뀌기 전 개막일인 1월 1일을 적었고, 그중 3편은 개막이 미뤄진 뒤에 나온 답입니다. 이 숫자와, 축제를 권한 답 가운데 날짜를 적지 않은 답이 몇 편인지는 새로 잴 때마다 다시 세어 첫 화면에, 센 방법은 `/how/`에 있습니다.

## 처음 보는 것
- **그림이 답입니다.** 안 여는 날에는 강에 얼음 조각만 떠 있고, 여는 날을 누르면 강이 얼고 사람들이 낚시를 합니다. 끝난 축제는 현수막 한쪽이 풀려 있습니다.
- **일정이 바뀐 것을 스스로 찾습니다.** 하루 네 번 받은 일정을 지난번과 견줘, 날짜가 달라지면 원래 날짜를 함께 적고 공식 목록에서 빠지면 연다고 하지 않습니다.
- **AI 답을 붙여 넣으면** 그 안의 축제를 찾아 고른 날 여는지 답합니다. 글은 폰 밖으로 나가지 않습니다.
- 결과는 할 일로 끝납니다. 주최 측 전화, 가족에게 보내기, 전날 저녁 7시에 다시 확인하라는 달력 알림, 그날 여는 가까운 축제.

## 쓴 자료
| 경로 | 부르는 곳 | 쓰는 곳 |
|---|---|---|
| GenRank.com `GET /api/v2/runs` | `scripts/answers.mjs` | 새 측정 주가 있을 때만 받기 |
| GenRank.com `GET /api/v2/categories`, `/categories/{key}/questions` | `scripts/answers.mjs` | 축제와 명소를 묻는 질문 찾기 |
| GenRank.com `GET /api/v2/questions/{slug}/results?week=` | `scripts/answers.mjs` | 답 원문에서 추천한 축제와 날짜를 읽음 |
| GenRank.com `GET /api/v2/regions`, `/questions/results?slugs=` | `scripts/answers.mjs` | 지역 질문의 답 |
| 한국관광공사 국문 관광정보 [15101578](https://www.data.go.kr/data/15101578/openapi.do) `searchFestival2`, `detailIntro2` | `scripts/festivals.mjs` | 축제 기간, 장소, 전화, 여는 시간 |
| `data/notices.json` | 사람 | 일부 프로그램이 멈춘 소식. 본 날짜와 주소를 적고 21일 뒤 내림 |

추천 옆에는 GenRank.com 원문 링크와 측정 주를 답니다. AI가 많이 추천했다는 것을 좋은 축제라는 뜻으로 쓰지 않습니다.

## 실행
Node 22 이상. 설치할 패키지는 없습니다.

    npm test
    DATA_GO_KR_KEY=... npm run festivals
    GENRANK_API_KEY=... npm run answers
    SITE_URL=https://아이디.github.io/저장소 npm run build

관광공사 키가 없으면 2027년 1월 1일에 사람이 공식 목록에서 옮긴 21곳의 일정을 쓰고 화면 아래에 그렇게 적습니다. GenRank 키를 넣은 뒤의 배포는 `REQUIRE_REAL=1`이라 AI 답을 못 받으면 멈추고 지난 화면이 남습니다. 키는 저장소 Secrets(`GENRANK_API_KEY`, `DATA_GO_KR_KEY`)에서만 읽습니다.

## 안 될 때
| 경우 | 화면 |
|---|---|
| 일정을 못 받음, 일부만 받음, 갑자기 절반 아래로 줄어듦 | 지난 일정을 쓰고, 48시간이 지나면 맨 위에 알림 |
| 여는 시간을 읽을 수 없음 | ‘여는 시간은 확인하세요’ |
| 얼음 축제가 아직 시작 전 | 확정하지 않고 ‘열 예정이에요’ |
| 모르는 축제를 붙여 넣음 | ‘아직 일정을 모르는 축제’ |
| 인터넷이 끊김 | 마지막에 본 화면을 보여 줌 |

## 만든 도구와 출처
글꼴 Black Han Sans(SIL OFL 1.1, `docs/BlackHanSans-OFL.txt`). 지도 윤곽은 Natural Earth(공개 도메인). 축제 그림은 이 저장소에서 코드로 직접 그렸습니다. 기획 검토, 코드, 그림, 문구는 Claude(Anthropic)와 함께 만들었습니다. 시연 영상의 목소리는 Cartesia(Speko) 음성 합성입니다.
