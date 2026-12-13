/**
 * 모두의 학급 관계망 - 연결 설정
 *
 * GAS_URL : Apps Script 웹앱 배포 주소(/exec 로 끝나는 주소)
 *   Apps Script 편집기 > 배포 > 배포 관리 에서 확인할 수 있습니다.
 *   기존 배포를 "새 버전"으로 수정하면 주소가 바뀌지 않으니 이 파일도 그대로 두면 됩니다.
 *   새 배포를 따로 만들었다면 그 주소로 바꿔 주세요.
 */
window.MODU_CONFIG = {
  GAS_URL: "https://script.google.com/macros/s/AKfycbxrUOszMC32ZzdTRxYC6NanDSiqLZd4kSlmNJSz9pgpH3EiSRjobfMwQWKZRaL6btVJ/exec",
  REQUEST_TIMEOUT_MS: 60000   // AI 분석처럼 오래 걸리는 요청을 고려한 최대 대기 시간
};
