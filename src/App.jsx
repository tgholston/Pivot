import React, { useState, useEffect, useMemo } from 'react';
import { 
  Activity, Dumbbell, Heart, ShieldCheck, Baby, LayoutDashboard, Zap, Check, 
  Quote, Play, Info, X, Flame, Stethoscope, Calendar as CalendarIcon, Watch, 
  CornerUpRight, ArrowRight, ShoppingBag, ExternalLink, User, LogOut, MapPin, 
  Sun, Backpack, Filter, ClipboardList, Save, TrendingUp, BarChart2, RotateCcw,
  Target, ChevronDown
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell } from 'recharts';

/**
 * --- 1. UTILITIES & STORAGE ---
 */
const StorageService = {
  save: (key, data) => {
    try { if (typeof window !== 'undefined') localStorage.setItem(key, JSON.stringify(data)); } catch (e) {}
  },
  get: (key) => {
    try { if (typeof window !== 'undefined') return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; }
  }
};

// Weight Calculator Logic
const getSuggestedWeight = (exerciseName, reps, prs) => {
  // Normalize name to match PR keys (simple matching)
  const key = Object.keys(prs).find(k => exerciseName.toLowerCase().includes(k));
  if (!key) return null;

  const max = prs[key];
  if (!max) return null;

  // Percentage based on rep range (Holistic approximation)
  let percentage = 0.70; // Default hypertrophy
  if (reps <= 5) percentage = 0.85; // Strength
  else if (reps <= 8) percentage = 0.75; // Hybrid
  else if (reps >= 15) percentage = 0.50; // Endurance

  // Round to nearest 5
  return Math.round((max * percentage) / 5) * 5;
};

// --- 2. DATASETS ---

const QUOTES = [
  "Movement is medicine.",
  "Small hinges swing big doors.",
  "Discipline equals freedom.",
  "Adaptability is the highest form of strength.",
  "Training is about stimulating, not annihilating."
];

const INTEGRATIONS_DB = [
  { id: 'apple', name: 'Apple Health', icon: Activity, desc: 'Biometrics & HRV', color: 'bg-red-500' },
  { id: 'strava', name: 'Strava', icon: MapPin, desc: 'Performance Data', color: 'bg-orange-500' },
  { id: 'garmin', name: 'Garmin', icon: Watch, desc: 'Training Load', color: 'bg-blue-500' },
  { id: 'oura', name: 'Oura', icon: Heart, desc: 'Sleep & Readiness', color: 'bg-stone-800' },
  { id: 'calendar', name: 'Calendar', icon: CalendarIcon, desc: 'Schedule Sync', color: 'bg-indigo-500' },
];

const AFFILIATE_PRODUCTS = {
  bands: { id: 'B07C7S4K6N', name: 'Travel Bands', price: '$12.99', reason: 'Hotel Mode Essential' },
  kettlebell: { id: 'B0014W1Z40', name: 'Adjustable KB', price: '$45.00', reason: 'Home Gym Staple' },
  mat: { id: 'B004RJELFM', name: 'Yoga Mat', price: '$25.00', reason: 'Mobility Work' },
  roller: { id: 'B00KAEJ3V8', name: 'Foam Roller', price: '$18.50', reason: 'Recovery Tool' },
  ruck: { id: 'B07R8J5W6X', name: 'Ruck Plate', price: '$45.00', reason: 'Zone 2 Training' }
};

