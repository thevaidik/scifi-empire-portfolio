import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Analytics } from "@vercel/analytics/react";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Lazy-load secondary developer tools to keep initial bundle ultra-light
const DiffChecker = lazy(() => import("./pages/DiffChecker"));
const JsonViewer = lazy(() => import("./pages/JsonViewer"));
const ApiTester = lazy(() => import("./pages/ApiTester"));

const ToolLoading = () => (
  <div className="min-h-screen bg-[#000000] text-[#86868b] flex items-center justify-center font-mono text-xs">
    Loading...
  </div>
);

const App = () => (
  <>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route
          path="/tools/diff"
          element={
            <Suspense fallback={<ToolLoading />}>
              <DiffChecker />
            </Suspense>
          }
        />
        <Route
          path="/tools/json"
          element={
            <Suspense fallback={<ToolLoading />}>
              <JsonViewer />
            </Suspense>
          }
        />
        <Route
          path="/tools/api"
          element={
            <Suspense fallback={<ToolLoading />}>
              <ApiTester />
            </Suspense>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </BrowserRouter>
    <Analytics />
  </>
);

export default App;
