import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import PassagePage from "./pages/PassagePage";
import QuestionsPage from "./pages/QuestionsPage";
import CreatePage from "./pages/CreatePage";
import WorkspacePage from "./pages/WorkspacePage";
import LoadingScreen from "./components/LoadingScreen";
import OverviewPage from "./pages/OverviewPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/passage" element={<PassagePage />} />
      <Route path="/questions" element={<QuestionsPage />} />
      <Route path="/create" element={<CreatePage />} />
      <Route path="/booklets" element={<OverviewPage />} />
      <Route path="/booklet/:id" element={<WorkspacePage />} />
    </Routes>
  );
}