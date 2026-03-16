/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Zap, Star, Rocket, ChevronLeft, ChevronRight, Volume2, RefreshCw, Share2, X, Mic, MicOff } from 'lucide-react';
import { JOLLY_PHONICS_GROUPS, PHONETIC_SOUNDS } from './constants';
import { QRCodeSVG } from 'qrcode.react';

// --- Types ---
interface WordState {
  groupIndex: number;
  wordIndex: number;
  attempts: number;
  completedWords: number;
}

export default function App() {
  const [groupIndex, setGroupIndex] = useState(0);
  const [wordIndex, setWordIndex] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [completedWords, setCompletedWords] = useState(0);
  const [activePhonemeIndex, setActivePhonemeIndex] = useState<number | null>(null);
  const [isBlending, setIsBlending] = useState(false);
  const [stars, setStars] = useState<React.ReactElement[]>([]);
  const [showShare, setShowShare] = useState(false);
  const [hasBlendedOnce, setHasBlendedOnce] = useState(false);
  const [view, setView] = useState<'welcome' | 'game' | 'sounds'>('welcome');

  const sharedUrl = "https://ais-pre-lk7kfe2a2ondry3qpvcnua-643505569069.europe-west2.run.app";

  // --- Bowie Riff ---
  const playBowieRiff = () => {
    const AudioContext = (window as any).AudioContext || (window as any).webkitAudioContext;
    if (!AudioContext) return;
    
    const ctx = new AudioContext();
    const now = ctx.currentTime;
    
    const playNote = (freq: number, start: number, duration: number, type: OscillatorType = 'sawtooth') => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      
      gain.gain.setValueAtTime(0.15, start);
      gain.gain.exponentialRampToValueAtTime(0.01, start + duration);
      
      osc.connect(gain);
      gain.connect(ctx.destination);
      
      osc.start(start);
      osc.stop(start + duration);
    };

    // A simple energetic rock riff
    const riff = [
      { f: 220, d: 0.15 }, // A3
      { f: 220, d: 0.15 },
      { f: 293.66, d: 0.15 }, // D4
      { f: 329.63, d: 0.3 }, // E4
      { f: 220, d: 0.5 }, // A3
    ];

    let time = now;
    riff.forEach(note => {
      playNote(note.f, time, note.d);
      time += note.d + 0.05;
    });
  };

  const completeWord = (word: string, wasSuccess: boolean) => {
    setFeedback(wasSuccess ? 'CORRECT' : 'FAILED');
    setAttempts(3);
    
    if (wasSuccess) {
      speak('Well done!', 1.0);
      setTimeout(() => speak(word, 1.0), 1000);
    } else {
      speak("I'm sorry, that's a tricky one! The word is " + word, 1.0);
    }

    const newCount = completedWords + 1;
    setCompletedWords(newCount);

    if (newCount > 0 && newCount % 5 === 0) {
      setTimeout(() => {
        speak("You are a superstar! Keep going!", 1.0);
        playBowieRiff();
      }, wasSuccess ? 2500 : 3500);
    }
  };

  const currentGroup = JOLLY_PHONICS_GROUPS[groupIndex];
  const currentWord = currentGroup.words[wordIndex];
  
  // Improved phoneme splitting to handle digraphs (e.g., 'sh', 'ai')
  const getPhonemes = (word: string): string[] => {
    const result: string[] = [];
    let i = 0;
    // Sort sounds by length descending to match longest digraphs first
    const allSounds = [...currentGroup.sounds].sort((a, b) => b.length - a.length);
    
    while (i < word.length) {
      let matched = false;
      for (const sound of allSounds) {
        if (word.slice(i).startsWith(sound)) {
          result.push(sound);
          i += sound.length;
          matched = true;
          break;
        }
      }
      if (!matched) {
        result.push(word[i]);
        i++;
      }
    }
    return result;
  };

  const phonemes = getPhonemes(currentWord);

  // --- Speech Synthesis ---
  const speak = useCallback((text: string, rate: number = 1) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = rate;
    utterance.pitch = 1.2; // Slightly higher pitch for kids
    utterance.lang = 'en-GB'; // Jolly Phonics is British
    window.speechSynthesis.speak(utterance);
  }, []);

  const playPhoneme = (char: string, index: number) => {
    setActivePhonemeIndex(index);
    const phoneticSound = PHONETIC_SOUNDS[char.toLowerCase()] || char;
    speak(phoneticSound, 0.5);
    setTimeout(() => setActivePhonemeIndex(null), 500);
  };

  const [isListening, setIsListening] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // --- Speech Recognition Setup ---
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-GB';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript.toLowerCase().trim();
        console.log('Recognized:', transcript);
        
        // More flexible matching for accents: check if transcript equals or contains the word
        const isMatch = transcript === currentWord.toLowerCase() || 
                        transcript.includes(currentWord.toLowerCase()) ||
                        (currentWord.toLowerCase() === 'sat' && (transcript === 'set' || transcript === 'sit')); // Common accent variations for 'sat'

        if (isMatch) {
          completeWord(currentWord, true);
        } else {
          setFeedback('TRY_AGAIN');
          const nextAttempt = attempts + 1;
          setAttempts(nextAttempt);
          
          if (nextAttempt >= 3) {
            completeWord(currentWord, false);
          } else {
            speak('Try again!', 1.0);
          }
        }
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
        setFeedback('TRY_AGAIN');
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, [currentWord, attempts, speak]);

  const startListening = () => {
    if (isBlending) return; // Don't allow listening while sounding out letters
    if (recognitionRef.current && !isListening) {
      setIsListening(true);
      setFeedback('LISTENING');
      try {
        recognitionRef.current.start();
      } catch (e) {
        console.error('Recognition error:', e);
        setIsListening(false);
      }
    }
  };

  const playBlendedWord = async () => {
    if (feedback === 'CORRECT') return;
    setIsBlending(true);
    setHasBlendedOnce(true);
    
    // Play individual sounds in succession
    for (let i = 0; i < phonemes.length; i++) {
      setActivePhonemeIndex(i);
      const phoneticSound = PHONETIC_SOUNDS[phonemes[i].toLowerCase()] || phonemes[i];
      speak(phoneticSound, 0.5);
      await new Promise(resolve => setTimeout(resolve, 600));
    }
    
    setActivePhonemeIndex(null);
    setIsBlending(false);

    // After blending sounds, increment attempts
    if (attempts < 3) {
      const nextAttempt = attempts + 1;
      setAttempts(nextAttempt);
      
      if (nextAttempt >= 3) {
        // On the 3rd attempt, if they still haven't got it, the app says it
        completeWord(currentWord, false);
      }
    }
  };

  // --- Swipe/Mouse Detection ---
  const swipeRef = useRef<HTMLDivElement>(null);
  const isTracking = useRef(false);
  const touchedIndices = useRef<Set<number>>(new Set());

  const startTracking = (clientX: number) => {
    isTracking.current = true;
    touchedIndices.current.clear();
  };

  const moveTracking = (clientX: number) => {
    if (!isTracking.current) return;

    if (swipeRef.current) {
      const rect = swipeRef.current.getBoundingClientRect();
      const relativeX = clientX - rect.left;
      const slotWidth = rect.width / phonemes.length;
      const index = Math.floor(relativeX / slotWidth);

      if (index >= 0 && index < phonemes.length && !touchedIndices.current.has(index)) {
        touchedIndices.current.add(index);
      }
    }
  };

  const endTracking = () => {
    if (isTracking.current && touchedIndices.current.size === phonemes.length) {
      playBlendedWord();
    }
    isTracking.current = false;
    touchedIndices.current.clear();
  };

  // --- Navigation ---
  const nextWord = () => {
    if (wordIndex < currentGroup.words.length - 1) {
      setWordIndex(wordIndex + 1);
    } else if (groupIndex < JOLLY_PHONICS_GROUPS.length - 1) {
      setGroupIndex(groupIndex + 1);
      setWordIndex(0);
    }
    setAttempts(0);
    setFeedback(null);
    setHasBlendedOnce(false);
  };

  const prevWord = () => {
    if (wordIndex > 0) {
      setWordIndex(wordIndex - 1);
    } else if (groupIndex > 0) {
      setGroupIndex(groupIndex - 1);
      setWordIndex(JOLLY_PHONICS_GROUPS[groupIndex - 1].words.length - 1);
    }
    setAttempts(0);
    setFeedback(null);
    setHasBlendedOnce(false);
  };

  // --- Background Stars ---
  useEffect(() => {
    const newStars = Array.from({ length: 50 }).map((_, i) => (
      <div
        key={i}
        className="star"
        style={{
          top: `${Math.random() * 100}%`,
          left: `${Math.random() * 100}%`,
          width: `${Math.random() * 3 + 1}px`,
          height: `${Math.random() * 3 + 1}px`,
          '--duration': `${Math.random() * 3 + 2}s`,
        } as React.CSSProperties}
      />
    ));
    setStars(newStars);
  }, []);

  if (view === 'welcome') {
    return (
      <div className="relative min-h-screen flex flex-col items-center justify-center p-6 overflow-hidden select-none bg-[#050505]">
        <div className="absolute inset-0 z-0 pointer-events-none">
          {stars}
        </div>
        
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="z-10 bg-[#151619] border border-white/10 rounded-3xl p-8 w-full max-w-md flex flex-col items-center gap-8 relative shadow-2xl"
        >
          <div className="w-24 h-24 bg-orange-500 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(249,115,22,0.5)]">
            <Rocket size={48} className="text-white" />
          </div>

          <div className="space-y-4 text-center">
            <h1 className="font-display font-bold text-4xl tracking-tight">Jolly Phonics</h1>
            <p className="text-white/80 leading-relaxed text-lg">
              Help your child master reading with our interactive phonics app! Simply swipe across the letters to hear their phonetic sounds. After exploring the sounds, tap the microphone to let your child say the word aloud—the app will listen and cheer them on as they learn!
            </p>
          </div>

          <div className="flex flex-col gap-4 w-full">
            <button 
              onClick={() => setView('game')}
              className="w-full py-5 bg-orange-500 hover:bg-orange-400 text-white rounded-2xl font-bold text-xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-3"
            >
              <Zap size={24} />
              Start Phonics Game
            </button>
            
            <button 
              onClick={() => setView('sounds')}
              className="w-full py-5 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-2xl font-bold text-xl transition-all active:scale-95 flex items-center justify-center gap-3"
            >
              <Volume2 size={24} />
              Phonetic Alphabet
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (view === 'sounds') {
    // Get unique sounds in order of appearance in groups
    const allSounds: string[] = [];
    JOLLY_PHONICS_GROUPS.forEach(g => {
      g.sounds.forEach(s => {
        if (!allSounds.includes(s)) {
          allSounds.push(s);
        }
      });
    });
    
    return (
      <div className="relative h-screen flex flex-col items-center p-6 overflow-hidden select-none bg-[#050505]">
        <div className="absolute inset-0 z-0 pointer-events-none">
          {stars}
        </div>

        <header className="z-10 w-full max-w-4xl flex items-center justify-between mb-8 shrink-0">
          <button 
            onClick={() => setView('welcome')}
            className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20 transition-all"
          >
            <ChevronLeft size={24} />
          </button>
          <h2 className="font-display font-bold text-2xl tracking-tight text-orange-500">Phonetic Alphabet</h2>
          <div className="w-12" /> {/* Spacer */}
        </header>

        <main className="z-10 w-full max-w-4xl grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-4 overflow-y-auto min-h-0 pb-32 pr-2 custom-scrollbar">
          {allSounds.map((sound) => (
            <motion.button
              key={sound}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => {
                const phonetic = PHONETIC_SOUNDS[sound.toLowerCase()] || sound;
                speak(phonetic, 0.5);
              }}
              className="aspect-square bg-white/5 border border-white/10 rounded-2xl flex flex-col items-center justify-center gap-2 hover:bg-white/10 transition-all"
            >
              <span className="text-4xl font-display font-bold uppercase">{sound}</span>
              <Volume2 size={16} className="text-orange-500 opacity-60" />
            </motion.button>
          ))}
        </main>

        <footer className="fixed bottom-8 z-20">
          <button 
            onClick={() => setView('game')}
            className="px-8 py-4 bg-orange-500 text-white rounded-full font-bold text-lg shadow-xl flex items-center gap-2 active:scale-95 transition-transform"
          >
            <Zap size={20} />
            Go to Game
          </button>
        </footer>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-between p-6 overflow-hidden select-none touch-none">
      {/* Background */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        {stars}
      </div>

      {/* Header / Progress */}
      <header className="z-10 w-full max-w-md flex flex-col items-center gap-4">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center gap-2">
            <button 
              onClick={() => setView('welcome')}
              className="p-2 rounded-full bg-white/10 text-white/60 hover:bg-white/20 transition-all mr-2"
            >
              <ChevronLeft size={20} />
            </button>
            <Rocket className="text-orange-500" size={24} />
            <span className="font-display font-bold text-xl tracking-wider">GROUP {groupIndex + 1}</span>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setShowShare(true)}
              className="p-2 rounded-full bg-white/10 text-white/60 hover:bg-white/20 transition-all"
            >
              <Share2 size={20} />
            </button>
            <div className="flex gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <Zap
                  key={i}
                  className={`lightning-bolt transition-all duration-500 ${i < (completedWords % 5) ? 'opacity-100 scale-110' : 'opacity-20 scale-90'}`}
                />
              ))}
            </div>
          </div>
        </div>
        
        {/* Group Selector */}
        <div className="flex gap-2 overflow-x-auto pb-2 w-full no-scrollbar">
          {JOLLY_PHONICS_GROUPS.map((g, i) => (
            <button
              key={g.id}
              onClick={() => { setGroupIndex(i); setWordIndex(0); setAttempts(0); }}
              className={`px-4 py-2 rounded-full font-display text-sm whitespace-nowrap transition-all ${
                groupIndex === i 
                ? 'bg-orange-500 text-white shadow-[0_0_15px_rgba(249,115,22,0.5)]' 
                : 'bg-white/10 text-white/60 hover:bg-white/20'
              }`}
            >
              {g.sounds.join(' ')}
            </button>
          ))}
        </div>
      </header>

      {/* Main Blending Area */}
      <main className="z-10 flex flex-col items-center gap-12 w-full max-w-lg">
        <div 
          ref={swipeRef}
          className="relative flex gap-4 md:gap-8 cursor-pointer"
          onTouchStart={(e) => startTracking(e.touches[0].clientX)}
          onTouchMove={(e) => moveTracking(e.touches[0].clientX)}
          onTouchEnd={endTracking}
          onMouseDown={(e) => startTracking(e.clientX)}
          onMouseMove={(e) => moveTracking(e.clientX)}
          onMouseUp={endTracking}
          onMouseLeave={endTracking}
        >
          <AnimatePresence mode="wait">
            <motion.div 
              key={currentWord}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="flex gap-4 md:gap-8"
            >
              {phonemes.map((char, i) => (
                <div key={`${currentWord}-${i}`} className="flex flex-col items-center gap-6">
                  <motion.div
                    animate={{
                      scale: activePhonemeIndex === i ? 1.2 : 1,
                      color: activePhonemeIndex === i ? '#F97316' : '#FFFFFF'
                    }}
                    className="w-24 h-32 md:w-32 md:h-40 bg-white/5 border-2 border-white/10 rounded-2xl flex items-center justify-center text-6xl md:text-8xl font-display font-bold uppercase"
                  >
                    {char}
                  </motion.div>
                  
                  {/* Sound Dot */}
                  <button
                    onClick={() => playPhoneme(char, i)}
                    className={`sound-dot ${activePhonemeIndex === i ? 'active' : ''}`}
                  >
                    <Volume2 size={20} className={activePhonemeIndex === i ? 'text-white' : 'text-orange-500'} />
                  </button>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>

          {/* Swipe Overlay Hint */}
          <div className="absolute -bottom-16 left-0 right-0 flex flex-col items-center gap-2 opacity-40">
            <div className="w-full h-1 bg-white/10 rounded-full overflow-hidden">
              <motion.div 
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-1/3 h-full bg-orange-500/50"
              />
            </div>
            <span className="text-[10px] uppercase tracking-[0.2em] font-bold">Swipe to Blend</span>
          </div>
        </div>

        {/* Feedback Area */}
        <div className="h-32 flex flex-col items-center justify-center gap-4">
          {feedback !== 'CORRECT' && feedback !== 'FAILED' && (
            <motion.button
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={startListening}
              disabled={isListening || isBlending}
              className={`flex flex-col items-center gap-2 transition-all ${isListening ? 'text-orange-500' : (isBlending ? 'text-white/20' : 'text-white/60 hover:text-white')}`}
            >
              <div className={`w-16 h-16 rounded-full border-2 flex items-center justify-center transition-all ${isListening ? 'bg-orange-500 border-orange-400 shadow-[0_0_20px_rgba(249,115,22,0.6)]' : 'bg-white/5 border-white/10'}`}>
                {isListening ? <Mic size={32} className="animate-pulse" /> : <Mic size={32} />}
              </div>
              <span className="text-[10px] uppercase font-bold tracking-widest">
                {isListening ? 'Listening...' : (isBlending ? 'Wait...' : 'Say the Word')}
              </span>
            </motion.button>
          )}

          {!isListening && feedback === 'TRY_AGAIN' && (
            <motion.p 
              initial={{ opacity: 0 }} 
              animate={{ opacity: 1 }} 
              className="text-red-400 font-display font-medium tracking-wide"
            >
              Not quite! Try blending again. ({3 - attempts} more to hear the word)
            </motion.p>
          )}

          {!isListening && feedback === 'CORRECT' && (
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="flex items-center gap-2 text-green-400 font-display font-bold text-2xl">
                <Star fill="currentColor" />
                <span>GREAT JOB!</span>
                <Star fill="currentColor" />
              </div>
              <button 
                onClick={nextWord}
                className="px-6 py-2 bg-green-500 text-white rounded-full font-bold text-sm uppercase tracking-wider shadow-lg"
              >
                Next Word
              </button>
            </motion.div>
          )}

          {!isListening && feedback === 'FAILED' && (
            <motion.div 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex flex-col items-center gap-4"
            >
              <div className="flex items-center gap-2 text-orange-400 font-display font-medium text-lg text-center px-4">
                <span>Tricky one! Let's try the next one.</span>
              </div>
              <button 
                onClick={nextWord}
                className="px-6 py-2 bg-orange-500 text-white rounded-full font-bold text-sm uppercase tracking-wider shadow-lg"
              >
                Next Word
              </button>
            </motion.div>
          )}

          {!isListening && !feedback && !hasBlendedOnce && (
            <p className="text-white/40 text-sm">Swipe the letters to blend</p>
          )}
        </div>
      </main>

      {/* Footer Controls */}
      <footer className="z-10 w-full max-w-md flex items-center justify-between pb-8">
        <button
          onClick={prevWord}
          className="w-16 h-16 rounded-full bg-white/5 border-2 border-white/10 flex items-center justify-center text-white/60 hover:bg-white/10 active:scale-95 transition-all"
        >
          <ChevronLeft size={32} />
        </button>

        <button
          onClick={() => { setAttempts(0); setFeedback(null); speak(currentWord, 1.0); }}
          className="flex flex-col items-center gap-1 text-white/40 hover:text-white/80 transition-colors"
        >
          <RefreshCw size={24} />
          <span className="text-[10px] uppercase font-bold tracking-widest">Repeat</span>
        </button>

        <button
          onClick={nextWord}
          className="w-16 h-16 rounded-full bg-orange-500 flex items-center justify-center text-white shadow-[0_0_20px_rgba(249,115,22,0.4)] hover:bg-orange-400 active:scale-95 transition-all"
        >
          <ChevronRight size={32} />
        </button>
      </footer>

      {/* Share Modal */}
      <AnimatePresence>
        {showShare && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-black/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-[#151619] border border-white/10 rounded-3xl p-8 w-full max-w-sm flex flex-col items-center gap-6 relative"
            >
              <button 
                onClick={() => setShowShare(false)}
                className="absolute top-4 right-4 p-2 text-white/40 hover:text-white"
              >
                <X size={24} />
              </button>

              <h3 className="font-display font-bold text-xl tracking-tight">Send to Phone</h3>
              
              <div className="bg-white p-4 rounded-2xl">
                <QRCodeSVG value={sharedUrl} size={200} />
              </div>

              <div className="flex flex-col items-center gap-2 w-full">
                <p className="text-xs text-white/40 uppercase tracking-widest font-bold">Or copy link</p>
                <div className="bg-white/5 border border-white/10 rounded-xl p-3 w-full flex items-center justify-between gap-2">
                  <span className="text-xs truncate text-white/60">{sharedUrl}</span>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(sharedUrl);
                      alert('Link copied!');
                    }}
                    className="text-[10px] bg-orange-500 px-2 py-1 rounded-md font-bold uppercase"
                  >
                    Copy
                  </button>
                </div>
              </div>

              <p className="text-center text-sm text-white/60">
                Scan this code with your phone's camera to open the app instantly.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile-only touch hint */}
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(249, 115, 22, 0.3);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(249, 115, 22, 0.5);
        }
      `}</style>
    </div>
  );
}
