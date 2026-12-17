import { useState } from 'react'
import { DownloadIcon } from '@radix-ui/react-icons'
import * as Toast from '@radix-ui/react-toast'
import { Button, DropdownMenu, Flex, Text } from '@radix-ui/themes'
import html2canvas from 'html2canvas-pro'
import { jsPDF } from 'jspdf'
import styles from '../components/ExportButton/ExportButton.module.scss'
import { EXPORT_CLASS_NAME } from '../library/constants'

async function captureDashboard(root: HTMLElement) {
  const { scrollX, scrollY } = window
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  try {
    return await html2canvas(root, {
      backgroundColor: '#ffffff',
      scale: Math.min(window.devicePixelRatio || 1, 2),
      useCORS: true,
      logging: false,
      windowWidth: root.scrollWidth,
      windowHeight: root.scrollHeight,
      onclone: (_, clonedRoot) => clonedRoot.classList.add(EXPORT_CLASS_NAME),
    })
  } finally {
    window.scrollTo({ top: scrollY, left: scrollX, behavior: 'auto' })
  }
}

export function CarbonExportButton({ filename }: { filename: string }) {
  const [isExporting, setIsExporting] = useState(false)
  const [error, setError] = useState('')

  async function handleExport(format: 'pdf' | 'jpg') {
    const root = document.getElementById('root')
    if (!root || isExporting) return

    setIsExporting(true)
    try {
      const canvas = await captureDashboard(root)
      const image = canvas.toDataURL('image/jpeg', 0.95)
      if (format === 'jpg') {
        const link = document.createElement('a')
        link.href = image
        link.download = `${filename}.jpg`
        link.click()
        return
      }

      const orientation = canvas.width > canvas.height ? 'landscape' : 'portrait'
      const pdf = new jsPDF({ orientation, unit: 'pt', format: 'a4' })
      const pageWidth = pdf.internal.pageSize.getWidth()
      const pageHeight = pdf.internal.pageSize.getHeight()
      const scale = Math.min(pageWidth / canvas.width, pageHeight / canvas.height)
      const width = canvas.width * scale
      const height = canvas.height * scale
      pdf.addImage(image, 'JPEG', (pageWidth - width) / 2, (pageHeight - height) / 2, width, height)
      pdf.save(`${filename}.pdf`)
    } catch (cause) {
      setError(
        `Failed to export results: ${cause instanceof Error ? cause.message : String(cause)}`,
      )
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <Toast.Provider swipeDirection='down'>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <Button variant='soft' color='gray' loading={isExporting}>
            EXPORT RESULTS
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content className={styles.exportMenu}>
          <Flex direction='column' gap='2'>
            <Flex px='3'>
              <Text size='2'>Export results for the current map view shown on screen</Text>
            </Flex>
            <Flex direction='column'>
              {(['pdf', 'jpg'] as const).map((format) => (
                <DropdownMenu.Item
                  key={format}
                  className={styles.exportMenuItem}
                  onSelect={() => handleExport(format)}
                  disabled={isExporting}
                >
                  {format.toUpperCase()}
                  <DownloadIcon />
                </DropdownMenu.Item>
              ))}
            </Flex>
          </Flex>
        </DropdownMenu.Content>
      </DropdownMenu.Root>

      <Toast.Root
        open={!!error}
        onOpenChange={(open) => {
          if (!open) setError('')
        }}
        duration={5000}
        className={styles.toastRoot}
      >
        <Toast.Title>Export failed</Toast.Title>
        <Toast.Description>{error}</Toast.Description>
        <Toast.Close asChild>
          <button type='button' className={styles.toastClose}>
            Close
          </button>
        </Toast.Close>
      </Toast.Root>
      <Toast.Viewport className={styles.toastViewport} />
    </Toast.Provider>
  )
}
