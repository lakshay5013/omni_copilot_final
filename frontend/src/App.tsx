import { NavLink, Route, Routes } from "react-router-dom";
import { Sparkles } from "lucide-react";
import { About } from "./pages/About";
import { Home } from "./pages/Home";
import { Landing } from "./pages/Landing";
import { Settings } from "./pages/Settings";

function App() {
  return (
    <div className="relative min-h-screen">
      <nav className="fixed left-0 right-0 top-0 z-30 border-b border-white/10 bg-slate-950/75 backdrop-blur-xl">
        <div className="container flex items-center justify-between py-3">
          <div className="inline-flex items-center gap-2 text-lg font-semibold">
            <Sparkles className="h-5 w-5 text-white" />
            Omni AI
          </div>
          <div className="inline-flex items-center gap-4 text-sm text-slate-300">
            <NavLink to="/" className="hover:text-white">Landing</NavLink>
            <NavLink to="/chat" className="hover:text-white">Chat</NavLink>
            <NavLink to="/settings" className="hover:text-white">Settings</NavLink>
            <NavLink to="/about" className="hover:text-white">About</NavLink>
          </div>
        </div>
      </nav>

      <div className="pt-14">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/chat" element={<Home />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/about" element={<About />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
