export const typeLabels = {
  mismatch: '불일치',
  missing: '반영 누락',
  conflict: '문서 간 충돌',
  check: '추가 확인 필요',
}

/**
 * API의 finding.kind(5종)를 시안의 안건 유형(4종)으로 바꿔요.
 * conflict는 근거에 기준 문서(회의록)가 있으면 '불일치', 검토할 문서끼리면 '문서 간 충돌'이에요.
 */
export function findingType(finding, documents = []) {
  switch (finding.kind) {
    case 'missing':
    case 'unreflected':
      return 'missing'
    case 'conflict': {
      const base = new Set(documents.filter(doc => doc.role === 'base').map(doc => doc.id))
      return finding.evidence?.some(ref => base.has(ref.document)) ? 'mismatch' : 'conflict'
    }
    default:
      return 'check'
  }
}

/** 시안 TypeChip.dc.html · size: xs · sm · md */
export function TypeChip({ type, count, size = 'md' }) {
  const known = typeLabels[type] ? type : 'check'
  return <span className={`type-chip type-${known} type-chip-${size}`}>
    {typeLabels[known]}{count != null && ` ${count}`}
  </span>
}
