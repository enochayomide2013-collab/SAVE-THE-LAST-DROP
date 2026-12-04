/**
 * Tobi's Smartphone Modal with 14 Interactive Apps, Live News Feed & Nuclear Strike Controller
 */
import React, { useState } from 'react';
import {
  Phone as PhoneIcon,
  Camera,
  Settings as SettingsIcon,
  Newspaper,
  CloudSun,
  ShoppingBag,
  Tv,
  Video,
  Globe,
  MapPin,
  MessageSquare,
  Music,
  Calculator,
  Radio,
  Flame,
  X,
  Send,
  AlertTriangle,
  CheckCircle2,
  Wifi,
  Battery,
  ArrowLeft,
  Skull,
} from 'lucide-react';
import { soundManager } from '../audio/soundManager';

interface NewsArticle {
  id: string;
  time: string;
  category: string;
  title: string;
  content: string;
  urgent?: boolean;
}

interface SmartphoneModalProps {
  currentArea: string;
  waterQuality: number;
  communitySupply: number;
  weather: string;
  onTriggerNuclearStrike: (target: string) => void;
  onClose: () => void;
}

interface AppItem {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
}

const APPS: AppItem[] = [
  { id: 'news', name: 'Aqualand News', icon: <Newspaper className="w-6 h-6 text-white" />, color: 'bg-rose-600' },
  { id: 'phone', name: 'Phone Calls', icon: <PhoneIcon className="w-6 h-6 text-white" />, color: 'bg-emerald-600' },
  { id: 'nuclear', name: 'Strike Control', icon: <Radio className="w-6 h-6 text-white" />, color: 'bg-red-700 animate-pulse' },
  { id: 'weather', name: 'Weather App', icon: <CloudSun className="w-6 h-6 text-white" />, color: 'bg-sky-500' },
  { id: 'camera', name: 'Camera', icon: <Camera className="w-6 h-6 text-white" />, color: 'bg-slate-700' },
  { id: 'messages', name: 'Messages', icon: <MessageSquare className="w-6 h-6 text-white" />, color: 'bg-teal-600' },
  { id: 'maps', name: 'GPS & Map', icon: <MapPin className="w-6 h-6 text-white" />, color: 'bg-amber-600' },
  { id: 'youtube', name: 'YouTube', icon: <Tv className="w-6 h-6 text-white" />, color: 'bg-red-600' },
  { id: 'tiktok', name: 'TikTok', icon: <Video className="w-6 h-6 text-white" />, color: 'bg-zinc-900' },
  { id: 'browser', name: 'Browser', icon: <Globe className="w-6 h-6 text-white" />, color: 'bg-blue-600' },
  { id: 'music', name: 'Music Player', icon: <Music className="w-6 h-6 text-white" />, color: 'bg-purple-600' },
  { id: 'calculator', name: 'Hydraulics Calc', icon: <Calculator className="w-6 h-6 text-white" />, color: 'bg-orange-600' },
  { id: 'store', name: 'Play Store', icon: <ShoppingBag className="w-6 h-6 text-white" />, color: 'bg-emerald-700' },
  { id: 'settings', name: 'Settings', icon: <SettingsIcon className="w-6 h-6 text-white" />, color: 'bg-slate-600' },
];

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  currentArea,
  waterQuality,
  communitySupply,
  weather,
  onTriggerNuclearStrike,
  onClose,
}) => {
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [nuclearTarget, setNuclearTarget] = useState<string>('Village Centre Square');
  const [strikeLaunched, setStrikeLaunched] = useState<boolean>(false);
  const [articles, setArticles] = useState<NewsArticle[]>([
    {
      id: '1',
      time: '10 mins ago',
      category: 'BREAKING',
      title: 'Armed Robbers Intercepted at Oja Market',
      content: 'Quick-responding engineer Tobi launched criminals into the upper atmosphere using Supersonic Flash Turbo speed, saving market traders.',
      urgent: true,
    },
    {
      id: '2',
      time: '35 mins ago',
      category: 'WILDLIFE',
      title: 'Savanna Bushfire Successfully Contained',
      content: 'Ranger Binta and Tobi activated high-pressure fireline sprinklers, ensuring safe watering corridors for lions and antelope.',
    },
    {
      id: '3',
      time: '1 hour ago',
      category: 'WATER',
      title: 'Aqualand Water Network Restoration Progresses',
      content: `Current community water supply stands at ${Math.round(communitySupply)}% with water quality at ${Math.round(waterQuality)}%.`,
    },
  ]);

  const [callContact, setCallContact] = useState<string | null>(null);
  const [calcInput, setCalcInput] = useState<string>('75');
  const [calcResult, setCalcResult] = useState<string>('Safe Operating Pressure (PSI)');

  const handleLaunchStrike = () => {
    soundManager.playSuccess();
    setStrikeLaunched(true);
    onTriggerNuclearStrike(nuclearTarget);

    // Immediately post breaking news alert
    const newArticle: NewsArticle = {
      id: Date.now().toString(),
      time: 'JUST NOW',
      category: 'CATACLYSMIC EMERGENCY',
      title: `ATOMIC BOMB DETONATED IN AQUALAND (${nuclearTarget.toUpperCase()})!`,
      content: `A massive atomic warhead has been launched and exploded over ${nuclearTarget}. Widespread structural damage and emergency evacuation is underway across all ten districts!`,
      urgent: true,
    };
    setArticles([newArticle, ...articles]);
  };

  return (
    <div className="absolute inset-0 bg-slate-950/85 flex items-center justify-center z-50 p-4 select-none">
      {/* Smartphone Outer Shell */}
      <div className="bg-slate-900 border-4 border-slate-700 w-full max-w-sm rounded-[40px] shadow-2xl flex flex-col overflow-hidden h-[82vh] relative">
        {/* Phone Top Notch & Status Bar */}
        <div className="bg-slate-950 px-6 py-2.5 flex justify-between items-center text-xs text-slate-300 border-b border-slate-800">
          <span className="font-mono font-bold">12:42</span>
          <div className="w-24 h-4 bg-black rounded-full absolute left-1/2 -translate-x-1/2 top-2" />
          <div className="flex items-center space-x-2">
            <Wifi className="w-3.5 h-3.5 text-slate-300" />
            <Battery className="w-4 h-4 text-emerald-400 fill-current" />
          </div>
        </div>

        {/* Screen Content */}
        <div className="flex-1 bg-gradient-to-b from-slate-900 via-slate-950 to-black p-4 overflow-y-auto relative flex flex-col">
          {activeApp ? (
            <div className="flex-1 flex flex-col">
              {/* App Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveApp(null);
                  }}
                  className="flex items-center space-x-1 text-xs font-bold text-teal-400 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Home</span>
                </button>
                <span className="text-sm font-bold text-white capitalize">{activeApp}</span>
                <div className="w-12" />
              </div>

              {/* App Views */}
              {activeApp === 'news' && (
                <div className="space-y-3 flex-1 overflow-y-auto">
                  <div className="flex items-center space-x-2 text-rose-400 text-xs font-bold uppercase tracking-wider mb-2">
                    <Radio className="w-4 h-4 animate-pulse" />
                    <span>Aqualand Breaking News Feed</span>
                  </div>
                  {articles.map((art) => (
                    <div
                      key={art.id}
                      className={`p-3 rounded-xl border ${
                        art.urgent
                          ? 'bg-rose-950/60 border-rose-500/50 text-rose-100'
                          : 'bg-slate-800/80 border-slate-700 text-slate-200'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1">
                        <span className="font-bold text-amber-300">{art.category}</span>
                        <span>{art.time}</span>
                      </div>
                      <h4 className="text-xs font-bold text-white mb-1">{art.title}</h4>
                      <p className="text-[11px] leading-relaxed text-slate-300">{art.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeApp === 'phone' && (
                <div className="space-y-2 flex-1 overflow-y-auto">
                  <span className="text-xs text-slate-400 font-semibold mb-2 block">Quick Dial Contacts</span>
                  {[
                    { name: 'Elder Adebayo', title: 'Village Elder', num: '080-AQUALAND-1' },
                    { name: 'Ranger Binta', title: 'Savanna Warden', num: '080-SAVANNA-2' },
                    { name: 'Fisherman Jamil', title: 'Delta Fisheries', num: '080-DELTA-3' },
                    { name: 'Miller Zaynab', title: 'Windmill Valley', num: '080-WIND-4' },
                    { name: 'Emergency Dispatch', title: 'Heist & Fire Control', num: '911-AQUA' },
                  ].map((c, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        soundManager.playClick();
                        setCallContact(c.name);
                      }}
                      className="w-full bg-slate-800/80 hover:bg-slate-700 p-3 rounded-xl border border-slate-700 text-left flex items-center justify-between"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-white">{c.name}</h4>
                        <span className="text-[10px] text-teal-400">{c.title}</span>
                      </div>
                      <PhoneIcon className="w-4 h-4 text-emerald-400" />
                    </button>
                  ))}
                  {callContact && (
                    <div className="mt-4 p-3 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-center">
                      <p className="text-xs text-emerald-200 font-bold mb-1">Calling {callContact}...</p>
                      <p className="text-[10px] text-slate-300">&ldquo;Hello Tobi! Glad your phone is ringing. Keep up the great engineering work across Aqualand!&rdquo;</p>
                      <button
                        onClick={() => setCallContact(null)}
                        className="mt-2 bg-rose-600 text-white text-[10px] font-bold px-4 py-1.5 rounded-lg"
                      >
                        End Call
                      </button>
                    </div>
                  )}
                </div>
              )}

              {activeApp === 'nuclear' && (
                <div className="space-y-3 flex-1 overflow-y-auto">
                  <div className="bg-red-950/80 border border-red-500/60 p-3 rounded-xl flex items-center space-x-2">
                    <Skull className="w-6 h-6 text-red-400 animate-bounce" />
                    <div>
                      <h4 className="text-xs font-bold text-red-200">Nuclear Strike Controller</h4>
                      <p className="text-[10px] text-red-300">Authorized Atomic Warhead Launch System</p>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-400 block mb-1">Select Target District</label>
                    <select
                      value={nuclearTarget}
                      onChange={(e) => setNuclearTarget(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-xs text-white p-2.5 rounded-xl"
                    >
                      <option value="Village Centre Square">Village Centre Square</option>
                      <option value="Oja Market Quarter">Oja Market Quarter</option>
                      <option value="Savanna Wildlife Outpost">Savanna Wildlife Outpost</option>
                      <option value="River Delta Wetlands">River Delta Wetlands</option>
                      <option value="Windmill Valley Power Station">Windmill Valley Power Station</option>
                      <option value="Hilltop Reservoir">Hilltop Reservoir</option>
                    </select>
                  </div>

                  <div className="p-3 bg-black/60 border border-red-900 rounded-xl text-[11px] text-slate-300 space-y-1">
                    <p className="font-bold text-red-400 flex items-center space-x-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>WARNING: Catastrophic Impact</span>
                    </p>
                    <p>Triggering this warhead causes an immediate atomic explosion at {nuclearTarget}. News agencies will instantly report the disaster.</p>
                  </div>

                  <button
                    onClick={handleLaunchStrike}
                    className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-3 rounded-xl shadow-lg transition-colors flex items-center justify-center space-x-2 text-xs uppercase tracking-wider"
                  >
                    <Flame className="w-4 h-4 fill-current" />
                    <span>LAUNCH ATOMIC BOMB</span>
                  </button>

                  {strikeLaunched && (
                    <div className="p-3 bg-amber-950/80 border border-amber-500/50 rounded-xl text-center text-xs text-amber-200 font-bold">
                      Atomic Bomb Detonated Successfully! Check the News App for breaking headlines.
                    </div>
                  )}
                </div>
              )}

              {activeApp === 'weather' && (
                <div className="space-y-3 flex-1 text-center py-4">
                  <CloudSun className="w-16 h-16 text-sky-400 mx-auto" />
                  <h3 className="text-xl font-bold text-white uppercase">{weather}</h3>
                  <p className="text-3xl font-black text-white">28°C</p>
                  <p className="text-xs text-slate-400">Aqualand Meteorological Station • Humidity 64% • Wind 12 km/h</p>
                </div>
              )}

              {activeApp === 'camera' && (
                <div className="space-y-3 flex-1 flex flex-col items-center justify-center text-center">
                  <Camera className="w-14 h-14 text-teal-400 animate-pulse" />
                  <h4 className="text-sm font-bold text-white">Aqualand Snapshot Mode</h4>
                  <p className="text-xs text-slate-400">Press button below to snap high-resolution photo of current view.</p>
                  <button
                    onClick={() => {
                      soundManager.playSuccess();
                      alert('Photo captured and saved to device gallery!');
                    }}
                    className="bg-teal-600 text-white font-bold px-6 py-2.5 rounded-xl text-xs"
                  >
                    Take Photo 📸
                  </button>
                </div>
              )}

              {activeApp === 'messages' && (
                <div className="space-y-2 flex-1 overflow-y-auto text-xs">
                  {[
                    { sender: 'Elder Adebayo', msg: 'Tobi, please check the Village Square tap when you have a moment.' },
                    { sender: 'Ranger Binta', msg: 'Bushfire contained at the savanna outposts. Thanks for your help!' },
                    { sender: 'System', msg: 'Welcome to Aqualand OS v4.2. All 14 apps operating normally.' },
                  ].map((m, idx) => (
                    <div key={idx} className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                      <span className="font-bold text-teal-400 block mb-0.5">{m.sender}</span>
                      <p className="text-slate-200 text-[11px]">{m.msg}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeApp === 'maps' && (
                <div className="space-y-2 flex-1 text-center py-4">
                  <MapPin className="w-12 h-12 text-amber-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">GPS Navigation</h4>
                  <p className="text-xs text-slate-300">Current District: <span className="text-teal-300 font-bold capitalize">{currentArea}</span></p>
                  <p className="text-[11px] text-slate-400">Satellite lock active across all 10 Aqualand districts.</p>
                </div>
              )}

              {activeApp === 'youtube' && (
                <div className="space-y-2 flex-1 text-center py-4">
                  <Tv className="w-12 h-12 text-red-500 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Aqualand Tube</h4>
                  <p className="text-xs text-slate-300">&ldquo;Top 10 Engineer Hacks to Save the Last Drop&rdquo; (1.2M views)</p>
                </div>
              )}

              {activeApp === 'tiktok' && (
                <div className="space-y-2 flex-1 text-center py-4">
                  <Video className="w-12 h-12 text-cyan-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Aqualand Tok</h4>
                  <p className="text-xs text-slate-300">Viral challenge: Reaching 2,000 MPH Flash Turbo in 3 seconds!</p>
                </div>
              )}

              {activeApp === 'browser' && (
                <div className="space-y-2 flex-1 text-xs text-slate-300">
                  <div className="bg-slate-800 p-2 rounded-lg font-mono text-[10px] text-teal-300">https://aqualand.wiki/encyclopedia</div>
                  <p className="leading-relaxed">Aqualand is a rural Nigerian community founded in 1984 around the Omi-Ayo water network. Famous for its renewable windmills, delta fisheries, and supersonic engineers.</p>
                </div>
              )}

              {activeApp === 'music' && (
                <div className="space-y-3 flex-1 text-center py-6">
                  <Music className="w-14 h-14 text-purple-400 mx-auto animate-bounce" />
                  <h4 className="text-sm font-bold text-white">Aqualand Groove FM</h4>
                  <p className="text-xs text-slate-400">Now Playing: &ldquo;Rhythm of the Rainmaker&rdquo;</p>
                </div>
              )}

              {activeApp === 'calculator' && (
                <div className="space-y-3 flex-1 text-xs">
                  <div className="bg-slate-800 p-2 text-right font-mono text-lg text-amber-300 rounded-xl">{calcInput} PSI</div>
                  <div className="grid grid-cols-3 gap-2">
                    {['75', '80', '85', '90', '95', '100'].map((val) => (
                      <button
                        key={val}
                        onClick={() => setCalcInput(val)}
                        className="bg-slate-800 hover:bg-slate-700 py-2 rounded-lg text-white font-bold"
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-teal-300 text-center font-medium mt-2">{calcResult}</p>
                </div>
              )}

              {activeApp === 'store' && (
                <div className="space-y-2 flex-1 text-xs text-slate-300 text-center py-4">
                  <ShoppingBag className="w-12 h-12 text-emerald-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Aqualand Play Store</h4>
                  <p className="text-[11px] text-slate-400">All 14 native apps are installed and fully updated to v4.2.</p>
                </div>
              )}

              {activeApp === 'settings' && (
                <div className="space-y-2 flex-1 text-xs text-slate-300 text-center py-4">
                  <SettingsIcon className="w-12 h-12 text-slate-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Aqualand OS Settings</h4>
                  <p className="text-[11px] text-slate-400">Device ID: TOBI-PHONE-8841 • Storage: 128GB / 512GB</p>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between py-2">
              {/* App Grid (14 Apps) */}
              <div className="grid grid-cols-4 gap-4">
                {APPS.map((app) => (
                  <button
                    key={app.id}
                    onClick={() => {
                      soundManager.playClick();
                      setActiveApp(app.id);
                    }}
                    className="flex flex-col items-center space-y-1.5 group focus:outline-none"
                  >
                    <div className={`w-14 h-14 rounded-2xl ${app.color} flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform`}>
                      {app.icon}
                    </div>
                    <span className="text-[10px] font-medium text-slate-300 text-center truncate w-full">
                      {app.name}
                    </span>
                  </button>
                ))}
              </div>

              {/* Bottom Home Indicator Bar */}
              <div className="flex justify-center pt-4">
                <div className="w-32 h-1 bg-slate-600 rounded-full" />
              </div>
            </div>
          )}
        </div>

        {/* Close Phone Button */}
        <div className="bg-slate-950 p-3 border-t border-slate-800 flex justify-center">
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-6 py-2 rounded-xl transition-colors"
          >
            Close Phone
          </button>
        </div>
      </div>
    </div>
  );
};
