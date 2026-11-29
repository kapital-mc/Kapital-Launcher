const STEPS: Record<string, string> = {
  queued: 'Queued',
  checking: 'Getting ready',
  downloading: 'Downloading',
  verifying: 'Checking the download',
  unpacking: 'Unpacking',
  placing: 'Putting the save in place',
}

/** The step a running world download is on, as the card and the sidebar say it. */
export const worldStepLabel = (phase: string): string => STEPS[phase] ?? 'Downloading'
