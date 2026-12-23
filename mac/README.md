# 예문 자동 채우기 (Mac)

앱에서 예문 없이 저장한 단어를 Mac의 Claude Code가 채웁니다. 내가 쓴 뜻에 맞는 토익식 영어 예문 한 문장과 한국어 해석을 만듭니다.

- **언제:** 매일 12:00 (그 시각에 Mac이 잠자고 있었다면 깨어난 뒤 처음 5분 안에), 그리고 앱 설정 → "지금 예문 채우기"를 누르면 5분 안에
- **조건:** Mac이 켜져 있고 깨어 있을 때만. 꺼져 있으면 건너뛰고, 다음에 켜졌을 때 이어서 합니다
- **비용:** Claude Code에 로그인한 계정(구독)으로 실행됩니다. 단어 25개당 한 번 호출합니다

## 설치 (한 번만)

준비: Node.js, Claude Code 설치 후 터미널에서 `claude` 로 한 번 로그인, 앱에서 기기 동기화를 켠 상태

```bash
git clone https://github.com/deanjw95/amgi.git ~/toeic-vocab
bash ~/toeic-vocab/mac/install.sh
```

동기화 코드를 물어보면 앱 설정 → 기기 동기화의 코드를 붙여넣으세요. 코드는 `~/.toeic-vocab/config.json` 에만 저장됩니다.

## 확인과 관리

```bash
node ~/toeic-vocab/mac/example-agent.mjs --force --dry-run   # 지금 만들어 보기 (저장 안 함)
node ~/toeic-vocab/mac/example-agent.mjs --force             # 지금 채우고 저장
tail -f ~/.toeic-vocab/agent.log                              # 기록
bash ~/toeic-vocab/mac/install.sh remove                      # 끄기
cd ~/toeic-vocab && git pull && bash mac/install.sh           # 업데이트
```

모델은 `~/.toeic-vocab/config.json` 의 `"model"` 로 바꿀 수 있어요 (기본 `sonnet`, 더 싸고 빠르게는 `haiku`).

## 강의 카드 초안 (통신, 전자)

`~/.toeic-vocab/config.json`에 `"draftsDir": "/폴더/경로"`를 넣으면, 에이전트가 5분마다 그 폴더와 `과목폴더/_build` 안의 `*.cards.json`을 보고 새로 생기거나 바뀐 파일을 앱의 검토함으로 보내요. 같은 파일을 다시 보내도 카드가 겹치지 않아요. 이미 저장했거나 버린 카드는 그대로 두고, 아직 검토 중인 초안만 새 내용으로 바꿔요.

카드 파일은 강의 내용이라 이 공개 저장소에 올리지 않아요.

```json
{
  "subject": "통신",
  "chapter": "Ch1 신호와 시스템",
  "lecture": 1,
  "cards": [
    { "key": "angular-freq", "type": "formula", "prompt": "각주파수", "tex": "\\omega = [[2\\pi]] [[f]]", "answer": "ω 각주파수 [rad/s], f 주파수 [Hz].", "reading": "ω = 오메가" },
    { "key": "signal", "type": "concept", "prompt": "신호란?", "answer": "정보를 전달하는 파형." }
  ]
}
```

- `subject`: `통신`, `무선`은 통신 탭으로, `전자`는 전자 탭으로 들어가요
- `key`: 그 강의 안에서 겹치지 않는 영문 이름. 한 번 정하면 바꾸지 않아요(바꾸면 새 카드가 돼요).
- `type`: `concept`(질문과 답) 또는 `formula`(가릴 부분을 `[[ ]]`로 감싼 TeX)
- `reading`(기호 읽는 법), `quote`(강의에서 한 말)는 선택
