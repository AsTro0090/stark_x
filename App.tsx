/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
// Fix: Create the main App component to orchestrate the application.
import React, {
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import {APP_DEFINITIONS_CONFIG, INITIAL_MAX_HISTORY_LENGTH} from './constants';
import {streamAppContent} from './services/geminiService';
import * as firebaseService from './services/firebaseService';
import type {
  AppDefinition,
  InteractionData,
  ToastData,
  ChatMessage,
  ActivityNotification,
} from './types';
import {GeneratedContent} from './components/GeneratedContent';
import {Window} from './components/Window';
import {Icon} from './components/Icon';
import {ParametersPanel} from './components/ParametersPanel';
import {Toast} from './components/Toast';
import {CommandBar} from './components/CommandBar';
import VoiceControlButton, {
  VoiceStatus,
} from './components/VoiceControlButton';
import {NotificationBell} from './components/NotificationBell';
import {NotificationPanel} from './components/NotificationPanel';
import {SessionManager} from './components/SessionManager';
// Fix: Import the Messenger component to resolve the 'Cannot find name 'Messenger'' error.
import {Messenger} from './components/Messenger';
import {ThemeSwitcher} from './components/ThemeSwitcher';
import { AuthGateway } from './components/AuthGateway';

// SpeechRecognition types - not available in standard lib.d.ts
declare global {
  interface Window {
    // Fix: `SpeechRecognition` is defined as an interface (a type), not a value,
    // so `typeof` is invalid. The correct type for a constructor is `new () => Type`.
    SpeechRecognition: new () => SpeechRecognition;
    webkitSpeechRecognition: new () => SpeechRecognition;
  }
  interface SpeechRecognition extends EventTarget {
    // properties
    continuous: boolean;
    interimResults: boolean;
    lang: string;
    maxAlternatives: number;
    // methods
    abort(): void;
    start(): void;
    stop(): void;
    // events
    onaudiostart: (this: SpeechRecognition, ev: Event) => any;
    onaudioend: (this: SpeechRecognition, ev: Event) => any;
    onend: (this: SpeechRecognition, ev: Event) => any;
    onerror: (this: SpeechRecognition, ev: SpeechRecognitionErrorEvent) => any;
    onnomatch: (this: SpeechRecognition, ev: SpeechRecognitionEvent) => any;
    onresult: (this: SpeechRecognition, ev: SpeechRecognitionEvent) => any;
    onsoundstart: (this: SpeechRecognition, ev: Event) => any;
    onsoundend: (this: SpeechRecognition, ev: Event) => any;
    onspeechstart: (this: SpeechRecognition, ev: Event) => any;
    onspeechend: (this: SpeechRecognition, ev: Event) => any;
    onstart: (this: SpeechRecognition, ev: Event) => any;
  }
  interface SpeechRecognitionEvent extends Event {
    resultIndex: number;
    results: SpeechRecognitionResultList;
  }
  interface SpeechRecognitionErrorEvent extends Event {
    error: string;
    message: string;
  }
}

const App: React.FC = () => {
  const [currentApp, setCurrentApp] = useState<AppDefinition | null>(null);
  const [isAppOpen, setIsAppOpen] = useState(false);
  const [interactionHistory, setInteractionHistory] = useState<
    InteractionData[]
  >([]);
  const [generatedHtml, setGeneratedHtml] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isParametersPanelOpen, setIsParametersPanelOpen] = useState(false);
  const [maxHistoryLength, setMaxHistoryLength] = useState(
    INITIAL_MAX_HISTORY_LENGTH,
  );
  const [isStatefulnessEnabled, setIsStatefulnessEnabled] = useState(
    maxHistoryLength > 0,
  );
  const [toast, setToast] = useState<ToastData | null>(null);
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const appRef = useRef<HTMLDivElement>(null);

  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Communication state
  const [userId] = useState(
    () => `User-${Math.random().toString(16).slice(2, 6).toUpperCase()}`,
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [notifications, setNotifications] = useState<ActivityNotification[]>(
    [],
  );
  const [isNotificationsPanelOpen, setIsNotificationsPanelOpen] =
    useState(false);
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

  // Session state
  const [sessionCode, setSessionCode] = useState<string | null>(null);
  const [isInSession, setIsInSession] = useState(false);
  const [isJoining, setIsJoining] = useState(false);

  // Voice control state
  const [voiceStatus, setVoiceStatus] = useState<VoiceStatus>('idle');
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const isSpeechApiSupported =
    typeof window !== 'undefined' &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  const showToast = useCallback(
    (message: string, type: 'info' | 'success' | 'error') => {
      setToast({message, type});
    },
    [],
  );

  // Effect to manage statefulness based on history length
  useEffect(() => {
    setIsStatefulnessEnabled(maxHistoryLength > 0);
  }, [maxHistoryLength]);

  // Effect to apply theme class to main container
  useEffect(() => {
    const appElement = appRef.current;
    if (appElement) {
      appElement.classList.remove('light', 'dark');
      appElement.classList.add(theme);
    }
    // Also apply to body for global access if needed (e.g., modals outside the app root)
    document.body.classList.remove('light', 'dark');
    document.body.classList.add(theme);
  }, [theme]);

  // Effect for Firebase session communication
  useEffect(() => {
    if (isInSession && sessionCode) {
      const onData = (data: {
        messages?: Record<string, ChatMessage>;
        activity?: Record<string, ActivityNotification>;
      }) => {
        if (data.messages) {
          const newMessages = Object.values(data.messages);
          setChatMessages(newMessages);
        } else {
          setChatMessages([]);
        }
        if (data.activity) {
          const newNotifications = Object.values(data.activity);
          // Check for new notifications since the panel was last opened
          if (
            !isNotificationsPanelOpen &&
            newNotifications.length > notifications.length
          ) {
            setHasUnreadNotifications(true);
          }
          setNotifications(newNotifications);
        } else {
          setNotifications([]);
        }
      };

      firebaseService.initSessionListener(sessionCode, onData);

      return () => {
        firebaseService.closeSessionListener(sessionCode);
      };
    }
  }, [isInSession, sessionCode, isNotificationsPanelOpen, notifications.length]);

  // Effect to stream content when interaction history changes
  useEffect(() => {
    if (interactionHistory.length === 0) return;

    const processInteraction = async () => {
      setIsLoading(true);
      setGeneratedHtml('');

      // If statefulness is off, only use the latest interaction
      const historySlice = isStatefulnessEnabled
        ? interactionHistory.slice(0, maxHistoryLength)
        : [interactionHistory[0]];

      const effectiveHistoryLength = isStatefulnessEnabled
        ? maxHistoryLength
        : 1;

      try {
        const stream = streamAppContent(historySlice, effectiveHistoryLength);
        for await (const chunk of stream) {
          setGeneratedHtml((prev) => prev + chunk);
        }
      } catch (error) {
        console.error('Error streaming content:', error);
        setToast({
          message: 'Failed to generate content. Please try again.',
          type: 'error',
        });
        // Display an error message in the content area
        setGeneratedHtml(
          '<div class="p-4 text-red-700 bg-red-100 rounded-lg"><p class="font-bold text-lg">Error</p><p>An unexpected error occurred while generating content.</p></div>',
        );
      } finally {
        setIsLoading(false);
      }
    };

    processInteraction();
  }, [interactionHistory, maxHistoryLength, isStatefulnessEnabled, showToast]);

  const handleInteraction = useCallback(
    (interactionData: InteractionData) => {
      // If statefulness is disabled, reset history with only the new interaction
      if (!isStatefulnessEnabled) {
        setInteractionHistory([interactionData]);
      } else {
        setInteractionHistory((prevHistory) => [
          interactionData,
          ...prevHistory,
        ]);
      }
    },
    [isStatefulnessEnabled],
  );

  const postActivity = useCallback(
    (action: string, appName?: string) => {
      if (!sessionCode) return;
      let message = `Activity from ${userId}`;
      if (action === 'open_app' && appName) {
        message = `${userId} opened the ${appName} app.`;
      } else if (action === 'exit_to_desktop') {
        message = `${userId} returned to the desktop.`;
      }
      const notificationData: ActivityNotification = {
        message,
        timestamp: Date.now(),
        senderId: userId,
        id: `act-${Date.now()}-${Math.random()}`,
      };

      firebaseService.postData(sessionCode, 'activity', notificationData);
    },
    [sessionCode, userId],
  );

  const handleOpenApp = (app: AppDefinition) => {
    setCurrentApp(app);
    setIsAppOpen(true);
    setIsParametersPanelOpen(false); // Close parameters panel when opening an app
    postActivity('open_app', app.name);

    // For messenger, we just open the UI without calling Gemini
    if (app.id === 'messenger_app') {
      setGeneratedHtml(''); // Clear content from other apps
      setIsLoading(false);
    } else {
      // For other apps, trigger Gemini generation
      handleInteraction({
        id: app.id,
        type: 'app_open',
        elementType: 'icon',
        elementText: app.name,
        appContext: app.id,
      });
    }
  };

  const handleExitToDesktop = () => {
    setIsAppOpen(false);
    setCurrentApp(null);
    setGeneratedHtml('');
    setIsParametersPanelOpen(false);
    postActivity('exit_to_desktop');
    // Don't clear interaction history to maintain context if the user re-opens an app
    showToast('Returned to Desktop', 'info');
  };

  const handleToggleParameters = () => {
    setIsParametersPanelOpen(!isParametersPanelOpen);
  };

  const handleUpdateHistoryLength = (newLength: number) => {
    setMaxHistoryLength(newLength);
    showToast(`Max history length set to ${newLength}.`, 'success');
  };

  const handleSetStatefulness = (enabled: boolean) => {
    setIsStatefulnessEnabled(enabled);
    showToast(`Statefulness ${enabled ? 'enabled' : 'disabled'}.`, 'success');
  };

  const handleSendMessage = useCallback(
    (text: string) => {
      if (!sessionCode) return;
      const newMessageData: ChatMessage = {
        text,
        senderId: userId,
        timestamp: Date.now(),
        id: `msg-${Date.now()}-${Math.random()}`,
      };
      firebaseService.postData(sessionCode, 'messages', newMessageData);
    },
    [sessionCode, userId],
  );

  const handleCommandSubmit = (command: string) => {
    const interaction: InteractionData = {
      id: `command_bar_submit`,
      type: 'command_bar',
      value: command,
      elementType: 'input',
      elementText: 'Command Bar',
      appContext: currentApp?.id ?? null,
    };

    if (!currentApp) {
      // Find if command matches an app name to open it
      const appToOpen = APP_DEFINITIONS_CONFIG.find((app) =>
        command.toLowerCase().includes(app.name.toLowerCase()),
      );
      if (appToOpen) {
        handleOpenApp(appToOpen);
      } else {
        showToast(`Command not recognized: '${command}'`, 'error');
      }
    } else {
      handleInteraction(interaction);
    }
  };

  const handleVoiceControlClick = () => {
    if (!isSpeechApiSupported) return;

    if (voiceStatus === 'listening') {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognitionAPI =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    recognitionRef.current = new SpeechRecognitionAPI();
    const recognition = recognitionRef.current;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';

    recognition.onstart = () => setVoiceStatus('listening');
    recognition.onend = () => setVoiceStatus('idle');
    recognition.onerror = (event) => {
      console.error('Speech recognition error:', event.error);
      setVoiceStatus('error');
      showToast(`Voice error: ${event.error}`, 'error');
    };

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setVoiceStatus('processing');
      handleCommandSubmit(transcript);
      setTimeout(() => setVoiceStatus('idle'), 1000); // Reset status after processing
    };

    recognition.start();
  };

  const handleToggleNotificationsPanel = () => {
    setIsNotificationsPanelOpen((prev) => !prev);
    // Mark as read when opening
    if (!isNotificationsPanelOpen) {
      setHasUnreadNotifications(false);
    }
  };

  const handleClearNotifications = () => {
    if (sessionCode) {
      firebaseService.clearData(sessionCode, 'activity');
    }
    setNotifications([]);
    setHasUnreadNotifications(false);
    setIsNotificationsPanelOpen(false);
  };

  const handleCreateSession = () => {
    const newCode = firebaseService.generateSessionCode();
    setSessionCode(newCode);
    setIsInSession(true);
    showToast(`Session created: ${newCode}. Share this code!`, 'success');
  };

  const handleJoinSession = async (code: string) => {
    setIsJoining(true);
    const sessionExists = await firebaseService.checkSessionExists(code);
    if (sessionExists) {
      setSessionCode(code);
      setIsInSession(true);
      showToast(`Joined session: ${code}`, 'success');
    } else {
      showToast('Session code not found. Please try again.', 'error');
    }
    setIsJoining(false);
  };

  const handleCancelJoin = () => {
    setIsJoining(false);
    setSessionCode(null);
  };

  const handleAuthSuccess = () => {
    setIsAuthenticated(true);
    showToast('Access Granted. Welcome!', 'success');
  };

  const wallpapers = {
    dark: 'url(https://images.unsplash.com/photo-1533134486753-c833f0ed4866?q=80&w=1920&auto=format&fit=crop)',
    light:
      'url(https://images.unsplash.com/photo-1553095066-5014bc7b7f2d?q=80&w=1920&auto=format&fit=crop)',
  };

  const dockClasses = {
    dark: 'bg-black/40 border-white/20',
    light: 'bg-white/40 border-black/20',
  };

  return (
    <div
      ref={appRef}
      className="w-screen h-screen font-sans flex items-center justify-center overflow-hidden bg-cover bg-center transition-all duration-500"
      style={{backgroundImage: wallpapers[theme]}}>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
          theme={theme}
        />
      )}

      {!isAuthenticated ? (
        <AuthGateway onAuthSuccess={handleAuthSuccess} theme={theme} />
      ) : !isInSession ? (
        <SessionManager
          onCreateSession={handleCreateSession}
          onJoinSession={handleJoinSession}
          sessionCode={sessionCode}
          isLoading={isLoading}
          isJoining={isJoining}
          onCancelJoin={handleCancelJoin}
          theme={theme}
        />
      ) : (
        <>
          {isNotificationsPanelOpen && (
            <NotificationPanel
              notifications={notifications}
              onClear={handleClearNotifications}
              theme={theme}
            />
          )}

          {!isAppOpen && !isParametersPanelOpen ? (
            // Desktop View
            <div className="w-full h-full grid grid-cols-5 auto-rows-min gap-x-2 gap-y-4 p-4 pt-8">
              {APP_DEFINITIONS_CONFIG.map((app) => (
                <Icon
                  key={app.id}
                  app={app}
                  onInteract={() => handleOpenApp(app)}
                  theme={theme}
                />
              ))}
            </div>
          ) : (
            // Window View
            <Window
              title={
                isParametersPanelOpen
                  ? 'Parameters'
                  : currentApp?.name || 'Application'
              }
              onClose={handleExitToDesktop}
              isAppOpen={isAppOpen}
              appId={currentApp?.id}
              onToggleParameters={handleToggleParameters}
              onExitToDesktop={handleExitToDesktop}
              isParametersPanelOpen={isParametersPanelOpen}
              theme={theme}>
              {isParametersPanelOpen ? (
                <ParametersPanel
                  currentLength={maxHistoryLength}
                  onUpdateHistoryLength={handleUpdateHistoryLength}
                  onClosePanel={() => setIsParametersPanelOpen(false)}
                  isStatefulnessEnabled={isStatefulnessEnabled}
                  onSetStatefulness={handleSetStatefulness}
                  theme={theme}
                />
              ) : currentApp?.id === 'messenger_app' ? (
                <Messenger
                  messages={chatMessages}
                  onSendMessage={handleSendMessage}
                  senderId={userId}
                  theme={theme}
                />
              ) : (
                <GeneratedContent
                  htmlContent={generatedHtml}
                  onInteract={handleInteraction}
                  appContext={currentApp?.id || null}
                  isLoading={isLoading}
                />
              )}
            </Window>
          )}

          {/* Persistent Menu Bar at bottom */}
          <div
            className={`absolute bottom-4 left-1/2 -translate-x-1/2 h-14 backdrop-blur-xl border rounded-xl shadow-lg flex gap-2 items-center px-4 z-30 ${dockClasses[theme]}`}>
            <VoiceControlButton
              status={voiceStatus}
              onClick={handleVoiceControlClick}
              isApiSupported={isSpeechApiSupported}
              theme={theme}
            />
            <CommandBar onCommandSubmit={handleCommandSubmit} theme={theme} />
            <div
              className={`h-full border-l ${
                theme === 'dark' ? 'border-white/20' : 'border-black/20'
              } mx-2`}></div>
            <NotificationBell
              hasUnread={hasUnreadNotifications}
              onClick={handleToggleNotificationsPanel}
              theme={theme}
            />
            <ThemeSwitcher theme={theme} setTheme={setTheme} />
          </div>
        </>
      )}
    </div>
  );
};

export default App;