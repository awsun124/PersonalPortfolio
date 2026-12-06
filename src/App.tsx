import { useLayoutEffect, useRef, useState } from "react";
import {
  createBrowserRouter, createRoutesFromElements, Outlet, Route, RouterProvider,
  ScrollRestoration, useLocation, useNavigationType,
} from "react-router-dom";

import ConstellationCursor from "@/components/ConstellationCursor";
import PackTheBag, { type PackTheBagHandle } from "@/components/home/PackTheBag";
import HomePage from "./pages/HomePage";
import NotFound from "./pages/NotFound";
import PenaltyKickProject from "./pages/PenaltyKickProject";
import CarmatesProject from "./pages/CarmatesProject";
import BinBotProject from "./pages/BinBotProject";
import SpectreProject from "./pages/SpectreProject";
import AspidaProject from "./pages/AspidaProject";
import SuncastProject from "./pages/SuncastProject";
import DigitalTwinProject from "./pages/DigitalTwinProject";
import CourtsideProject from "./pages/CourtsideProject";
import CourtsideLineup from "./pages/courtside-lineup/CourtsideLineup";

function PortfolioLayout() {
  const { pathname, hash } = useLocation();
  const puzzle = useRef<PackTheBagHandle>(null);
  const [puzzleSolved, setPuzzleSolved] = useState(false);
  const navigationType = useNavigationType();

  useLayoutEffect(() => {
    if (navigationType !== "POP" && !hash) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, [pathname, hash, navigationType]);

  return (
    <>
      <Outlet context={{ puzzle, puzzleSolved }} />
      <PackTheBag ref={puzzle} onSolvedChange={setPuzzleSolved} />
      <ConstellationCursor />
      <ScrollRestoration />
    </>
  );
}

const router = createBrowserRouter(createRoutesFromElements(
  <Route element={<PortfolioLayout />}>
    <Route path="/" element={<HomePage />} />
    <Route path="/courtside-lineup" element={<CourtsideLineup />} />
    <Route path="/project/courtside-agent" element={<CourtsideProject />} />
    <Route
      path="/project/penalty-kick-prediction"
      element={<PenaltyKickProject />}
    />
    <Route path="/project/carmates-app" element={<CarmatesProject />} />
    <Route path="/project/binbot-recycling" element={<BinBotProject />} />
    <Route
      path="/project/spectre-music-classifier"
      element={<SpectreProject />}
    />
    <Route path="/project/aspida-ai-chatbot" element={<AspidaProject />} />
    <Route
      path="/project/duke-impact-investing-suncast"
      element={<SuncastProject />}
    />
    <Route
      path="/project/north-carolina-digital-twin"
      element={<DigitalTwinProject />}
    />
    <Route path="*" element={<NotFound />} />
  </Route>
));

const App = () => <RouterProvider router={router} />;

export default App;
