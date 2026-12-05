const base = import.meta.env.BASE_URL

/** 시안 AppHeader.dc.html */
export function AppHeader() {
  return <header className="app-header">
    <div className="header-inner">
      <div className="brand">
        <img className="brand-symbol" src={`${base}icon-192.png`} alt="" aria-hidden="true" width="30" height="30" />
        <img className="brand-wordmark" src={`${base}logo-wordmark.png`} alt="기획이음" height="24" />
      </div>
      <span className="header-note">MD · TXT · DOCX · PDF 지원</span>
    </div>
  </header>
}
