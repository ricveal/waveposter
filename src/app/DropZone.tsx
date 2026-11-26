import type { ReactNode } from 'react'

interface Props {
  onFile: (file: File) => void
  children: ReactNode
}

/** Accepts a dropped audio file anywhere inside it. */
export function DropZone({ onFile, children }: Props) {
  return (
    <div
      className="dropzone"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault()
        const file = e.dataTransfer.files[0]
        if (file) {
          onFile(file)
        }
      }}
    >
      {children}
    </div>
  )
}
