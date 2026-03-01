import React, { useRef, useEffect, useState, useCallback } from 'react';
import { interpolateArray, normalizePitch, smoothArray } from '../utils/mathUtils';
import { autoCorrelate } from '../utils/audioUtils';

interface ToneCanvasProps {
  isRecording: boolean;
  onDataProcessed: (userPitch: number[], audioBase64: string) => void;
  referencePitch: number[];
  userPitchResult: number[] | null; // Null if recording/idle, array if showing result
  score: number;
}

const ToneCanvas: React.FC<ToneCanvasProps> = ({ 
  isRecording, 
  onDataProcessed, 
  referencePitch, 
  userPitchResult,
  score
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const rawPitchBufferRef = useRef<number[]>([]);
  
  // Audio Recording Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  
  // Use a ref to track recording state inside the closure-heavy audio loop
  const isRecordingRef = useRef(isRecording);

  // Particle system state
  const particlesRef = useRef<{x: number, y: number, vx: number, vy: number, alpha: number}[]>([]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  // Stable callback for the audio processing loop
  const processAudioLoop = useCallback(() => {
    if (!analyserRef.current || !audioContextRef.current) return;

    if (!isRecordingRef.current) return;

    const bufferLength = analyserRef.current.fftSize;
    const buffer = new Float32Array(bufferLength);
    analyserRef.current.getFloatTimeDomainData(buffer);

    const pitch = autoCorrelate(buffer, audioContextRef.current.sampleRate);
    
    if (pitch > 75 && pitch < 600) {
       rawPitchBufferRef.current.push(pitch);
    } else {
        if (rawPitchBufferRef.current.length > 0 && rawPitchBufferRef.current[rawPitchBufferRef.current.length -1] !== 0) {
            rawPitchBufferRef.current.push(0); 
        }
    }

    drawRealtime();
    
    if (isRecordingRef.current) {
      rafIdRef.current = requestAnimationFrame(processAudioLoop);
    }
  }, []);

  const initAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      if (!isRecordingRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 2048;
      
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);
      
      // Initialize MediaRecorder
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      // Handle Stop: Convert Blob to Base64 and Trigger Processing
      mediaRecorder.onstop = () => {
          const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
          const reader = new FileReader();
          reader.readAsDataURL(blob);
          reader.onloadend = () => {
              const base64Audio = reader.result as string;
              finalizeProcessing(base64Audio);
          };
      };

      mediaRecorder.start();

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      sourceRef.current = source;
      
      processAudioLoop();
    } catch (err) {
      console.error("Error accessing microphone:", err);
    }
  };

  const stopAudio = () => {
    if (rafIdRef.current) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
    }

    // Stop MediaRecorder first to trigger onstop event
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
    }

    // Cleanup AudioContext nodes
    sourceRef.current?.disconnect();
    analyserRef.current?.disconnect();
    
    const ctx = audioContextRef.current;
    if (ctx && ctx.state !== 'closed') {
        ctx.close().catch(e => console.warn("Error closing audio context:", e));
    }

    audioContextRef.current = null;
    sourceRef.current = null;
    analyserRef.current = null;
  };

  const finalizeProcessing = (audioBase64: string) => {
    // 1. Get Raw Data
    const raw = rawPitchBufferRef.current;
    
    // 2. Scientific Processing (Log-Normalization)
    const normalizedLogData = normalizePitch(raw);

    if (normalizedLogData.length === 0) {
        onDataProcessed([], audioBase64); // Handle empty recording
    } else {
        // 3. Interpolation
        const interpolated = interpolateArray(normalizedLogData, 100);
        const smoothed = smoothArray(interpolated);
        onDataProcessed(smoothed, audioBase64);
    }
    
    rawPitchBufferRef.current = [];
  };

  // Draw Function
  const drawRealtime = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const width = canvas.width;
    const height = canvas.height;
    
    ctx.clearRect(0, 0, width, height);

    // Draw Reference (Background)
    ctx.beginPath();
    ctx.strokeStyle = '#475569'; // Slate 600
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.setLineDash([5, 5]);
    
    referencePitch.forEach((y, i) => {
        const xPos = (i / (referencePitch.length - 1)) * width;
        const yPos = height - (y / 100) * height * 0.8 - height * 0.1; // Padding
        if (i === 0) ctx.moveTo(xPos, yPos);
        else ctx.lineTo(xPos, yPos);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw Live/Recorded Pitch
    let dataToDraw: number[] = [];
    
    if (userPitchResult) {
        dataToDraw = userPitchResult;
    } else if (rawPitchBufferRef.current.length > 0) {
        const window = rawPitchBufferRef.current.slice(-100);
        const max = Math.max(...window) || 100;
        const min = Math.min(...window.filter(x=>x>0)) || 0;
        const range = max - min || 1;
        dataToDraw = window.map(x => x <= 0 ? 0 : ((x - min)/range)*100);
    }

    if (dataToDraw.length > 0) {
        ctx.beginPath();
        // Dynamic color based on score if result available
        ctx.strokeStyle = userPitchResult 
            ? (score > 80 ? '#4ade80' : score > 50 ? '#fbbf24' : '#ef4444') // Green, Yellow, Red
            : '#38bdf8'; // Sky blue for live
            
        ctx.lineWidth = 5;
        ctx.lineJoin = 'round';
        
        const totalPoints = userPitchResult ? 100 : Math.min(dataToDraw.length, 100);
        
        dataToDraw.forEach((y, i) => {
             if (y <= 0) {
                 ctx.stroke();
                 ctx.beginPath();
                 return;
             }
             
             const xPos = (i / (totalPoints - 1)) * width;
             const yPos = height - (y / 100) * height * 0.8 - height * 0.1;
             
             if (i === 0 || dataToDraw[i-1] <= 0) ctx.moveTo(xPos, yPos);
             else ctx.lineTo(xPos, yPos);
        });
        ctx.stroke();
    }
    
    // Draw Particles if high score and result mode
    if (userPitchResult && score > 85) {
        updateAndDrawParticles(ctx, width, height);
        if (!isRecordingRef.current) {
            requestAnimationFrame(drawRealtime);
        }
    }

  }, [referencePitch, userPitchResult, score]);

  const updateAndDrawParticles = (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      if (Math.random() < 0.2) {
          particlesRef.current.push({
              x: Math.random() * width,
              y: Math.random() * height,
              vx: (Math.random() - 0.5) * 2,
              vy: (Math.random() - 0.5) * 2,
              alpha: 1
          });
      }
      particlesRef.current.forEach((p, i) => {
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= 0.01;
          ctx.fillStyle = `rgba(250, 204, 21, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
          ctx.fill();
      });
      particlesRef.current = particlesRef.current.filter(p => p.alpha > 0);
  };

  useEffect(() => {
    if (isRecording) {
        rawPitchBufferRef.current = [];
        particlesRef.current = [];
        initAudio();
    } else {
        // Stop audio (which triggers processing via callbacks)
        // We only call stop if we haven't already cleaned up (checked via refs)
        if (audioContextRef.current || mediaRecorderRef.current) {
            stopAudio();
        }
    }
    return () => {
        if (rafIdRef.current) cancelAnimationFrame(rafIdRef.current);
        const ctx = audioContextRef.current;
        if (ctx && ctx.state !== 'closed') ctx.close();
        if (sourceRef.current) {
            sourceRef.current.disconnect();
            if (sourceRef.current.mediaStream) {
                sourceRef.current.mediaStream.getTracks().forEach(t => t.stop());
            }
        }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isRecording]);

  useEffect(() => {
    if (!isRecording && userPitchResult && score > 85) {
        drawRealtime();
    }
    if (!isRecording) {
        drawRealtime();
    }
  }, [drawRealtime, isRecording, userPitchResult, score]);

  return (
    <div className="relative w-full h-64 bg-slate-800 rounded-xl overflow-hidden shadow-inner border border-slate-700">
      <canvas 
        ref={canvasRef} 
        width={800} 
        height={400} 
        className="w-full h-full object-cover"
      />
      {isRecording && (
          <div className="absolute top-4 right-4 flex items-center space-x-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
              <span className="text-xs text-red-400 font-mono">REC</span>
          </div>
      )}
    </div>
  );
};

export default ToneCanvas;