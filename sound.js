// Gaza Streets Board Game Sound & Speech Engine
// Synthesizes sound effects using Web Audio API and handles Arabic announcements using Web Speech API

class GazaSoundEngine {
    constructor() {
        this.ctx = null;
        this.speechEnabled = true;
        this.sfxEnabled = true;
        this.arabicVoice = null;

        // Initialize speech synthesis voices
        if (typeof window !== 'undefined' && window.speechSynthesis) {
            window.speechSynthesis.onvoiceschanged = () => {
                this.loadArabicVoice();
            };
            this.loadArabicVoice();
        }
    }

    initCtx() {
        if (!this.ctx) {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (AudioContextClass) {
                this.ctx = new AudioContextClass();
            }
        }
        if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    loadArabicVoice() {
        if (!window.speechSynthesis) return;
        const voices = window.speechSynthesis.getVoices();
        // Look for Arabic voices (e.g., ar-EG, ar-SA, ar-AE)
        this.arabicVoice = voices.find(v => v.lang.startsWith('ar')) || null;
    }

    // Speech Synthesis for Arabic Voice Guide
    speak(text) {
        if (!this.speechEnabled || !window.speechSynthesis) return;
        
        // Stop any current speaking
        window.speechSynthesis.cancel();

        const utterance = new SpeechSynthesisUtterance(text);
        if (this.arabicVoice) {
            utterance.voice = this.arabicVoice;
        }
        utterance.lang = 'ar-SA';
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }

    // Synthesized Sound Effects
    playDiceRoll() {
        if (!this.sfxEnabled) return;
        this.initCtx();
        if (!this.ctx) return;

        const duration = 0.5;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, this.ctx.currentTime);
        // Frequency modulation for rolling roll effect
        osc.frequency.exponentialRampToValueAtTime(40, this.ctx.currentTime + duration);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(300, this.ctx.currentTime);
        filter.Q.setValueAtTime(5, this.ctx.currentTime);

        gainNode.gain.setValueAtTime(0.4, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playCashRegister() {
        if (!this.sfxEnabled) return;
        this.initCtx();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        
        // Ring 1 (Chime)
        const osc1 = this.ctx.createOscillator();
        const gain1 = this.ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(987.77, now); // B5
        osc1.frequency.setValueAtTime(1318.51, now + 0.08); // E6
        gain1.gain.setValueAtTime(0.3, now);
        gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.4);
        
        osc1.connect(gain1);
        gain1.connect(this.ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.4);

        // Ring 2 (Metallic coin sound)
        const osc2 = this.ctx.createOscillator();
        const gain2 = this.ctx.createGain();
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(1500, now);
        gain2.gain.setValueAtTime(0.08, now);
        gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
        
        osc2.connect(gain2);
        gain2.connect(this.ctx.destination);
        osc2.start(now);
        osc2.stop(now + 0.15);
    }

    playUpgrade() {
        if (!this.sfxEnabled) return;
        this.initCtx();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 (Ascending Arpeggio)
        
        notes.forEach((freq, index) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + index * 0.1);
            
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.2, now + index * 0.1 + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.01, now + index * 0.1 + 0.3);
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            
            osc.start(now + index * 0.1);
            osc.stop(now + index * 0.1 + 0.3);
        });
    }

    playJail() {
        if (!this.sfxEnabled) return;
        this.initCtx();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const duration = 0.6;
        
        // Low brassy alarm sound
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc1.type = 'sawtooth';
        osc2.type = 'sawtooth';
        
        osc1.frequency.setValueAtTime(95, now);
        osc2.frequency.setValueAtTime(97, now); // Detuned for detuned fat sound
        
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.linearRampToValueAtTime(0.3, now + duration - 0.1);
        gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration);
        
        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + duration);
        osc2.stop(now + duration);
    }

    playCardFlip() {
        if (!this.sfxEnabled) return;
        this.initCtx();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const duration = 0.25;
        
        // White noise-like soft friction sound
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1000, now);
        filter.frequency.exponentialRampToValueAtTime(150, now + duration);
        filter.Q.setValueAtTime(2.0, now);
        
        const gainNode = this.ctx.createGain();
        gainNode.gain.setValueAtTime(0.15, now);
        gainNode.gain.exponentialRampToValueAtTime(0.005, now + duration);
        
        noise.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        noise.start(now);
        noise.stop(now + duration);
    }

    playVictory() {
        if (!this.sfxEnabled) return;
        this.initCtx();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        // Triumph major chord
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // Full C-major chord
        
        notes.forEach((freq, idx) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = (idx % 2 === 0) ? 'sine' : 'triangle';
            osc.frequency.setValueAtTime(freq, now + idx * 0.05);
            
            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.15, now + idx * 0.05 + 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            
            osc.start(now);
            osc.stop(now + 1.2);
        });
    }

    playBankruptcy() {
        if (!this.sfxEnabled) return;
        this.initCtx();
        if (!this.ctx) return;

        const now = this.ctx.currentTime;
        const duration = 0.8;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, now); // A3
        osc.frequency.linearRampToValueAtTime(110, now + duration); // Down an octave
        
        gain.gain.setValueAtTime(0.2, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + duration);
        
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start(now);
        osc.stop(now + duration);
    }
}

// Export sound engine instance globally
const sounds = new GazaSoundEngine();
window.gazaSounds = sounds;
