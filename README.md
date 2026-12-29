# HappyCheon 카드뉴스

글과 사진으로 카드뉴스를 만들고 이미지, PDF, 영상으로 받는 웹앱입니다. 순수 HTML5, CSS3, 자바스크립트로 만들었고 설치나 빌드가 필요 없습니다.

## 실행

`실행.bat`을 두 번 누르면 브라우저에서 `http://localhost:8790`이 열립니다. (파이썬 필요) 검은 창을 닫으면 꺼집니다.

작업은 브라우저 안에 주소별로 저장됩니다. 같은 주소로 열어야 이전 작업이 보입니다.

## Supabase 연결 (선택)

1. Supabase에서 새 프로젝트를 만듭니다.
2. SQL Editor에 `supabase/schema.sql` 내용을 붙여넣고 Run을 누릅니다.
3. 앱의 **클라우드** 버튼에서 프로젝트 주소와 공개용(anon 또는 publishable) 키를 넣습니다. 모든 방문자에게 적용하려면 `config.js`에 적습니다.
4. 가입 확인 메일을 쓰려면 Authentication > URL Configuration에 앱 주소를 등록합니다.

service_role 키, secret 키, DB 비밀번호는 앱이나 저장소에 넣지 마세요.

## 파일

| 파일 | 하는 일 |
|---|---|
| `js/data.js` | 색, 글꼴, 카드 모양 목록, 시작 틀 |
| `js/render.js` | 카드 그리기 |
| `js/parse.js` | 글을 카드로 나누기, AI 요청문과 답 읽기, 캡션 |
| `js/store.js` | 브라우저 저장, ZIP·PDF·영상 만들기 |
| `js/cloud.js` | Supabase 로그인과 저장 |
| `js/app.js` | 편집 화면 |
