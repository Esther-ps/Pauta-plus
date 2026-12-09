import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { cancelProbeNotification } from './application/notifications/cancel-probe-notification.js';
import { scheduleProbeNotification } from './application/notifications/schedule-probe-notification.js';
import { createCapacitorNotificationScheduler } from './infrastructure/notifications/capacitor-notification-scheduler.js';
import { HomeScreen } from './presentation/home/HomeScreen.js';
import './index.css';

const notifications = createCapacitorNotificationScheduler();

const rootElement = document.getElementById('root');
if (rootElement) {
  createRoot(rootElement).render(
    <StrictMode>
      <HomeScreen
        onScheduleProbe={() =>
          scheduleProbeNotification({ notifications, clock: () => new Date() })
        }
        onCancelProbe={() => cancelProbeNotification({ notifications })}
      />
    </StrictMode>,
  );
}