const EXERCISE_DB = {
  'Squat': { 
    type: 'Compound', 
    swaps: [
      { trigger: 'low_back_pain', name: 'Goblet Squat', note: 'Spine Neutral', why: 'Front loading acts as a counterbalance, reducing lumbar shear.' },
      { trigger: 'knee_pain', name: 'Box Squat', note: 'Vertical Shins', why: 'Shifts load to hips/glutes, sparing knees.' },
      { trigger: 'hotel_mode', name: 'DB Split Squat', note: 'Unilateral Load', why: 'High intensity with lighter hotel weights.' },
      { trigger: 'bodyweight_only', name: 'Air Squat Jumps', note: 'Power Pivot', why: 'Explosive movement with zero equipment.' }
    ]
  },
  'Deadlift': { 
    type: 'Compound', 
    swaps: [
      { trigger: 'low_back_pain', name: 'Chest Supported Row', note: 'Zero Axial Load', why: 'Trains the back muscles without any axial loading on the spine.' },
      { trigger: 'kettlebell_only', name: 'KB Swing', note: 'Dynamic Hinge', why: 'Ballistic hinge pattern.' },
      { trigger: 'bodyweight_only', name: 'Glute Bridges', note: 'Floor Pivot', why: 'Posterior chain isolation.' }
    ]
  },
  'Bench Press': { 
    type: 'Compound', 
    swaps: [
      { trigger: 'shoulder_pain', name: 'Neutral Grip DB Press', note: 'Cuff Safe', why: 'Opens subacromial space.' },
      { trigger: 'hotel_mode', name: 'DB Floor Press', note: 'Floor Pivot', why: 'Limits range of motion for safety.' },
      { trigger: 'bodyweight_only', name: 'Push Ups', note: 'Bodyweight Standard', why: 'Classic horizontal push.' }
    ]
  },
  'Overhead Press': { 
    type: 'Compound', 
    swaps: [
      { trigger: 'shoulder_pain', name: 'Landmine Press', note: 'Scapular Plane', why: 'Pressing at 45 degrees is friendlier on the joint.' },
      { trigger: 'low_back_pain', name: 'Seated DB Press', note: 'Core Stability', why: 'Removes urge to hyperextend back.' },
      { trigger: 'bodyweight_only', name: 'Pike Push Up', note: 'Inverted Press', why: 'Vertical pushing pattern using bodyweight.' }
    ]
  },
  'Box Jump': {
    type: 'Plyo',
    swaps: [
      { trigger: 'knee_pain', name: 'KB Swing', note: 'Low Impact', why: 'Explosive without landing impact.' },
      { trigger: 'postpartum', name: 'Step Ups', note: 'Floor Safe', why: 'Protects pelvic floor from impact.' }
    ]
  },
  'Pull Up': {
    type: 'Gymnastics',
    swaps: [
      { trigger: 'diastasis', name: 'Ring Rows', note: 'Core Safe', why: 'Reduces intra-abdominal pressure.' },
      { trigger: 'hotel_mode', name: 'Door Band Row', note: 'Travel Friendly', why: 'Vertical pull pattern using bands.' }
    ]
  },
  // Yoga & Mobility
  'Downward Dog': { type: 'Yoga', swaps: [{ trigger: 'wrist_pain', name: 'Dolphin Pose', note: 'Forearms', why: 'Removes wrist extension.' }] },
  'Cobra': { type: 'Yoga', swaps: [{ trigger: 'low_back_pain', name: 'Sphinx Pose', note: 'Supported', why: 'Less lumbar extension.' }] }
};

// Programs
const PROGRAMS = {
  'auto': { name: 'Daily Rotation', desc: 'Varied daily stimulus.', days: [] }, 
  '5x5': {
    name: 'Strong 5x5',
    desc: 'Linear strength base.',
    days: [
      { name: 'Day A', exercises: ['Squat', 'Bench Press', 'Pull Up'], sets: 5, reps: 5 },
      { name: 'Day B', exercises: ['Squat', 'Overhead Press', 'Deadlift'], sets: 5, reps: 5 }
    ]
  },
  'ruck': {
    name: 'Longevity Ruck',
    desc: 'Zone 2 Cardio.',
    days: [{ name: 'Base Ruck', exercises: ['Ruck Walk'], sets: 1, reps: '45m' }]
  },
  'yoga': {
    name: 'Mobility Flow',
    desc: 'Recovery & movement.',
    days: [{ name: 'Morning Flow', exercises: ['Downward Dog', 'Cobra', 'Squat'], sets: 3, reps: '1m' }]
  }
};

const WARMUP_DB = {
  base: ['Light Cardio (5m)', 'World\'s Greatest Stretch'],
  low_back_pain: ['Cat-Cow Flow', 'Bird-Dog Iso Hold', 'McGill Curl Up'],
  knee_pain: ['Tibialis Raises', 'Glute Bridges', 'Backward Walking'],
  shoulder_pain: ['Band Pull Aparts', 'Scapular Wall Slides', 'Halo Rotations'],
  prenatal: ['Pelvic Tilts', 'Side Lying Clamshells', 'Diaphragmatic Breathing'],
  wrist_pain: ['Forearm Rocks', 'Fist Clenches']
};

