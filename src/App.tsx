import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import PassagePage from "./pages/PassagePage";
import QuestionsPage from "./pages/QuestionsPage";
import CreatePage from "./pages/CreatePage";
import WorkspacePage from "./pages/WorkspacePage";
import OverviewPage from "./pages/OverviewPage";
import ProgressPage from "./pages/ProgressPage";
import OceanDecorations from "./components/OceanDecorations";
import DebugPanel from "./components/DebugPanel"; // DEBUG — remove this line
import SunsetDecorations from "./components/SunsetDecorations";
import LofiDecorations from "./components/LofiDecorations";

export default function App() {
  return (
    <>
      <OceanDecorations />
      <SunsetDecorations />
      <LofiDecorations />
      <DebugPanel /> {/* DEBUG — remove this line */}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/passage" element={<PassagePage />} />
        <Route path="/questions" element={<QuestionsPage />} />
        <Route path="/create" element={<CreatePage />} />
        <Route path="/booklets" element={<OverviewPage />} />
        <Route path="/booklet/:id" element={<WorkspacePage />} />
        <Route path="/progress" element={<ProgressPage />} />
      </Routes>
    </>
  );
}