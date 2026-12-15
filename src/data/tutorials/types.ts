export type PlaybackType = 'youtube-embed' | 'external-page' | 'none'

export type FreeAccessStatus = 'verified_free' | 'likely_free' | 'failed' | 'unknown'

export type FormVerificationStatus =
  | 'video_visually_verified'
  | 'title_and_source_checked'
  | 'pending_visual'
  | 'failed_wrong_move'
  | 'unavailable'

export type MobilePlaybackStatus = 'verified' | 'assumed' | 'failed' | 'unknown'

export type TutorialEntry = {
  movementId: string
  movementName: string
  tutorialUrl: string
  videoProvider: string
  instructorOrOrg: string
  videoTitle: string
  startSeconds: number
  endSeconds?: number
  playbackType: PlaybackType
  freeAccessStatus: FreeAccessStatus
  formVerificationStatus: FormVerificationStatus
  mobilePlaybackStatus: MobilePlaybackStatus
  verificationDate: string
  formCues: string[]
  commonMistakes: string[]
  fallbackUrl?: string
  embedUrl?: string
  notes?: string
  candidateFailed?: string
}

export function youtubeWatchUrl(videoId: string, startSeconds = 0): string {
  const base = `https://www.youtube.com/watch?v=${videoId}`
  return startSeconds > 0 ? `${base}&t=${startSeconds}s` : base
}

export function youtubeEmbedUrl(videoId: string, startSeconds = 0): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  })
  if (startSeconds > 0) params.set('start', String(startSeconds))
  return `https://www.youtube.com/embed/${videoId}?${params.toString()}`
}

export function yt(
  videoId: string,
  startSeconds: number,
  meta: Omit<
    TutorialEntry,
    'tutorialUrl' | 'embedUrl' | 'playbackType' | 'startSeconds'
  > & { startSeconds?: number },
): TutorialEntry {
  const start = meta.startSeconds ?? startSeconds
  return {
    ...meta,
    startSeconds: start,
    playbackType: 'youtube-embed',
    tutorialUrl: youtubeWatchUrl(videoId, start),
    embedUrl: youtubeEmbedUrl(videoId, start),
  }
}
