의리 관리자 지원센터 - 배포 안내

구성
- index.html : 메인/지원서/관리자실 화면
- netlify/functions/applications.mjs : 서버에서 지원서 저장, 관리자 인증 및 관리
- netlify.toml : Netlify 배포 설정
- package.json : Netlify Blobs 의존성

중요: 이 프로젝트는 Netlify Functions와 Netlify Blobs를 사용합니다. index.html 파일만 단독으로 열거나 HTML 파일만 Netlify에 올리면 관리자 기능과 서버 저장 기능은 동작하지 않습니다.

배포 방법
1. ZIP 압축을 풀고 폴더 전체를 GitHub 저장소에 업로드합니다.
2. Netlify에서 Add new site > Import an existing project로 해당 저장소를 연결합니다.
3. Build command는 비워 두고 Publish directory는 . 로 둡니다. netlify.toml이 functions 경로를 설정합니다.
4. Netlify 사이트의 Site configuration > Environment variables에서 다음 변수를 추가합니다.
   ADMIN_PASSCODE = 본인이 정한 관리자 비밀번호 (예: 길고 추측하기 어려운 값)
   SESSION_SECRET = 무작위로 생성한 긴 비밀 문자열 (최소 32자 권장)
   DISCORD_WEBHOOK_URL = 선택 사항. 알림을 받을 디스코드 웹훅 URL
5. 저장 후 Deploys에서 새 배포를 실행합니다.
6. 사이트에서 관리자실에 들어가 ADMIN_PASSCODE에 설정한 비밀번호로 로그인합니다.

보안 안내
- 실제 관리자 비밀번호와 SESSION_SECRET은 HTML이나 GitHub 코드에 넣지 마세요. 반드시 Netlify 환경변수에만 넣으세요.
- Discord 웹훅 URL도 환경변수로만 설정하세요.
- 지원서에는 개인정보가 포함될 수 있으므로 사이트 운영자만 접근 가능한 계정으로 Netlify를 관리하세요.
- Netlify Blobs는 사이트의 서버 저장소로 사용됩니다. 로컬 HTML 미리보기에서는 서버 기능이 작동하지 않습니다.
