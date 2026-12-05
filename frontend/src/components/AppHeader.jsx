import { demo } from '../demo.js'

const base = import.meta.env.BASE_URL

/** 시안 AppHeader.dc.html */
export function AppHeader() {
  return <header className="app-header">
    <div className="header-inner">
      <div className="brand">
        <img className="brand-symbol" src={`${base}icon-192.png`} alt="" aria-hidden="true" width="30" height="30" />
        <img className="brand-wordmark" src={`${base}logo-wordmark.png`} alt="기획이음" height="24" />
      </div>
      <span className="header-note">{demo ? 'AI 동작 예시 데모' : 'MD · TXT · DOCX · PDF 지원'}</span>
    </div>
    {demo && <div className="demo-banner" role="note">
      <div className="header-inner">
        <strong>데모</strong>
        <span>예시 문서를 실제 AI로 검토해 얻은 결과를 미리 담아 보여줘요. 실제 서비스에서는 AI가 올린 문서를 직접 검토해요.</span>
      </div>
    </div>}
  </header>
}
