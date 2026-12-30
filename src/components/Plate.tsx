import { useId } from 'react'
import { cn } from './cn.ts'
import type { PlateTone } from './plates.ts'

const FILL: Record<PlateTone, string> = { heavy: 'fill-action', middle: 'fill-sand', light: 'fill-mint' }

type Props = {
  tone: PlateTone
  /** 큰 원판에만 테두리 글씨를 새긴다. */
  engraved?: boolean
  className?: string
}

/** 앞에서 본 원판. 뜻은 옆에 적는 글이 전하므로 화면 낭독기는 읽지 않는다. */
export default function Plate({ tone, engraved = false, className }: Props) {
  const id = useId()
  return (
    <svg aria-hidden viewBox="0 0 200 200" className={cn('block w-full overflow-visible', className)}>
      <circle cx="100" cy="100" r="100" className={FILL[tone]} />
      <g fill="none" stroke="#000" strokeOpacity="0.2">
        <circle cx="100" cy="100" r="94" strokeWidth="1.5" />
        <circle cx="100" cy="100" r="53" strokeWidth="6" />
      </g>
      {engraved && (
        <>
          <path id={`${id}top`} d="M32 100a68 68 0 0 1 136 0" fill="none" />
          <path id={`${id}bottom`} d="M20 100a80 80 0 0 0 160 0" fill="none" />
          <g fill="#000" fillOpacity="0.62" fontSize="16.5" fontWeight="700" textAnchor="middle" className="font-display">
            <text>
              <textPath href={`#${id}top`} startOffset="50%">
                FITBRIDGE
              </textPath>
            </text>
            <text>
              <textPath href={`#${id}bottom`} startOffset="50%">
                FITBRIDGE
              </textPath>
            </text>
          </g>
        </>
      )}
      <circle cx="100" cy="100" r="18" className="fill-steel" />
      <circle cx="100" cy="100" r="12.5" className="fill-page" />
    </svg>
  )
}
