self.addEventListener('install', function(event) {
  self.skipWaiting();
});

self.addEventListener('activate', function(event) {
  event.waitUntil(clients.claim());
});

self.addEventListener('notificationclick', function(event) {
  event.notification.close();
  
  const action = event.action; // Target action clicked by the user
  const noteId = event.notification.data?.noteId;
  const appUrl = event.notification.data?.appUrl || self.location.origin;
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function(clientList) {
      // Find if we already have a window open
      for (let i = 0; i < clientList.length; i++) {
        let client = clientList[i];
        if (client.url.startsWith(appUrl) && 'focus' in client) {
          // Intercept action or just trigger panic focus
          if (action) {
            client.postMessage({ type: 'NOTIFICATION_ACTION', noteId: noteId, action: action });
          } else {
            client.postMessage({ type: 'TRIGGER_PANIC', noteId: noteId });
          }
          return client.focus();
        }
      }
      
      // If no window is open, launch a new tab with query params representing the user action
      if (clients.openWindow) {
        if (action) {
          return clients.openWindow(appUrl + '?action=' + action + '&triggerPanic=' + noteId);
        } else {
          return clients.openWindow(appUrl + '?triggerPanic=' + noteId);
        }
      }
    })
  );
});
