let notificationAudio: HTMLAudioElement | null = null;

function getNotificationAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined') return null;
  if (!notificationAudio) {
    notificationAudio = new Audio('/sounds/notification.mp3');
  }
  return notificationAudio;
}

export function playNotificationSound(): void {
  const audio = getNotificationAudio();
  if (!audio) return;
  audio.currentTime = 0;
  audio.play().catch(() => {
    // Autoplay blocked until the user interacts with the page — ignore.
  });
}
