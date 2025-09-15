// components/AuthGateway.tsx

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { users } from '../data/users'; 

interface AuthGatewayProps {
  onAuthSuccess: () => void;
  theme: 'light' | 'dark';
}

export const AuthGateway: React.FC<AuthGatewayProps> = ({ onAuthSuccess, theme }) => {
  const [nameInput, setNameInput] = useState('');
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // دالة لتشغيل الكاميرا عند تحميل المكون
  const startWebcam = useCallback(() => {
    // التحقق مما إذا كان المتصفح يدعم الوصول للوسائط
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      navigator.mediaDevices.getUserMedia({ video: true, audio: false })
        .then(stream => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
        })
        .catch(err => {
          console.error("Error accessing webcam:", err);
          // عرض رسالة إذا رفض المستخدم الوصول للكاميرا
          setMessage({ type: 'error', text: 'Camera access is recommended for the full experience.' });
        });
    }
  }, []);

  // تشغيل الكاميرا عند تحميل المكون لأول مرة
  useEffect(() => {
    startWebcam();

    // دالة التنظيف: إيقاف الكاميرا عند إغلاق المكون لتوفير الموارد
    return () => {
      if (videoRef.current?.srcObject) {
        (videoRef.current.srcObject as MediaStream).getTracks().forEach(track => track.stop());
      }
    };
  }, [startWebcam]);

  const handleVerify = () => {
    if (!nameInput.trim()) {
      setMessage({ type: 'error', text: 'Please enter a name.' });
      return;
    }
    
    setIsProcessing(true);
    setMessage(null);

    const user = users.find(u => u.name.toLowerCase() === nameInput.trim().toLowerCase());

    if (user) {
      if (user.status === 'approved') {
        setMessage({ type: 'success', text: `Welcome, ${user.name}! Granting access...` });
        setTimeout(() => {
          onAuthSuccess();
        }, 1500);
      } else {
        setMessage({ type: 'error', text: `Access Denied: ${user.name} is not authorized for entry.` });
        setIsProcessing(false);
      }
    } else {
      setMessage({ type: 'error', text: 'Access Denied: User not found.' });
      setIsProcessing(false);
    }
  };

  const isDark = theme === 'dark';
  const cardClasses = isDark ? 'bg-black/50 border-white/20 text-gray-200' : 'bg-white/60 border-gray-300 text-gray-800';
  const inputClasses = isDark
    ? 'bg-gray-900/70 border-gray-600 text-gray-200 placeholder-gray-500 focus:ring-[#D4AF37] focus:border-[#D4AF37]'
    : 'bg-white/80 border-gray-400 text-gray-900 placeholder-gray-500 focus:ring-blue-500 focus:border-blue-500';

  return (
    <div className={`w-full max-w-lg p-8 rounded-xl shadow-2xl backdrop-blur-xl flex flex-col items-center animate-fade-in ${cardClasses}`}>
      <h1 className="text-3xl font-bold mb-2">AI Land Security Gateway</h1>
      <p className="text-center mb-6 text-gray-400">Please identify yourself to proceed.</p>
      
      {/* حاوية الفيديو والكاميرا */}
      <div className="relative w-full max-w-sm aspect-square rounded-full overflow-hidden shadow-lg border-4 border-gray-500 flex items-center justify-center bg-black/20 mb-6">
        <video 
          ref={videoRef} 
          autoPlay 
          muted 
          playsInline 
          className="w-full h-full object-cover" 
        />
        <div className="absolute inset-0 rounded-full border-4 border-white/20 pointer-events-none"></div>
      </div>

      <div className="w-full space-y-4">
        <input 
          type="text"
          value={nameInput}
          onChange={e => setNameInput(e.target.value)}
          placeholder="Enter your full name"
          className={`w-full llm-input m-0 text-center ${inputClasses}`}
          disabled={isProcessing}
          onKeyDown={(e) => e.key === 'Enter' && handleVerify()}
        />
        
        {message && (
          <div className={`p-3 rounded-md text-center text-sm ${
            message.type === 'error' ? (isDark ? 'bg-red-900/50 text-red-200' : 'bg-red-100 text-red-800') :
            (isDark ? 'bg-green-900/50 text-green-200' : 'bg-green-100 text-green-800')
          }`}>
            {message.text}
          </div>
        )}
        
        <button onClick={handleVerify} disabled={isProcessing} className="w-full llm-button m-0">
          {isProcessing ? 'Verifying...' : 'Verify Access'}
        </button>
      </div>
    </div>
  );
};