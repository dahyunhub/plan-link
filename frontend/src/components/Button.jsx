import { Icon } from './Icon.jsx'

const iconSizes = { sm: 16, md: 18, lg: 20 }

/**
 * 시안 Button.dc.html
 * variant: primary · outline · secondary · soft · ghost · icon
 * size: sm(36px) · md(44px) · lg(52px)
 * icon-only(variant="icon")일 때는 ariaLabel이 필요해요.
 */
export function Button({
  variant = 'secondary', size = 'md', icon, iconAfter, loading = false, full = false,
  ariaLabel, pressed, expanded, disabled, type = 'button', className = '', children, ...rest
}) {
  const iconOnly = variant === 'icon'
  const classes = ['btn', `btn-${variant}`, `btn-${size}`, full && 'btn-full', className].filter(Boolean).join(' ')
  return <button type={type} className={classes} disabled={disabled || loading}
    aria-label={ariaLabel} aria-pressed={pressed} aria-expanded={expanded} aria-busy={loading || undefined} {...rest}>
    {loading && <span className="btn-spinner" aria-hidden="true" />}
    {icon && <Icon name={icon} size={iconSizes[size]} />}
    {!iconOnly && children != null && <span>{children}</span>}
    {iconAfter && <Icon name={iconAfter} size={iconSizes[size]} />}
  </button>
}