// --- 3. UI COMPONENTS ---

const Card = ({ children, className = "", onClick }) => (
  <div onClick={onClick} className={`bg-white rounded-[2rem] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-slate-100 p-6 ${onClick ? 'cursor-pointer active:scale-[0.98] transition-transform' : ''} ${className}`}>
    {children}
  </div>
);

const Badge = ({ children, type = 'neutral', icon: Icon }) => {
  const styles = {
    neutral: 'bg-slate-100 text-slate-500',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    danger: 'bg-rose-100 text-rose-700',
    brand: 'bg-teal-100 text-teal-800',
  };
  return (
    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide flex items-center gap-1.5 ${styles[type]}`}>
      {Icon && <Icon size={10} strokeWidth={3} />}
      {children}
    </span>
  );
};

// --- 4. ACTIVE LOGGER (THE WORKOUT VIEW) ---
const ActiveLogger = ({ workout, context, onFinish }) => {
  const [logs, setLogs] = useState({}); 

  useEffect(() => {
    const initial = {};
    workout.exercises.forEach(ex => {
      // Auto-Regulation: Reduce volume if readiness is low
      const targetSets = context.readiness < 50 ? Math.max(1, workout.sets - 2) : workout.sets;
      const exName = typeof ex === 'string' ? ex : ex;
      initial[exName] = Array(targetSets).fill({ weight: '', reps: '', rpe: '' });
    });
    setLogs(initial);
  }, [workout, context.readiness]);

  const updateSet = (exName, i, field, val) => {
    const newLogs = { ...logs };
    newLogs[exName][i] = { ...newLogs[exName][i], [field]: val };
    setLogs(newLogs);
  };

  return (
    <div className="animate-in slide-in-from-bottom-8 duration-500 pb-32">
      <div className="flex justify-between items-center mb-6 px-2">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{workout.name}</h2>
          <p className="text-xs text-slate-500">{new Date().toLocaleDateString()} • {context.readiness < 50 ? 'Low Readiness Mode' : 'Standard Volume'}</p>
        </div>
        <button onClick={onFinish} className="bg-slate-200 p-2 rounded-full"><X size={20}/></button>
      </div>

      <div className="space-y-6">
        {Object.keys(logs).map(originalName => {
          // Check for Pivots
          let displayName = originalName;
          let isPivoted = false;
          let pivotReason = '';
          const dbEntry = EXERCISE_DB[originalName];
          
          if (dbEntry) {
            const triggers = [];
            if (context.painPoints.low_back) triggers.push('low_back_pain');
            if (context.painPoints.knees) triggers.push('knee_pain');
            if (context.painPoints.shoulder) triggers.push('shoulder_pain');
            if (context.isPostpartum) triggers.push('postpartum');
            if (context.location === 'hotel') triggers.push('hotel_mode');
            if (context.modality === 'KB') triggers.push('kettlebell_only');
            if (context.modality === 'BW') triggers.push('bodyweight_only');

            const swap = dbEntry.swaps.find(s => triggers.includes(s.trigger));
            if (swap) { 
              displayName = swap.name; 
              isPivoted = true; 
              pivotReason = swap.trigger.replace('_', ' ');
            }
          }

          // Suggest Weight
          const suggestedLoad = getSuggestedWeight(originalName, workout.reps, context.prs);

          return (
            <Card key={originalName} className={isPivoted ? "border-l-4 border-l-amber-500" : ""}>
              <div className="flex justify-between items-center mb-4">
                <div>
                  <h3 className="font-bold text-lg text-slate-900">{displayName}</h3>
                  {isPivoted && <p className="text-xs text-amber-600 font-bold">Pivoted: {pivotReason}</p>}
                  {!isPivoted && suggestedLoad && <p className="text-xs text-teal-600 font-bold flex items-center gap-1"><Target size={12}/> Suggest: {suggestedLoad}lbs</p>}
                </div>
                <Info size={18} className="text-slate-300" />
              </div>
              
              <div className="grid grid-cols-[30px_1fr_1fr_1fr_30px] gap-2 mb-2 text-[10px] font-bold text-slate-400 uppercase text-center">
                <span>#</span>
                <span>Lbs</span>
                <span>Reps</span>
                <span>RPE</span>
                <span></span>
              </div>
              
              <div className="space-y-2">
                {logs[originalName]?.map((set, i) => (
                  <div key={i} className="grid grid-cols-[30px_1fr_1fr_1fr_30px] gap-2 items-center">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-slate-100 text-slate-500 font-bold text-xs">{i + 1}</div>
                    <input type="number" placeholder={suggestedLoad || '-'} className="h-10 bg-slate-50 rounded-lg text-center font-bold text-sm" 
                           value={set.weight} onChange={e => updateSet(originalName, i, 'weight', e.target.value)} />
                    <input type="number" placeholder={workout.reps} className="h-10 bg-slate-50 rounded-lg text-center font-bold text-sm" 
                           value={set.reps} onChange={e => updateSet(originalName, i, 'reps', e.target.value)} />
                    <input type="number" placeholder="-" max="10" className="h-10 bg-slate-50 rounded-lg text-center font-bold text-sm" 
                           value={set.rpe} onChange={e => updateSet(originalName, i, 'rpe', e.target.value)} />
                    <button className="h-8 w-8 flex items-center justify-center rounded-full bg-teal-100 text-teal-600"><Check size={14}/></button>
                  </div>
                ))}
              </div>
              
            </Card>
          );
        })}
      </div>
      
      <button onClick={onFinish} className="fixed bottom-6 left-4 right-4 bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg shadow-xl flex items-center justify-center gap-2 z-50">
        <Save size={20} /> Log Session
      </button>
    </div>
  );
};

// --- 5. MAIN APP CONTAINER ---

export default function PivotAppUltimate() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isWorkoutActive, setIsWorkoutActive] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  
  const [context, setContext] = useState({
    isPostpartum: false,
    painPoints: { low_back: false, knees: false, shoulder: false },
    location: 'gym',
    readiness: 85,
    activeProgram: 'auto', // 'auto', '5x5', 'ruck', etc.
    modality: 'Any', // 'Any', 'KB', 'DB', 'BW'
    integrations: { garmin: false, calendar: false, strava: false },
    prs: { squat: 225, deadlift: 315, bench: 185, press: 115 } // Defaults
  });

  // Initialization
  useEffect(() => {
    const load = () => {
      const saved = StorageService.get('pivot_ctx_v12');
      if (saved) setContext(saved);
      setIsLoading(false);
    };
    setTimeout(load, 100);
  }, []);

  useEffect(() => {
    if (!isLoading) StorageService.save('pivot_ctx_v12', context);
  }, [context, isLoading]);

  const dailyQuote = useMemo(() => QUOTES[new Date().getDate() % QUOTES.length], []);

  // Logic Engines
  const getDailyPlan = () => {
    const day = new Date().getDate();
    let workoutType = context.activeProgram;
    
    if (workoutType === 'auto') {
      const types = ['5x5', 'ruck', 'yoga', '5x5'];
      workoutType = types[day % types.length];
    }
    
    const prog = PROGRAMS[workoutType] || PROGRAMS['5x5'];
    const dayWorkout = prog.days[day % prog.days.length];
    
    return { ...dayWorkout, programName: prog.name };
  };

  const getSmartWarmup = () => {
    let warmup = [...WARMUP_DB.base];
    if (context.painPoints.low_back) warmup = [...warmup, ...WARMUP_DB.low_back_pain];
    if (context.painPoints.knees) warmup = [...warmup, ...WARMUP_DB.knee_pain];
    if (context.painPoints.shoulder) warmup = [...warmup, ...WARMUP_DB.shoulder_pain];
    return [...new Set(warmup)];
  };

  // --- VIEWS ---

  const Dashboard = () => {
    const todayPlan = getDailyPlan();
    
    const recProducts = Object.values(AFFILIATE_PRODUCTS).filter(p => {
      if (context.location === 'hotel' && p.id === 'B07C7S4K6N') return true;
      if (context.activeProgram === 'ruck' && p.id === 'B07R8J5W6X') return true;
      return p.id === 'B004RJELFM'; 
    });

    return (
      <div className="space-y-6 pb-32 animate-in fade-in">
        <div className="px-2 pt-2 flex justify-between items-end">
          <div>
            <p className="text-xs font-bold text-teal-600 uppercase tracking-widest mb-1">Movement is Medicine</p>
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Pivot.</h1>
          </div>
          <div className="text-right">
            <p className="text-3xl font-black text-slate-900">{context.readiness}</p>
            <p className="text-xs font-bold text-slate-400">Readiness</p>
          </div>
        </div>

        <Card className="bg-slate-900 text-slate-200 border-none">
          <div className="flex items-center gap-2 mb-3 text-teal-400">
            <Quote size={16} className="fill-teal-400" />
            <span className="text-xs font-bold uppercase tracking-widest">Daily Mindset</span>
          </div>
          <p className="text-xl font-medium font-serif italic">"{dailyQuote}"</p>
        </Card>

        {/* Today's Plan */}
        <div>
          <h3 className="font-bold text-slate-900 px-2 mb-3">Up Next</h3>
          <Card onClick={() => setActiveTab('train')} className="border-l-4 border-l-teal-500 group">
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <Badge type="neutral">{todayPlan.programName}</Badge>
                  {context.integrations.calendar && <span className="text-xs font-bold text-red-500">30m (Compressed)</span>}
                </div>
                <h3 className="text-2xl font-bold text-slate-900">{todayPlan.name}</h3>
                <p className="text-sm text-slate-500 mt-1">{todayPlan.exercises.length} Movements • {todayPlan.reps} Reps</p>
              </div>
              <div className="h-12 w-12 rounded-full bg-teal-600 flex items-center justify-center text-white shadow-lg shadow-teal-500/30 group-hover:scale-110 transition-transform">
                <Play size={20} fill="currentColor" className="ml-1" />
              </div>
            </div>
          </Card>
        </div>

        {/* Shop */}
        <div>
           <h3 className="font-bold text-slate-900 px-2 mb-3 mt-6">Recommended Gear</h3>
           <div className="flex gap-4 overflow-x-auto pb-4 px-2 -mx-2 scrollbar-hide snap-x">
              {recProducts.map((prod) => (
                 <div key={prod.id} className="snap-start min-w-[160px] bg-white p-4 rounded-[1.5rem] border border-slate-100 shadow-sm">
                    <div className="flex justify-between items-start mb-2">
                       <ShoppingBag size={16} className="text-slate-400" />
                       <ExternalLink size={12} className="text-slate-300" />
                    </div>
                    <p className="text-[10px] font-bold text-teal-600 mb-1">{prod.reason}</p>
                    <h4 className="font-bold text-slate-900 text-sm leading-tight mb-1">{prod.name}</h4>
                    <p className="text-xs text-slate-500">{prod.price}</p>
                 </div>
              ))}
           </div>
        </div>
      </div>
    );
  };

  const TrainView = () => {
    if (isWorkoutActive) {
      const plan = getDailyPlan();
      return <ActiveLogger workout={plan} context={context} onFinish={() => setIsWorkoutActive(false)} />;
    }

    const smartWarmup = getSmartWarmup();

    return (
      <div className="space-y-6 pb-32 animate-in slide-in-from-right">
        <div className="px-2 pt-2">
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Train</h1>
        </div>

        {/* Modality Filters */}
        <div className="flex gap-2 overflow-x-auto pb-1 px-1 scrollbar-hide">
          {['Any', 'KB', 'DB', 'BW'].map(mod => (
            <button 
              key={mod} 
              onClick={() => setContext({...context, modality: mod})}
              className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap border ${context.modality === mod ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'}`}
            >
              {mod === 'Any' ? 'All Equip' : `${mod} Only`}
            </button>
          ))}
        </div>

        {/* Program Selector */}
        <div className="grid gap-3">
          <Card onClick={() => setContext({...context, activeProgram: 'auto'})} className={context.activeProgram === 'auto' ? 'border-teal-500 bg-teal-50/30' : ''}>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-teal-100 text-teal-700 rounded-full"><RotateCcw size={20}/></div>
              <div>
                <h4 className="font-bold text-slate-900">Daily Rotation</h4>
                <p className="text-xs text-slate-500">Fresh daily workout.</p>
              </div>
              {context.activeProgram === 'auto' && <Check size={20} className="ml-auto text-teal-600"/>}
            </div>
          </Card>
          
          {Object.entries(PROGRAMS).filter(([k]) => k !== 'auto').map(([key, prog]) => (
            <Card key={key} onClick={() => setContext({...context, activeProgram: key})} className={context.activeProgram === key ? 'border-teal-500 bg-teal-50/30' : ''}>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-slate-100 text-slate-600 rounded-full"><ClipboardList size={20}/></div>
                <div>
                  <h4 className="font-bold text-slate-900">{prog.name}</h4>
                  <p className="text-xs text-slate-500">{prog.desc}</p>
                </div>
                {context.activeProgram === key && <Check size={20} className="ml-auto text-teal-600"/>}
              </div>
            </Card>
          ))}
        </div>

        {/* Pre-Hab Warmup */}
        {(context.painPoints.low_back || context.painPoints.knees || context.painPoints.shoulder) && (
          <div className="bg-amber-50 rounded-[2rem] p-6 border border-amber-100">
             <div className="flex items-center gap-3 mb-3">
                <div className="bg-amber-100 p-2 rounded-full text-amber-600"><Stethoscope size={20} /></div>
                <div><h3 className="font-bold text-amber-900">Pre-Hab Warmup</h3></div>
             </div>
             <div className="flex flex-wrap gap-2">
                {smartWarmup.map((w, i) => <span key={i} className="text-xs font-bold bg-white text-amber-800 px-3 py-1 rounded-full border border-amber-200">{w}</span>)}
             </div>
          </div>
        )}

        <button onClick={() => setIsWorkoutActive(true)} className="w-full bg-slate-900 text-white py-4 rounded-2xl font-bold text-lg shadow-lg mt-4">
          Start Session
        </button>
      </div>
    );
  };

  const StatsView = () => (
    <div className="space-y-6 pb-32 animate-in fade-in">
      <div className="px-2 pt-2">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Season</h1>
      </div>
      
      <div className="h-64 w-full bg-white rounded-[2rem] p-4 shadow-sm border border-slate-100">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={[
            { name: 'Squat', allTime: 315, season: context.prs.squat },
            { name: 'DL', allTime: 405, season: context.prs.deadlift }
          ]}>
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize:12}} />
            <Tooltip cursor={{fill: 'transparent'}} />
            <Bar dataKey="season" fill="#0d9488" radius={[4,4,0,0]} name="Season Best" />
            <Bar dataKey="allTime" fill="#cbd5e1" radius={[4,4,0,0]} name="All Time" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <p className="text-xs font-bold text-slate-400 uppercase">Consistency</p>
          <p className="text-3xl font-black text-slate-900 mt-1">92%</p>
          <div className="w-full bg-slate-100 h-2 rounded-full mt-2"><div className="bg-teal-500 h-2 rounded-full w-[92%]"></div></div>
        </Card>
        <Card>
          <p className="text-xs font-bold text-slate-400 uppercase">Max Load</p>
          <p className="text-3xl font-black text-slate-900 mt-1">{context.prs.deadlift}</p>
          <p className="text-xs text-slate-500 mt-1">lbs (Deadlift)</p>
        </Card>
      </div>
    </div>
  );

  const SettingsView = () => (
    <div className="space-y-6 pb-32 animate-in fade-in">
      <div className="px-2 pt-2">
        <h1 className="text-3xl font-black text-slate-900 tracking-tight">Context</h1>
      </div>

      {/* Connectors */}
      <div className="grid gap-3">
        {INTEGRATIONS_DB.map(app => (
          <div key={app.id} className="bg-white p-4 rounded-[2rem] flex items-center justify-between border border-slate-100">
             <div className="flex items-center gap-4">
                <div className={`p-3 rounded-full text-white ${app.color}`}><app.icon size={20} /></div>
                <div><h4 className="font-bold text-slate-900">{app.name}</h4><p className="text-xs text-slate-500">{app.desc}</p></div>
             </div>
             <button onClick={() => setContext(c => ({...c, integrations: {...c.integrations, [app.id]: !c.integrations[app.id]}}))} className={`w-12 h-7 rounded-full p-1 transition-colors ${context.integrations[app.id] ? 'bg-slate-900' : 'bg-slate-200'}`}>
               <div className={`w-5 h-5 bg-white rounded-full shadow-sm transition-transform ${context.integrations[app.id] ? 'translate-x-5' : ''}`} />
             </button>
          </div>
        ))}
      </div>

      {/* Maxes Input */}
      <Card>
        <h3 className="font-bold text-slate-900 mb-4">1 Rep Maxes (lbs)</h3>
        <div className="grid grid-cols-2 gap-4">
          {Object.entries(context.prs).map(([lift, weight]) => (
            <div key={lift}>
              <p className="text-xs font-bold text-slate-400 uppercase mb-1">{lift}</p>
              <input 
                type="number" 
                className="w-full bg-slate-50 rounded-xl p-3 font-bold text-slate-900"
                value={weight}
                onChange={(e) => setContext({...context, prs: {...context.prs, [lift]: parseInt(e.target.value) || 0 }})}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Injuries */}
      <h3 className="font-bold text-slate-500 uppercase text-xs tracking-wider px-2 mt-6">Pain Points</h3>
      <div className="grid gap-3">
         {['low_back', 'knees', 'shoulder'].map(key => (
           <button key={key} onClick={() => setContext(c => ({...c, painPoints: {...c.painPoints, [key]: !c.painPoints[key]}}))} className={`flex items-center justify-between p-4 rounded-3xl border-2 transition-all ${context.painPoints[key] ? 'border-rose-500 bg-rose-50' : 'border-transparent bg-white'}`}>
              <div className="flex items-center gap-3">
                 <div className={`p-2 rounded-full ${context.painPoints[key] ? 'bg-rose-200 text-rose-700' : 'bg-slate-100 text-slate-400'}`}><ShieldCheck size={20}/></div>
                 <span className="font-bold text-slate-900 capitalize">{key.replace('_', ' ')}</span>
              </div>
              {context.painPoints[key] && <Check size={20} className="text-rose-500" />}
           </button>
         ))}
      </div>
      
      <button onClick={() => StorageService.save('pivot_ctx_v12', null)} className="w-full text-center text-xs font-bold text-red-400 opacity-60 mt-8">Reset Data</button>
    </div>
  );

  if (isLoading) return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-400">Loading Pivot...</div>;

  return (
    <div className="min-h-screen bg-[#F2F4F6] text-slate-900 font-sans flex justify-center">
      <div className="w-full max-w-md min-h-screen relative flex flex-col">
        <div className="sticky top-0 z-30 px-6 py-4 bg-[#F2F4F6]/90 backdrop-blur-xl flex justify-between items-center">
          <div className="flex items-center gap-2">
             <div className="bg-teal-600 text-white p-1.5 rounded-lg shadow-lg shadow-teal-600/20"><Activity size={20} strokeWidth={2.5} /></div>
             <span className="font-bold text-xl tracking-tight">Pivot</span>
          </div>
        </div>

        <div className="flex-1 px-4">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'train' && <TrainView />}
          {activeTab === 'stats' && <StatsView />}
          {activeTab === 'settings' && <SettingsView />}
        </div>

        <div className="fixed bottom-8 left-1/2 -translate-x-1/2 w-[90%] max-w-[360px] bg-white/90 backdrop-blur-xl border border-white/20 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.1)] rounded-full p-1.5 z-40 flex justify-between items-center">
           {[
            { id: 'dashboard', icon: LayoutDashboard },
            { id: 'train', icon: ClipboardList },
            { id: 'stats', icon: TrendingUp },
            { id: 'settings', icon: User }
          ].map(tab => (
             <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex-1 flex flex-col items-center justify-center py-3 rounded-full transition-all duration-300 ${activeTab === tab.id ? 'bg-slate-900 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'}`}>
                <tab.icon size={24} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
             </button>
          ))}
        </div>
      </div>
    </div>
  );
}



