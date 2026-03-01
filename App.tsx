import React, { useState, useEffect, useMemo } from 'react';
import { Language, Sentence, ExportData, IncorrectDetail } from './types';
import { CORPUS, UI_TEXT } from './constants';
import ToneCanvas from './components/ToneCanvas';
import LanguageSelector from './components/LanguageSelector';
import { evaluateSegmentedPronunciation } from './utils/mathUtils';
import { Download, Mic, Square, ChevronRight, Wrench, Trash2, CloudUpload } from 'lucide-react';
import { pinyin } from 'pinyin-pro';

const App: React.FC = () => {
  // State
  const [currentLang, setCurrentLang] = useState<Language>(Language.FR); // Default FR
  
  // Speakers
  const speakers = ['Meng Xueer', 'Xiao Li', 'An Ya'];
  const [currentSpeaker, setCurrentSpeaker] = useState('Meng Xueer');

  // Filter Corpus based on Speaker
  const speakerSentences = useMemo(() => {
    return CORPUS.filter(s => s.speaker === currentSpeaker);
  }, [currentSpeaker]);

  const [sentenceIndex, setSentenceIndex] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [userPitchResult, setUserPitchResult] = useState<number[] | null>(null);
  const [score, setScore] = useState(0);
  const [segmentScores, setSegmentScores] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const [incorrectList, setIncorrectList] = useState<IncorrectDetail[]>([]);
  const [userId] = useState(`user_${Math.floor(Math.random() * 10000)}`);
  
  const [isCalibrationMode, setIsCalibrationMode] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Safety check in case corpus is empty or index out of bounds
  const currentSentence: Sentence | undefined = speakerSentences[sentenceIndex];
  const ui = UI_TEXT[currentLang];

  // Dynamically generate Pinyin for the current sentence
  const currentPinyin = useMemo(() => {
      if (!currentSentence) return '';
      return pinyin(currentSentence.characters, { toneType: 'symbol' });
  }, [currentSentence]);

  // Reset index when speaker changes
  useEffect(() => {
    setSentenceIndex(0);
    resetState();
  }, [currentSpeaker]);

  const resetState = () => {
    setUserPitchResult(null);
    setScore(0);
    setSegmentScores([]);
    setFeedback('');
    setIncorrectList([]);
  };

  const getHanziCount = (text: string) => {
    return (text.match(/\p{Script=Han}/gu) || []).length;
  };

  const handleDataProcessed = (userPitch: number[], audioBase64: string) => {
    if (!currentSentence) return;
    const hanziCount = getHanziCount(currentSentence.characters);
    
    const evaluation = evaluateSegmentedPronunciation(
        userPitch, 
        currentSentence.ref_f0_sequence,
        hanziCount
    );
    
    setScore(evaluation.totalScore);
    setSegmentScores(evaluation.segmentScores);
    setUserPitchResult(userPitch);
    generateFeedback(userPitch, evaluation.totalScore);
    
    // Identify Incorrect Characters with Pinyin
    const incorrectDetails: IncorrectDetail[] = [];
    const chars = currentSentence.characters.split('');
    let hanziIdx = 0;
    
    chars.forEach((char) => {
        if (/\p{Script=Han}/u.test(char)) {
            const charScore = evaluation.segmentScores[hanziIdx];
            // Threshold for error: < 60
            if (charScore < 60) {
                incorrectDetails.push({
                    char: char,
                    pinyin: pinyin(char, { toneType: 'symbol' }),
                    score: charScore
                });
            }
            hanziIdx++;
        }
    });

    setIncorrectList(incorrectDetails);

    // Auto-save to local storage
    saveDataLocally(evaluation.totalScore, userPitch, evaluation.segmentScores, incorrectDetails, audioBase64);
  };

  const generateFeedback = (pitch: number[], scoreVal: number) => {
    if (scoreVal > 85) {
      setFeedback(ui.good_job);
      return;
    }
    if (currentLang === Language.FR) {
      const tail = pitch.slice(-20);
      const start = tail[0] || 0;
      const end = tail[tail.length - 1] || 0;
      if (end > start + 10) setFeedback(ui.feedback_fr);
      else setFeedback(ui.try_again);
    } else if (currentLang === Language.EN) {
      const mean = pitch.reduce((a, b) => a + b, 0) / pitch.length;
      const variance = pitch.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / pitch.length;
      if (Math.sqrt(variance) < 10) setFeedback(ui.feedback_en);
      else setFeedback(ui.try_again);
    } else if (currentLang === Language.AR) {
      let drops = 0;
      for(let i=1; i<pitch.length-1; i++) {
          if (pitch[i] === 0 && pitch[i-1] > 0 && pitch[i+1] > 0) drops++;
      }
      if (drops > 3) setFeedback(ui.feedback_ar);
      else setFeedback(ui.try_again);
    } else {
        setFeedback(ui.try_again);
    }
  };

  const saveDataLocally = (
      scoreVal: number, 
      userPitch: number[], 
      segScores: number[], 
      incorrectDetails: IncorrectDetail[], 
      audioData: string
    ) => {
    if (!currentSentence) return;
    
    const data: ExportData = {
      userId,
      sentenceId: currentSentence.id,
      speaker: currentSentence.speaker,
      language: currentLang,
      score: scoreVal,
      timestamp: new Date().toISOString(),
      f0_trajectory: JSON.stringify(userPitch),
      segment_scores: JSON.stringify(segScores),
      incorrect_details: incorrectDetails,
      audio_data: audioData
    };

    try {
        const history = JSON.parse(localStorage.getItem('scd_history') || '[]');
        history.push(data);
        localStorage.setItem('scd_history', JSON.stringify(history));
    } catch (e) {
        console.error("Storage full", e);
        // If storage is full, maybe try to remove the audio data for the oldest entry?
        // For now, just alert.
    }
  };

  // -------------------------------------------------------------------------
  // MOCK BACKEND UPLOAD
  // In a real deployment, this would use fetch() to send JSON to your API.
  // -------------------------------------------------------------------------
  const uploadDataToServer = async () => {
      const history = JSON.parse(localStorage.getItem('scd_history') || '[]');
      if (history.length === 0) {
          alert("No data to upload.");
          return;
      }

      setIsUploading(true);
      
      // MOCK DELAY
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      console.log("Uploading " + history.length + " records to server...");
      console.log("Sample Data Payload:", history[0]);

      /* REAL IMPLEMENTATION EXAMPLE:
      try {
          const response = await fetch('https://your-backend-api.com/collect', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ data: history })
          });
          if (response.ok) {
              alert("Upload Successful!");
              localStorage.removeItem('scd_history'); // Clear after upload?
          }
      } catch (error) {
          console.error(error);
      }
      */

      setIsUploading(false);
      alert(`Simulated Upload: Successfully sent ${history.length} records to the cloud.`);
  };

  const exportDataCSV = () => {
    const history = JSON.parse(localStorage.getItem('scd_history') || '[]');
    if (!history.length) {
      alert("No data to export!");
      return;
    }
    
    // Updated Headers
    const headers = ['User ID', 'Speaker', 'Sentence ID', 'Language', 'Score', 'Timestamp', 'Incorrect Words (Char|Pinyin|Score)', 'F0 Trajectory', 'Segment Scores', 'Audio Data (Base64)'];
    
    const csvRows = history.map((row: ExportData) => {
      const trajectorySafe = `"${row.f0_trajectory.replace(/"/g, '""')}"`;
      const segmentsSafe = `"${row.segment_scores.replace(/"/g, '""')}"`;
      
      // Format incorrect details into a single readable string for CSV
      // e.g. "好|hao3|45; 世|shi4|50"
      const incorrectStr = row.incorrect_details 
        ? row.incorrect_details.map(d => `${d.char}|${d.pinyin}|${d.score}`).join('; ')
        : '';
      const incorrectSafe = `"${incorrectStr}"`;

      const audioSafe = `"${row.audio_data}"`;

      return [
        row.userId, 
        row.speaker,
        row.sentenceId, 
        row.language, 
        row.score, 
        row.timestamp, 
        incorrectSafe,
        trajectorySafe, 
        segmentsSafe,
        audioSafe
      ].join(',');
    });
    
    const csvContent = [headers.join(','), ...csvRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scd_data_${userId}.csv`;
    a.click();
  };

  const clearHistory = () => {
      if(confirm("Are you sure? This will delete all collected research data.")) {
          localStorage.removeItem('scd_history');
          alert("History cleared.");
      }
  };

  const nextSentence = () => {
    setSentenceIndex((prev) => (prev + 1) % speakerSentences.length);
    resetState();
  };

  const toggleRecording = () => {
    if (isRecording) {
      setIsRecording(false);
    } else {
      resetState();
      setIsRecording(true);
    }
  };

  const renderColoredSentence = () => {
    if (!currentSentence) return null;
    const chars = currentSentence.characters.split('');
    let hanziIndex = 0;

    return (
        <div className="flex flex-wrap justify-center items-end gap-x-1">
            {chars.map((char, index) => {
                const isHanzi = /\p{Script=Han}/u.test(char);
                let colorClass = "text-white";
                let shadowClass = "";

                if (isHanzi && userPitchResult && segmentScores.length > 0) {
                    const charScore = segmentScores[hanziIndex] || 0;
                    hanziIndex++;
                    if (charScore > 80) {
                        colorClass = "text-emerald-400";
                        shadowClass = "drop-shadow-[0_0_8px_rgba(52,211,153,0.5)]";
                    } else if (charScore >= 60) {
                        colorClass = "text-amber-400";
                    } else {
                        colorClass = "text-rose-500";
                        shadowClass = "drop-shadow-[0_0_5px_rgba(244,63,94,0.5)]";
                    }
                }
                return (
                    <span key={index} className={`transition-colors duration-500 ${colorClass} ${shadowClass}`}>
                        {char}
                    </span>
                );
            })}
        </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col items-center py-10 px-4 max-w-2xl mx-auto">
      
      {/* Header */}
      <header className="w-full flex justify-between items-center mb-6">
        <div>
           <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400">
            {ui.title}
          </h1>
          <p className="text-xs text-slate-500 mt-1 uppercase tracking-widest">Prototype v3.0 (Data + Pinyin)</p>
        </div>
        <div className="text-right">
             <div className="text-sm text-slate-400">User: <span className="font-mono text-white">{userId}</span></div>
        </div>
      </header>

      {/* Speaker Selector */}
      <div className="w-full mb-6 flex flex-col items-center">
        <div className="text-xs text-slate-500 mb-2 uppercase tracking-wider font-semibold">{ui.select_speaker}</div>
        <div className="flex space-x-2 bg-slate-800 p-1 rounded-xl">
            {speakers.map(speaker => (
                <button
                    key={speaker}
                    onClick={() => setCurrentSpeaker(speaker)}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                        currentSpeaker === speaker 
                        ? 'bg-indigo-500 text-white shadow-md' 
                        : 'text-slate-400 hover:text-white hover:bg-slate-700'
                    }`}
                >
                    {speaker}
                </button>
            ))}
        </div>
      </div>

      <LanguageSelector currentLang={currentLang} onSelect={setCurrentLang} />

      {/* Main Card */}
      <div className={`w-full backdrop-blur-md border rounded-2xl p-6 shadow-2xl transition-colors duration-500
        ${isCalibrationMode ? 'bg-slate-900/80 border-green-500/50' : 'bg-slate-800/50 border-slate-700'}`}>
        
        {/* Sentence Display (Colored) */}
        {currentSentence ? (
            <div className="text-center mb-8">
            <div className="text-3xl md:text-4xl font-serif mb-4 leading-relaxed tracking-wide min-h-[4rem] flex items-center justify-center">
                {renderColoredSentence()}
            </div>
            {/* Display Pinyin Dynamically */}
            <p className="text-lg text-indigo-300 font-mono mb-2">{currentPinyin}</p>
            <p className="text-slate-400 italic font-light font-sans text-sm">{currentSentence.translation[currentLang]}</p>
            </div>
        ) : (
            <div className="text-center py-12 text-slate-500">Select a speaker to begin.</div>
        )}

        {/* Visualization */}
        <div className="mb-6">
          <ToneCanvas 
            isRecording={isRecording}
            onDataProcessed={handleDataProcessed}
            referencePitch={currentSentence?.ref_f0_sequence || []}
            userPitchResult={userPitchResult}
            score={score}
          />
        </div>

        {/* Controls */}
        <div className="flex justify-center items-center space-x-6">
           <button 
             onClick={toggleRecording}
             disabled={!currentSentence}
             className={`p-4 rounded-full transition-all duration-300 flex items-center justify-center shadow-lg
               ${!currentSentence ? 'bg-slate-700 opacity-50 cursor-not-allowed' :
                 isRecording 
                 ? 'bg-red-500 hover:bg-red-600 text-white animate-pulse' 
                 : isCalibrationMode 
                   ? 'bg-green-600 hover:bg-green-500 text-white'
                   : 'bg-indigo-600 hover:bg-indigo-500 text-white hover:scale-110'}`}
           >
             {isRecording ? <Square size={32} fill="currentColor" /> : <Mic size={32} />}
           </button>
           
           {!isRecording && userPitchResult && (
             <button 
               onClick={nextSentence}
               className="p-4 rounded-full bg-slate-700 hover:bg-slate-600 text-slate-200 transition-all hover:scale-105 group"
             >
               <ChevronRight size={32} className="group-hover:translate-x-1 transition-transform" />
             </button>
           )}
        </div>

        {/* Detailed Feedback Section */}
        {userPitchResult && (
          <div className="mt-8 text-center animate-fade-in-up">
            
            {/* Score Badge */}
            <div className="inline-block px-6 py-3 bg-slate-900/50 rounded-xl border border-slate-700 mb-4">
               <div className="text-xs text-slate-500 uppercase tracking-wider mb-1">{ui.score}</div>
               <div className={`text-4xl font-bold ${score > 85 ? 'text-emerald-400' : score > 50 ? 'text-amber-400' : 'text-rose-400'}`}>
                 {score}
               </div>
            </div>

            {/* Error Diagnosis List */}
            {incorrectList.length > 0 && (
                <div className="bg-slate-900/40 rounded-lg p-4 border border-rose-900/30 mb-4">
                    <h3 className="text-rose-400 text-sm font-bold uppercase tracking-wider mb-3">Improvement Areas</h3>
                    <div className="flex flex-wrap justify-center gap-3">
                        {incorrectList.map((item, idx) => (
                            <div key={idx} className="bg-slate-800 rounded px-3 py-2 flex flex-col items-center border-l-2 border-rose-500">
                                <span className="text-xl text-white font-serif">{item.char}</span>
                                <span className="text-xs text-indigo-300 font-mono">{item.pinyin}</span>
                                <span className="text-[10px] text-rose-400 mt-1">{item.score}%</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
            
            <div className={`text-lg font-medium p-3 rounded-lg ${score > 85 ? 'text-emerald-300 bg-emerald-900/20' : 'text-orange-300 bg-orange-900/20'}`}>
              {feedback}
            </div>
          </div>
        )}

      </div>

      {/* Footer / Data Management */}
      <div className="mt-12 w-full flex flex-col items-center space-y-4">
          <div className="text-xs text-slate-600">
             {sentenceIndex + 1} / {speakerSentences.length}
          </div>
          
          <div className="flex space-x-4">
            <button 
                onClick={uploadDataToServer} 
                className="flex items-center text-xs text-white bg-indigo-600 hover:bg-indigo-500 transition-colors px-4 py-2 rounded-lg shadow-lg"
            >
                {isUploading ? 'Uploading...' : (
                    <>
                        <CloudUpload size={14} className="mr-2" />
                        Sync to Cloud
                    </>
                )}
            </button>
            <button 
                onClick={exportDataCSV} 
                className="flex items-center text-xs text-slate-400 hover:text-indigo-400 transition-colors bg-slate-800/50 px-4 py-2 rounded-lg hover:bg-slate-800"
            >
                <Download size={14} className="mr-2" />
                {ui.export}
            </button>
            <button 
                onClick={clearHistory} 
                className="flex items-center text-xs text-red-500/70 hover:text-red-400 transition-colors bg-slate-800/50 px-4 py-2 rounded-lg hover:bg-slate-800"
            >
                <Trash2 size={14} className="mr-2" />
                Clear
            </button>
          </div>

          <button 
            onClick={() => setIsCalibrationMode(!isCalibrationMode)} 
            className={`flex items-center text-xs px-3 py-1 rounded-full border transition-all
                ${isCalibrationMode 
                    ? 'border-green-500 text-green-400 bg-green-900/20' 
                    : 'border-transparent text-slate-700 hover:text-slate-500'}`}
          >
            <Wrench size={12} className="mr-2" />
            {isCalibrationMode ? 'Calibration Mode Active' : 'Teacher Calibration Mode'}
          </button>
      </div>

    </div>
  );
};

export default App;