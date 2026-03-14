import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Trophy, Activity, PlayCircle, RefreshCw, ChevronRight, Volume2, VolumeX } from 'lucide-react';

// --- Types & Constants ---
type Player = {
  name: string; batSkill: number; bowlSkill: number;
  runs: number; balls: number; fours: number; sixes: number; isOut: boolean; dismissal: string;
  oversBowled: number; ballsBowled: number; runsConceded: number; wickets: number;
};

type Team = { name: string; players: Player[]; };

const createPlayer = (name: string, batSkill: number, bowlSkill: number): Player => ({
  name, batSkill, bowlSkill, runs: 0, balls: 0, fours: 0, sixes: 0, isOut: false, dismissal: '',
  oversBowled: 0, ballsBowled: 0, runsConceded: 0, wickets: 0
});

const INDIA_ROSTER = [
  createPlayer('Rohit Sharma', 95, 20), createPlayer('Virat Kohli', 98, 15),
  createPlayer('KL Rahul', 90, 10), createPlayer('Suryakumar Yadav', 92, 10),
  createPlayer('Hardik Pandya', 85, 80), createPlayer('Ravindra Jadeja', 80, 85),
  createPlayer('Rishabh Pant', 88, 10), createPlayer('Jasprit Bumrah', 20, 98),
  createPlayer('Mohammed Shami', 15, 90), createPlayer('Kuldeep Yadav', 15, 88),
  createPlayer('Arshdeep Singh', 10, 85)
];

const AUS_ROSTER = [
  createPlayer('David Warner', 92, 10), createPlayer('Travis Head', 90, 20),
  createPlayer('Mitchell Marsh', 85, 75), createPlayer('Steve Smith', 95, 15),
  createPlayer('Glenn Maxwell', 88, 80), createPlayer('Marcus Stoinis', 82, 78),
  createPlayer('Matthew Wade', 80, 10), createPlayer('Pat Cummins', 40, 95),
  createPlayer('Mitchell Starc', 30, 92), createPlayer('Adam Zampa', 15, 90),
  createPlayer('Josh Hazlewood', 10, 90)
];

const SHOTS = ['Defensive', 'Drive', 'Lofted Shot', 'Pull Shot', 'Sweep'];
const DELIVERIES = ['Yorker', 'Bouncer', 'Good length', 'Full toss', 'Short ball'];

