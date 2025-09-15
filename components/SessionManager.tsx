/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
/* tslint:disable */
import React, {useState, useEffect, useRef} from 'react';

interface SessionManagerProps {
  onCreateSession: () => void;
  onJoinSession: (code: string) => void;
  sessionCode: string | null;
  isLoading: boolean;
  isJoining: boolean;
  onCancelJoin: () => void;
  theme: 'light' | 'dark';
}

export const SessionManager: React.FC<SessionManagerProps> = ({
  onCreateSession,
  onJoinSession,
  sessionCode,
  isLoading,
  isJoining,
  onCancelJoin,
  theme,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const wasJoiningRef = useRef(false);

  useEffect(() => {
    if (wasJoiningRef.current && !isJoining) {
      setJoinCode('');
    }
    wasJoiningRef.current = isJoining;
  }, [isJoining]);

  const handleJoinCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setJoinCode(e.target.value.toUpperCase());
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedCode = joinCode.replace(/[^A-Z0-9]/g, '');
    if (formattedCode.length === 6) {
      onJoinSession(formattedCode);
    }
  };

  const isDark = theme === 'dark';
  const cardClasses = isDark
    ? 'bg-black/50 border-white/20'
    : 'bg-white/60 border-gray-300/80';
  const textClasses = isDark ? 'text-gray-200' : 'text-gray-800';
  const subTextClasses = isDark ? 'text-gray-400' : 'text-gray-600';
  const inputClasses = isDark
    ? 'bg-gray-900/70 border-gray-600 text-gray-200 placeholder-gray-500 focus:ring-[#D4AF37] focus:border-[#D4AF37]'
    : 'bg-white/80 border-gray-400 text-gray-900 placeholder-gray-500 focus:ring-blue-500 focus:border-blue-500';
  const buttonClasses = isDark
    ? 'bg-[#c5a238] hover:bg-[#D4AF37] text-black'
    : 'bg-blue-600 hover:bg-blue-700 text-white';

  const formattedSessionCode = sessionCode
    ? `${sessionCode.slice(0, 3)}-${sessionCode.slice(3)}`
    : '';

  const copyToClipboard = () => {
    if (sessionCode) {
      navigator.clipboard.writeText(sessionCode);
    }
  };

  const sanitizedJoinCodeForValidation = joinCode.replace(/[^A-Z0-9]/g, '');

  if (isJoining) {
    return (
      <div
        className={`w-[500px] p-8 rounded-xl shadow-2xl backdrop-blur-xl flex flex-col items-center animate-fade-in ${cardClasses}`}>
        <div
          className={`animate-spin rounded-full h-12 w-12 border-t-4 border-b-4 ${
            isDark ? 'border-[#D4AF37]' : 'border-blue-500'
          }`}></div>
        <h2 className={`text-2xl font-bold mt-6 mb-2 ${textClasses}`}>
          Attempting to join session...
        </h2>
        <p className={`text-center mb-8 ${subTextClasses}`}>
          Searching for the host. This should take a few seconds.
        </p>
        <button
          onClick={onCancelJoin}
          className={`llm-button m-0 ${
            isDark
              ? 'bg-gray-600 hover:bg-gray-500 active:bg-gray-700'
              : 'bg-gray-500 hover:bg-gray-600 active:bg-gray-700 text-white'
          }`}>
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div
      className={`w-[500px] p-8 rounded-xl shadow-2xl backdrop-blur-xl flex flex-col items-center animate-fade-in ${cardClasses}`}>
      <h1 className={`text-3xl font-bold mb-2 ${textClasses}`}>
        Gemini OS Sync
      </h1>
      <p className={`text-center mb-8 ${subTextClasses}`}>
        Connect with other tabs by creating a new session or joining an existing
        one.
      </p>
      <div className="w-full space-y-6">
        {/* Create Session */}
        <div>
          <h2 className={`text-xl font-semibold mb-3 ${textClasses}`}>
            Create a New Session
          </h2>
          {sessionCode ? (
            <div className="text-center p-4 rounded-lg bg-black/20">
              <p className={`text-sm ${subTextClasses} mb-2`}>
                Share this code with another tab:
              </p>
              <div className="flex items-center justify-center gap-4">
                <p
                  className={`text-3xl font-bold tracking-widest ${textClasses}`}>
                  {formattedSessionCode}
                </p>
                <button
                  onClick={copyToClipboard}
                  title="Copy to clipboard"
                  className="p-2 rounded-md hover:bg-white/20 transition-colors">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor">
                    <path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z" />
                    <path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h6a2 2 0 00-2-2H5z" />
                  </svg>
                </button>
              </div>
              <p className={`text-xs mt-3 ${subTextClasses}`}>
                Waiting for others to join...
              </p>
            </div>
          ) : (
            <button
              onClick={onCreateSession}
              disabled={isLoading || isJoining}
              className={`w-full llm-button m-0 ${buttonClasses}`}>
              {'Create Session'}
            </button>
          )}
        </div>

        <div className="flex items-center w-full">
          <div
            className={`flex-grow border-t ${
              isDark ? 'border-gray-600' : 'border-gray-300'
            }`}></div>
          <span className={`px-4 text-sm font-semibold ${subTextClasses}`}>
            OR
          </span>
          <div
            className={`flex-grow border-t ${
              isDark ? 'border-gray-600' : 'border-gray-300'
            }`}></div>
        </div>

        {/* Join Session */}
        <div>
          <h2 className={`text-xl font-semibold mb-3 ${textClasses}`}>
            Join a Session
          </h2>
          <form onSubmit={handleJoinSubmit} className="flex gap-2">
            <input
              type="text"
              value={joinCode}
              onChange={handleJoinCodeChange}
              placeholder="E.G. A1B-2C3"
              className={`flex-grow llm-input m-0 uppercase tracking-widest text-center ${inputClasses}`}
              aria-label="Session code input"
              disabled={isLoading || isJoining || !!sessionCode}
            />
            <button
              type="submit"
              disabled={
                isLoading ||
                isJoining ||
                !!sessionCode ||
                sanitizedJoinCodeForValidation.length !== 6
              }
              className={`llm-button m-0 ${buttonClasses}`}>
              {'Join'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};