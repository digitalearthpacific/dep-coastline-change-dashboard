import { useSyncExternalStore } from 'react'
import useResponsive from '../hooks/useResponsive'
import { MOBILE_WIDTH_THRESHOLD } from '../library/constants'

// Keep the mobile layout when a phone rotates past the width breakpoint.
const shortScreen = window.matchMedia('(pointer: coarse) and (max-height: 480px)')

function subscribe(onChange: () => void) {
  shortScreen.addEventListener('change', onChange)
  return () => shortScreen.removeEventListener('change', onChange)
}

export const isMobileViewport = () =>
  window.innerWidth <= MOBILE_WIDTH_THRESHOLD || shortScreen.matches

export default function useCarbonResponsive() {
  const { isMobileWidth, isSmallerDesktopWidth } = useResponsive()
  const short = useSyncExternalStore(subscribe, () => shortScreen.matches)
  return { isMobileWidth: isMobileWidth || short, isSmallerDesktopWidth }
}