// --- Main Component ---
export default function App() {
  const [gameState, setGameState] = useState<'TOSS' | 'PLAYING' | 'INNINGS_BREAK' | 'MATCH_OVER'>('TOSS');
  const [teams, setTeams] = useState<Team[]>([{ name: 'India', players: INDIA_ROSTER }, { name: 'Australia', players: AUS_ROSTER }]);
  const [battingIdx, setBattingIdx] = useState(0);
  const [innings, setInnings] = useState<1 | 2>(1);
  const [score, setScore] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [balls, setBalls] = useState(0);
  const [target, setTarget] = useState(0);
  
  const [striker, setStriker] = useState(0);
  const [nonStriker, setNonStriker] = useState(1);
  const [bowler, setBowler] = useState(10);
  
  const [commentary, setCommentary] = useState<{id: number, text: string}[]>([]);
  const [tossMsg, setTossMsg] = useState('');
  
  // Audio state & refs
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const bgMusicRef = useRef<HTMLAudioElement>(null);
  const batHitRef = useRef<HTMLAudioElement>(null);
  const crowdCheerRef = useRef<HTMLAudioElement>(null);

  const toggleMusic = () => {
    if (bgMusicRef.current) {
      if (isMusicPlaying) {
        bgMusicRef.current.pause();
      } else {
        bgMusicRef.current.volume = 0.2;
        bgMusicRef.current.play().catch(e => console.log(e));
      }
      setIsMusicPlaying(!isMusicPlaying);
    }
  };
  
  // Canvas & Animation state
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ballPos, setBallPos] = useState({ x: 150, y: 50, active: false, hit: false, targetX: 150, targetY: 250 });
  const [deliveryType, setDeliveryType] = useState('');
  const [shotSelected, setShotSelected] = useState('');
  const [ballOutcome, setBallOutcome] = useState<number | 'W' | null>(null);
  
  const addCommentary = (text: string) => {
    setCommentary(prev => [{ id: Date.now() + Math.random(), text }, ...prev].slice(0, 5));
  };

  const latestState = useRef({ ballPos, gameState });
  useEffect(() => {
    latestState.current = { ballPos, gameState };
  }, [ballPos, gameState]);

  const bowlBallRef = useRef<() => void>(() => {});
  const playForcedShotRef = useRef<(shot: string, outcome: number) => void>(() => {});

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const { ballPos, gameState } = latestState.current;
      if (gameState !== 'PLAYING') return;

      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!ballPos.active) bowlBallRef.current();
      } else if (ballPos.active && !ballPos.hit) {
        const key = e.key.toLowerCase();
        if (key === 's') playForcedShotRef.current('Lofted Shot', 6);
        else if (key === 'f') playForcedShotRef.current('Drive', 4);
        else if (key === 'r') playForcedShotRef.current('Push', Math.random() > 0.5 ? 1 : 2);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToss = (choice: string) => {
    if (bgMusicRef.current && !isMusicPlaying) {
      bgMusicRef.current.volume = 0.2;
      bgMusicRef.current.play().catch(e => console.log(e));
      setIsMusicPlaying(true);
    }
    const won = Math.random() > 0.5;
    const userBats = won ? (Math.random() > 0.5) : (Math.random() < 0.5);
    setTossMsg(`India chose ${choice}. ${won ? 'India won' : 'Australia won'} the toss and chose to ${userBats ? 'Bat' : 'Bowl'}.`);
    setTimeout(() => {
      setBattingIdx(userBats ? 0 : 1);
      setGameState('PLAYING');
      addCommentary(`Match starts! ${userBats ? 'India' : 'Australia'} is batting first.`);
    }, 3000);
  };

  const startNextInnings = () => {
    setTarget(score + 1);
    setBattingIdx(1 - battingIdx);
    setInnings(2);
    setScore(0);
    setWickets(0);
    setBalls(0);
    setStriker(0);
    setNonStriker(1);
    setBowler(10);
    setGameState('PLAYING');
    addCommentary(`Innings 2 begins. Target is ${score + 1}.`);
  };

  const bowlBall = () => {
    if (ballPos.active) return;
    const del = DELIVERIES[Math.floor(Math.random() * DELIVERIES.length)];
    setDeliveryType(del);
    setShotSelected('');
    setBallOutcome(null);
    setBallPos({ x: 150, y: 50, active: true, hit: false, targetX: 150 + (Math.random() * 40 - 20), targetY: 250 });
    addCommentary(`${teams[1-battingIdx].players[bowler].name} bowls a ${del}...`);
  };

  const playForcedShot = (shotName: string, outcome: number) => {
    if (!ballPos.active || ballPos.hit) return;
    if (batHitRef.current) {
      batHitRef.current.currentTime = 0;
      batHitRef.current.play().catch(e => console.log(e));
    }
    setShotSelected(shotName);
    setBallOutcome(outcome);
    
    let tx = 150, ty = 250;
    if (outcome === 4 || outcome === 6) {
      tx = Math.random() > 0.5 ? 20 : 280;
      ty = Math.random() * 100 + 20;
    } else if (outcome === 1 || outcome === 2) {
      tx = 150 + (Math.random() * 100 - 50);
      ty = 150 + (Math.random() * 100 - 50);
    }
    
    setBallPos(prev => ({ ...prev, hit: true, targetX: tx, targetY: ty }));
  };

  useEffect(() => {
    bowlBallRef.current = bowlBall;
    playForcedShotRef.current = playForcedShot;
  });

  const playShot = (shot: string) => {
    if (!ballPos.active || ballPos.hit) return;
    if (batHitRef.current) {
      batHitRef.current.currentTime = 0;
      batHitRef.current.play().catch(e => console.log(e));
    }
    setShotSelected(shot);
    
    // Calculate outcome based on shot and delivery
    const batSkill = teams[battingIdx].players[striker].batSkill;
    const bowlSkill = teams[1-battingIdx].players[bowler].bowlSkill;
    
    let rand = Math.random() * 100;
    // Adjust based on skills
    rand += (batSkill - bowlSkill) * 0.2;
    
    let outcome: number | 'W' = 0;
    if (shot === 'Defensive') {
      outcome = rand > 10 ? 0 : (rand > 5 ? 1 : 'W');
    } else if (shot === 'Drive') {
      outcome = rand > 80 ? 4 : (rand > 40 ? 1 : (rand > 20 ? 2 : (rand > 5 ? 0 : 'W')));
    } else if (shot === 'Lofted Shot') {
      outcome = rand > 85 ? 6 : (rand > 70 ? 4 : (rand > 40 ? 2 : (rand > 15 ? 0 : 'W')));
    } else if (shot === 'Pull Shot') {
      outcome = rand > 80 ? 4 : (rand > 50 ? 1 : (rand > 10 ? 0 : 'W'));
    } else if (shot === 'Sweep') {
      outcome = rand > 75 ? 4 : (rand > 40 ? 1 : (rand > 10 ? 0 : 'W'));
    }

    setBallOutcome(outcome);
    
    // Set hit target based on outcome
    let tx = 150, ty = 250;
    if (outcome === 4 || outcome === 6) {
      tx = Math.random() > 0.5 ? 20 : 280;
      ty = Math.random() * 100 + 20;
    } else if (outcome === 1 || outcome === 2 || outcome === 3) {
      tx = 150 + (Math.random() * 100 - 50);
      ty = 150 + (Math.random() * 100 - 50);
    } else if (outcome === 'W') {
      tx = 150; ty = 250; // Stays at wicket or caught nearby
    }
    
    setBallPos(prev => ({ ...prev, hit: true, targetX: tx, targetY: ty }));
  };

  // Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      // Draw Field
      ctx.fillStyle = '#2E7D32'; // Grass
      ctx.fillRect(0, 0, 300, 400);
      
      // Draw 30 yard circle
      ctx.beginPath();
      ctx.arc(150, 200, 100, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.3)';
      ctx.setLineDash([5, 5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Draw Pitch
      ctx.fillStyle = '#D7CCC8';
      ctx.fillRect(120, 50, 60, 200);
      
      // Draw Creases
      ctx.strokeStyle = '#FFF';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(110, 70); ctx.lineTo(190, 70); ctx.stroke(); // Bowling crease
      ctx.beginPath(); ctx.moveTo(110, 230); ctx.lineTo(190, 230); ctx.stroke(); // Batting crease
      
      // Draw Wickets
      ctx.fillStyle = '#FFB300';
      for(let i=0; i<3; i++) {
        ctx.fillRect(140 + i*8, 45, 4, 10); // Top
        ctx.fillRect(140 + i*8, 245, 4, 10); // Bottom
      }

      // Draw Fielders (dots)
      ctx.fillStyle = '#1565C0';
      const fielderPositions = [[50, 100], [250, 100], [80, 200], [220, 200], [150, 300], [50, 300], [250, 300], [150, 10], [100, 50]];
      fielderPositions.forEach(([fx, fy]) => {
        ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI*2); ctx.fill();
      });

      // Draw Batsman & Bowler
      ctx.fillStyle = '#C62828';
      ctx.beginPath(); ctx.arc(150, 240, 6, 0, Math.PI*2); ctx.fill(); // Batsman
      ctx.beginPath(); ctx.arc(150, 40, 6, 0, Math.PI*2); ctx.fill(); // Bowler

      // Animate Ball
      if (ballPos.active) {
        ctx.fillStyle = '#FFF';
        ctx.beginPath();
        ctx.arc(ballPos.x, ballPos.y, 3, 0, Math.PI*2);
        ctx.fill();

        setBallPos(prev => {
          if (!prev.active) return prev;
          
          const dx = prev.targetX - prev.x;
          const dy = prev.targetY - prev.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          
          if (dist < 5) {
            if (!prev.hit && !shotSelected) {
              // Ball reached batsman, no shot played
              handleOutcome(0);
              return { ...prev, active: false };
            } else if (prev.hit) {
              // Ball reached destination after hit
              handleOutcome(ballOutcome!);
              return { ...prev, active: false };
            }
          }
          
          const speed = prev.hit ? 8 : 5;
          return {
            ...prev,
            x: prev.x + (dx/dist) * speed,
            y: prev.y + (dy/dist) * speed
          };
        });
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animationFrameId);
  }, [ballPos, shotSelected, ballOutcome]);

  const handleOutcome = (outcome: number | 'W') => {
    let currentTeams = [...teams];
    let batTeam = currentTeams[battingIdx];
    let bowlTeam = currentTeams[1-battingIdx];
    let strikerPlayer = batTeam.players[striker];
    let bowlerPlayer = bowlTeam.players[bowler];

    let runs = outcome === 'W' ? 0 : outcome;
    
    strikerPlayer.balls += 1;
    strikerPlayer.runs += runs;
    if (runs === 4) strikerPlayer.fours += 1;
    if (runs === 6) strikerPlayer.sixes += 1;
    
    bowlerPlayer.ballsBowled += 1;
    bowlerPlayer.runsConceded += runs;

    let newScore = score + runs;
    let newWickets = wickets;
    let newBalls = balls + 1;
    let newStriker = striker;
    let newNonStriker = nonStriker;

    if (outcome === 'W') {
      if (crowdCheerRef.current) {
        crowdCheerRef.current.currentTime = 0;
        crowdCheerRef.current.play().catch(e => console.log(e));
      }
      strikerPlayer.isOut = true;
      strikerPlayer.dismissal = 'Bowled';
      bowlerPlayer.wickets += 1;
      newWickets += 1;
      addCommentary(`OUT! ${strikerPlayer.name} is dismissed!`);
      
      if (newWickets < 10) {
        const nextBat = batTeam.players.findIndex((p, idx) => !p.isOut && p.balls === 0 && idx !== newStriker && idx !== newNonStriker);
        if (nextBat !== -1) newStriker = nextBat;
      }
    } else {
      if (runs === 4 || runs === 6) {
        if (crowdCheerRef.current) {
          crowdCheerRef.current.currentTime = 0;
          crowdCheerRef.current.play().catch(e => console.log(e));
        }
      }
      if (runs === 4) addCommentary(`FOUR! Great shot by ${strikerPlayer.name}!`);
      else if (runs === 6) addCommentary(`SIX! Massive hit by ${strikerPlayer.name}!`);
      else if (runs === 0) addCommentary(`Dot ball.`);
      else addCommentary(`${runs} run${runs > 1 ? 's' : ''} taken.`);

      if (runs === 1 || runs === 3) {
        newStriker = nonStriker;
        newNonStriker = striker;
      }
    }

    if (newBalls % 6 === 0) {
      const temp = newStriker;
      newStriker = newNonStriker;
      newNonStriker = temp;
      setBowler((bowler - 1 < 6) ? 10 : bowler - 1);
      addCommentary(`End of over ${newBalls/6}. Score: ${newScore}/${newWickets}`);
    }

    setScore(newScore);
    setWickets(newWickets);
    setBalls(newBalls);
    setStriker(newStriker);
    setNonStriker(newNonStriker);
    setTeams(currentTeams);

    checkMatchState(newScore, newWickets, newBalls);
  };

  const checkMatchState = (s: number, w: number, b: number) => {
    if (innings === 2 && s >= target) {
      setGameState('MATCH_OVER');
      setTossMsg(`${teams[battingIdx].name} won by ${10 - w} wickets!`);
      return;
    }
    if (w === 10 || b === 120) {
      if (innings === 1) {
        setGameState('INNINGS_BREAK');
      } else {
        setGameState('MATCH_OVER');
        if (s >= target) setTossMsg(`${teams[battingIdx].name} won by ${10 - w} wickets!`);
        else if (s === target - 1) setTossMsg('Match Tied!');
        else setTossMsg(`${teams[1-battingIdx].name} won by ${target - 1 - s} runs!`);
      }
    }
  };

  const formatOvers = (b: number) => `${Math.floor(b / 6)}.${b % 6}`;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 font-sans flex flex-col">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 p-4 flex justify-between items-center shadow-md z-10">
        <div className="flex items-center gap-2">
          <Trophy className="text-yellow-500 w-6 h-6" />
          <h1 className="text-xl font-bold tracking-wider uppercase">Cricket 07 Web</h1>
        </div>
        <div className="flex items-center gap-4">
          <button onClick={toggleMusic} className="p-2 bg-slate-800 hover:bg-slate-700 rounded-full transition-colors border border-slate-700 text-slate-300" title="Toggle Music">
            {isMusicPlaying ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          {gameState !== 'TOSS' && (
            <div className="hidden sm:flex gap-4 text-sm font-mono bg-slate-800 px-4 py-2 rounded-lg border border-slate-700">
              <div>{teams[0].name} vs {teams[1].name}</div>
              <div className="text-slate-400">|</div>
              <div>T20 Match</div>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row p-4 gap-4 max-w-7xl mx-auto w-full">
        
        {/* Left Column: Game Area */}
        <div className="flex-1 flex flex-col gap-4">
          
          {/* Scoreboard Broadcast Graphic */}
          {gameState !== 'TOSS' && (
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-xl border border-slate-700 overflow-hidden shadow-xl">
              <div className="flex items-stretch">
                <div className="bg-blue-600 px-6 py-4 flex flex-col justify-center items-center min-w-[120px]">
                  <span className="text-xs font-bold uppercase tracking-widest text-blue-200 mb-1">{teams[battingIdx].name}</span>
                  <div className="text-4xl font-black font-mono leading-none">{score}<span className="text-2xl text-blue-300">/{wickets}</span></div>
                </div>
                <div className="flex-1 p-4 flex justify-between items-center">
                  <div className="flex gap-6">
                    <div>
                      <div className="text-xs text-slate-400 uppercase">Overs</div>
                      <div className="text-2xl font-mono font-bold">{formatOvers(balls)}</div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-400 uppercase">CRR</div>
                      <div className="text-2xl font-mono font-bold">{balls === 0 ? '0.00' : ((score/balls)*6).toFixed(2)}</div>
                    </div>
                    {innings === 2 && (
                      <div>
                        <div className="text-xs text-yellow-500 uppercase">Target</div>
                        <div className="text-2xl font-mono font-bold text-yellow-400">{target}</div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
              
              {/* Current Players Strip */}
              <div className="bg-slate-950/50 px-4 py-2 flex justify-between text-sm border-t border-slate-800">
                <div className="flex gap-4">
                  <span className="font-bold text-white">{teams[battingIdx].players[striker].name}* <span className="font-mono text-slate-400 ml-1">{teams[battingIdx].players[striker].runs}({teams[battingIdx].players[striker].balls})</span></span>
                  <span className="text-slate-400">{teams[battingIdx].players[nonStriker].name} <span className="font-mono ml-1">{teams[battingIdx].players[nonStriker].runs}({teams[battingIdx].players[nonStriker].balls})</span></span>
                </div>
                <div className="flex gap-2 items-center">
                  <span className="text-slate-500 text-xs uppercase">Bowler:</span>
                  <span className="font-bold">{teams[1-battingIdx].players[bowler].name} <span className="font-mono text-slate-400 ml-1">{teams[1-battingIdx].players[bowler].wickets}-{teams[1-battingIdx].players[bowler].runsConceded}</span></span>
                </div>
              </div>
            </div>
          )}

          {/* Canvas Container */}
          <div className="bg-slate-900 rounded-xl border border-slate-700 p-4 flex justify-center items-center relative min-h-[450px] shadow-inner overflow-hidden">
            {gameState === 'TOSS' ? (
              <div className="text-center z-10">
                <h2 className="text-3xl font-black mb-6 uppercase tracking-widest text-yellow-500">Match Toss</h2>
                <div className="flex gap-4 justify-center">
                  <button onClick={() => handleToss('Heads')} className="px-8 py-3 bg-blue-600 hover:bg-blue-500 rounded font-bold uppercase tracking-wider transition-colors">Heads</button>
                  <button onClick={() => handleToss('Tails')} className="px-8 py-3 bg-slate-700 hover:bg-slate-600 rounded font-bold uppercase tracking-wider transition-colors">Tails</button>
                </div>
                {tossMsg && <p className="mt-6 text-xl text-emerald-400 font-medium animate-pulse">{tossMsg}</p>}
              </div>
            ) : gameState === 'INNINGS_BREAK' ? (
              <div className="text-center z-10">
                <h2 className="text-3xl font-black mb-4 uppercase text-yellow-500">Innings Break</h2>
                <p className="text-xl mb-6">Target for {teams[1-battingIdx].name} is <span className="font-bold text-2xl">{target}</span></p>
                <button onClick={startNextInnings} className="px-8 py-3 bg-blue-600 hover:bg-blue-500 rounded font-bold uppercase tracking-wider">Start 2nd Innings</button>
              </div>
            ) : gameState === 'MATCH_OVER' ? (
              <div className="text-center z-10">
                <h2 className="text-4xl font-black mb-4 uppercase text-yellow-500">Match Over</h2>
                <p className="text-2xl mb-8 font-bold">{tossMsg}</p>
                <button onClick={() => window.location.reload()} className="px-8 py-3 bg-blue-600 hover:bg-blue-500 rounded font-bold uppercase tracking-wider">Play Again</button>
              </div>
            ) : (
              <>
                <canvas ref={canvasRef} width={300} height={400} className="bg-[#2E7D32] rounded-lg shadow-2xl border-4 border-slate-800" />
                
                {/* Game Controls Overlay */}
                <div className="absolute bottom-4 left-0 right-0 flex flex-col items-center gap-4 px-4">
                  {!ballPos.active && (
                    <div className="flex flex-col items-center gap-2">
                      <button onClick={bowlBall} className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 rounded-full font-bold uppercase tracking-wider shadow-lg flex items-center gap-2 transition-transform active:scale-95">
                        <PlayCircle className="w-5 h-5" /> Bowl Next Ball
                      </button>
                      <span className="text-xs text-slate-300 bg-slate-900/80 px-3 py-1 rounded-full border border-slate-700">Or press <kbd className="font-mono text-yellow-400 font-bold">↑</kbd> to bowl</span>
                    </div>
                  )}
                  
                  {ballPos.active && !ballPos.hit && (
                    <div className="flex flex-col items-center gap-2 w-full max-w-md">
                      <div className="flex flex-wrap justify-center gap-2 bg-slate-900/80 p-3 rounded-xl backdrop-blur-sm border border-slate-700 w-full">
                        {SHOTS.map(shot => (
                          <button key={shot} onClick={() => playShot(shot)} className="px-3 py-2 bg-blue-600/80 hover:bg-blue-500 rounded text-sm font-bold transition-colors flex-1 min-w-[80px]">
                            {shot}
                          </button>
                        ))}
                      </div>
                      <div className="flex gap-3 text-xs text-slate-300 bg-slate-900/80 px-4 py-2 rounded-full border border-slate-700">
                        <span><kbd className="font-mono text-yellow-400 font-bold">S</kbd> = Six</span>
                        <span><kbd className="font-mono text-yellow-400 font-bold">F</kbd> = Four</span>
                        <span><kbd className="font-mono text-yellow-400 font-bold">R</kbd> = 1/2 Runs</span>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right Column: Stats & Commentary */}
        {gameState !== 'TOSS' && (
          <div className="w-full lg:w-80 flex flex-col gap-4">
            
            {/* Commentary Panel */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 flex flex-col h-64 overflow-hidden">
              <div className="bg-slate-800 px-4 py-2 font-bold text-sm uppercase tracking-wider border-b border-slate-700 flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" /> Live Commentary
              </div>
              <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3 custom-scrollbar">
                {commentary.map((c, i) => (
                  <div key={c.id} className={`text-sm ${i===0 ? 'text-white font-medium' : 'text-slate-400'}`}>
                    <span className="text-blue-400 mr-2">â</span>{c.text}
                  </div>
                ))}
              </div>
            </div>

            {/* Mini Scorecard */}
            <div className="bg-slate-900 rounded-xl border border-slate-800 flex-1 overflow-hidden flex flex-col">
              <div className="bg-slate-800 px-4 py-2 font-bold text-sm uppercase tracking-wider border-b border-slate-700">
                Batting Card
              </div>
              <div className="flex-1 overflow-y-auto p-0 custom-scrollbar">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-900/50 text-slate-400 sticky top-0">
                    <tr>
                      <th className="p-2 font-medium">Batter</th>
                      <th className="p-2 font-medium text-right">R</th>
                      <th className="p-2 font-medium text-right">B</th>
                      <th className="p-2 font-medium text-right">SR</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50">
                    {teams[battingIdx].players.filter(p => p.balls > 0 || p.isOut || teams[battingIdx].players.indexOf(p) === striker || teams[battingIdx].players.indexOf(p) === nonStriker).map((p, i) => (
                      <tr key={i} className={p.isOut ? 'text-slate-500' : 'text-slate-200'}>
                        <td className="p-2 truncate max-w-[120px]">
                          {p.name} {teams[battingIdx].players.indexOf(p) === striker ? '*' : ''}
                          {p.isOut && <div className="text-[10px] text-slate-600 truncate">{p.dismissal}</div>}
                        </td>
                        <td className="p-2 text-right font-mono font-bold">{p.runs}</td>
                        <td className="p-2 text-right font-mono">{p.balls}</td>
                        <td className="p-2 text-right font-mono">{p.balls > 0 ? ((p.runs/p.balls)*100).toFixed(0) : '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}
      </main>

      {/* Audio Elements */}
      <audio ref={bgMusicRef} loop src="https://www.soundhelix.com/examples/mp3/SoundHelix-Song-9.mp3" preload="auto" />
      <audio ref={batHitRef} src="https://actions.google.com/sounds/v1/sports/baseball_bat_hit_ball.ogg" preload="auto" />
      <audio ref={crowdCheerRef} src="https://actions.google.com/sounds/v1/crowds/crowd_cheer.ogg" preload="auto" />
    </div>
  );
}
