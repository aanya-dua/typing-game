import { Routes, Route } from "react-router-dom";
import HomePage from "./pages/HomePage";
import PassagePage from "./pages/PassagePage";
import QuestionsPage from "./pages/QuestionsPage";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/passage" element={<PassagePage />} />
      <Route path="/questions" element={<QuestionsPage />} />
    </Routes>
  );
}